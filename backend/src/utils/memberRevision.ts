/**
 * Revisão de um cadastro já publicado.
 *
 * Quando um integrante aprovado edita o próprio perfil, o que está no ar não
 * muda: as alterações ficam guardadas em `pendingChanges` até quem audita
 * decidir. Só os campos que realmente mudaram são guardados, para o auditor
 * ver exatamente o antes e o depois.
 */

export interface MemberRevision {
  status: 'pending' | 'rejected';
  // Só o que mudou em relação ao cadastro aprovado.
  fields: Record<string, unknown>;
  submittedAt: string;
  reviewNote?: string | null;
  reviewedAt?: string | null;
  reviewedByUsername?: string | null;
}

// Campos que nunca entram numa revisão: controle, decisão e dados privados.
const NON_REVISION_FIELDS = new Set([
  'submissionStatus',
  'reviewNote',
  'reviewedAt',
  'reviewedByUsername',
  'submittedBy',
  'submittedByUsername',
  'accessGranted',
  'trailProgress',
  'pendingChanges',
  'revisionDecision',
]);

const normalize = (value: unknown): unknown => {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value === 'object' && value !== null && 'id' in (value as Record<string, unknown>)) {
    return (value as { id: unknown }).id;
  }
  return value;
};

const same = (a: unknown, b: unknown) => JSON.stringify(normalize(a)) === JSON.stringify(normalize(b));

/** Fica só com o que difere do cadastro aprovado. */
export function diffMemberFields(previous: Record<string, unknown>, data: Record<string, unknown>): Record<string, unknown> {
  const fields: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (NON_REVISION_FIELDS.has(key)) continue;
    if (!same(previous[key], value)) fields[key] = value;
  }
  return fields;
}

export function createMemberRevision(fields: Record<string, unknown>, now = new Date()): MemberRevision {
  return { status: 'pending', fields, submittedAt: now.toISOString() };
}

export function readMemberRevision(value: unknown): MemberRevision | null {
  if (!value || typeof value !== 'object') return null;
  const revision = value as Partial<MemberRevision>;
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

/** Dados a gravar no cadastro quando a revisão é aprovada (mídia volta a ser id). */
export function applyMemberRevision(revision: MemberRevision): Record<string, unknown> {
  const data: Record<string, unknown> = { ...revision.fields };
  if (data.photo && typeof data.photo === 'object') data.photo = (data.photo as { id: unknown }).id;
  return data;
}
