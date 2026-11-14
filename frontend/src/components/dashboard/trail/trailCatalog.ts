import type { Locale } from '../../../i18n/config';

/*
 * Conteúdo da Trilha de Conhecimento: módulos, competências e cursos
 * recomendados, num lugar só. A página só lê daqui. Quando módulos e cursos
 * passarem a vir do servidor (gerenciados pelo Host e pela coordenação), basta
 * trocar estas listas pela resposta da API, mantendo os mesmos formatos.
 *
 * O progresso (TrailProgress) fica separado do conteúdo. Hoje não existe fonte
 * real de progresso por módulo, então a pessoa vê tudo como "Não iniciado".
 * DEMO_TRAIL_PROGRESS só aparece no modo de demonstração do painel.
 */

export type Localized = Record<Locale, string>;

export type ModuleIcon = 'branch' | 'code' | 'image' | 'brain' | 'checklist' | 'trophy';
export type FeatureIcon = 'github' | ModuleIcon;
export type CompetencyIcon = 'branch' | 'python' | 'image' | 'brain';
export type CourseIllustration = 'git-laptop' | 'python' | 'image-data' | 'ai-chip' | 'git-flow' | 'layers';

/*
 * Situações de um módulo. Só "not-started" e "in-progress" aparecem hoje;
 * as outras já têm visual pronto (ver STATUS_STYLES em TrailVisuals.tsx).
 */
export type ModuleStatus = 'not-started' | 'in-progress' | 'completed' | 'locked' | 'awaiting-review';

export interface TrailModule {
  id: string;
  title: Localized;
  description: Localized;
  icon: ModuleIcon;
  // Destaque no card "Próximo módulo".
  feature: { title: Localized; description: Localized; icon: FeatureIcon };
  estimatedMinutes: number;
  activities: number;
}

export interface CompetencyItem {
  id: string;
  label: Localized;
}

// Selo do card quando a competência ainda não começou.
export type CompetencyTag = 'beginner' | 'next-step';

export interface TrailCompetency {
  id: string;
  // O percentual da competência acompanha o do módulo correspondente.
  moduleId: string;
  title: Localized;
  description: Localized;
  icon: CompetencyIcon;
  tag: CompetencyTag;
  items: CompetencyItem[];
}

export type CourseCategory = 'git' | 'python' | 'ai' | 'vision' | 'data';
export type CourseLevel = 'beginner' | 'intermediate' | 'advanced';

export interface TrailCourse {
  id: string;
  category: CourseCategory;
  title: Localized;
  description: Localized;
  level: CourseLevel;
  hours: number;
  illustration: CourseIllustration;
  // Sem url, o botão "Ver curso" fica indisponível (curso ainda sem conteúdo).
  url?: string;
  // Curso fictício, só para demonstrar o layout.
  demo?: boolean;
}

export interface ModuleProgress {
  status: ModuleStatus;
  percent: number;
}

export interface TrailProgress {
  modules: Record<string, ModuleProgress>;
  // Itens das competências já concluídos.
  completedItems: string[];
}

const l = (pt: string, en: string): Localized => ({ 'pt-BR': pt, en });

export const TRAIL_MODULES: TrailModule[] = [
  {
    id: 'git',
    title: l('Git e GitHub', 'Git and GitHub'),
    description: l(
      'Versionamento, branches, commits, pull requests e fluxo de colaboração.',
      'Version control, branches, commits, pull requests and collaboration flow.',
    ),
    icon: 'branch',
    feature: {
      title: l('Git e GitHub interativos', 'Interactive Git and GitHub'),
      description: l(
        'Aprenda os principais fluxos do Git e do GitHub na prática, com atividades guiadas e exemplos reais.',
        'Learn the main Git and GitHub workflows hands-on, with guided activities and real examples.',
      ),
      icon: 'github',
    },
    estimatedMinutes: 40,
    activities: 5,
  },
  {
    id: 'programming',
    title: l('Programação', 'Programming'),
    description: l(
      'Lógica de programação, Python e exercícios práticos de código.',
      'Programming logic, Python and hands-on coding exercises.',
    ),
    icon: 'code',
    feature: {
      title: l('Programação com Python', 'Programming with Python'),
      description: l(
        'Pratique lógica de programação e Python com exercícios de código.',
        'Practice programming logic and Python with coding exercises.',
      ),
      icon: 'code',
    },
    estimatedMinutes: 60,
    activities: 6,
  },
  {
    id: 'data',
    title: l('Dados e Imagens', 'Data and Images'),
    description: l(
      'Inspeção, organização e anotação de imagens, com foco em qualidade de dados.',
      'Inspecting, organizing and annotating images, with a focus on data quality.',
    ),
    icon: 'image',
    feature: {
      title: l('Dados e Imagens', 'Data and Images'),
      description: l(
        'Inspecione, organize e anote imagens com foco em qualidade de dados.',
        'Inspect, organize and annotate images with a focus on data quality.',
      ),
      icon: 'image',
    },
    estimatedMinutes: 40,
    activities: 4,
  },
  {
    id: 'ai',
    title: l('Fundamentos de IA', 'AI Fundamentals'),
    description: l(
      'Conceitos essenciais de inteligência artificial e visão computacional.',
      'Essential concepts of artificial intelligence and computer vision.',
    ),
    icon: 'brain',
    feature: {
      title: l('Fundamentos de IA', 'AI Fundamentals'),
      description: l(
        'Conheça os conceitos essenciais de inteligência artificial e visão computacional.',
        'Get to know the essential concepts of artificial intelligence and computer vision.',
      ),
      icon: 'brain',
    },
    estimatedMinutes: 40,
    activities: 4,
  },
  {
    id: 'quiz',
    title: l('Simulado de IA', 'AI Mock Test'),
    description: l(
      'Avalie seus conhecimentos com 10 questões sobre IA, visão computacional e áreas do Inovisão.',
      'Test your knowledge with 10 questions on AI, computer vision and Inovisão research areas.',
    ),
    icon: 'checklist',
    feature: {
      title: l('Simulado de IA', 'AI Mock Test'),
      description: l(
        'Responda 10 questões sobre IA, visão computacional e áreas do Inovisão.',
        'Answer 10 questions on AI, computer vision and Inovisão research areas.',
      ),
      icon: 'checklist',
    },
    estimatedMinutes: 20,
    activities: 1,
  },
  {
    id: 'final',
    title: l('Desafio Final', 'Final Challenge'),
    description: l(
      'Atividade prática e integradora, com entrega e feedback da equipe.',
      'A hands-on, integrative activity, with a deliverable and team feedback.',
    ),
    icon: 'trophy',
    feature: {
      title: l('Desafio Final', 'Final Challenge'),
      description: l(
        'Atividade prática e integradora, com entrega e feedback da equipe.',
        'A hands-on, integrative activity, with a deliverable and team feedback.',
      ),
      icon: 'trophy',
    },
    estimatedMinutes: 40,
    activities: 1,
  },
];

export const TRAIL_COMPETENCIES: TrailCompetency[] = [
  {
    id: 'git',
    moduleId: 'git',
    title: l('Git e GitHub', 'Git and GitHub'),
    description: l(
      'Versionamento, colaboração e boas práticas de desenvolvimento.',
      'Version control, collaboration and development best practices.',
    ),
    icon: 'branch',
    tag: 'beginner',
    items: [
      { id: 'git-intro', label: l('Introdução ao Git', 'Introduction to Git') },
      { id: 'git-repos', label: l('Repositórios no GitHub', 'Repositories on GitHub') },
      { id: 'git-pr', label: l('Fluxo de colaboração (Pull Request)', 'Collaboration flow (Pull Request)') },
    ],
  },
  {
    id: 'python',
    moduleId: 'programming',
    title: l('Programação em Python', 'Programming in Python'),
    description: l(
      'Lógica de programação, sintaxe e aplicações práticas.',
      'Programming logic, syntax and practical applications.',
    ),
    icon: 'python',
    tag: 'beginner',
    items: [
      { id: 'python-basics', label: l('Fundamentos de Python', 'Python fundamentals') },
      { id: 'python-control', label: l('Estruturas de controle', 'Control structures') },
      { id: 'python-exercises', label: l('Exercícios práticos', 'Hands-on exercises') },
    ],
  },
  {
    id: 'data',
    moduleId: 'data',
    title: l('Dados e Imagens', 'Data and Images'),
    description: l(
      'Inspeção, organização e anotação de imagens, com foco em qualidade de dados.',
      'Inspecting, organizing and annotating images, with a focus on data quality.',
    ),
    icon: 'image',
    tag: 'next-step',
    items: [
      { id: 'data-datasets', label: l('Preparação de datasets', 'Preparing datasets') },
      { id: 'data-organize', label: l('Organização de imagens', 'Organizing images') },
      { id: 'data-annotate', label: l('Anotação e validação', 'Annotation and validation') },
    ],
  },
  {
    id: 'ai',
    moduleId: 'ai',
    title: l('Fundamentos de IA', 'AI Fundamentals'),
    description: l(
      'Conceitos essenciais de inteligência artificial e visão computacional.',
      'Essential concepts of artificial intelligence and computer vision.',
    ),
    icon: 'brain',
    tag: 'next-step',
    items: [
      { id: 'ai-basics', label: l('Conceitos básicos de IA', 'AI basics') },
      { id: 'ai-vision', label: l('Visão computacional', 'Computer vision') },
      { id: 'ai-context', label: l('Aplicações no contexto da Inovisão', 'Applications at Inovisão') },
    ],
  },
];

export const COURSE_CATEGORIES: CourseCategory[] = ['git', 'python', 'ai', 'vision', 'data'];

// Cursos FICTÍCIOS, só para demonstrar o layout. Serão trocados por cursos reais.
export const DEMO_COURSES: TrailCourse[] = [
  {
    id: 'demo-git-practice',
    category: 'git',
    title: l('Git e GitHub na Prática', 'Git and GitHub in Practice'),
    description: l(
      'Domine o fluxo de trabalho com Git e GitHub em projetos reais.',
      'Master the Git and GitHub workflow on real projects.',
    ),
    level: 'beginner',
    hours: 3,
    illustration: 'git-laptop',
    demo: true,
  },
  {
    id: 'demo-python-data',
    category: 'python',
    title: l('Python para Análise de Dados', 'Python for Data Analysis'),
    description: l(
      'Use Python para explorar, tratar e analisar dados de forma prática.',
      'Use Python to explore, clean and analyze data hands-on.',
    ),
    level: 'intermediate',
    hours: 6,
    illustration: 'python',
    demo: true,
  },
  {
    id: 'demo-image-prep',
    category: 'data',
    title: l('Preparação e Gestão de Imagens', 'Image Preparation and Management'),
    description: l(
      'Organize, processe e prepare conjuntos de imagens para projetos de IA.',
      'Organize, process and prepare image sets for AI projects.',
    ),
    level: 'beginner',
    hours: 4,
    illustration: 'image-data',
    demo: true,
  },
  {
    id: 'demo-cv-intro',
    category: 'ai',
    title: l('Introdução à Visão Computacional', 'Introduction to Computer Vision'),
    description: l(
      'Conceitos, aplicações e principais técnicas de visão computacional.',
      'Concepts, applications and the main techniques of computer vision.',
    ),
    level: 'intermediate',
    hours: 8,
    illustration: 'ai-chip',
    demo: true,
  },
  {
    id: 'demo-git-flow',
    category: 'git',
    title: l('Fluxo de Colaboração com Git', 'Collaboration Flow with Git'),
    description: l(
      'Boas práticas de branches, pull requests e revisão de código em equipe.',
      'Best practices for branches, pull requests and team code review.',
    ),
    level: 'intermediate',
    hours: 3,
    illustration: 'git-flow',
    demo: true,
  },
  {
    id: 'demo-cv-projects',
    category: 'vision',
    title: l('Projetos Práticos em Visão Computacional', 'Hands-on Computer Vision Projects'),
    description: l(
      'Aplique os conceitos em um projeto completo, do preparo dos dados à avaliação.',
      'Apply the concepts in a complete project, from data preparation to evaluation.',
    ),
    level: 'advanced',
    hours: 10,
    illustration: 'layers',
    demo: true,
  },
];

// Ninguém começou nada: é o que a pessoa vê enquanto não há progresso real por módulo.
export const EMPTY_TRAIL_PROGRESS: TrailProgress = { modules: {}, completedItems: [] };

// Só no modo de demonstração do painel: mostra um módulo em andamento.
export const DEMO_TRAIL_PROGRESS: TrailProgress = {
  modules: { git: { status: 'in-progress', percent: 35 } },
  completedItems: ['git-intro', 'git-repos'],
};

export function moduleProgress(progress: TrailProgress, moduleId: string): ModuleProgress {
  return progress.modules[moduleId] ?? { status: 'not-started', percent: 0 };
}

export function summarizeTrail(modules: TrailModule[], progress: TrailProgress) {
  const done = modules.filter((module) => moduleProgress(progress, module.id).status === 'completed').length;
  const percent = modules.length === 0 ? 0 : Math.round((done / modules.length) * 100);
  // Próximo módulo: o primeiro que ainda não foi concluído nem está bloqueado.
  const next =
    modules.find((module) => {
      const status = moduleProgress(progress, module.id).status;
      return status !== 'completed' && status !== 'locked';
    }) ?? null;
  const totalMinutes = modules.reduce((sum, module) => sum + module.estimatedMinutes, 0);
  return { done, total: modules.length, percent, next, totalMinutes };
}
