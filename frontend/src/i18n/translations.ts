import type { Locale } from './config';

export type PeopleCategory = 'coordinator' | 'researchers' | 'volunteers' | 'scholarshipHolders' | 'collaborators';

export interface PeopleMember {
  name: string;
  role: string;
  category: PeopleCategory;
  researchArea: string;
  image: string;
  imagePosition?: string;
  status: 'current';
}

export interface PeopleTranslations {
  meta: { title: string; description: string };
  heading: string;
  paragraph: string;
  directoryHeading: string;
  filterLabel: string;
  filters: Array<{ id: 'all' | PeopleCategory; label: string }>;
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
  projects: {
    meta: { title: string; description: string };
    heading: string;
    paragraph: string;
  };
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
      paragraph: "Meet Inovisão's researchers, scholarship holders, volunteers, and collaborators.",
      directoryHeading: 'People directory',
      filterLabel: 'Filter people by role',
      filters: [
        { id: 'all', label: 'All' },
        { id: 'coordinator', label: 'Coordinator' },
        { id: 'researchers', label: 'Researchers' },
        { id: 'volunteers', label: 'Volunteers' },
        { id: 'scholarshipHolders', label: 'Scholarship Holders' },
        { id: 'collaborators', label: 'Collaborators' },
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
          role: 'Researcher',
          category: 'researchers',
          researchArea: 'Computer Vision and Pattern Recognition',
          image: '',
          status: 'current',
        },
        {
          name: 'Dr. Lucas Andrade',
          role: 'Researcher',
          category: 'researchers',
          researchArea: '3D Vision and Computational Perception',
          image: '',
          status: 'current',
        },
        {
          name: 'Camila Souza',
          role: "Master's Research Fellow",
          category: 'scholarshipHolders',
          researchArea: 'Image Segmentation and Deep Learning',
          image: '',
          status: 'current',
        },
        {
          name: 'Bruno Oliveira',
          role: 'Doctoral Research Fellow',
          category: 'scholarshipHolders',
          researchArea: 'Computer Vision and Deep Learning',
          image: '',
          status: 'current',
        },
        {
          name: 'Mariana Costa',
          role: 'Collaborating Software Developer',
          category: 'collaborators',
          researchArea: 'Software Engineering and Data Processing',
          image: '',
          status: 'current',
        },
        {
          name: 'Gabriel Alves',
          role: 'Research Volunteer',
          category: 'volunteers',
          researchArea: 'Applied Artificial Intelligence and Data Science',
          image: '',
          status: 'current',
        },
      ],
    },
    projects: {
      meta: {
        title: 'Inovisão — Projects',
        description: 'Explore the research projects developed at the Inovisão laboratory.',
      },
      heading: 'Projects',
      paragraph: "This page is under construction. You will soon find Inovisão's research projects here.",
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
      paragraph: 'Conheça os pesquisadores, bolsistas, voluntários e colaboradores do Inovisão.',
      directoryHeading: 'Diretório de integrantes',
      filterLabel: 'Filtrar integrantes por função',
      filters: [
        { id: 'all', label: 'Todos' },
        { id: 'coordinator', label: 'Coordenador' },
        { id: 'researchers', label: 'Pesquisadores' },
        { id: 'volunteers', label: 'Voluntários' },
        { id: 'scholarshipHolders', label: 'Bolsistas' },
        { id: 'collaborators', label: 'Colaboradores' },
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
          role: 'Pesquisadora',
          category: 'researchers',
          researchArea: 'Visão Computacional e Reconhecimento de Padrões',
          image: '',
          status: 'current',
        },
        {
          name: 'Dr. Lucas Andrade',
          role: 'Pesquisador',
          category: 'researchers',
          researchArea: 'Visão 3D e Percepção Computacional',
          image: '',
          status: 'current',
        },
        {
          name: 'Camila Souza',
          role: 'Bolsista de Mestrado',
          category: 'scholarshipHolders',
          researchArea: 'Segmentação de Imagens e Aprendizado Profundo',
          image: '',
          status: 'current',
        },
        {
          name: 'Bruno Oliveira',
          role: 'Bolsista de Doutorado',
          category: 'scholarshipHolders',
          researchArea: 'Visão Computacional e Aprendizado Profundo',
          image: '',
          status: 'current',
        },
        {
          name: 'Mariana Costa',
          role: 'Desenvolvedora Colaboradora',
          category: 'collaborators',
          researchArea: 'Engenharia de Software e Processamento de Dados',
          image: '',
          status: 'current',
        },
        {
          name: 'Gabriel Alves',
          role: 'Voluntário de Pesquisa',
          category: 'volunteers',
          researchArea: 'Inteligência Artificial Aplicada e Ciência de Dados',
          image: '',
          status: 'current',
        },
      ],
    },
    projects: {
      meta: {
        title: 'Inovisão — Projetos',
        description: 'Conheça os projetos de pesquisa desenvolvidos no laboratório Inovisão.',
      },
      heading: 'Projetos',
      paragraph: 'Esta página está em construção. Em breve você encontrará aqui os projetos de pesquisa do Inovisão.',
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
