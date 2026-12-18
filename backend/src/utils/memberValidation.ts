export const BIO_MAX_LENGTH = 700;

/** Valida conteúdo de perfil; decisões de auditoria e progresso da trilha não passam por aqui. */
export function validateMemberProfile(
  data: Record<string, unknown>,
  today = new Date().toLocaleDateString('en-CA'),
): string[] {
  const errors: string[] = [];
  const text = (key: string) => (typeof data[key] === 'string' ? (data[key] as string).trim() : '');
  if (!text('name')) errors.push('name');
  if (!['male', 'female', 'undisclosed'].includes(text('sex'))) errors.push('sex');
  if (!['current', 'former'].includes(text('status'))) errors.push('status');
  if (data.status === 'current') {
    if (!['volunteers', 'researchers', 'collaborators', 'coordinator'].includes(text('category')))
      errors.push('category');
    if (
      data.category === 'researchers' &&
      !['undergraduate', 'masters', 'doctorate', 'postdoc'].includes(text('researcherStage'))
    )
      errors.push('researcherStage');
    if (!text('researchArea') || text('researchArea').length > 70) errors.push('researchArea');
    if (text('researchAreaEn').length > 70) errors.push('researchAreaEn');
  }
  const validDate = (value: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !value.startsWith('0000') &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value;
  if (data.status === 'former') {
    if (!validDate(text('startDate'))) errors.push('startDate');
    if (!validDate(text('endDate')) || text('endDate') < text('startDate')) errors.push('endDate');
  }
  if (!data.birthDateHidden && text('birthDate') && (!validDate(text('birthDate')) || text('birthDate') > today))
    errors.push('birthDate');
  if (!data.bioOptOut) for (const key of ['bio', 'bioEn']) if (text(key).length > BIO_MAX_LENGTH) errors.push(key);
  if (data.links != null) {
    if (!Array.isArray(data.links) || data.links.length > 6) errors.push('links');
    else if (
      data.links.some((link) => {
        try {
          if (typeof link?.href !== 'string' || /\s/.test(link.href)) return true;
          const url = new URL(link.href);
          return (
            !['http:', 'https:'].includes(url.protocol) ||
            !url.hostname.includes('.') ||
            !!url.username ||
            !!url.password
          );
        } catch {
          return true;
        }
      })
    )
      errors.push('links');
  }
  return errors;
}

export const MEMBER_PROFILE_FIELDS = [
  'name',
  'sex',
  'status',
  'category',
  'researcherStage',
  'researchArea',
  'researchAreaEn',
  'bio',
  'bioEn',
  'birthDate',
  'birthDateHidden',
  'bioOptOut',
  'startDate',
  'endDate',
  'links',
];

/*
 * Quanto cada pessoa já andou na trilha, para quem audita.
 *
 * Os campos do progresso são privados no cadastro, então o Strapi os tira de
 * toda resposta — é o que fecha o vazamento também nas relações populadas e
 * nos filtros. Mas a auditoria mostra "x etapas concluídas" ao olhar uma
 * pessoa, e isso continua valendo: em vez dos ids, sai só a contagem, que é o
 * que a tela usa.
 */
export const TRAIL_PROGRESS_FIELDS = [
  'trailProgress',
  'completedTrailItems',
  'completedTrailCourses',
  'completedTrailExercises',
  'trailStudy',
] as const;

export interface TrailSummary {
  steps: number;
  items: number;
  courses: number;
  exercises: number;
  // Áreas de estudo com relatório final entregue.
  studies: number;
}

const contar = (valor: unknown): number => (Array.isArray(valor) ? valor.length : 0);

export const trailSummary = (registro: Record<string, unknown> | null | undefined): TrailSummary => ({
  steps: contar(registro?.trailProgress),
  items: contar(registro?.completedTrailItems),
  courses: contar(registro?.completedTrailCourses),
  exercises: contar(registro?.completedTrailExercises),
  studies: areasConcluidas(registro?.trailStudy),
});

const ehObjeto = (valor: unknown): valor is Record<string, unknown> =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor);

const areasConcluidas = (estudo: unknown): number =>
  ehObjeto(estudo) ? Object.values(estudo).filter((area) => ehObjeto(area) && ehObjeto(area.relatorio)).length : 0;

/*
 * Estudo da trilha (questões, terminal e relatório de cada área), gravado pela
 * própria pessoa. O formato é do portal, mas quem escreve é o navegador: sem
 * teto, qualquer conta encheria o banco por este campo.
 */
export const ESTUDO_MAX_BYTES = 128 * 1024;
export const ESTUDO_MAX_AREAS = 30;

export function estudoValido(valor: unknown): boolean {
  if (valor === null) return true;
  if (!ehObjeto(valor)) return false;
  const areas = Object.entries(valor);
  if (areas.length > ESTUDO_MAX_AREAS) return false;
  if (!areas.every(([id, area]) => /^[a-z0-9-]{1,40}$/.test(id) && ehObjeto(area))) return false;
  return new TextEncoder().encode(JSON.stringify(valor)).length <= ESTUDO_MAX_BYTES;
}

/**
 * Junta a contagem a cada registro da resposta. Visitante não recebe nada:
 * quanto alguém estudou é assunto de dentro do portal.
 */
export async function attachTrailSummary(
  strapi: { documents: (uid: string) => { findMany: (params: unknown) => Promise<Record<string, unknown>[]> } },
  entries: Array<Record<string, unknown>>,
  visibility: 'none' | 'own' | 'all',
  username?: string | null,
): Promise<void> {
  if (visibility === 'none' || entries.length === 0) return;

  const ids = entries.map((entry) => entry.documentId).filter((id): id is string => typeof id === 'string');
  if (ids.length === 0) return;

  const brutos = await strapi.documents('api::member.member').findMany({ filters: { documentId: { $in: ids } } });
  const porId = new Map(brutos.map((registro) => [registro.documentId as string, registro]));

  for (const entry of entries) {
    const proprio = visibility === 'own' && !!username && entry.submittedByUsername === username;
    if (visibility === 'all' || proprio) entry.trailSummary = trailSummary(porId.get(entry.documentId as string));
  }
}

export function applyMemberPrivacy(data: Record<string, unknown>): void {
  if (data.birthDateHidden) data.birthDate = null;
  if (data.bioOptOut) {
    data.bio = null;
    data.bioEn = null;
  }
}
