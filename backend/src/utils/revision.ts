import type { Core } from '@strapi/strapi';
import { isCoordinator, isHost } from './submission';

/**
 * Revisão de um registro já publicado.
 *
 * Quando o autor edita algo que a auditoria já aprovou, o que está no ar não
 * muda: a alteração fica guardada em `pendingChanges` até alguém decidir. Só os
 * campos que realmente mudaram entram ali, para o auditor ver o antes e o
 * depois sem caçar diferença.
 *
 * O mecanismo nasceu para o cadastro de integrante (ver memberRevision.ts, que
 * hoje é um adaptador deste núcleo) e vale igual para projetos e publicações.
 */

export interface Revision {
  status: 'pending' | 'rejected';
  // Só o que mudou em relação ao que está publicado.
  fields: Record<string, unknown>;
  submittedAt: string;
  reviewNote?: string | null;
  reviewedAt?: string | null;
  reviewedByUsername?: string | null;
}

// Campos que nunca entram numa revisão: controle, decisão e dados privados.
export const NON_REVISION_FIELDS = new Set([
  'submissionStatus',
  'reviewNote',
  'reviewedAt',
  'reviewedByUsername',
  'submittedBy',
  'submittedByUsername',
  'accessGranted',
  // Progresso na trilha: é da pessoa, não do site. Guardá-lo numa revisão
  // pendente o colocaria dentro de pendingChanges, que quem audita lê — e o
  // conteúdo não precisa de aprovação nenhuma para valer.
  'trailProgress',
  'completedTrailItems',
  'completedTrailCourses',
  'completedTrailExercises',
  'trailStudy',
  'pendingChanges',
  'revisionDecision',
]);

/** Chaves em ordem fixa: o Postgres (jsonb) devolve o JSON com as chaves noutra ordem. */
const emOrdem = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(emOrdem);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value)
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([key, inner]) => [key, emOrdem(inner)]),
  );
};

const normalize = (value: unknown): unknown => {
  if (value === undefined || value === null || value === '') return null;
  if (Array.isArray(value) && value.length === 0) return null;
  if (typeof value === 'object' && 'id' in (value as Record<string, unknown>)) {
    return (value as { id: unknown }).id;
  }
  return emOrdem(value);
};

/** O portal envia relação como { set: [documentId, …] }; o banco devolve o registro ligado. */
const isRelationInput = (value: unknown): value is { set: unknown[] } =>
  !!value && typeof value === 'object' && Array.isArray((value as { set?: unknown }).set);

const relationIds = (value: unknown): string[] => {
  const list = isRelationInput(value) ? value.set : Array.isArray(value) ? value : value ? [value] : [];
  return list
    .map((item) => String(item && typeof item === 'object' ? (item as { documentId?: unknown }).documentId : item))
    .sort();
};

const same = (previous: unknown, next: unknown) =>
  isRelationInput(next)
    ? JSON.stringify(relationIds(previous)) === JSON.stringify(relationIds(next))
    : JSON.stringify(normalize(previous)) === JSON.stringify(normalize(next));

/** Fica só com o que difere do registro publicado. */
export function diffRevisionFields(
  previous: Record<string, unknown>,
  data: Record<string, unknown>,
): Record<string, unknown> {
  const fields: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (NON_REVISION_FIELDS.has(key)) continue;
    if (!same(previous[key], value)) fields[key] = value;
  }
  return fields;
}

export function createRevision(fields: Record<string, unknown>, now = new Date()): Revision {
  return { status: 'pending', fields, submittedAt: now.toISOString() };
}

export function readRevision(value: unknown): Revision | null {
  if (!value || typeof value !== 'object') return null;
  const revision = value as Partial<Revision>;
  if (!revision.fields || typeof revision.fields !== 'object') return null;
  return {
    status: revision.status === 'rejected' ? 'rejected' : 'pending',
    fields: revision.fields as Record<string, unknown>,
    submittedAt: typeof revision.submittedAt === 'string' ? revision.submittedAt : '',
    reviewNote: revision.reviewNote ?? null,
    reviewedAt: revision.reviewedAt ?? null,
    reviewedByUsername: revision.reviewedByUsername ?? null,
  };
}

/**
 * Dados a gravar quando a revisão é aprovada. Campos de mídia voltam a ser o
 * id que o Strapi espera (na revisão eles guardam id + url, para o auditor
 * conseguir ver a imagem proposta).
 */
export function applyRevision(revision: Revision, mediaFields: string[] = []): Record<string, unknown> {
  const data: Record<string, unknown> = Object.fromEntries(
    Object.entries(revision.fields).filter(([field]) => !NON_REVISION_FIELDS.has(field)),
  );
  for (const field of mediaFields) {
    if (data[field] && typeof data[field] === 'object') data[field] = (data[field] as { id: unknown }).id;
  }
  return data;
}

/*
 * A revisão pendente é dado de quem submeteu: só ele e quem audita a leem. O
 * site público e os demais integrantes recebem apenas o registro aprovado.
 */
export type RevisionVisibility = 'all' | 'own' | 'none';

type Entry = Record<string, unknown> & { submittedByUsername?: string | null };

export async function revisionVisibility(strapi: Core.Strapi, user: unknown): Promise<RevisionVisibility> {
  if (!user) return 'none';
  if ((await isHost(strapi, user as never)) || (await isCoordinator(strapi, user as never))) return 'all';
  return 'own';
}

export function hideRevision(
  entry: Entry | null,
  visibility: RevisionVisibility,
  username?: string | null,
): Entry | null {
  if (!entry || visibility === 'all') return entry;
  const own = visibility === 'own' && !!username && entry.submittedByUsername === username;
  return own ? entry : { ...entry, pendingChanges: null };
}

/** Esconde a revisão pendente na resposta de find/findOne. */
export async function hideRevisionInResponse(
  strapi: Core.Strapi,
  ctx: { state: { user?: { username?: string } | null } },
  response: { data?: unknown },
): Promise<void> {
  if (!response?.data) return;
  const visibility = await revisionVisibility(strapi, ctx.state.user);
  const username = ctx.state.user?.username;
  response.data = Array.isArray(response.data)
    ? response.data.map((entry) => hideRevision(entry as Entry, visibility, username))
    : hideRevision(response.data as Entry, visibility, username);
}

interface RevisionContext {
  params: { id?: string };
  state: { user?: { username?: string } | null };
  request: { body?: { data?: Record<string, unknown> } };
  badRequest: (message: string, details?: unknown) => unknown;
}

/**
 * Veredito de quem audita sobre uma revisão pendente: aprovar grava o que foi
 * pedido e limpa a revisão; recusar mantém o que está no ar e guarda o parecer
 * dentro da revisão, para o autor ler e corrigir.
 *
 * Devolve false quando a requisição já foi respondida com erro.
 */
export function decideRevision(
  ctx: RevisionContext,
  previous: Record<string, unknown> | null,
  decision: unknown,
  mediaFields: string[] = [],
): boolean {
  const data = ctx.request.body?.data ?? {};
  const revision = previous ? readRevision(previous.pendingChanges) : null;
  if (!revision) {
    ctx.badRequest('No pending revision');
    return false;
  }

  const reviewedAt = new Date().toISOString();
  const reviewedByUsername = ctx.state.user?.username ?? null;

  if (decision === 'approved') {
    Object.assign(data, applyRevision(revision, mediaFields), { pendingChanges: null, reviewedAt, reviewedByUsername });
    return true;
  }

  if (decision === 'rejected') {
    data.pendingChanges = {
      ...revision,
      status: 'rejected',
      reviewNote: data.reviewNote ?? revision.reviewNote ?? null,
      reviewedAt,
      reviewedByUsername,
    };
    delete data.reviewNote;
    return true;
  }

  ctx.badRequest('Unknown revision decision');
  return false;
}

/**
 * Autor editando um registro publicado: em vez de tirar do ar, guarda só o que
 * mudou. Sem diferença, nada é gravado — e, se havia um pedido na fila, ele sai:
 * a pessoa desfez a edição, e aprovar o texto abandonado o poria no ar. Campos de
 * mídia guardam id + url, para a auditoria conseguir exibir a imagem proposta.
 *
 * `previous` precisa vir com as relações editáveis populadas; sem elas, toda
 * relação enviada pareceria uma mudança.
 */
export async function stashAuthorRevision(
  strapi: Core.Strapi,
  ctx: RevisionContext,
  previous: Record<string, unknown>,
  mediaFields: string[] = [],
): Promise<void> {
  const data = ctx.request.body?.data ?? {};
  const fields = diffRevisionFields(previous, data);

  for (const field of mediaFields) {
    const value = fields[field];
    if (typeof value === 'number' || typeof value === 'string') {
      const file = await strapi.query('plugin::upload.file').findOne({ where: { id: value } });
      fields[field] = file ? { id: file.id, url: file.url } : null;
    }
  }

  // O formulário parte do pedido anterior e só reenvia a mídia se ela for trocada.
  const earlier = readRevision(previous.pendingChanges);
  for (const field of mediaFields) {
    if (earlier?.fields[field] !== undefined && !(field in data)) fields[field] = earlier.fields[field];
  }

  for (const key of Object.keys(data)) delete data[key];
  if (Object.keys(fields).length > 0) data.pendingChanges = createRevision(fields);
  else if (earlier) data.pendingChanges = null;
}
