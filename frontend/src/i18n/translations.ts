import type { Locale } from './config';

export type PeopleCategory = 'coordinator' | 'researchers' | 'volunteers';
export type PeopleFilterId = 'all' | PeopleCategory | 'formerMembers';

export interface PeopleMember {
  name: string;
  role: string;
  category: PeopleCategory;
  researchArea: string;
  image: string;
  imagePosition?: string;
  status: 'current';
}

export interface FormerPeopleMember {
  name: string;
  image: string;
  imagePosition?: string;
  academicBackground: string;
  startDate: string;
  endDate: string;
  birthDate?: string | null;
  status: 'former';
}

export interface PeopleTranslations {
  meta: { title: string; description: string };
  heading: string;
  paragraph: string;
  directoryHeading: string;
  filterLabel: string;
  filters: Array<{ id: PeopleFilterId; label: string }>;
  resultsLabel: string;
  emptyState: string;
  portraitLabel: string;
  joinCallout: {
    heading: string;
    paragraph: string;
    linkLabel: string;
    href: string;
  };
  members: PeopleMember[];
  formerMembersHeading: string;
  formerMembers: FormerPeopleMember[];
}

export type ProjectCategory = 'computerVision' | 'pibicArticles' | 'appliedResearch' | 'extension';

export interface ProjectItem {
  id: string;
  title: string;
  category: ProjectCategory;
  // Resumo curto, exibido no cartão.
  summary: string;
  // Texto completo e pontos de destaque: aparecem só no painel de detalhes.
  description: string;
  highlights: string[];
  // Integrantes que tocam o projeto, pelo nome SEM título ("Juliana Pereira").
  // O painel casa esses nomes com a lista da página de Integrantes — por isso
  // sem "Dr."/"Dra.", que mudam de idioma para idioma.
  team: string[];
  // Caminho público da capa (ex.: "/imagens/projetos/deteccao.jpg"). Vazio usa a
  // capa provisória com o ícone da categoria, como em PeopleMember.image.
  image: string;
  imagePosition?: string;
  status: 'current';
}

// Mesma estrutura da página de Integrantes (ver PeopleTranslations), com as categorias próprias de projetos.
export interface ProjectsTranslations {
  meta: { title: string; description: string };
  heading: string;
  paragraph: string;
  directoryHeading: string;
  filterLabel: string;
  filters: Array<{ id: 'all' | ProjectCategory; label: string }>;
  resultsLabel: string;
  emptyState: string;
  coverLabel: string;
  // Painel animado que abre ao clicar em um cartão.
  details: {
    // Nome acessível do cartão: "{title}" é substituído pelo título do projeto.
    openLabel: string;
    close: string;
    aboutLabel: string;
    highlightsLabel: string;
    // Equipe do projeto: cada nome leva à página de Integrantes.
    teamLabel: string;
    teamLinkLabel: string;
    teamHref: string;
  };
  joinCallout: {
    heading: string;
    paragraph: string;
    linkLabel: string;
    href: string;
  };
  items: ProjectItem[];
}

export interface Translations {
  navigation: {
    home: string;
    people: string;
    projects: string;
    mainNavigationLabel: string;
    openMenu: string;
    closeMenu: string;
    // Nome acessível do link de idioma, escrito no idioma atual, descrevendo o destino da troca.
    languageSwitchLabel: string;
    // Menu adicional (ícone de três linhas): links utilitários, à parte da navegação principal.
    moreMenu: {
      openLabel: string;
      closeLabel: string;
      cnpqDirectory: string;
      datasets: string;
      login: string;
    };
  };
  home: {
    meta: { title: string; description: string };
    hero: { label: string };
    about: { heading: string; paragraph: string };
  };
  people: PeopleTranslations;
  projects: ProjectsTranslations;
  login: {
    meta: { title: string; description: string };
    form: {
      heading: string;
      usernameLabel: string;
      usernamePlaceholder: string;
      passwordLabel: string;
      passwordPlaceholder: string;
      forgotPassword: string;
      submit: string;
      noAccount: string;
      registerNow: string;
      terms: string;
    };
  };
}

// Dicionário central de textos do site. Para adicionar um idioma novo, inclua uma
// chave em Locale (config.ts) e um objeto aqui com exatamente as mesmas chaves de
// Translations — o TypeScript aponta qualquer texto faltando. Nomes próprios
// (INOVISÃO, UCDB, Universidade Católica Dom Bosco) permanecem iguais nos dois idiomas.
export const translations: Record<Locale, Translations> = {
  en: {
    navigation: {
      home: 'Home',
      people: 'People',
      projects: 'Projects',
      mainNavigationLabel: 'Main navigation',
      openMenu: 'Open menu',
      closeMenu: 'Close menu',
      languageSwitchLabel: 'Switch to Portuguese (Brazil)',
      moreMenu: {
        openLabel: 'Open additional links menu',
        closeLabel: 'Close additional links menu',
        cnpqDirectory: 'CNPQ Directory',
        datasets: 'Datasets',
        login: 'Login',
      },
    },
    home: {
      meta: {
        title: 'Inovisão — Computer Vision and Artificial Intelligence Laboratory',
        description:
          'Inovisão is the Computer Vision and Artificial Intelligence laboratory at Universidade Católica Dom Bosco (UCDB), in Campo Grande, Brazil.',
      },
      hero: { label: 'Feature section' },
      about: {
        heading: 'About Inovisão',
        paragraph:
          "Inovisão is the Computer Vision and Artificial Intelligence laboratory at Universidade Católica Dom Bosco (UCDB), in Campo Grande, Mato Grosso do Sul. (This section is provisional and will eventually be integrated with Strapi to showcase the laboratory's team, projects, and publications.)",
      },
    },
    people: {
      meta: {
        title: 'Inovisão — People',
        description: 'Meet the researchers, professors, and students of the Inovisão laboratory.',
      },
      heading: 'People',
      paragraph: "Meet Inovisão's coordinators, researchers, and volunteers.",
      directoryHeading: 'People directory',
      filterLabel: 'Filter people by role',
      filters: [
        { id: 'all', label: 'All' },
        { id: 'coordinator', label: 'Coordinator' },
        { id: 'researchers', label: 'Researchers' },
        { id: 'volunteers', label: 'Volunteers' },
        { id: 'formerMembers', label: 'Former Members' },
      ],
      resultsLabel: '{count} members are displayed.',
      emptyState: 'There are no members in this category at the moment.',
      portraitLabel: 'Portrait of {name}',
      joinCallout: {
        heading: 'Want to be part of Inovisão?',
        paragraph: 'We are always looking for people passionate about research and technology.',
        linkLabel: 'Learn more',
        href: '/projects',
      },
      members: [
        {
          name: 'Prof. Dr. Rafael Martins',
          role: 'Coordinator',
          category: 'coordinator',
          researchArea: 'Computer Vision and Machine Learning',
          image: '',
          status: 'current',
        },
        {
          name: 'Dr. Juliana Pereira',
          role: 'Postdoctoral Researcher',
          category: 'researchers',
          researchArea: 'Computer Vision and Pattern Recognition',
          image: '',
          status: 'current',
        },
        {
          name: 'Dr. Lucas Andrade',
          role: 'Postdoctoral Researcher',
          category: 'researchers',
          researchArea: '3D Vision and Computational Perception',
          image: '',
          status: 'current',
        },
        {
          name: 'Camila Souza',
          role: 'PIBIC Researcher',
          category: 'researchers',
          researchArea: 'Image Segmentation and Deep Learning',
          image: '',
          status: 'current',
        },
        {
          name: 'Bruno Oliveira',
          role: 'Doctoral Researcher',
          category: 'researchers',
          researchArea: 'Computer Vision and Deep Learning',
          image: '',
          status: 'current',
        },
        {
          name: 'Mariana Costa',
          role: 'PIBIC Researcher',
          category: 'researchers',
          researchArea: 'Software Engineering and Data Processing',
          image: '',
          status: 'current',
        },
        {
          name: 'Gabriel Alves',
          role: 'Volunteer',
          category: 'volunteers',
          researchArea: 'Applied Artificial Intelligence and Data Science',
          image: '',
          status: 'current',
        },
        {
          name: 'Ana Beatriz Lima',
          role: 'Doctoral Researcher',
          category: 'researchers',
          researchArea: 'Medical Image Analysis and Deep Learning',
          image: '',
          status: 'current',
        },
        {
          name: 'Felipe Rocha',
          role: 'PIBIC Researcher',
          category: 'researchers',
          researchArea: 'Visual Computing and Scientific Data',
          image: '',
          status: 'current',
        },
        {
          name: 'Larissa Mendes',
          role: 'Volunteer',
          category: 'volunteers',
          researchArea: 'Applied Computer Vision and Prototyping',
          image: '',
          status: 'current',
        },
      ],
      formerMembersHeading: 'Former Members',
      formerMembers: [
        {
          name: 'Eduardo Nunes',
          image: '',
          academicBackground: 'Bachelor in Computer Science',
          startDate: 'Feb/2024',
          endDate: 'Nov/2025',
          status: 'former',
        },
        {
          name: 'Helena Barros',
          image: '',
          academicBackground: 'Master in Computer Science',
          startDate: 'Mar/2023',
          endDate: 'Dec/2024',
          status: 'former',
        },
        {
          name: 'Thiago Ramos',
          image: '',
          academicBackground: 'PhD in Computer Engineering',
          startDate: 'Aug/2022',
          endDate: 'Jul/2025',
          status: 'former',
        },
        {
          name: 'Renata Freitas',
          image: '',
          academicBackground: 'Bachelor in Computer Science and PhD in Engineering',
          startDate: 'Jan/2021',
          endDate: 'Jun/2023',
          status: 'former',
        },
        {
          name: 'Marcelo Vieira',
          image: '',
          academicBackground: 'Postdoctoral Researcher in Systems Analysis and Development',
          startDate: 'Apr/2020',
          endDate: 'Feb/2022',
          status: 'former',
        },
        {
          name: 'Sofia Almeida',
          image: '',
          academicBackground: 'Master in Artificial Intelligence',
          startDate: 'Sep/2021',
          endDate: 'May/2024',
          status: 'former',
        },
      ],
    },
    projects: {
      meta: {
        title: 'Inovisão — Projects',
        description: 'Explore the research projects developed at the Inovisão laboratory.',
      },
      heading: 'Projects',
      paragraph:
        "Explore INOVISÃO's main research, computer vision, and undergraduate research (PIBIC) projects.",
      directoryHeading: 'Projects directory',
      filterLabel: 'Filter projects by area',
      filters: [
        { id: 'all', label: 'All' },
        { id: 'computerVision', label: 'Computer Vision' },
        { id: 'pibicArticles', label: 'PIBIC Articles' },
        { id: 'appliedResearch', label: 'Applied Research' },
        { id: 'extension', label: 'Extension' },
      ],
      resultsLabel: '{count} projects are displayed.',
      emptyState: 'There are no projects in this category at the moment.',
      coverLabel: 'Cover image of {title}',
      details: {
        openLabel: 'See details about {title}',
        close: 'Close details',
        aboutLabel: 'About the project',
        highlightsLabel: 'Highlights',
        teamLabel: 'Team',
        teamLinkLabel: 'See {name} on the People page',
        teamHref: '/people',
      },
      joinCallout: {
        heading: 'Want to collaborate on an Inovisão project?',
        paragraph: 'We are always open to new ideas, partnerships, and research initiatives.',
        linkLabel: 'Learn more',
        href: '/people',
      },
      items: [
        {
          id: 'real-time-object-detection',
          title: 'Real-Time Object Detection',
          category: 'computerVision',
          summary: 'Models for identifying and tracking objects in images and videos.',
          description:
            'Development and evaluation of detection architectures able to run in real time over urban scenes, with an emphasis on tracking under occlusion and variable lighting.',
          highlights: ['Detection and tracking in video', 'Inference on embedded hardware', 'Annotated urban scene datasets'],
          team: ['Rafael Martins', 'Lucas Andrade', 'Bruno Oliveira'],
          image: '',
          status: 'current',
        },
        {
          id: 'intelligent-image-segmentation',
          title: 'Intelligent Image Segmentation',
          category: 'appliedResearch',
          summary: 'Studies with neural networks for the segmentation of scenes and visual structures.',
          description:
            'Semantic segmentation applied to aerial and terrestrial images, supporting the analysis of vegetation, crops, and land use.',
          highlights: ['Segmentation of aerial imagery', 'Support for agricultural analysis', 'Comparison between network architectures'],
          team: ['Juliana Pereira', 'Camila Souza'],
          image: '',
          status: 'current',
        },
        {
          id: 'pattern-recognition',
          title: 'Pattern Recognition',
          category: 'computerVision',
          summary: 'Classification and analysis of patterns supporting research and solutions.',
          description:
            'Classification techniques applied to biological and industrial data, from feature extraction to the validation of the resulting models.',
          highlights: ['Automatic species classification', 'Feature extraction', 'Validation and error metrics'],
          team: ['Juliana Pereira', 'Gabriel Alves'],
          image: '',
          status: 'current',
        },
        {
          id: 'pibic-articles-2026',
          title: 'PIBIC Articles 2026',
          category: 'pibicArticles',
          summary: 'Scientific output with results, methodologies, and undergraduate research reports.',
          description:
            'Collection of articles and reports produced by the laboratory’s undergraduate research fellows, covering the methodology, experiments, and results of the cycle.',
          highlights: ['Undergraduate research reports', 'Published articles', 'Documented methodologies'],
          team: ['Rafael Martins', 'Camila Souza', 'Gabriel Alves'],
          image: '',
          status: 'current',
        },
        {
          id: '3d-vision-and-reconstruction',
          title: '3D Vision and Reconstruction',
          category: 'appliedResearch',
          summary: 'Projects on spatial perception, depth, and three-dimensional reconstruction.',
          description:
            'Reconstruction of environments from image sets and depth sensors, with applications in mapping and autonomous navigation.',
          highlights: ['Reconstruction from point clouds', 'Depth estimation', 'Mapping of indoor environments'],
          team: ['Lucas Andrade', 'Bruno Oliveira'],
          image: '',
          status: 'current',
        },
        {
          id: 'deep-learning-for-visual-analysis',
          title: 'Deep Learning for Visual Analysis',
          category: 'extension',
          summary: 'Deep learning applications in research and innovation scenarios.',
          description:
            'Extension initiative that brings deep learning models to partner demands, turning laboratory research into applicable tools.',
          highlights: ['Partnerships with external institutions', 'Training sessions and workshops', 'Prototypes for real-world demands'],
          team: ['Rafael Martins', 'Mariana Costa'],
          image: '',
          status: 'current',
        },
      ],
    },
    login: {
      meta: {
        title: 'Inovisão — Login',
        description: 'Login to the Inovisão members area.',
      },
      form: {
        heading: 'Login',
        usernameLabel: 'Username',
        usernamePlaceholder: 'Enter your username',
        passwordLabel: 'Password',
        passwordPlaceholder: 'Enter your password',
        forgotPassword: 'Forgot password?',
        submit: 'Continue',
        noAccount: "Don't have an account?",
        registerNow: 'Register Now',
        terms: 'Terms & Services',
      },
    },
  },

  'pt-BR': {
    navigation: {
      home: 'Início',
      people: 'Integrantes',
      projects: 'Projetos',
      mainNavigationLabel: 'Navegação principal',
      openMenu: 'Abrir menu',
      closeMenu: 'Fechar menu',
      languageSwitchLabel: 'Mudar idioma para inglês',
      moreMenu: {
        openLabel: 'Abrir menu de links adicionais',
        closeLabel: 'Fechar menu de links adicionais',
        cnpqDirectory: 'Diretório CNPQ',
        datasets: 'Datasets',
        login: 'Login',
      },
    },
    home: {
      meta: {
        title: 'Inovisão — Laboratório de Visão Computacional e Inteligência Artificial',
        description:
          'O Inovisão é o laboratório de Visão Computacional e Inteligência Artificial da Universidade Católica Dom Bosco (UCDB), em Campo Grande, MS.',
      },
      hero: { label: 'Seção de destaque' },
      about: {
        heading: 'Sobre o Inovisão',
        paragraph:
          'O Inovisão é o laboratório de Visão Computacional e Inteligência Artificial da Universidade Católica Dom Bosco (UCDB), em Campo Grande, Mato Grosso do Sul. (Esta seção é provisória e será futuramente integrada ao Strapi para apresentar a equipe, os projetos e as publicações do laboratório.)',
      },
    },
    people: {
      meta: {
        title: 'Inovisão — Integrantes',
        description: 'Conheça os pesquisadores, professores e estudantes do laboratório Inovisão.',
      },
      heading: 'Integrantes',
      paragraph: 'Conheça os coordenadores, pesquisadores e voluntários do Inovisão.',
      directoryHeading: 'Diretório de integrantes',
      filterLabel: 'Filtrar integrantes por função',
      filters: [
        { id: 'all', label: 'Todos' },
        { id: 'coordinator', label: 'Coordenador' },
        { id: 'researchers', label: 'Pesquisadores' },
        { id: 'volunteers', label: 'Voluntários' },
        { id: 'formerMembers', label: 'Membros Anteriores' },
      ],
      resultsLabel: '{count} integrantes exibidos.',
      emptyState: 'Não há integrantes nesta categoria no momento.',
      portraitLabel: 'Retrato de {name}',
      joinCallout: {
        heading: 'Quer fazer parte do Inovisão?',
        paragraph: 'Estamos sempre em busca de pessoas apaixonadas por pesquisa e tecnologia.',
        linkLabel: 'Saiba mais',
        href: '/pt-br/projetos',
      },
      members: [
        {
          name: 'Prof. Dr. Rafael Martins',
          role: 'Coordenador',
          category: 'coordinator',
          researchArea: 'Visão Computacional e Aprendizado de Máquina',
          image: '',
          status: 'current',
        },
        {
          name: 'Dra. Juliana Pereira',
          role: 'Pesquisadora de Pós-Doutorado',
          category: 'researchers',
          researchArea: 'Visão Computacional e Reconhecimento de Padrões',
          image: '',
          status: 'current',
        },
        {
          name: 'Dr. Lucas Andrade',
          role: 'Pesquisador de Pós-Doutorado',
          category: 'researchers',
          researchArea: 'Visão 3D e Percepção Computacional',
          image: '',
          status: 'current',
        },
        {
          name: 'Camila Souza',
          role: 'Pesquisadora de PIBIC',
          category: 'researchers',
          researchArea: 'Segmentação de Imagens e Aprendizado Profundo',
          image: '',
          status: 'current',
        },
        {
          name: 'Bruno Oliveira',
          role: 'Pesquisador de Doutorado',
          category: 'researchers',
          researchArea: 'Visão Computacional e Aprendizado Profundo',
          image: '',
          status: 'current',
        },
        {
          name: 'Mariana Costa',
          role: 'Pesquisadora PIBIC',
          category: 'researchers',
          researchArea: 'Engenharia de Software e Processamento de Dados',
          image: '',
          status: 'current',
        },
        {
          name: 'Gabriel Alves',
          role: 'Voluntário',
          category: 'volunteers',
          researchArea: 'Inteligência Artificial Aplicada e Ciência de Dados',
          image: '',
          status: 'current',
        },
        {
          name: 'Ana Beatriz Lima',
          role: 'Pesquisadora de Doutorado',
          category: 'researchers',
          researchArea: 'Análise de Imagens Médicas e Aprendizado Profundo',
          image: '',
          status: 'current',
        },
        {
          name: 'Felipe Rocha',
          role: 'Pesquisador PIBIC',
          category: 'researchers',
          researchArea: 'Computação Visual e Dados Científicos',
          image: '',
          status: 'current',
        },
        {
          name: 'Larissa Mendes',
          role: 'Voluntária',
          category: 'volunteers',
          researchArea: 'Visão Computacional Aplicada e Prototipagem',
          image: '',
          status: 'current',
        },
      ],
      formerMembersHeading: 'Membros Anteriores',
      formerMembers: [
        {
          name: 'Eduardo Nunes',
          image: '',
          academicBackground: 'Bacharel em Ciência da Computação',
          startDate: 'Fev/2024',
          endDate: 'Nov/2025',
          status: 'former',
        },
        {
          name: 'Helena Barros',
          image: '',
          academicBackground: 'Mestre em Ciência da Computação',
          startDate: 'Mar/2023',
          endDate: 'Dez/2024',
          status: 'former',
        },
        {
          name: 'Thiago Ramos',
          image: '',
          academicBackground: 'Doutor em Engenharia da Computação',
          startDate: 'Ago/2022',
          endDate: 'Jul/2025',
          status: 'former',
        },
        {
          name: 'Renata Freitas',
          image: '',
          academicBackground: 'Bacharel em Ciência da Computação e Doutora em Engenharia',
          startDate: 'Jan/2021',
          endDate: 'Jun/2023',
          status: 'former',
        },
        {
          name: 'Marcelo Vieira',
          image: '',
          academicBackground: 'Pós-Doutorado em Análise e Desenvolvimento de Sistemas',
          startDate: 'Abr/2020',
          endDate: 'Fev/2022',
          status: 'former',
        },
        {
          name: 'Sofia Almeida',
          image: '',
          academicBackground: 'Mestre em Inteligência Artificial',
          startDate: 'Set/2021',
          endDate: 'Mai/2024',
          status: 'former',
        },
      ],
    },
    projects: {
      meta: {
        title: 'Inovisão — Projetos',
        description: 'Conheça os projetos de pesquisa desenvolvidos no laboratório Inovisão.',
      },
      heading: 'Projetos',
      paragraph:
        'Conheça os principais projetos de pesquisa, visão computacional e artigos PIBIC do INOVISÃO.',
      directoryHeading: 'Diretório de projetos',
      filterLabel: 'Filtrar projetos por área',
      filters: [
        { id: 'all', label: 'Todos' },
        { id: 'computerVision', label: 'Visão Computacional' },
        { id: 'pibicArticles', label: 'Artigos PIBIC' },
        { id: 'appliedResearch', label: 'Pesquisa Aplicada' },
        { id: 'extension', label: 'Extensão' },
      ],
      resultsLabel: '{count} projetos são exibidos.',
      emptyState: 'Não há projetos nesta categoria no momento.',
      coverLabel: 'Imagem de capa de {title}',
      details: {
        openLabel: 'Ver detalhes de {title}',
        close: 'Fechar detalhes',
        aboutLabel: 'Sobre o projeto',
        highlightsLabel: 'Destaques',
        teamLabel: 'Equipe',
        teamLinkLabel: 'Ver {name} na página de Integrantes',
        teamHref: '/pt-br/integrantes',
      },
      joinCallout: {
        heading: 'Quer colaborar com um projeto do Inovisão?',
        paragraph: 'Estamos sempre abertos a novas ideias, parcerias e iniciativas de pesquisa.',
        linkLabel: 'Saiba mais',
        href: '/pt-br/integrantes',
      },
      items: [
        {
          id: 'real-time-object-detection',
          title: 'Detecção de Objetos em Tempo Real',
          category: 'computerVision',
          summary: 'Modelos para identificação e rastreamento de objetos em imagens e vídeos.',
          description:
            'Desenvolvimento e avaliação de arquiteturas de detecção capazes de rodar em tempo real sobre cenas urbanas, com ênfase em rastreamento sob oclusão e iluminação variável.',
          highlights: ['Detecção e rastreamento em vídeo', 'Inferência em hardware embarcado', 'Bases anotadas de cenas urbanas'],
          team: ['Rafael Martins', 'Lucas Andrade', 'Bruno Oliveira'],
          image: '',
          status: 'current',
        },
        {
          id: 'intelligent-image-segmentation',
          title: 'Segmentação Inteligente de Imagens',
          category: 'appliedResearch',
          summary: 'Estudos com redes neurais para segmentação de cenas e estruturas visuais.',
          description:
            'Segmentação semântica aplicada a imagens aéreas e terrestres, apoiando a análise de vegetação, cultivos e uso do solo.',
          highlights: ['Segmentação de imagens aéreas', 'Apoio à análise agrícola', 'Comparação entre arquiteturas de rede'],
          team: ['Juliana Pereira', 'Camila Souza'],
          image: '',
          status: 'current',
        },
        {
          id: 'pattern-recognition',
          title: 'Reconhecimento de Padrões',
          category: 'computerVision',
          summary: 'Classificação e análise de padrões para apoio a pesquisas e soluções.',
          description:
            'Técnicas de classificação aplicadas a dados biológicos e industriais, da extração de características à validação dos modelos resultantes.',
          highlights: ['Classificação automática de espécies', 'Extração de características', 'Validação e métricas de erro'],
          team: ['Juliana Pereira', 'Gabriel Alves'],
          image: '',
          status: 'current',
        },
        {
          id: 'pibic-articles-2026',
          title: 'Artigos PIBIC 2026',
          category: 'pibicArticles',
          summary: 'Produção científica com resultados, metodologias e relatórios de iniciação científica.',
          description:
            'Conjunto de artigos e relatórios produzidos pelos bolsistas de iniciação científica do laboratório, cobrindo metodologia, experimentos e resultados do ciclo.',
          highlights: ['Relatórios de iniciação científica', 'Artigos publicados', 'Metodologias documentadas'],
          team: ['Rafael Martins', 'Camila Souza', 'Gabriel Alves'],
          image: '',
          status: 'current',
        },
        {
          id: '3d-vision-and-reconstruction',
          title: 'Visão 3D e Reconstrução',
          category: 'appliedResearch',
          summary: 'Projetos com percepção espacial, profundidade e reconstrução tridimensional.',
          description:
            'Reconstrução de ambientes a partir de conjuntos de imagens e sensores de profundidade, com aplicações em mapeamento e navegação autônoma.',
          highlights: ['Reconstrução por nuvem de pontos', 'Estimativa de profundidade', 'Mapeamento de ambientes internos'],
          team: ['Lucas Andrade', 'Bruno Oliveira'],
          image: '',
          status: 'current',
        },
        {
          id: 'deep-learning-for-visual-analysis',
          title: 'Deep Learning para Análise Visual',
          category: 'extension',
          summary: 'Aplicações de aprendizado profundo em cenários de pesquisa e inovação.',
          description:
            'Iniciativa de extensão que leva modelos de aprendizado profundo a demandas de parceiros, transformando a pesquisa do laboratório em ferramentas aplicáveis.',
          highlights: ['Parcerias com instituições externas', 'Capacitações e oficinas', 'Protótipos para demandas reais'],
          team: ['Rafael Martins', 'Mariana Costa'],
          image: '',
          status: 'current',
        },
      ],
    },
    login: {
      meta: {
        title: 'Inovisão — Login',
        description: 'Faça login na área de integrantes do Inovisão.',
      },
      form: {
        heading: 'Login',
        usernameLabel: 'Usuário',
        usernamePlaceholder: 'Digite seu usuário',
        passwordLabel: 'Senha',
        passwordPlaceholder: 'Digite sua senha',
        forgotPassword: 'Esqueceu a senha?',
        submit: 'Avançar',
        noAccount: 'Não possui uma conta?',
        registerNow: 'Cadastre-se',
        terms: 'Termos e Serviços',
      },
    },
  },
};
