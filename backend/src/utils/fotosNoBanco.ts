import type { Core } from '@strapi/strapi';
import { errors } from '@strapi/utils';

/**
 * Fotos guardadas no banco.
 *
 * O disco da hospedagem é apagado a cada publicação, e as fotos enviadas pelo
 * portal iam junto: o cadastro ficava, a imagem não. O lugar certo para elas é
 * um balde (R2, ver config/plugins.ts), mas ele exige conta e credenciais. Até
 * existir um, o banco já é permanente e aguenta com folga as fotos de um
 * laboratório. Quando o R2 for configurado, as fotos novas vão para ele e as
 * antigas continuam saindo daqui.
 */
export const ARQUIVO_UID = 'api::arquivo.arquivo';

/** O banco entra quando o disco não é confiável: Postgres (produção) e sem balde. */
export const usarBanco = (env: NodeJS.ProcessEnv = process.env): boolean =>
  !env.R2_BUCKET && (env.INOVISAO_FOTOS_NO_BANCO === 'true' || env.DATABASE_CLIENT === 'postgres');

/** Só imagem volta como imagem; o resto é baixado, nunca aberto como página. */
export const tipoSeguro = (mime: unknown): string =>
  typeof mime === 'string' && /^image\/[\w.+-]+$/.test(mime) ? mime : 'application/octet-stream';

interface ArquivoEnviado {
  hash: string;
  ext?: string;
  mime?: string;
  url?: string;
  buffer?: Buffer;
  stream?: NodeJS.ReadableStream;
}

const chaveDe = (arquivo: ArquivoEnviado) => `${arquivo.hash}${arquivo.ext ?? ''}`;

// Banco não é lugar de vídeo: acima disto, só com o balde configurado.
const LIMITE_BYTES = 10 * 1024 * 1024;

// Teto do conjunto: banco cheio pararia o portal inteiro, não só as fotos.
const limiteTotal = () => (Number(process.env.INOVISAO_FOTOS_LIMITE_MB) || 300) * 1024 * 1024;

async function lerTudo(arquivo: ArquivoEnviado): Promise<Buffer> {
  if (arquivo.buffer) {
    if (arquivo.buffer.length > LIMITE_BYTES) throw new errors.PayloadTooLargeError('File too large');
    return arquivo.buffer;
  }
  if (!arquivo.stream) throw new Error('Arquivo sem conteúdo');
  const partes: Buffer[] = [];
  let total = 0;
  for await (const parte of arquivo.stream) {
    partes.push(Buffer.from(parte as Buffer));
    total += partes[partes.length - 1].length;
    if (total > LIMITE_BYTES) throw new errors.PayloadTooLargeError('File too large');
  }
  return Buffer.concat(partes);
}

export const provedorNoBanco = (strapi: Core.Strapi) => {
  const tabela = () => strapi.db.query(ARQUIVO_UID as never);

  const guardar = async (arquivo: ArquivoEnviado) => {
    const chave = chaveDe(arquivo);
    const conteudo = (await lerTudo(arquivo)).toString('base64');
    const [soma] = await strapi.db.connection('arquivos').sum({ total: 'tamanho' });
    if (Number(soma?.total ?? 0) + conteudo.length > limiteTotal()) {
      strapi.log.error('upload: limite de fotos no banco atingido. Configure o R2 (docs/deploy.md, passo 2).');
      throw new errors.PayloadTooLargeError('Photo storage is full');
    }
    const dados = { chave, mime: arquivo.mime ?? 'application/octet-stream', conteudo, tamanho: conteudo.length };
    const existente = await tabela().findOne({ where: { chave } as never, select: ['id'] as never });
    if (existente) await tabela().update({ where: { id: existente.id } as never, data: dados as never });
    else await tabela().create({ data: dados as never });
    arquivo.url = `/api/arquivos/${encodeURIComponent(chave)}`;
  };

  return {
    upload: guardar,
    uploadStream: guardar,
    async delete(arquivo: ArquivoEnviado) {
      await tabela().deleteMany({ where: { chave: chaveDe(arquivo) } as never });
    },
  };
};

/** Troca o destino dos envios. Chamado no register, depois que o plugin de envio montou o dele. */
export function instalarFotosNoBanco(strapi: Core.Strapi): void {
  if (!usarBanco()) return;
  const upload = strapi.plugin('upload') as unknown as { provider: { extend: (metodos: object) => void } };
  upload.provider.extend(provedorNoBanco(strapi));
  strapi.log.info('upload: fotos guardadas no banco (sem R2 configurado).');
}
