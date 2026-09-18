import type { Core } from '@strapi/strapi';

/**
 * Submissão, auditoria e propriedade dos registros.
 *
 * Fluxo desenhado para um laboratório grande: qualquer pessoa cria a própria
 * conta (papel Candidate), preenche o próprio cadastro — nome, foto, bio,
 * projetos — e tudo nasce "pending". O Host (auditor) decide o que vai para o
 * site público e quem ganha acesso ao restante do painel. Nada disso depende de
 * boa vontade do cliente: as regras valem no servidor.
 *
 * Regras:
 *  - campos de auditoria são de escrita exclusiva do Host;
 *  - quem não é Host só edita/apaga o que ele mesmo submeteu;
 *  - quem não é Host tem no máximo um cadastro de integrante (o seu);
 *  - visitante só lê o que foi aprovado.
 */

export const HOST_ROLE_NAME = 'Host';
export const HOST_ROLE_TYPE = 'host';
export const CANDIDATE_ROLE_NAME = 'Candidate';
export const CANDIDATE_ROLE_TYPE = 'candidate';

<<<<<<< Updated upstream
// Campos que só o Host pode escrever. "submittedBy*" é preenchido pelo servidor.
const REVIEW_FIELDS = ['submissionStatus', 'reviewNote', 'reviewedAt', 'submittedBy', 'submittedByUsername'] as const;
=======
// Campos da decisão: quem audita escreve, e só esses.
// revisionDecision não é coluna: é o veredito sobre a edição de um cadastro já
// publicado (ver src/utils/memberRevision.ts), tratado no controller de integrante.
const DECISION_FIELDS = ['submissionStatus', 'reviewNote', 'reviewedAt', 'revisionDecision'];
// Preenchidos pelo servidor; ninguém escreve pela API.
const SERVER_FIELDS = ['submittedBy', 'submittedByUsername', 'accessGranted', 'reviewedByUsername'];
// Campos pessoais que não vão para o site: o autor escreve sem devolver o
// registro para a fila (o progresso na trilha de conhecimento, por exemplo).
const PRIVATE_FIELDS = ['trailProgress'];
>>>>>>> Stashed changes

export type SubmissionUid = 'api::member.member' | 'api::project.project';

interface AuthenticatedUser {
  id: number;
  username?: string;
  role?: { name?: string; type?: string } | null;
}

type RequestContext = {
  state: { user?: AuthenticatedUser | null };
  params?: { id?: string };
  request: { body?: { data?: Record<string, unknown> } };
  query: Record<string, unknown>;
  forbidden: (message?: string) => unknown;
};

export async function isHost(strapi: Core.Strapi, user?: AuthenticatedUser | null): Promise<boolean> {
  if (!user) return false;
  if (user.role?.type) return user.role.type === HOST_ROLE_TYPE;

  // O papel nem sempre vem populado no token; nesse caso busca uma vez.
  const stored = await strapi
    .query('plugin::users-permissions.user')
    .findOne({ where: { id: user.id }, populate: ['role'] });

  return stored?.role?.type === HOST_ROLE_TYPE;
}

/** Cadastro de integrante ligado a um usuário (o "meu perfil" do candidato). */
export async function findOwnMember(strapi: Core.Strapi, userId: number) {
  const [member] = await strapi.documents('api::member.member').findMany({
    filters: { submittedBy: { id: userId } } as never,
    limit: 1,
  });

  return member ?? null;
}

/**
 * Limpa o corpo da requisição antes de criar/atualizar: quem não é Host não
 * escreve campo de auditoria. Na criação, o registro entra sempre como pendente.
 */
export async function applySubmissionRules(
  strapi: Core.Strapi,
  ctx: RequestContext,
  operation: 'create' | 'update',
): Promise<void> {
  const data = ctx.request.body?.data;
  if (!data) return;

  const host = await isHost(strapi, ctx.state.user);

  if (!host) {
    for (const field of REVIEW_FIELDS) delete data[field];
  } else if (operation === 'update' && data.submissionStatus) {
    // Carimba a data sempre que o Host decide, sem depender do formulário.
    data.reviewedAt = new Date().toISOString();
  }

  if (operation === 'create' && !host) {
    data.submissionStatus = 'pending';
  }
}

/**
 * Edição e exclusão: quem não é Host só mexe no que submeteu. Devolve false
 * quando a requisição já foi respondida com 403.
 */
export async function ensureOwnership(
  strapi: Core.Strapi,
  ctx: RequestContext,
  uid: SubmissionUid,
): Promise<boolean> {
  const user = ctx.state.user;
  if (await isHost(strapi, user)) return true;

  const documentId = ctx.params?.id;
  if (!documentId || !user) {
    ctx.forbidden('Not allowed');
    return false;
  }

  const document = await strapi.documents(uid).findOne({ documentId, populate: ['submittedBy'] as never });
  const owner = (document as { submittedBy?: { id?: number } } | null)?.submittedBy;

  if (!document || owner?.id !== user.id) {
    ctx.forbidden('You can only change your own submissions');
    return false;
  }

  return true;
}

/** Quem não é Host mantém um único cadastro de integrante: o próprio. */
export async function ensureSingleProfile(strapi: Core.Strapi, ctx: RequestContext): Promise<boolean> {
  const user = ctx.state.user;
  if (!user || (await isHost(strapi, user))) return true;

  const existing = await findOwnMember(strapi, user.id);
  if (existing) {
    ctx.forbidden('You already have a member profile');
    return false;
  }

  return true;
}

/**
 * Leitura pública: quem não está autenticado só enxerga o que foi aprovado.
 * Integrantes logados veem tudo, para acompanhar as próprias submissões.
 */
export function restrictPublicReads(ctx: RequestContext): void {
  if (ctx.state.user) return;

  const query = ctx.query as { filters?: Record<string, unknown> };
  query.filters = { ...(query.filters ?? {}), submissionStatus: { $eq: 'approved' } };
}

/** Registra quem submeteu, logo após a criação. */
export async function stampSubmitter(
  strapi: Core.Strapi,
  uid: SubmissionUid,
  documentId: string | undefined,
  user?: AuthenticatedUser | null,
): Promise<void> {
  if (!documentId || !user) return;

  await strapi.documents(uid).update({
    documentId,
    data: { submittedBy: user.id, submittedByUsername: user.username } as never,
  });
}
