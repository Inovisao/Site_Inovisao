import { ARQUIVO_UID, tipoSeguro } from '../../../utils/fotosNoBanco';

/** Entrega uma foto guardada no banco (ver src/utils/fotosNoBanco.ts). */
export default {
  async ler(ctx) {
    const arquivo = await strapi.db.query(ARQUIVO_UID).findOne({ where: { chave: String(ctx.params.chave ?? '') } });
    if (!arquivo) return ctx.notFound();

    ctx.type = tipoSeguro(arquivo.mime);
    ctx.set('X-Content-Type-Options', 'nosniff');
    // Um SVG aberto direto na aba executaria script no endereço da API.
    ctx.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
    ctx.set('Cross-Origin-Resource-Policy', 'cross-origin');
    ctx.body = Buffer.from(arquivo.conteudo, 'base64');
  },
};
