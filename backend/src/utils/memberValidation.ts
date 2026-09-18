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

export function applyMemberPrivacy(data: Record<string, unknown>): void {
  if (data.birthDateHidden) data.birthDate = null;
  if (data.bioOptOut) {
    data.bio = null;
    data.bioEn = null;
  }
}
