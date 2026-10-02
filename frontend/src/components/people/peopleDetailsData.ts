import type { Member, MemberLink, MemberLinkKind, MemberProjectRef, MemberPublicationRef } from '../../types/content';

export type PeopleDetailsLocale = 'en' | 'pt-BR';
export type PeopleLinkKind = MemberLinkKind;
export type PeoplePublicLink = MemberLink;
export type PeoplePublicProject = MemberProjectRef;
export type PeoplePublicPublication = MemberPublicationRef;

/**
 * Detalhes públicos de um integrante. Vêm inteiramente do cadastro no painel
 * (biografia, links e projetos vinculados) — não há dados escritos no código.
 */
export interface PeoplePublicDetails {
  bio: string;
  links: PeoplePublicLink[];
  projects: PeoplePublicProject[];
  publications: PeoplePublicPublication[];
  birthDate?: string | null;
}

export const peopleDetailsLabels: Record<
  PeopleDetailsLocale,
  {
    close: string;
    openDetails: string;
    about: string;
    age: (age: number) => string;
    birthdayTooltip: (firstName: string) => string;
    projects: string;
    publications: string;
    owner: string;
    participant: string;
  }
> = {
  en: {
    close: 'Close member details',
    openDetails: 'Open details for {name}',
    about: 'About',
    age: (age) => `${age} Years Old`,
    birthdayTooltip: (firstName) => `Today is this member's birthday! Happy birthday, ${firstName}! 🎉`,
    projects: 'Projects',
    publications: 'Publications',
    owner: 'Owner',
    participant: 'Participant',
  },
  'pt-BR': {
    close: 'Fechar detalhes do integrante',
    openDetails: 'Abrir detalhes de {name}',
    about: 'Sobre',
    age: (age) => `${age} Anos`,
    birthdayTooltip: (firstName) => `Hoje é aniversário deste integrante! Parabéns, ${firstName}! 🎉`,
    projects: 'Projetos',
    publications: 'Publicações',
    owner: 'Responsável',
    participant: 'Participante',
  },
};

interface ParsedBirthDate {
  year: number;
  month: number;
  day: number;
}

function parseBirthDate(birthDate: string | null | undefined): ParsedBirthDate | null {
  const match = birthDate?.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (!match) return null;

  const [, yearValue, monthValue, dayValue] = match;
  const year = Number(yearValue);
  const month = Number(monthValue);
  const day = Number(dayValue);
  const parsedDate = new Date(year, month - 1, day);

  if (
    parsedDate.getFullYear() !== year ||
    parsedDate.getMonth() !== month - 1 ||
    parsedDate.getDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
}

export function calculateAge(birthDate: string | null | undefined, today = new Date()): number | null {
  const parsedBirthDate = parseBirthDate(birthDate);

  if (!parsedBirthDate) return null;

  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth() + 1;
  const currentDay = today.getDate();
  const birthdayHasPassed =
    currentMonth > parsedBirthDate.month ||
    (currentMonth === parsedBirthDate.month && currentDay >= parsedBirthDate.day);
  const age = currentYear - parsedBirthDate.year - (birthdayHasPassed ? 0 : 1);

  return age >= 0 ? age : null;
}

export function isBirthdayToday(birthDate: string | null | undefined, today = new Date()): boolean {
  const parsedBirthDate = parseBirthDate(birthDate);

  if (!parsedBirthDate) return false;

  return today.getMonth() + 1 === parsedBirthDate.month && today.getDate() === parsedBirthDate.day;
}

/**
 * Os detalhes já chegam prontos no próprio integrante: o mapeamento do Strapi
 * (src/lib/strapi.ts) preenche bio, links e projetos vinculados.
 */
export function getPeoplePublicDetails(member: Member): PeoplePublicDetails {
  return {
    bio: member.bio,
    links: member.links,
    projects: member.projects,
    publications: member.publications,
    birthDate: member.birthDate,
  };
}
