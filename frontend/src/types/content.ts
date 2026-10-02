// Tipos que o site consome. São o resultado do mapeamento das entidades do
// Strapi (ver src/lib/strapi.ts) — nenhum conteúdo é escrito aqui: tudo vem do
// que os integrantes cadastram no painel.

// Situação da submissão: só "approved" aparece no site público.
export type SubmissionStatus = 'pending' | 'approved' | 'rejected';

export type PeopleCategory = 'coordinator' | 'researchers' | 'volunteers' | 'collaborators';

export type ProjectCategory = 'computerVision' | 'pibicArticles' | 'appliedResearch' | 'extension';

export type MemberLinkKind = 'github' | 'linkedin' | 'instagram' | 'lattes' | 'orcid' | 'youtube' | 'website' | 'other';

export interface MemberLink {
  kind: MemberLinkKind;
  label: string;
  href?: string;
}

// Publicação do integrante, já resolvida para exibição no painel de detalhes.
export interface MemberPublicationRef {
  publicationId: string;
  title: string;
  year: number | null;
}

// Projeto em que o integrante aparece, já resolvido para exibição no painel de detalhes.
export interface MemberProjectRef {
  projectId: string;
  title: string;
  relation: 'owner' | 'participant';
}

interface MemberBase {
  submissionStatus: SubmissionStatus;
  // documentId do Strapi: o identificador estável de cada pessoa.
  id: string;
  name: string;
  image: string;
  imagePosition?: string;
  bio: string;
  birthDate: string | null;
  links: MemberLink[];
  projects: MemberProjectRef[];
  publications: MemberPublicationRef[];
}

export interface PeopleMember extends MemberBase {
  status: 'current';
  role: string;
  category: PeopleCategory;
  researchArea: string;
}

export interface FormerPeopleMember extends MemberBase {
  status: 'former';
  academicBackground: string;
  startDate: string;
  endDate: string;
}

export type Member = PeopleMember | FormerPeopleMember;

export interface ProjectTeamMember {
  // documentId do integrante, para ligar o projeto à pessoa cadastrada.
  id: string;
  name: string;
}

export interface ProjectItem {
  // documentId do Strapi: o identificador estável de cada projeto.
  id: string;
  submissionStatus: SubmissionStatus;
  title: string;
  category: ProjectCategory;
  summary: string;
  description: string;
  highlights: string[];
  image: string;
  imagePosition?: string;
  featured: boolean;
  progress: number;
  nextMilestone: string;
  owner: ProjectTeamMember | null;
  team: ProjectTeamMember[];
}

export interface LabEvent {
  // documentId do Strapi.
  id: string;
  title: string;
  // ISO 8601, como devolvido pelo Strapi.
  startsAt: string;
  place: string;
}

export type PublicationKind = 'journal' | 'conference' | 'thesis' | 'chapter' | 'other';

export interface Publication {
  // documentId do Strapi.
  id: string;
  submissionStatus: SubmissionStatus;
  title: string;
  kind: PublicationKind;
  authors: string;
  venue: string;
  year: number | null;
  url: string;
  doi: string;
  abstract: string;
  // Integrantes cadastrados ligados à publicação.
  members: ProjectTeamMember[];
}

export type TrailStepKind = 'video' | 'reading' | 'course' | 'practice' | 'other';
export type TrailStage = 'onboarding' | 'fundamentals' | 'research' | 'advanced';

// Etapa da trilha de conhecimento do laboratório (interna ao portal).
export interface TrailStep {
  id: string;
  title: string;
  description: string;
  url: string;
  kind: TrailStepKind;
  stage: TrailStage;
  displayOrder: number;
}
