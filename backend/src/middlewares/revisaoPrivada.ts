import type { Core } from '@strapi/strapi';
import { AUDITADAS, CONTROLE, isHost, REVISAO } from '../utils/submission';

/**
 * O que não pode sair de carona dentro de outro registro.
 *
 * Os controllers limitam o registro principal conforme quem está perguntando
 * (restrictReads em src/utils/submission.ts, hideRevision em
 * src/utils/revision.ts), mas a resposta leva outros registros junto: o projeto
 * dentro do integrante, a equipe dentro do projeto, o orientador dentro do
 * orientando. Esses vinham crus, e com eles:
 *
 *  - a revisão (`pendingChanges`): texto que alguém escreveu e ainda espera
 *    aprovação. Só existe no registro principal, para todo mundo;
 *  - o registro que ainda não foi aprovado. Para visitante ele não existe; para
 *    quem está logado sobra só a identificação, porque tirá-lo da lista faria a
 *    edição de um projeto salvar a equipe sem a pessoa;
 *  - os campos da auditoria (parecer, quem enviou, quem decidiu), que o site
 *    público não usa em lugar nenhum.
 */
export type Leitor = 'visitante' | 'conta' | 'auditor';
type Registro = Record<string, unknown>;

const IDENTIFICACAO = ['id', 'documentId', 'name', 'title', 'titleEn', 'submissionStatus'];

// Sem a situação na resposta (quem pediu escolheu os campos), conta como não
// aprovado: pedir menos campos não pode ser um jeito de ver mais.
const aprovado = (registro: Registro) => registro.submissionStatus === 'approved';

const identificar = (registro: Registro): Registro =>
  Object.fromEntries(IDENTIFICACAO.filter((campo) => campo in registro).map((campo) => [campo, registro[campo]]));

function limparRelacao(valor: unknown, leitor: Leitor): unknown {
  if (leitor === 'auditor' || !valor || typeof valor !== 'object') return valor;
  if (Array.isArray(valor)) {
    return leitor === 'visitante'
      ? valor.filter(aprovado)
      : valor.map((registro: Registro) => (aprovado(registro) ? registro : identificar(registro)));
  }
  if (aprovado(valor as Registro)) return valor;
  return leitor === 'visitante' ? null : identificar(valor as Registro);
}

export function limparResposta(valor: unknown, leitor: Leitor, profundidade = 0): void {
  // Um array está no mesmo nível de quem o contém: quem aprofunda é a chave.
  if (Array.isArray(valor)) {
    for (const item of valor) limparResposta(item, leitor, profundidade);
    return;
  }
  if (!valor || typeof valor !== 'object') return;

  const registro = valor as Registro;
  for (const chave of Object.keys(registro)) {
    if (chave === REVISAO) {
      if (profundidade > 0) delete registro[chave];
      continue;
    }
    if (CONTROLE.includes(chave) && (leitor === 'visitante' || (leitor === 'conta' && profundidade > 0))) {
      delete registro[chave];
      continue;
    }
    if (AUDITADAS.has(chave)) registro[chave] = limparRelacao(registro[chave], leitor);
    limparResposta(registro[chave], leitor, profundidade + 1);
  }
}

/*
 * O roteador do Strapi não diferencia maiúsculas: /API/members responde igual a
 * /api/members, então a comparação aqui também não pode diferenciar.
 */
export const ehDaApi = (caminho: string): boolean => caminho.toLowerCase().startsWith('/api/');

const config =
  (_config: unknown, { strapi }: { strapi: Core.Strapi }): Core.MiddlewareHandler =>
  async (ctx, next) => {
    await next();

    const corpo = ctx.body as { data?: unknown } | undefined;
    if (!ehDaApi(ctx.path) || !corpo?.data) return;

    const user = ctx.state.user;
    const leitor: Leitor = !user ? 'visitante' : (await isHost(strapi, user)) ? 'auditor' : 'conta';
    limparResposta(corpo.data, leitor);
  };

export default config;
