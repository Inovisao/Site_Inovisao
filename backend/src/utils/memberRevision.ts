/**
 * Revisão do cadastro de integrante.
 *
 * O mecanismo é o mesmo de projetos e publicações e vive em revision.ts; aqui
 * ficam só os nomes usados pelo controller e pelos testes do perfil, mais o
 * detalhe próprio do integrante: o campo de mídia é a foto.
 */

import {
  applyRevision,
  createRevision,
  diffRevisionFields,
  readRevision,
  type Revision,
} from './revision';

export type MemberRevision = Revision;

// Campo de mídia do cadastro de integrante.
const MEMBER_MEDIA_FIELDS = ['photo'];

/** Fica só com o que difere do cadastro aprovado. */
export const diffMemberFields = diffRevisionFields;

export const createMemberRevision = createRevision;

export const readMemberRevision = readRevision;

/** Dados a gravar no cadastro quando a revisão é aprovada (mídia volta a ser id). */
export function applyMemberRevision(revision: MemberRevision): Record<string, unknown> {
  return applyRevision(revision, MEMBER_MEDIA_FIELDS);
}
