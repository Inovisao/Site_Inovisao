import type { FormerPeopleMember, PeopleMember } from '../../i18n/translations';

export type PeopleDetailsLocale = 'en' | 'pt-BR';
export type PeopleLinkKind = 'github' | 'linkedin' | 'instagram' | 'lattes' | 'website' | 'other';

export interface PeoplePublicLink {
  kind: PeopleLinkKind;
  label: string;
  href?: string;
}

export interface PeoplePublicProject {
  projectId: string;
  title: string;
  visibility: 'public';
  relation: 'owner' | 'participant';
}

export interface PeoplePublicDetails {
  bio: string;
  links: PeoplePublicLink[];
  projects: PeoplePublicProject[];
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
    owner: 'Responsável',
    participant: 'Participante',
  },
};

const rafaelMockLinks: PeoplePublicLink[] = [
  { kind: 'github', label: 'GitHub', href: 'https://github.com/inovisao-lab' },
  { kind: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/in/inovisao-lab' },
  { kind: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/inovisao.lab' },
  { kind: 'website', label: 'YouTube', href: 'https://www.youtube.com/@inovisao-lab' },
];

const githubLinkedInMockLinks: PeoplePublicLink[] = [
  { kind: 'github', label: 'GitHub', href: 'https://github.com/mock-vision-research' },
  { kind: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/in/mock-vision-research' },
];

const youtubeLinkedInMockLinks: PeoplePublicLink[] = [
  { kind: 'website', label: 'YouTube', href: 'https://www.youtube.com/@mock-3d-vision' },
  { kind: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/in/mock-3d-vision' },
];

const lattesOnlyMockLinks: PeoplePublicLink[] = [
  { kind: 'lattes', label: 'Lattes', href: 'https://lattes.cnpq.br/1234567890123456' },
];

const githubYoutubeMockLinks: PeoplePublicLink[] = [
  { kind: 'github', label: 'GitHub', href: 'https://github.com/mock-deep-learning' },
  { kind: 'website', label: 'YouTube', href: 'https://www.youtube.com/@mock-deep-learning' },
];

const instagramOnlyMockLinks: PeoplePublicLink[] = [
  { kind: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/mock.visual.lab' },
];

const githubLinkedInInstagramMockLinks: PeoplePublicLink[] = [
  { kind: 'github', label: 'GitHub', href: 'https://github.com/mock-ai-data' },
  { kind: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/in/mock-ai-data' },
  { kind: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/mock.ai.data' },
];

const fiveMockLinks: PeoplePublicLink[] = [
  { kind: 'github', label: 'GitHub', href: 'https://github.com/mock-medical-ai' },
  { kind: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/in/mock-medical-ai' },
  { kind: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/mock.medical.ai' },
  { kind: 'website', label: 'YouTube', href: 'https://www.youtube.com/@mock-medical-ai' },
  { kind: 'lattes', label: 'Lattes', href: 'https://lattes.cnpq.br/9876543210987654' },
];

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

const mockBirthDates: Record<string, string> = {
  'rafael martins': '1984-02-02',
  'juliana pereira': '1991-12-05',
  'lucas andrade': '1990-04-16',
  'camila souza': '2002-09-14',
  'bruno oliveira': '1996-07-08',
  'mariana costa': '2001-03-22',
  'gabriel alves': '2003-11-30',
  'ana beatriz lima': '1995-09-10',
};

const detailsByLocale: Record<PeopleDetailsLocale, Record<string, PeoplePublicDetails>> = {
  en: {
    'rafael martins': {
      bio: 'My main area of interest is computer vision and machine learning. At Inovisão, I enjoy working on projects that connect academic research with practical visual analysis problems. I am especially interested in methods for image interpretation, pattern extraction, and applied experimentation.',
      links: rafaelMockLinks,
      projects: [
        { projectId: 'real-time-object-detection', title: 'Real-Time Object Detection', visibility: 'public', relation: 'owner' },
        { projectId: 'pibic-articles-2026', title: 'PIBIC Articles 2026', visibility: 'public', relation: 'participant' },
        { projectId: 'deep-learning-for-visual-analysis', title: 'Deep Learning for Visual Analysis', visibility: 'public', relation: 'participant' },
      ],
    },
    'juliana pereira': {
      bio: 'My research area involves computer vision and pattern recognition. I am interested in how visual data can be interpreted, compared, and organized through computational methods. At Inovisão, I work with topics related to image segmentation and recognition tasks.',
      links: githubLinkedInMockLinks,
      projects: [
        { projectId: 'intelligent-image-segmentation', title: 'Intelligent Image Segmentation', visibility: 'public', relation: 'owner' },
        { projectId: 'pattern-recognition', title: 'Pattern Recognition', visibility: 'public', relation: 'participant' },
      ],
    },
    'lucas andrade': {
      bio: 'I work with 3D vision and computational perception. I am interested in how images and depth information can help describe the structure of environments. In the laboratory, I participate in studies related to reconstruction and visual understanding.',
      links: youtubeLinkedInMockLinks,
      projects: [
        { projectId: 'real-time-object-detection', title: 'Real-Time Object Detection', visibility: 'public', relation: 'participant' },
        { projectId: '3d-vision-and-reconstruction', title: '3D Vision and Reconstruction', visibility: 'public', relation: 'owner' },
      ],
    },
    'camila souza': {
      bio: 'I am currently involved in undergraduate research with image segmentation and deep learning. I became interested in how computational models can identify regions and patterns in visual data. At Inovisão, I participate in projects that help me connect theory, experiments, and image analysis.',
      links: lattesOnlyMockLinks,
      projects: [
        { projectId: 'intelligent-image-segmentation', title: 'Intelligent Image Segmentation', visibility: 'public', relation: 'participant' },
        { projectId: 'pibic-articles-2026', title: 'PIBIC Articles 2026', visibility: 'public', relation: 'participant' },
      ],
    },
    'bruno oliveira': {
      bio: 'My research interests are centered on computer vision and deep learning. I like studying how learning-based models can support image analysis, recognition, and reconstruction tasks. In the laboratory, I contribute to projects that explore these methods in visual computing contexts.',
      links: githubYoutubeMockLinks,
      projects: [
        { projectId: 'real-time-object-detection', title: 'Real-Time Object Detection', visibility: 'public', relation: 'participant' },
        { projectId: '3d-vision-and-reconstruction', title: '3D Vision and Reconstruction', visibility: 'public', relation: 'participant' },
      ],
    },
    'mariana costa': {
      bio: 'I work with software engineering and data processing in research contexts. I am interested in building organized computational workflows that support experiments and data analysis. At Inovisão, I contribute to technical development connected to visual computing projects.',
      links: instagramOnlyMockLinks,
      projects: [{ projectId: 'deep-learning-for-visual-analysis', title: 'Deep Learning for Visual Analysis', visibility: 'public', relation: 'participant' }],
    },
    'gabriel alves': {
      bio: 'I am interested in applied artificial intelligence and data science. As a volunteer, I participate in exploratory activities that help me understand how data-driven methods can support research. At Inovisão, I focus mainly on pattern analysis and applied AI topics.',
      links: githubLinkedInInstagramMockLinks,
      projects: [
        { projectId: 'pattern-recognition', title: 'Pattern Recognition', visibility: 'public', relation: 'participant' },
        { projectId: 'pibic-articles-2026', title: 'PIBIC Articles 2026', visibility: 'public', relation: 'participant' },
      ],
    },
    'ana beatriz lima': {
      bio: 'My research area involves medical image analysis and deep learning. I am interested in computational methods that support the interpretation of visual data in academic studies. At Inovisão, I work with image-based analysis and learning models.',
      links: fiveMockLinks,
      projects: [],
    },
  },
  'pt-BR': {
    'rafael martins': {
      bio: 'Minha principal área de interesse é visão computacional e aprendizado de máquina. No Inovisão, gosto de trabalhar em projetos que aproximam pesquisa acadêmica e problemas práticos de análise visual. Tenho interesse especialmente em métodos para interpretação de imagens, extração de padrões e experimentação aplicada.',
      links: rafaelMockLinks,
      projects: [
        { projectId: 'real-time-object-detection', title: 'Detecção de Objetos em Tempo Real', visibility: 'public', relation: 'owner' },
        { projectId: 'pibic-articles-2026', title: 'Artigos PIBIC 2026', visibility: 'public', relation: 'participant' },
        { projectId: 'deep-learning-for-visual-analysis', title: 'Deep Learning para Análise Visual', visibility: 'public', relation: 'participant' },
      ],
    },
    'juliana pereira': {
      bio: 'Minha área de pesquisa envolve visão computacional e reconhecimento de padrões. Tenho interesse em como dados visuais podem ser interpretados, comparados e organizados por métodos computacionais. No Inovisão, trabalho com temas relacionados a segmentação de imagens e tarefas de reconhecimento.',
      links: githubLinkedInMockLinks,
      projects: [
        { projectId: 'intelligent-image-segmentation', title: 'Segmentação Inteligente de Imagens', visibility: 'public', relation: 'owner' },
        { projectId: 'pattern-recognition', title: 'Reconhecimento de Padrões', visibility: 'public', relation: 'participant' },
      ],
    },
    'lucas andrade': {
      bio: 'Trabalho com visão 3D e percepção computacional. Tenho interesse em como imagens e informações de profundidade ajudam a descrever a estrutura de ambientes. No laboratório, participo de estudos relacionados a reconstrução e compreensão visual.',
      links: youtubeLinkedInMockLinks,
      projects: [
        { projectId: 'real-time-object-detection', title: 'Detecção de Objetos em Tempo Real', visibility: 'public', relation: 'participant' },
        { projectId: '3d-vision-and-reconstruction', title: 'Visão 3D e Reconstrução', visibility: 'public', relation: 'owner' },
      ],
    },
    'camila souza': {
      bio: 'Atualmente participo de pesquisa de iniciação científica com segmentação de imagens e aprendizado profundo. Passei a me interessar por como modelos computacionais identificam regiões e padrões em dados visuais. No Inovisão, participo de projetos que conectam teoria, experimentos e análise de imagens.',
      links: lattesOnlyMockLinks,
      projects: [
        { projectId: 'intelligent-image-segmentation', title: 'Segmentação Inteligente de Imagens', visibility: 'public', relation: 'participant' },
        { projectId: 'pibic-articles-2026', title: 'Artigos PIBIC 2026', visibility: 'public', relation: 'participant' },
      ],
    },
    'bruno oliveira': {
      bio: 'Meus interesses de pesquisa estão centrados em visão computacional e aprendizado profundo. Gosto de estudar como modelos baseados em aprendizagem podem apoiar tarefas de análise de imagens, reconhecimento e reconstrução. No laboratório, contribuo com projetos que exploram esses métodos em contextos de computação visual.',
      links: githubYoutubeMockLinks,
      projects: [
        { projectId: 'real-time-object-detection', title: 'Detecção de Objetos em Tempo Real', visibility: 'public', relation: 'participant' },
        { projectId: '3d-vision-and-reconstruction', title: 'Visão 3D e Reconstrução', visibility: 'public', relation: 'participant' },
      ],
    },
    'mariana costa': {
      bio: 'Trabalho com engenharia de software e processamento de dados em contextos de pesquisa. Tenho interesse em construir fluxos computacionais organizados que apoiem experimentos e análise de dados. No Inovisão, contribuo com desenvolvimento técnico ligado a projetos de computação visual.',
      links: instagramOnlyMockLinks,
      projects: [{ projectId: 'deep-learning-for-visual-analysis', title: 'Deep Learning para Análise Visual', visibility: 'public', relation: 'participant' }],
    },
    'gabriel alves': {
      bio: 'Tenho interesse em inteligência artificial aplicada e ciência de dados. Como voluntário, participo de atividades exploratórias que me ajudam a entender como métodos orientados por dados podem apoiar a pesquisa. No Inovisão, foco principalmente em análise de padrões e temas de IA aplicada.',
      links: githubLinkedInInstagramMockLinks,
      projects: [
        { projectId: 'pattern-recognition', title: 'Reconhecimento de Padrões', visibility: 'public', relation: 'participant' },
        { projectId: 'pibic-articles-2026', title: 'Artigos PIBIC 2026', visibility: 'public', relation: 'participant' },
      ],
    },
    'ana beatriz lima': {
      bio: 'Minha área de pesquisa envolve análise de imagens médicas e aprendizado profundo. Tenho interesse em métodos computacionais que apoiam a interpretação de dados visuais em estudos acadêmicos. No Inovisão, trabalho com análise baseada em imagens e modelos de aprendizagem.',
      links: fiveMockLinks,
      projects: [],
    },
  },
};

export const bareMemberName = (name: string): string =>
  name.replace(/^(?:(?:prof|dr|dra|profa)\.\s*)+/i, '').trim().toLowerCase();

export function inferPeopleDetailsLocale(contentHeading: string): PeopleDetailsLocale {
  return contentHeading === 'People' ? 'en' : 'pt-BR';
}

export function getPeoplePublicDetails(member: PeopleMember, locale: PeopleDetailsLocale): PeoplePublicDetails {
  const memberKey = bareMemberName(member.name);
  const details = detailsByLocale[locale][memberKey] ?? {
    bio: '',
    links: [],
    projects: [],
  };

  return {
    ...details,
    birthDate: mockBirthDates[memberKey] ?? details.birthDate,
  };
}

export function getFormerPeoplePublicDetails(member: FormerPeopleMember): PeoplePublicDetails {
  return {
    bio: '',
    links: [],
    projects: [],
    birthDate: member.birthDate,
  };
}
