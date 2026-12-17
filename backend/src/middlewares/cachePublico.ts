import type { Core } from '@strapi/strapi';

/**
 * Cache das respostas públicas.
 *
 * O site é estático, mas os dados chegam por chamadas do navegador à API: cada
 * visitante abria a página de Integrantes e fazia o Strapi consultar o banco de
 * novo. Como o conteúdo público muda raramente — alguém precisa cadastrar e
 * alguém precisa aprovar —, segundos de cache já tiram quase todo esse peso e a
 * borda da hospedagem passa a responder pela gente.
 *
 * Só vale para leitura anônima: qualquer requisição com Authorization carrega
 * conteúdo que depende de quem está logado (o próprio cadastro pendente, a fila
 * de auditoria) e precisa continuar sem cache. O Vary deixa isso explícito para
 * qualquer cache no caminho.
 */
const SEGUNDOS = Number(process.env.INOVISAO_CACHE_PUBLICO_SEGUNDOS ?? 60);

const config = (): Core.MiddlewareHandler => async (ctx, next) => {
  await next();

  const leituraAnonima =
    ctx.method === 'GET' && !ctx.request.header.authorization && ctx.path.toLowerCase().startsWith('/api/') && ctx.status === 200;

  // ctx.vary acrescenta; ctx.set substituiria o Vary que o CORS já colocou
  // (Origin), e uma resposta guardada para uma origem seria servida a outra.
  ctx.vary('Authorization');
  ctx.vary('Origin');

  if (!leituraAnonima) {
    ctx.set('Cache-Control', 'private, no-store');
    return;
  }
  // Foto guardada no banco: o nome muda a cada envio, o conteúdo nunca.
  if (ctx.path.toLowerCase().startsWith('/api/arquivos/')) {
    ctx.set('Cache-Control', 'public, max-age=31536000, immutable');
    return;
  }
  if (SEGUNDOS <= 0) return;

  // stale-while-revalidate: enquanto a borda busca a versão nova, quem chega
  // recebe a antiga em vez de esperar o banco.
  ctx.set('Cache-Control', `public, max-age=${SEGUNDOS}, stale-while-revalidate=${SEGUNDOS * 5}`);
};

export default config;
