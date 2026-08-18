import type { PeopleMember } from '../../i18n/translations';

export type PeopleDetailsLocale = 'en' | 'pt-BR';
export type PeopleLinkKind = 'github' | 'linkedin' | 'instagram' | 'lattes' | 'website' | 'other';

export interface PeoplePublicLink {
  kind: PeopleLinkKind;
  label: string;
  href?: string;
}

export interface PeoplePublicProject {
  title: string;
  visibility: 'public';
  relation: 'owner' | 'participant';
}

export interface PeoplePublicDetails {
  bio: string;
  links: PeoplePublicLink[];
  projects: PeoplePublicProject[];
}

export const peopleDetailsLabels: Record<
  PeopleDetailsLocale,
  {
    close: string;
    openDetails: string;
    about: string;
    links: string;
    projects: string;
    temporary: string;
    noProjects: string;
    owner: string;
    participant: string;
  }
> = {
  en: {
    close: 'Close member details',
    openDetails: 'Open details for {name}',
    about: 'About',
    links: 'Public links',
    projects: 'Public projects',
    temporary: 'Temporary',
    noProjects: 'Public projects will appear here.',
    owner: 'Owner',
    participant: 'Participant',
  },
  'pt-BR': {
    close: 'Fechar detalhes do integrante',
    openDetails: 'Abrir detalhes de {name}',
    about: 'Sobre',
    links: 'Links públicos',
    projects: 'Projetos públicos',
    temporary: 'Temporário',
    noProjects: 'Projetos públicos aparecerão aqui.',
    owner: 'Responsável',
    participant: 'Participante',
  },
};

const mockLinks: PeoplePublicLink[] = [
  { kind: 'github', label: 'GitHub' },
  { kind: 'linkedin', label: 'LinkedIn' },
  { kind: 'instagram', label: 'Instagram' },
  { kind: 'lattes', label: 'Lattes' },
];

const detailsByLocale: Record<PeopleDetailsLocale, Record<string, PeoplePublicDetails>> = {
  en: {
    'rafael martins': {
      bio: 'Temporary profile summary based on the current role and research area. This text will later come from the participant area.',
      links: mockLinks,
      projects: [
        { title: 'Real-Time Object Detection', visibility: 'public', relation: 'owner' },
        { title: 'PIBIC Articles 2026', visibility: 'public', relation: 'participant' },
        { title: 'Deep Learning for Visual Analysis', visibility: 'public', relation: 'participant' },
      ],
    },
    'juliana pereira': {
      bio: 'Temporary profile summary based on the current role and research area. This text will later come from the participant area.',
      links: mockLinks,
      projects: [
        { title: 'Intelligent Image Segmentation', visibility: 'public', relation: 'owner' },
        { title: 'Pattern Recognition', visibility: 'public', relation: 'participant' },
      ],
    },
    'lucas andrade': {
      bio: 'Temporary profile summary based on the current role and research area. This text will later come from the participant area.',
      links: mockLinks,
      projects: [
        { title: 'Real-Time Object Detection', visibility: 'public', relation: 'participant' },
        { title: '3D Vision and Reconstruction', visibility: 'public', relation: 'owner' },
      ],
    },
    'camila souza': {
      bio: 'Temporary profile summary based on the current role and research area. This text will later come from the participant area.',
      links: mockLinks,
      projects: [
        { title: 'Intelligent Image Segmentation', visibility: 'public', relation: 'participant' },
        { title: 'PIBIC Articles 2026', visibility: 'public', relation: 'participant' },
      ],
    },
    'bruno oliveira': {
      bio: 'Temporary profile summary based on the current role and research area. This text will later come from the participant area.',
      links: mockLinks,
      projects: [
        { title: 'Real-Time Object Detection', visibility: 'public', relation: 'participant' },
        { title: '3D Vision and Reconstruction', visibility: 'public', relation: 'participant' },
      ],
    },
    'mariana costa': {
      bio: 'Temporary profile summary based on the current role and research area. This text will later come from the participant area.',
      links: mockLinks,
      projects: [{ title: 'Deep Learning for Visual Analysis', visibility: 'public', relation: 'participant' }],
    },
    'gabriel alves': {
      bio: 'Temporary profile summary based on the current role and research area. This text will later come from the participant area.',
      links: mockLinks,
      projects: [
        { title: 'Pattern Recognition', visibility: 'public', relation: 'participant' },
        { title: 'PIBIC Articles 2026', visibility: 'public', relation: 'participant' },
      ],
    },
  },
  'pt-BR': {
    'rafael martins': {
      bio: 'Resumo temporário do perfil baseado no cargo e na área de atuação atuais. Futuramente este texto virá da Área do Participante.',
      links: mockLinks,
      projects: [
        { title: 'Detecção de Objetos em Tempo Real', visibility: 'public', relation: 'owner' },
        { title: 'Artigos PIBIC 2026', visibility: 'public', relation: 'participant' },
        { title: 'Deep Learning para Análise Visual', visibility: 'public', relation: 'participant' },
      ],
    },
    'juliana pereira': {
      bio: 'Resumo temporário do perfil baseado no cargo e na área de atuação atuais. Futuramente este texto virá da Área do Participante.',
      links: mockLinks,
      projects: [
        { title: 'Segmentação Inteligente de Imagens', visibility: 'public', relation: 'owner' },
        { title: 'Reconhecimento de Padrões', visibility: 'public', relation: 'participant' },
      ],
    },
    'lucas andrade': {
      bio: 'Resumo temporário do perfil baseado no cargo e na área de atuação atuais. Futuramente este texto virá da Área do Participante.',
      links: mockLinks,
      projects: [
        { title: 'Detecção de Objetos em Tempo Real', visibility: 'public', relation: 'participant' },
        { title: 'Visão 3D e Reconstrução', visibility: 'public', relation: 'owner' },
      ],
    },
    'camila souza': {
      bio: 'Resumo temporário do perfil baseado no cargo e na área de atuação atuais. Futuramente este texto virá da Área do Participante.',
      links: mockLinks,
      projects: [
        { title: 'Segmentação Inteligente de Imagens', visibility: 'public', relation: 'participant' },
        { title: 'Artigos PIBIC 2026', visibility: 'public', relation: 'participant' },
      ],
    },
    'bruno oliveira': {
      bio: 'Resumo temporário do perfil baseado no cargo e na área de atuação atuais. Futuramente este texto virá da Área do Participante.',
      links: mockLinks,
      projects: [
        { title: 'Detecção de Objetos em Tempo Real', visibility: 'public', relation: 'participant' },
        { title: 'Visão 3D e Reconstrução', visibility: 'public', relation: 'participant' },
      ],
    },
    'mariana costa': {
      bio: 'Resumo temporário do perfil baseado no cargo e na área de atuação atuais. Futuramente este texto virá da Área do Participante.',
      links: mockLinks,
      projects: [{ title: 'Deep Learning para Análise Visual', visibility: 'public', relation: 'participant' }],
    },
    'gabriel alves': {
      bio: 'Resumo temporário do perfil baseado no cargo e na área de atuação atuais. Futuramente este texto virá da Área do Participante.',
      links: mockLinks,
      projects: [
        { title: 'Reconhecimento de Padrões', visibility: 'public', relation: 'participant' },
        { title: 'Artigos PIBIC 2026', visibility: 'public', relation: 'participant' },
      ],
    },
  },
};

export const bareMemberName = (name: string): string =>
  name.replace(/^(?:(?:prof|dr|dra|profa)\.\s*)+/i, '').trim().toLowerCase();

export function inferPeopleDetailsLocale(contentHeading: string): PeopleDetailsLocale {
  return contentHeading === 'People' ? 'en' : 'pt-BR';
}

export function getPeoplePublicDetails(member: PeopleMember, locale: PeopleDetailsLocale): PeoplePublicDetails {
  return detailsByLocale[locale][bareMemberName(member.name)] ?? {
    bio: locale === 'en'
      ? 'Temporary profile summary. This text will later come from the participant area.'
      : 'Resumo temporário do perfil. Futuramente este texto virá da Área do Participante.',
    links: mockLinks,
    projects: [],
  };
}
