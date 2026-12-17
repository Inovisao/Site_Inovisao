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

/*
 * Enquanto a coordenação não cadastra a trilha, este catálogo serve para ver o
 * layout. No site de verdade ele não aparece: a pessoa marcaria como estudado um
 * item que some quando a trilha real entrar. Vale no desenvolvimento e no build
 * dos testes (PUBLIC_TRILHA_EXEMPLO=true, ver scripts/e2e.sh).
 */
export const TRILHA_DE_EXEMPLO = import.meta.env.DEV || import.meta.env.PUBLIC_TRILHA_EXEMPLO === 'true';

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
  // Onde estudar este item. Sem ele, o item diz o que aprender e não onde.
  url?: string;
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
  // Cursos marcados como concluídos pela própria pessoa.
  completedCourses: string[];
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
  {
    id: 'demo-numpy-pandas',
    category: 'python',
    title: l('NumPy e Pandas Essenciais', 'NumPy and Pandas Essentials'),
    description: l(
      'Manipule tabelas e matrizes com as bibliotecas mais usadas em ciência de dados.',
      'Work with tables and arrays using the most common data science libraries.',
    ),
    level: 'beginner',
    hours: 5,
    illustration: 'python',
    demo: true,
  },
  {
    id: 'demo-dataset-annotation',
    category: 'data',
    title: l('Anotação de Conjuntos de Imagens', 'Annotating Image Datasets'),
    description: l(
      'Rotule imagens com consistência e garanta a qualidade das anotações.',
      'Label images consistently and ensure annotation quality.',
    ),
    level: 'intermediate',
    hours: 4,
    illustration: 'image-data',
    demo: true,
  },
  {
    id: 'demo-deep-learning',
    category: 'ai',
    title: l('Fundamentos de Deep Learning', 'Deep Learning Fundamentals'),
    description: l(
      'Redes neurais, treinamento e ajuste de modelos, do conceito à prática.',
      'Neural networks, training and model tuning, from concept to practice.',
    ),
    level: 'advanced',
    hours: 12,
    illustration: 'ai-chip',
    demo: true,
  },
  {
    id: 'demo-opencv',
    category: 'vision',
    title: l('Processamento de Imagens com OpenCV', 'Image Processing with OpenCV'),
    description: l(
      'Filtros, segmentação e extração de características com OpenCV.',
      'Filters, segmentation and feature extraction with OpenCV.',
    ),
    level: 'intermediate',
    hours: 6,
    illustration: 'layers',
    demo: true,
  },
  {
    id: 'demo-github-actions',
    category: 'git',
    title: l('Automação com GitHub Actions', 'Automation with GitHub Actions'),
    description: l(
      'Automatize testes e entregas dos projetos do laboratório.',
      'Automate tests and releases for the lab projects.',
    ),
    level: 'advanced',
    hours: 4,
    illustration: 'git-flow',
    demo: true,
  },
  {
    id: 'demo-data-viz',
    category: 'data',
    title: l('Visualização de Dados e Métricas', 'Data and Metrics Visualization'),
    description: l(
      'Apresente resultados com gráficos claros e métricas bem escolhidas.',
      'Present results with clear charts and well-chosen metrics.',
    ),
    level: 'beginner',
    hours: 2,
    illustration: 'image-data',
    demo: true,
  },
];

/* Pesquisa, filtros e ordenação da lista de cursos. Funções puras: valem igual
 * para os cursos de demonstração e para os cursos reais que virão do Strapi. */

export type CourseDuration = 'short' | 'medium' | 'long';
export type CourseSort = 'relevance' | 'name' | 'duration';

export const COURSE_LEVELS: CourseLevel[] = ['beginner', 'intermediate', 'advanced'];
export const COURSE_DURATIONS: CourseDuration[] = ['short', 'medium', 'long'];
export const COURSE_SORTS: CourseSort[] = ['relevance', 'name', 'duration'];
export const COURSES_PER_PAGE = 6;

// Faixas: até 3 h, de 4 a 6 h, mais de 6 h.
export function courseDuration(hours: number): CourseDuration {
  if (hours <= 3) return 'short';
  if (hours <= 6) return 'medium';
  return 'long';
}

export interface CourseQuery {
  search: string;
  category: CourseCategory | 'all';
  level: CourseLevel | 'all';
  duration: CourseDuration | 'all';
  sort: CourseSort;
}

export const EMPTY_COURSE_QUERY: CourseQuery = { search: '', category: 'all', level: 'all', duration: 'all', sort: 'relevance' };

// Sem acento e sem caixa: "visao" encontra "Visão".
const normalize = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function queryCourses(
  courses: TrailCourse[],
  query: CourseQuery,
  locale: Locale,
  categoryLabel: (category: CourseCategory) => string,
): TrailCourse[] {
  const terms = normalize(query.search).split(/\s+/).filter(Boolean);
  const matches = courses.filter((course) => {
    if (query.category !== 'all' && course.category !== query.category) return false;
    if (query.level !== 'all' && course.level !== query.level) return false;
    if (query.duration !== 'all' && courseDuration(course.hours) !== query.duration) return false;
    if (terms.length === 0) return true;
    // Cada termo casa com o começo de uma palavra: "visao" não acha "revisão".
    const words = normalize(`${course.title[locale]} ${course.description[locale]} ${categoryLabel(course.category)}`).split(/[^a-z0-9+#]+/);
    return terms.every((term) => words.some((word) => word.startsWith(term)));
  });
  // Relevância = a ordem do catálogo, que é a ordem recomendada.
  if (query.sort === 'name') return [...matches].sort((a, b) => a.title[locale].localeCompare(b.title[locale], locale));
  if (query.sort === 'duration') return [...matches].sort((a, b) => a.hours - b.hours);
  return matches;
}

// Ninguém começou nada: é o que a pessoa vê enquanto não há progresso real por módulo.
/*
 * Curso vindo do Strapi.
 *
 * A tela foi escrita para o catálogo em arquivo, onde cada texto já vem nos
 * dois idiomas; o cadastro guarda o português e, opcionalmente, o inglês. Sem
 * tradução, o inglês cai no português — melhor do que um campo vazio na tela de
 * quem escolheu English.
 */
export interface StrapiTrailCourse {
  documentId: string;
  title: string;
  titleEn?: string | null;
  description?: string | null;
  descriptionEn?: string | null;
  category?: CourseCategory | null;
  level?: CourseLevel | null;
  hours?: number | null;
  illustration?: CourseIllustration | null;
  url?: string | null;
  displayOrder?: number | null;
}

/*
 * Só http(s) vira link.
 *
 * O endereço é digitado por gente, e um "javascript:..." salvo no cadastro
 * executaria no navegador de quem clicasse no cartão. O servidor também
 * recusa (ver api/trail-course), mas a tela não confia nisso: o dado pode ter
 * entrado por outro caminho, como o admin do Strapi.
 */
export function linkSeguro(url: string | null | undefined): string | undefined {
  const texto = url?.trim();
  if (!texto) return undefined;
  try {
    const analisado = new URL(texto);
    return analisado.protocol === 'https:' || analisado.protocol === 'http:' ? analisado.href : undefined;
  } catch {
    return undefined;
  }
}

export function courseFromEntity(entity: StrapiTrailCourse): TrailCourse {
  const dois = (pt: string | null | undefined, en: string | null | undefined): Localized => ({
    'pt-BR': pt ?? '',
    en: en?.trim() ? en : (pt ?? ''),
  });

  return {
    id: entity.documentId,
    category: entity.category ?? 'data',
    title: dois(entity.title, entity.titleEn),
    description: dois(entity.description, entity.descriptionEn),
    level: entity.level ?? 'beginner',
    hours: entity.hours ?? 0,
    illustration: entity.illustration ?? 'layers',
    url: linkSeguro(entity.url),
  };
}

/*
 * Módulos e competências vindos do Strapi.
 *
 * Mesma conversão dos cursos: o cadastro guarda o português e, quando houver, o
 * inglês; a tela espera os dois. O id usado em toda a trilha é o documentId —
 * no caso do item de competência é ele que fica gravado no progresso de cada
 * pessoa, então editar o texto do item não apaga o que alguém já concluiu.
 */
export interface StrapiTrailModule {
  documentId: string;
  title: string;
  titleEn?: string | null;
  description?: string | null;
  descriptionEn?: string | null;
  icon?: ModuleIcon | null;
  featureTitle?: string | null;
  featureTitleEn?: string | null;
  featureDescription?: string | null;
  featureDescriptionEn?: string | null;
  featureIcon?: FeatureIcon | null;
  estimatedMinutes?: number | null;
  activities?: number | null;
  displayOrder?: number | null;
}

export interface StrapiTrailCompetencyItem {
  documentId: string;
  label: string;
  labelEn?: string | null;
  url?: string | null;
  displayOrder?: number | null;
}

export interface StrapiTrailCompetency {
  documentId: string;
  title: string;
  titleEn?: string | null;
  description?: string | null;
  descriptionEn?: string | null;
  icon?: CompetencyIcon | null;
  tag?: CompetencyTag | null;
  module?: { documentId: string } | null;
  items?: StrapiTrailCompetencyItem[] | null;
  displayOrder?: number | null;
}

const doisIdiomas = (pt: string | null | undefined, en: string | null | undefined): Localized => ({
  'pt-BR': pt ?? '',
  en: en?.trim() ? en : (pt ?? ''),
});

const porOrdem = <T extends { displayOrder?: number | null; documentId: string }>(a: T, b: T) =>
  (a.displayOrder ?? 0) - (b.displayOrder ?? 0) || a.documentId.localeCompare(b.documentId);

export function moduleFromEntity(entity: StrapiTrailModule): TrailModule {
  return {
    id: entity.documentId,
    title: doisIdiomas(entity.title, entity.titleEn),
    description: doisIdiomas(entity.description, entity.descriptionEn),
    icon: entity.icon ?? 'checklist',
    feature: {
      // Sem destaque próprio, o card repete o do módulo em vez de ficar vazio.
      title: doisIdiomas(entity.featureTitle ?? entity.title, entity.featureTitleEn ?? entity.titleEn),
      description: doisIdiomas(entity.featureDescription ?? entity.description, entity.featureDescriptionEn ?? entity.descriptionEn),
      icon: entity.featureIcon ?? 'github',
    },
    estimatedMinutes: entity.estimatedMinutes ?? 0,
    activities: entity.activities ?? 0,
  };
}

export function competencyFromEntity(entity: StrapiTrailCompetency): TrailCompetency {
  return {
    id: entity.documentId,
    moduleId: entity.module?.documentId ?? '',
    title: doisIdiomas(entity.title, entity.titleEn),
    description: doisIdiomas(entity.description, entity.descriptionEn),
    icon: entity.icon ?? 'branch',
    tag: entity.tag ?? 'beginner',
    items: [...(entity.items ?? [])].sort(porOrdem).map((item) => ({
      id: item.documentId,
      label: doisIdiomas(item.label, item.labelEn),
      // Só http(s) chega até aqui (o servidor recusa o resto), mas a tela não
      // confia nisso: o dado também pode ter entrado pelo admin do Strapi.
      url: item.url && /^https?:\/\//i.test(item.url) ? item.url : undefined,
    })),
  };
}

export const sortByOrder = porOrdem;

/*
 * Exercício vindo do Strapi.
 *
 * O enunciado e a dica têm par em inglês; o código, a entrada e a saída
 * esperada não: programa é programa em qualquer idioma, e traduzir a saída
 * esperada só criaria dois gabaritos para o mesmo exercício.
 */
export interface StrapiTrailExercise {
  documentId: string;
  title: string;
  titleEn?: string | null;
  statement?: string | null;
  statementEn?: string | null;
  language?: 'python' | 'cpp' | null;
  starterCode?: string | null;
  expectedOutput?: string | null;
  stdin?: string | null;
  hint?: string | null;
  hintEn?: string | null;
  competency?: { documentId: string } | null;
  displayOrder?: number | null;
}

export interface ExercicioDaTrilha {
  id: string;
  competencyId: string | null;
  titulo: Localized;
  enunciado: Localized;
  linguagem: 'python' | 'cpp';
  codigoInicial: string;
  saidaEsperada: string;
  entrada: string;
  dica: Localized;
}

export function exerciseFromEntity(entity: StrapiTrailExercise): ExercicioDaTrilha {
  const dois = (pt: string | null | undefined, en: string | null | undefined): Localized => ({
    'pt-BR': pt ?? '',
    en: en?.trim() ? en : (pt ?? ''),
  });

  return {
    id: entity.documentId,
    competencyId: entity.competency?.documentId ?? null,
    titulo: dois(entity.title, entity.titleEn),
    enunciado: dois(entity.statement, entity.statementEn),
    linguagem: entity.language ?? 'python',
    codigoInicial: entity.starterCode ?? '',
    saidaEsperada: entity.expectedOutput ?? '',
    entrada: entity.stdin ?? '',
    dica: dois(entity.hint, entity.hintEn),
  };
}

export const EMPTY_TRAIL_PROGRESS: TrailProgress = { modules: {}, completedItems: [], completedCourses: [] };

// Só no modo de demonstração do painel: mostra um módulo em andamento.
export const DEMO_TRAIL_PROGRESS: TrailProgress = {
  modules: { git: { status: 'in-progress', percent: 35 } },
  completedItems: ['git-intro', 'git-repos'],
  completedCourses: [],
};

/*
 * Monta o progresso a partir do que está gravado no cadastro da pessoa.
 *
 * O que o servidor guarda são duas listas de ids — itens de competência e
 * cursos concluídos. A porcentagem de cada módulo é contada aqui, e não
 * gravada, porque o catálogo muda: um módulo que ganha um item novo recalcula
 * sozinho, em vez de ficar eternamente em "100%" com uma etapa a mais por
 * fazer. Ids que não existem mais no catálogo são ignorados pela mesma razão.
 */
export function buildTrailProgress(
  competencies: TrailCompetency[],
  completedItems: string[],
  completedCourses: string[] = [],
): TrailProgress {
  const concluidos = new Set(completedItems);
  const total = new Map<string, number>();
  const feitos = new Map<string, number>();

  for (const competency of competencies) {
    for (const item of competency.items) {
      total.set(competency.moduleId, (total.get(competency.moduleId) ?? 0) + 1);
      if (concluidos.has(item.id)) feitos.set(competency.moduleId, (feitos.get(competency.moduleId) ?? 0) + 1);
    }
  }

  const modules: Record<string, ModuleProgress> = {};
  for (const [moduleId, quantos] of total) {
    const prontos = feitos.get(moduleId) ?? 0;
    const percent = quantos === 0 ? 0 : Math.round((prontos / quantos) * 100);
    modules[moduleId] = {
      status: prontos === 0 ? 'not-started' : prontos === quantos ? 'completed' : 'in-progress',
      percent,
    };
  }

  return { modules, completedItems, completedCourses };
}

/*
 * Progresso de UMA competência, contado dos itens dela.
 *
 * O cartão de competência mostrava o progresso do módulo. Como um módulo tem
 * várias competências, marcar um item em "Git e Conda" subia também o número
 * de "Terminal e Bash": a pessoa via avanço no que não estudou, e o cartão
 * dizia "Em andamento" sobre um assunto intocado.
 */
export function competencyProgress(progress: TrailProgress, competency: TrailCompetency): ModuleProgress {
  const concluidos = new Set(progress.completedItems);
  const total = competency.items.length;
  const prontos = competency.items.filter((item) => concluidos.has(item.id)).length;
  return {
    status: prontos === 0 ? 'not-started' : prontos === total ? 'completed' : 'in-progress',
    percent: total === 0 ? 0 : Math.round((prontos / total) * 100),
  };
}

export function moduleProgress(progress: TrailProgress, moduleId: string): ModuleProgress {
  return progress.modules[moduleId] ?? { status: 'not-started', percent: 0 };
}

/*
 * Minutos e atividades do cartão do módulo, a partir do que existe de verdade.
 *
 * Os dois campos são editáveis no cadastro, mas valem coisas diferentes:
 *
 * - "atividades" é fato contável — quantos itens e exercícios existem sob o
 *   módulo. Um número digitado à mão só pode estar certo por acaso, e envelhece
 *   no instante em que alguém acrescenta uma competência pelo portal. Aqui a
 *   contagem real sempre manda.
 * - "minutos" é juízo — quanto tempo a pessoa leva para aprender aquilo, o que
 *   contagem nenhuma produz. O que foi cadastrado manda; a estimativa abaixo só
 *   evita que o cartão anuncie "0 min" num módulo cheio de conteúdo.
 */
const MINUTOS_POR_ITEM = 8;
const MINUTOS_POR_EXERCICIO = 15;

/*
 * Competências na ordem da trilha: primeiro o módulo, depois a posição dentro
 * dele.
 *
 * A posição cadastrada é local ao módulo — quem cria a segunda competência de
 * "Visão computacional" escreve 2, não 7 —, e isso é o que faz sentido para
 * quem preenche. Ordenar só por ela misturaria os módulos: todas as segundas
 * competências do laboratório apareceriam juntas, e numa trilha a ordem é o
 * próprio conteúdo.
 */
export function sortCompetenciesByTrail(
  competencies: TrailCompetency[],
  modules: TrailModule[],
): TrailCompetency[] {
  const posicaoDoModulo = new Map(modules.map((m, i) => [m.id, i]));
  const semModulo = modules.length;
  return [...competencies].sort((a, b) => {
    const pa = posicaoDoModulo.get(a.moduleId) ?? semModulo;
    const pb = posicaoDoModulo.get(b.moduleId) ?? semModulo;
    return pa - pb;
  });
}

/*
 * Exercícios na ordem da trilha, pela competência que cada um treina.
 *
 * Mesma razão de sortCompetenciesByTrail: a posição cadastrada é local à
 * competência. Sem isto, o primeiro exercício que aparece para quem está
 * começando pode ser o de caixa delimitadora, de visão computacional, antes do
 * de média — e a pessoa conclui que a trilha é difícil demais para ela.
 */
export function sortExercisesByTrail(
  exercises: ExercicioDaTrilha[],
  competencies: TrailCompetency[],
): ExercicioDaTrilha[] {
  const posicao = new Map(competencies.map((c, i) => [c.id, i]));
  const semCompetencia = competencies.length;
  return [...exercises].sort((a, b) => {
    const pa = a.competencyId ? posicao.get(a.competencyId) ?? semCompetencia : semCompetencia;
    const pb = b.competencyId ? posicao.get(b.competencyId) ?? semCompetencia : semCompetencia;
    return pa - pb;
  });
}

export function withRealCounts(
  modules: TrailModule[],
  competencies: TrailCompetency[],
  exercises: ExercicioDaTrilha[] = [],
): TrailModule[] {
  return modules.map((module) => {
    const doModulo = competencies.filter((c) => c.moduleId === module.id);
    if (doModulo.length === 0) return module;

    const itens = doModulo.reduce((soma, c) => soma + c.items.length, 0);
    const daCompetencia = new Set(doModulo.map((c) => c.id));
    const exerciciosDoModulo = exercises.filter((e) => e.competencyId && daCompetencia.has(e.competencyId)).length;

    return {
      ...module,
      activities: itens + exerciciosDoModulo,
      estimatedMinutes:
        module.estimatedMinutes > 0
          ? module.estimatedMinutes
          : itens * MINUTOS_POR_ITEM + exerciciosDoModulo * MINUTOS_POR_EXERCICIO,
    };
  });
}

export function summarizeTrail(todos: TrailModule[], progress: TrailProgress, competencies: TrailCompetency[] = []) {
  // Módulo ainda sem conteúdo não tem como ser concluído: contá-lo deixava a trilha eterna.
  const modules = todos.filter((module) =>
    competencies.some((competency) => competency.moduleId === module.id && competency.items.length > 0),
  );
  const done = modules.filter((module) => moduleProgress(progress, module.id).status === 'completed').length;
  /*
   * O número do topo conta itens estudados, não módulos terminados.
   *
   * Contando módulos, ele ficava em 0% por semanas — um módulo são nove
   * atividades —, e dizia 0% na mesma tela em que o cartão do módulo já
   * mostrava 17%. Indicador que não se move depois do esforço ensina a
   * ignorá-lo, e dois números discordando na mesma tela ensinam a não confiar
   * em nenhum dos dois.
   */
  const itensTotais = competencies.reduce((soma, competency) => soma + competency.items.length, 0);
  const concluidos = new Set(progress.completedItems);
  const itensFeitos = competencies.reduce(
    (soma, competency) => soma + competency.items.filter((item) => concluidos.has(item.id)).length,
    0,
  );
  const percent =
    itensTotais > 0
      ? Math.round((itensFeitos / itensTotais) * 100)
      : modules.length === 0
        ? 0
        : Math.round((done / modules.length) * 100);
  // Próximo módulo: o primeiro que ainda não foi concluído nem está bloqueado.
  const next =
    modules.find((module) => {
      const status = moduleProgress(progress, module.id).status;
      return status !== 'completed' && status !== 'locked';
    }) ?? null;
  const totalMinutes = modules.reduce((sum, module) => sum + module.estimatedMinutes, 0);
  return { done, total: modules.length, percent, next, totalMinutes };
}

/**
 * Etapas que valem como entrada para quem chegou em `desde`.
 *
 * Uma etapa nova, criada pela coordenação meses depois, trancava de novo o
 * portal de quem já tinha concluído tudo. Ela aparece na trilha para todos, mas
 * só é porta de entrada para quem se cadastrou depois dela. Sem data, vale.
 */
export function etapasDeEntrada<T extends { createdAt?: string }>(etapas: T[], desde?: string): T[] {
  return etapas.filter((etapa) => !desde || !etapa.createdAt || new Date(etapa.createdAt) <= new Date(desde));
}

/*
 * A trilha de entrada é o que destranca Perfil, Visão Geral e Projetos.
 *
 * São as etapas (trail-steps): o combinado de chegada do laboratório, não o
 * estudo inteiro — exigir os 36 itens e os 7 exercícios deixaria alguém semanas
 * sem ver o próprio perfil.
 *
 * O "carregado" não é detalhe: sem ele, lista vazia querendo dizer "ainda não
 * chegou" e "não há etapa nenhuma" viram a mesma coisa. Tratar as duas como
 * pendente tranca para sempre quem entra num laboratório que não cadastrou
 * etapa alguma; tratar as duas como concluída mostra o painel inteiro por um
 * instante a quem ainda não cumpriu nada.
 */
export function trilhaDeEntradaConcluida({
  carregado,
  etapas,
  concluidas,
}: {
  carregado: boolean;
  etapas: { id: string }[];
  concluidas: string[];
}): boolean {
  if (!carregado) return false;
  return etapas.every((etapa) => concluidas.includes(etapa.id));
}
