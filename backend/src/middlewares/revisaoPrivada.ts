import type { Core } from '@strapi/strapi';

/**
 * Revisão pendente nunca sai dentro de uma relação.
 *
 * Os controllers limpam o `pendingChanges` do registro principal conforme quem
 * está perguntando (ver hideRevision em src/utils/revision.ts), mas a resposta
 * leva outros registros junto: um integrante populado dentro de um projeto, o
 * orientador dentro do orientando. Esses vinham crus, e com eles o texto que
 * alguém escreveu e ainda espera aprovação — bio reescrita, foto trocada.
 *
 * A regra aqui é simples e vale para todo mundo: a revisão só existe no
 * registro principal da resposta. Quem precisa dela (a própria pessoa e quem
 * audita) sempre a pede diretamente, nunca de relance dentro de outra coisa.
 */
const REVISAO = 'pendingChanges';

function limparAninhados(valor: unknown, profundidade: number): void {
  // Um array está no mesmo nível de quem o contém: quem aprofunda é a chave.
  if (Array.isArray(valor)) {
    for (const item of valor) limparAninhados(item, profundidade);
    return;
  }
  if (!valor || typeof valor !== 'object') return;

  const registro = valor as Record<string, unknown>;
  for (const [chave, dentro] of Object.entries(registro)) {
    if (chave === REVISAO) {
      if (profundidade > 0) delete registro[chave];
      continue;
    }
    limparAninhados(dentro, profundidade + 1);
  }
}

const config = (): Core.MiddlewareHandler => async (ctx, next) => {
  await next();

  const corpo = ctx.body as { data?: unknown } | undefined;
  if (!ctx.path.startsWith('/api/') || !corpo?.data) return;

  const registros = Array.isArray(corpo.data) ? corpo.data : [corpo.data];
  for (const registro of registros) limparAninhados(registro, 0);
};

export default config;
