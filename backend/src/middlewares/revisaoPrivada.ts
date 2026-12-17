import type { Core } from '@strapi/strapi';
import { isHost } from '../utils/submission';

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

const REVISAO = 'pendingChanges';
const CONTROLE = ['reviewNote', 'reviewedAt', 'reviewedByUsername', 'submittedByUsername', 'accessGranted'];
// Relações que apontam para conteúdo auditado (integrante, projeto, publicação).
const AUDITADAS = new Set(['owner', 'team', 'advisor', 'advisees', 'members', 'projects', 'ownedProjects', 'publications']);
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

/**
 * Filtrar ou ordenar por um campo interno conta tanto quanto lê-lo: com
 * `filters[reviewNote][$contains]=a`, letra por letra, o parecer sai inteiro sem
 * nunca aparecer na resposta. Visitante não consulta esses campos.
 *
 * Roda antes da autenticação, então decide pelo cabeçalho — na mesma forma que o
 * Strapi aceita. Um token inventado não passa daqui para lugar nenhum: é 401.
 */
export const consultaInterna = (autorizacao: string, consulta: unknown): boolean => {
  if (/^bearer\s+\S+$/i.test(autorizacao.trim())) return false;
  const texto = JSON.stringify(consulta ?? {});
  return [REVISAO, ...CONTROLE].some((campo) => texto.includes(campo));
};

const config =
  (_config: unknown, { strapi }: { strapi: Core.Strapi }): Core.MiddlewareHandler =>
  async (ctx, next) => {
    if (ctx.path.startsWith('/api/') && consultaInterna(ctx.get('authorization'), ctx.query)) {
      ctx.status = 400;
      ctx.body = { data: null, error: { status: 400, name: 'ValidationError', message: 'Invalid query' } };
      return;
    }

    await next();

    const corpo = ctx.body as { data?: unknown } | undefined;
    if (!ctx.path.startsWith('/api/') || !corpo?.data) return;

    const user = ctx.state.user;
    const leitor: Leitor = !user ? 'visitante' : (await isHost(strapi, user)) ? 'auditor' : 'conta';
    limparResposta(corpo.data, leitor);
  };

export default config;
