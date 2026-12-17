import { memberFormTranslations } from '../i18n/memberForm';
import { getLinkType } from './memberLinks';
import type { MemberLink, PeopleCategory } from '../types/content';

export const categories = ['volunteers', 'researchers', 'collaborators', 'coordinator'] as const;
export const stages = ['undergraduate', 'masters', 'doctorate', 'postdoc'] as const;
export const BIO_MAX_LENGTH = 700;
export const PHOTO_TYPES = ['image/jpeg', 'image/png'];
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
/** Mesma regra no cadastro e no "Meu perfil". */
export const fotoAceita = (arquivo: File): boolean =>
  PHOTO_TYPES.includes(arquivo.type) && arquivo.size <= MAX_PHOTO_BYTES;

export type MemberDraft =ReturnType<typeof createMemberDraft>;

export function createMemberDraft(entity: Record<string, unknown> = {}) {
  const read = (key: string) => (typeof entity[key] === 'string' ? (entity[key] as string) : '');
  return {
    name: read('name'),
    sex: read('sex'),
    status: read('status'),
    category: read('category'),
    researcherStage: read('researcherStage'),
    birthDate: isoToDisplay(read('birthDate')),
    birthDateHidden: Boolean(entity.birthDateHidden),
    bioOptOut: Boolean(entity.bioOptOut),
    startDate: read('startDate').slice(0, 7),
    endDate: read('endDate').slice(0, 7),
    researchArea: read('researchArea'),
    researchAreaEn: read('researchAreaEn'),
    bio: read('bio'),
    bioEn: read('bioEn'),
    academicBackground: read('academicBackground'),
    academicBackgroundEn: read('academicBackgroundEn'),
    advisor: (entity.advisor as { documentId?: string } | null)?.documentId ?? '',
    displayOrder: String(entity.displayOrder ?? ''),
  };
}

export function maskDate(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('/');
}

function isoToDisplay(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : value;
}

export function birthDateISO(value: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  if (!match) return null;
  const [, day, month, year] = match;
  const date = new Date(`${year}-${month}-${day}T12:00:00`);
  return +year > 0 && date.getFullYear() === +year && date.getMonth() + 1 === +month && date.getDate() === +day
    ? `${year}-${month}-${day}`
    : null;
}

export function localToday(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function normalizeResearchArea(value: string): string {
  const small = new Set([
    'de',
    'da',
    'do',
    'das',
    'dos',
    'e',
    'em',
    'para',
    'a',
    'o',
    'as',
    'os',
    'of',
    'the',
    'and',
    'in',
    'for',
  ]);
  return value
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .map((word) => {
      if (small.has(word.toLocaleLowerCase())) return word.toLocaleLowerCase();
      if (/\d/.test(word) || (word.length > 1 && word === word.toLocaleUpperCase())) return word;
      return word.charAt(0).toLocaleUpperCase() + word.slice(1).toLocaleLowerCase();
    })
    .join(' ');
}

export function normalizeLink(value: string): string | null {
  const raw = value.trim();
  if (!raw || /\s/.test(raw)) return null;
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(raw) ? raw : `https://${raw}`);
    return ['https:', 'http:'].includes(url.protocol) && url.hostname.includes('.') && !url.username && !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}

export function validateMemberDraft(
  draft: MemberDraft,
  links: string[],
  today = localToday(),
  hasPhoto = true,
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!draft.name.trim() || draft.name.trim().length > 255) errors.name = 'invalid';
  if (!hasPhoto) errors.photo = 'invalid';
  if (
    !draft.birthDateHidden &&
    draft.birthDate &&
    (!birthDateISO(draft.birthDate) || birthDateISO(draft.birthDate)! > today)
  )
    errors.birthDate = 'invalidDate';
  if (!['male', 'female', 'undisclosed'].includes(draft.sex)) errors.sex = 'invalid';
  if (!['current', 'former'].includes(draft.status)) errors.status = 'invalid';
  if (draft.status === 'former') {
    for (const key of ['startDate', 'endDate'] as const)
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(draft[key]) || draft[key].startsWith('0000')) errors[key] = 'invalid';
    if (!errors.startDate && !errors.endDate && draft.endDate < draft.startDate) errors.endDate = 'invalidPeriod';
  } else if (draft.status === 'current') {
    if (!categories.includes(draft.category as PeopleCategory)) errors.category = 'invalid';
    if (draft.category === 'researchers' && !stages.includes(draft.researcherStage as (typeof stages)[number]))
      errors.researcherStage = 'invalid';
    if (!draft.researchArea.trim() || draft.researchArea.length > 70) errors.researchArea = 'invalid';
    if (draft.researchAreaEn.length > 70) errors.researchAreaEn = 'invalid';
  }
  if (!draft.bioOptOut)
    for (const key of ['bio', 'bioEn'] as const) if (draft[key].length > BIO_MAX_LENGTH) errors[key] = 'invalid';
  if (draft.displayOrder && !Number.isInteger(Number(draft.displayOrder))) errors.displayOrder = 'invalid';
  links.forEach((link, index) => {
    if (link.trim() && !normalizeLink(link)) errors[`link-${index}`] = 'invalidLink';
  });
  if (links.filter((link) => link.trim()).length > 6) errors.links = 'invalid';
  return errors;
}

export function memberPayload(
  draft: MemberDraft,
  links: string[],
  originalLinks: MemberLink[] = [],
): Record<string, unknown> {
  const current = draft.status === 'current';
  const researcher = current && draft.category === 'researchers';
  const role = (locale: 'pt-BR' | 'en') => {
    const labels = memberFormTranslations[locale];
    const base = (draft.sex === 'female' ? labels.femaleRoles : labels.roles)[draft.category as PeopleCategory];
    const stage = labels.stages[draft.researcherStage as (typeof stages)[number]];
    return researcher ? (locale === 'pt-BR' ? `${base} ${stage}` : `${stage} ${base}`) : base;
  };
  return {
    name: draft.name.trim(),
    sex: draft.sex,
    status: draft.status,
    ...(current
      ? {
          category: draft.category,
          researcherStage: researcher ? draft.researcherStage : null,
          role: role('pt-BR'),
          roleEn: role('en'),
          researchArea: normalizeResearchArea(draft.researchArea),
          researchAreaEn: normalizeResearchArea(draft.researchAreaEn) || null,
        }
      : {}),
    ...(draft.status === 'former'
      ? {
          startDate: `${draft.startDate}-01`,
          endDate: `${draft.endDate}-01`,
          academicBackground: draft.academicBackground || null,
          academicBackgroundEn: draft.academicBackgroundEn || null,
        }
      : {}),
    birthDateHidden: draft.birthDateHidden,
    birthDate: draft.birthDateHidden ? null : birthDateISO(draft.birthDate),
    bioOptOut: draft.bioOptOut,
    bio: draft.bioOptOut ? null : draft.bio.trim() || null,
    bioEn: draft.bioOptOut ? null : draft.bioEn.trim() || null,
    links: links
      .filter((link) => link.trim())
      .map((value) => {
        const href = normalizeLink(value)!;
        const existing = originalLinks.find((link) => normalizeLink(link.href ?? '') === href);
        const kind = getLinkType({ href, kind: 'other' });
        const names: Partial<Record<typeof kind, string>> = {
          github: 'GitHub',
          linkedin: 'LinkedIn',
          instagram: 'Instagram',
          lattes: 'Lattes',
          orcid: 'ORCID',
          youtube: 'YouTube',
        };
        return { href, kind, label: existing?.label || names[kind] || new URL(href).hostname.replace(/^www\./, '') };
      }),
  };
}
