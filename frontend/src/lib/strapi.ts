import type {
  FormerPeopleMember,
  LabEvent,
  Member,
  MemberLink,
  MemberPublicationRef,
  MemberProjectRef,
  PeopleCategory,
  PeopleMember,
  ProjectCategory,
  ProjectItem,
  ProjectTeamMember,
  Publication,
  PublicationKind,
  SubmissionStatus,
  TrailStage,
  TrailStep,
  TrailStepKind,
} from '../types/content';
import type { Locale } from '../i18n/config';

/**
 * Cliente do Strapi. Todo o conteúdo do site (integrantes, projetos e agenda)
 * vem daqui: é exatamente o que os integrantes cadastram no painel. Nenhuma
 * lista fica escrita no código.
 *
 * A URL do backend vem de PUBLIC_STRAPI_URL (arquivo .env do frontend). O
 * prefixo PUBLIC_ é o que faz a variável chegar ao navegador no Astro.
 */
export const STRAPI_URL = (import.meta.env.PUBLIC_STRAPI_URL ?? 'http://localhost:1337').replace(/\/$/, '');

/*
 * Teto para cada chamada ao servidor.
 *
 * Sem ele, uma requisição que nunca responde — servidor acordando, rede caída
 * no meio — deixa a tela em "carregando" para sempre: sem erro, sem "tentar de
 * novo", sem nada que a pessoa possa fazer. Vale para cada tentativa; as
 * leituras públicas insistem por mais tempo (ver ESPERA_PELO_SERVIDOR_MS).
 */
export const TEMPO_LIMITE_MS = 30_000;

/*
 * Quanto uma leitura pública insiste antes de mostrar o erro. No plano gratuito
 * do Render o servidor dorme e leva até dois minutos e meio para acordar
 * (medido: 142 s em 18/12/2026). Com uma tentativa só, de 30 s, a primeira
 * visita depois do repouso via "não foi possível carregar" com o servidor quase
 * de pé. Só repete o que não chegou a ter resposta: o tempo esgotado (servidor
 * acordando segura a conexão) insiste até este teto; a falha de rede imediata
 * (sem internet, servidor recusando) tenta só mais duas vezes, para o aviso de
 * erro não demorar quando o problema não vai passar sozinho.
 */
export const ESPERA_PELO_SERVIDOR_MS = 150_000;
const NOVAS_TENTATIVAS_DE_REDE = 2;

const tempoEsgotado = (erro: unknown): boolean => erro instanceof DOMException && erro.name === 'TimeoutError';

export class StrapiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'StrapiError';
  }
}

/**
 * O servidor não chegou a julgar o pedido: rede caída, tempo esgotado, erro
 * interno ou tentativas demais. Quem mostra a mensagem precisa saber a
 * diferença — "senha inválida" para quem está sem internet manda a pessoa
 * procurar o problema no lugar errado.
 */
export const servidorIndisponivel = (erro: unknown): boolean =>
  !(erro instanceof StrapiError) || erro.status >= 500 || erro.status === 429;

interface StrapiListResponse<T> {
  data: T[];
  meta?: { pagination?: { pageCount?: number } };
}

/*
 * Lê a lista inteira, página por página.
 *
 * O servidor devolve no máximo 100 registros por vez (maxLimit em
 * backend/config/api.ts), mesmo que se peça mais, e não avisa que cortou. A
 * ordenação de quem chama precisa ser total — daí o desempate por id —, senão
 * um registro pode trocar de página entre uma leitura e outra.
 */
export async function lerTodasAsPaginas<T>(
  buscar: (paginacao: string) => Promise<StrapiListResponse<T>>,
): Promise<T[]> {
  const pagina = (numero: number) => buscar(`pagination[pageSize]=100&pagination[page]=${numero}`);
  const primeira = await pagina(1);
  const restantes = Math.max(0, (primeira.meta?.pagination?.pageCount ?? 1) - 1);
  const demais = await Promise.all(Array.from({ length: restantes }, (_, i) => pagina(i + 2)));
  return [primeira, ...demais].flatMap((resposta) => resposta.data);
}

interface StrapiSingleResponse<T> {
  data: T;
}

export interface StrapiMediaEntity {
  url?: string;
  // Versões menores que o Strapi gera no envio (só quando o original é maior).
  formats?: { medium?: { url?: string } } | null;
}

/**
 * Revisão de um registro já publicado: o que está no ar continua como está e a
 * alteração espera a auditoria. Vale para integrante, projeto e publicação
 * (ver backend/src/utils/revision.ts).
 */
export interface Revision<T> {
  status: 'pending' | 'rejected';
  // Só os campos que mudaram em relação ao que está publicado.
  fields: Partial<T>;
  submittedAt: string;
  reviewNote?: string | null;
  reviewedAt?: string | null;
  reviewedByUsername?: string | null;
}

export type MemberRevision = Revision<StrapiMemberEntity & { photo?: StrapiMediaEntity | null }>;

interface StrapiMemberEntity {
  documentId: string;
  name: string;
  sex?: 'male' | 'female' | 'undisclosed' | null;
  researcherStage?: 'undergraduate' | 'masters' | 'doctorate' | 'postdoc' | null;
  birthDateHidden?: boolean;
  bioOptOut?: boolean;
  role?: string | null;
  roleEn?: string | null;
  category?: PeopleCategory | null;
  researchArea?: string | null;
  researchAreaEn?: string | null;
  bio?: string | null;
  bioEn?: string | null;
  photo?: StrapiMediaEntity | null;
  photoPosition?: string | null;
  status?: 'current' | 'former' | null;
  academicBackground?: string | null;
  academicBackgroundEn?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  birthDate?: string | null;
  links?: unknown;
  displayOrder?: number | null;
  submissionStatus?: SubmissionStatus | null;
  reviewNote?: string | null;
  reviewedAt?: string | null;
  submittedByUsername?: string | null;
  // Orientador declarado no cadastro: define a equipe de um coordenador.
  advisor?: { documentId?: string; name?: string } | null;
  // Etapas da trilha concluídas (documentIds), marcadas pela própria pessoa.
  /*
   * O progresso em si é privado no cadastro e não vem nesta resposta (quem
   * entrou lê o seu em /api/session/me). Para a auditoria, o servidor junta só
   * a contagem — ver attachTrailSummary em backend/src/utils/memberValidation.ts.
   */
  trailSummary?: { steps: number; items: number; courses: number; exercises: number };
  reviewedByUsername?: string | null;
  // Edição de um cadastro já publicado, à espera de decisão (ver backend/src/utils/memberRevision.ts).
  pendingChanges?: MemberRevision | null;
  projects?: StrapiProjectEntity[] | null;
  ownedProjects?: StrapiProjectEntity[] | null;
  publications?: StrapiPublicationEntity[] | null;
  updatedAt?: string;
  createdAt?: string;
}

interface StrapiProjectEntity {
  documentId: string;
  title: string;
  titleEn?: string | null;
  category?: ProjectCategory | null;
  summary?: string | null;
  summaryEn?: string | null;
  description?: string | null;
  descriptionEn?: string | null;
  highlights?: unknown;
  highlightsEn?: unknown;
  cover?: StrapiMediaEntity | null;
  coverPosition?: string | null;
  featured?: boolean | null;
  progress?: number | null;
  nextMilestone?: string | null;
  nextMilestoneEn?: string | null;
  displayOrder?: number | null;
  submissionStatus?: SubmissionStatus | null;
  reviewNote?: string | null;
  reviewedAt?: string | null;
  submittedByUsername?: string | null;
  // Revisão pendente (só o autor e quem audita recebem).
  pendingChanges?: Revision<StrapiProjectEntity> | null;
  reviewedByUsername?: string | null;
  owner?: StrapiMemberEntity | null;
  team?: StrapiMemberEntity[] | null;
  updatedAt?: string;
  createdAt?: string;
}

interface StrapiPublicationEntity {
  documentId: string;
  title: string;
  titleEn?: string | null;
  kind?: PublicationKind | null;
  authors?: string | null;
  venue?: string | null;
  year?: number | null;
  url?: string | null;
  doi?: string | null;
  abstract?: string | null;
  abstractEn?: string | null;
  members?: StrapiMemberEntity[] | null;
  displayOrder?: number | null;
  submissionStatus?: SubmissionStatus | null;
  reviewNote?: string | null;
  reviewedAt?: string | null;
  // Revisão pendente (só o autor e quem audita recebem).
  pendingChanges?: Revision<StrapiPublicationEntity> | null;
  reviewedByUsername?: string | null;
  submittedByUsername?: string | null;
  updatedAt?: string;
  createdAt?: string;
}

interface StrapiTrailStepEntity {
  documentId: string;
  title: string;
  titleEn?: string | null;
  description?: string | null;
  descriptionEn?: string | null;
  url?: string | null;
  kind?: TrailStepKind | null;
  stage?: TrailStage | null;
  displayOrder?: number | null;
  updatedAt?: string;
  createdAt?: string;
}

interface StrapiEventEntity {
  documentId: string;
  title: string;
  titleEn?: string | null;
  startsAt: string;
  place?: string | null;
  placeEn?: string | null;
  submittedByUsername?: string | null;
  updatedAt?: string;
  createdAt?: string;
}

// Campos traduzidos: o português é a base e o inglês só substitui quando preenchido.
const pick = (locale: Locale, base?: string | null, english?: string | null): string =>
  ((locale === 'en' ? english || base : base) ?? '').trim();

/*
 * A versão de 750 px, quando existe: o maior cartão do site tem 335 px, o que
 * já cobre telas de alta densidade. O original pode ter 5 MB, e uma página de
 * integrantes baixava um desses por pessoa.
 */
export const mediaUrl = (media?: StrapiMediaEntity | null): string => {
  const url = media?.formats?.medium?.url ?? media?.url;
  if (!url) return '';
  return url.startsWith('http') ? url : `${STRAPI_URL}${url}`;
};

const asStringArray = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];

const asLinks = (value: unknown): MemberLink[] =>
  Array.isArray(value)
    ? value.flatMap((item) => {
        if (typeof item !== 'object' || item === null) return [];
        const link = item as Partial<MemberLink>;
        if (!link.label) return [];
        return [{ kind: link.kind ?? 'other', label: link.label, href: link.href }];
      })
    : [];

/*
 * Cache curto das leituras públicas (por URL). A troca de idioma reaproveita a
 * mesma resposta — só o mapeamento pt/en muda — e a navegação entre páginas
 * não volta à rede a cada vez. Expira em 2 minutos; cadastros novos aparecem
 * na próxima carga ou ao passar esse tempo.
 */
const READ_CACHE_TTL_MS = 2 * 60 * 1000;
const readCache = new Map<string, { at: number; promise: Promise<unknown> }>();

/** Descarta o cache (o painel chama depois de salvar algo). */
export function invalidateStrapiCache(): void {
  readCache.clear();
}

export async function strapiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const cacheable = !init || !init.method || init.method === 'GET';
  const cached = cacheable ? readCache.get(path) : undefined;
  if (cached && Date.now() - cached.at < READ_CACHE_TTL_MS) return cached.promise as Promise<T>;

  const request = (async () => {
    const inicio = Date.now();
    let falhasDeRede = 0;
    let response: Response;
    for (;;) {
      try {
        response = await fetch(`${STRAPI_URL}${path}`, {
          signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
          ...init,
          headers: { Accept: 'application/json', ...(init?.headers ?? {}) },
        });
        break;
      } catch (erro) {
        // Quem passou o próprio signal decide quando parar; escrita não se repete.
        if (!cacheable || init?.signal) throw erro;
        if (tempoEsgotado(erro)) {
          if (Date.now() - inicio + TEMPO_LIMITE_MS > ESPERA_PELO_SERVIDOR_MS) throw erro;
        } else if (!(erro instanceof TypeError) || ++falhasDeRede > NOVAS_TENTATIVAS_DE_REDE) {
          throw erro;
        }
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }
    }

    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      throw new StrapiError(body?.error?.message ?? `Strapi respondeu ${response.status}`, response.status);
    }

    return (await response.json()) as T;
  })();

  if (cacheable) {
    readCache.set(path, { at: Date.now(), promise: request });
    // Falha não fica em cache: a próxima tentativa volta à rede.
    request.catch(() => readCache.delete(path));
  }

  return request;
}

const memberProjectRefs = (entity: StrapiMemberEntity, locale: Locale): MemberProjectRef[] => {
  const owned = (entity.ownedProjects ?? []).map((project) => ({
    projectId: project.documentId,
    title: pick(locale, project.title, project.titleEn),
    relation: 'owner' as const,
  }));
  const participating = (entity.projects ?? [])
    .filter((project) => !owned.some((item) => item.projectId === project.documentId))
    .map((project) => ({
      projectId: project.documentId,
      title: pick(locale, project.title, project.titleEn),
      relation: 'participant' as const,
    }));

  return [...owned, ...participating];
};

/*
 * Publicações do integrante. A relação vem com tudo o que foi vinculado,
 * inclusive o que ainda não passou pela auditoria — por isso o filtro: no site
 * público só aparece o que está aprovado.
 */
const memberPublicationRefs = (entity: StrapiMemberEntity, locale: Locale): MemberPublicationRef[] =>
  (entity.publications ?? [])
    .filter((publication) => (publication.submissionStatus ?? 'pending') === 'approved')
    .map((publication) => ({
      publicationId: publication.documentId,
      title: pick(locale, publication.title, publication.titleEn),
      year: publication.year ?? null,
    }))
    .sort((a, b) => (b.year ?? 0) - (a.year ?? 0));

export const mapMember = (entity: StrapiMemberEntity, locale: Locale): Member => {
  const shared = {
    id: entity.documentId,
    submissionStatus: entity.submissionStatus ?? 'pending',
    name: entity.researcherStage === 'postdoc' && entity.category === 'researchers'
      ? `${entity.sex === 'female' && locale !== 'en' ? 'Dra.' : 'Dr.'} ${entity.name.replace(/^(?:Dr\.?|Dra\.?)\s+/i, '')}`
      : entity.name,
    image: mediaUrl(entity.photo),
    imagePosition: entity.photoPosition ?? undefined,
    bio: entity.bioOptOut ? '' : pick(locale, entity.bio, entity.bioEn),
    birthDate: entity.birthDateHidden ? null : entity.birthDate ?? null,
    links: asLinks(entity.links),
    projects: memberProjectRefs(entity, locale),
    publications: memberPublicationRefs(entity, locale),
  };

  if (entity.status === 'former') {
    const former: FormerPeopleMember = {
      ...shared,
      status: 'former',
      academicBackground: pick(locale, entity.academicBackground, entity.academicBackgroundEn),
      startDate: entity.startDate ?? '',
      endDate: entity.endDate ?? '',
    };
    return former;
  }

  const current: PeopleMember = {
    ...shared,
    status: 'current',
    role: pick(locale, entity.role, entity.roleEn),
    category: entity.category ?? 'researchers',
    researchArea: pick(locale, entity.researchArea, entity.researchAreaEn),
  };
  return current;
};

const mapTeamMember = (entity: StrapiMemberEntity): ProjectTeamMember => ({
  id: entity.documentId,
  name: entity.name,
});

// O formulário grava uma lista vazia quando não há tradução: vale a portuguesa,
// como em qualquer outro campo.
const destaques = (entity: StrapiProjectEntity, locale: Locale): string[] => {
  const traduzidos = locale === 'en' ? asStringArray(entity.highlightsEn) : [];
  return traduzidos.length > 0 ? traduzidos : asStringArray(entity.highlights);
};

export const mapProject = (entity: StrapiProjectEntity, locale: Locale): ProjectItem => ({
  id: entity.documentId,
  submissionStatus: entity.submissionStatus ?? 'pending',
  title: pick(locale, entity.title, entity.titleEn),
  category: entity.category ?? 'computerVision',
  summary: pick(locale, entity.summary, entity.summaryEn),
  description: pick(locale, entity.description, entity.descriptionEn),
  highlights: destaques(entity, locale),
  image: mediaUrl(entity.cover),
  imagePosition: entity.coverPosition ?? undefined,
  featured: entity.featured ?? false,
  progress: Math.min(100, Math.max(0, entity.progress ?? 0)),
  nextMilestone: pick(locale, entity.nextMilestone, entity.nextMilestoneEn),
  owner: entity.owner ? mapTeamMember(entity.owner) : null,
  team: (entity.team ?? []).map(mapTeamMember),
});

export const mapPublication = (entity: StrapiPublicationEntity, locale: Locale): Publication => ({
  id: entity.documentId,
  submissionStatus: entity.submissionStatus ?? 'pending',
  title: pick(locale, entity.title, entity.titleEn),
  kind: entity.kind ?? 'other',
  authors: entity.authors ?? '',
  venue: entity.venue ?? '',
  year: entity.year ?? null,
  url: entity.url ?? '',
  doi: entity.doi ?? '',
  abstract: pick(locale, entity.abstract, entity.abstractEn),
  members: (entity.members ?? []).map(mapTeamMember),
});

export const mapTrailStep = (entity: StrapiTrailStepEntity, locale: Locale): TrailStep => ({
  id: entity.documentId,
  title: pick(locale, entity.title, entity.titleEn),
  description: pick(locale, entity.description, entity.descriptionEn),
  url: entity.url ?? '',
  kind: entity.kind ?? 'other',
  stage: entity.stage ?? 'onboarding',
  displayOrder: entity.displayOrder ?? 0,
});

export const mapEvent = (entity: StrapiEventEntity, locale: Locale): LabEvent => ({
  id: entity.documentId,
  title: pick(locale, entity.title, entity.titleEn),
  startsAt: entity.startsAt,
  place: pick(locale, entity.place, entity.placeEn),
});

// Só o que passou pela auditoria aparece no site. O backend já impede que um
// visitante veja pendências (ver backend/src/utils/submission.ts); o filtro aqui
// deixa a regra explícita e vale também para quem está logado navegando no site.
const APPROVED_ONLY = 'filters[submissionStatus][$eq]=approved';

// "populate" explícito: as relações e mídias não vêm por padrão na REST API do Strapi 5.
/*
 * Só os campos que a página usa. Com a relação inteira, cada integrante vinha
 * com a descrição completa de todos os projetos dele, e cada projeto com a
 * biografia da equipe toda.
 *
 * submissionStatus entra sempre: sem ele o servidor trata o registro como não
 * aprovado e o retira da resposta (backend/src/middlewares/revisaoPrivada.ts).
 */
const campos = (relacao: string, ...nomes: string[]) =>
  nomes.map((nome, i) => `populate[${relacao}][fields][${i}]=${nome}`).join('&');

const MEMBER_POPULATE = [
  campos('photo', 'url', 'formats'),
  campos('projects', 'title', 'titleEn', 'submissionStatus'),
  campos('ownedProjects', 'title', 'titleEn', 'submissionStatus'),
  campos('publications', 'title', 'titleEn', 'year', 'submissionStatus'),
].join('&');
const PROJECT_POPULATE = [
  campos('cover', 'url', 'formats'),
  campos('owner', 'name', 'submissionStatus'),
  campos('team', 'name', 'submissionStatus'),
].join('&');
const PUBLICATION_POPULATE = campos('members', 'name', 'submissionStatus');

export async function fetchMembers(locale: Locale): Promise<Member[]> {
  const entidades = await lerTodasAsPaginas((paginacao) =>
    strapiFetch<StrapiListResponse<StrapiMemberEntity>>(
      `/api/members?${APPROVED_ONLY}&${MEMBER_POPULATE}&sort[0]=displayOrder:asc&sort[1]=name:asc&sort[2]=id:asc&${paginacao}`,
    ),
  );
  return entidades.map((entity) => mapMember(entity, locale));
}

export async function fetchProjects(locale: Locale): Promise<ProjectItem[]> {
  const entidades = await lerTodasAsPaginas((paginacao) =>
    strapiFetch<StrapiListResponse<StrapiProjectEntity>>(
      `/api/projects?${APPROVED_ONLY}&${PROJECT_POPULATE}&sort[0]=displayOrder:asc&sort[1]=title:asc&sort[2]=id:asc&${paginacao}`,
    ),
  );
  return entidades.map((entity) => mapProject(entity, locale));
}

export async function fetchPublications(locale: Locale): Promise<Publication[]> {
  const entidades = await lerTodasAsPaginas((paginacao) =>
    strapiFetch<StrapiListResponse<StrapiPublicationEntity>>(
      `/api/publications?${APPROVED_ONLY}&${PUBLICATION_POPULATE}&sort[0]=year:desc&sort[1]=displayOrder:asc&sort[2]=id:asc&${paginacao}`,
    ),
  );
  return entidades.map((entity) => mapPublication(entity, locale));
}

export type {
  StrapiEventEntity,
  StrapiListResponse,
  StrapiMemberEntity,
  StrapiProjectEntity,
  StrapiPublicationEntity,
  StrapiSingleResponse,
  StrapiTrailStepEntity,
};
