import { errors } from '@strapi/utils';
import { isHost } from '../../utils/submission';

/*
 * Envio de imagens pelo portal.
 *
 * A rota do Strapi faz mais do que enviar: com `?id=` ela troca o arquivo de
 * outra pessoa, e com `ref`/`refId` prende a imagem ao registro de outra pessoa,
 * sem conferir dono. Como qualquer conta pode enviar a própria foto, qualquer
 * conta podia trocar as fotos do site. Aqui fica só o envio de imagem nova.
 */
const IMAGENS = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
const LIGACAO = ['ref', 'refId', 'field', 'path'];

// Por conta, por hora. Em memória: basta para conter quem tenta encher o banco.
const MAXIMO_POR_HORA = 30;
const UMA_HORA = 60 * 60 * 1000;
const envios = new Map<number, number[]>();

export const podeEnviar = (userId: number, quantos: number, agora = Date.now()): boolean => {
  const recentes = (envios.get(userId) ?? []).filter((quando) => agora - quando < UMA_HORA);
  if (recentes.length + quantos > MAXIMO_POR_HORA) return false;
  envios.set(userId, [...recentes, ...Array<number>(quantos).fill(agora)]);
  return true;
};

type ArquivoRecebido = { mimetype?: string; type?: string; size?: number };

export default (plugin: any) => {
  const fabrica = plugin.controllers['content-api'];

  plugin.controllers['content-api'] = (deps: { strapi: any }) => {
    const original = typeof fabrica === 'function' ? fabrica(deps) : fabrica;

    return {
      ...original,
      async upload(ctx: any) {
        const corpo = ctx.request.body ?? {};
        if (ctx.query.id !== undefined || LIGACAO.some((campo) => corpo[campo] !== undefined)) {
          throw new errors.ForbiddenError('Only new images can be uploaded');
        }

        const recebidos = ctx.request.files?.files;
        const arquivos: ArquivoRecebido[] = Array.isArray(recebidos) ? recebidos : recebidos ? [recebidos] : [];
        if (arquivos.some((arquivo) => !IMAGENS.includes(String(arquivo.mimetype ?? arquivo.type)))) {
          throw new errors.ValidationError('Only images can be uploaded');
        }

        const user = ctx.state.user;
        if (user && !(await isHost(deps.strapi, user)) && !podeEnviar(user.id, arquivos.length)) {
          return ctx.tooManyRequests('Too many uploads, try again later');
        }
        return original.upload(ctx);
      },
    };
  };

  return plugin;
};
