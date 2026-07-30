import type { Locale } from './config';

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
  people: {
    meta: { title: string; description: string };
    heading: string;
    paragraph: string;
    // Filtros por categoria (ver PersonCategory em data/people.ts).
    filters: { all: string; researchers: string; scholars: string; collaborators: string };
    grid: {
      // Nome acessível do cartão: "%s" é substituído pelo nome do integrante.
      openDetails: string;
      empty: string;
    };
    // Painel animado que abre ao clicar em um integrante.
    details: { close: string; areaLabel: string; aboutLabel: string; email: string; lattes: string };
    cta: { heading: string; paragraph: string; action: string };
  };
  // Mesma estrutura (e mesmo layout) da página de Integrantes, com as categorias próprias de projetos.
  projects: {
    meta: { title: string; description: string };
    heading: string;
    paragraph: string;
    // Filtros por categoria (ver ProjectCategory em data/projects.ts).
    filters: { all: string; computerVision: string; pibic: string; appliedResearch: string; extension: string };
    grid: {
      // Nome acessível do cartão: "%s" é substituído pelo título do projeto.
      openDetails: string;
      empty: string;
    };
    details: { close: string; aboutLabel: string; highlightsLabel: string; link: string };
    cta: { heading: string; paragraph: string; action: string };
  };
  login: {
    meta: { title: string; description: string };
    // Botão de voltar (canto superior esquerdo): a página de login não tem a
    // barra de navegação, então este é o único caminho de volta para o site.
    back: string;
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
  // Cadastro: mesma estrutura (e mesmo layout visual) da página de login.
  register: {
    meta: { title: string; description: string };
    back: string;
    form: {
      heading: string;
      nameLabel: string;
      namePlaceholder: string;
      emailLabel: string;
      emailPlaceholder: string;
      passwordLabel: string;
      passwordPlaceholder: string;
      submit: string;
      // Caminho inverso do par login/cadastro: leva de volta ao login.
      haveAccount: string;
      signIn: string;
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
      paragraph: 'Meet the researchers, scholarship holders, and collaborators of the Computer Vision Laboratory.',
      filters: {
        all: 'All',
        researchers: 'Researchers',
        scholars: 'Scholarship holders',
        collaborators: 'Collaborators',
      },
      grid: {
        openDetails: 'See details about %s',
        empty: 'No members in this category yet.',
      },
      details: {
        close: 'Close details',
        areaLabel: 'Area of expertise',
        aboutLabel: 'About',
        email: 'E-mail',
        lattes: 'Lattes CV',
      },
      cta: {
        heading: 'Want to be part of Inovisão?',
        paragraph: 'We are always looking for people passionate about research and technology.',
        action: 'Learn more',
      },
    },
    projects: {
      meta: {
        title: 'Inovisão — Projects',
        description: 'Explore the research projects developed at the Inovisão laboratory.',
      },
      heading: 'Projects',
      paragraph:
        'Explore the main research, computer vision, and PIBIC projects of the Computer Vision Laboratory.',
      filters: {
        all: 'All',
        computerVision: 'Computer Vision',
        pibic: 'PIBIC Papers',
        appliedResearch: 'Applied Research',
        extension: 'Extension',
      },
      grid: {
        openDetails: 'See details about %s',
        empty: 'No projects in this category yet.',
      },
      details: {
        close: 'Close details',
        aboutLabel: 'About the project',
        highlightsLabel: 'Highlights',
        link: 'Visit the project',
      },
      cta: {
        heading: 'Want to collaborate on an Inovisão project?',
        paragraph: 'We are always open to new ideas, partnerships, and research initiatives.',
        action: 'Learn more',
      },
    },
    login: {
      meta: {
        title: 'Inovisão — Login',
        description: 'Login to the Inovisão members area.',
      },
      back: 'Back',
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
    register: {
      meta: {
        title: 'Inovisão — Register',
        description: 'Create an account to access the Inovisão members area.',
      },
      back: 'Back',
      form: {
        heading: 'Register',
        nameLabel: 'Full name',
        namePlaceholder: 'Enter your full name',
        emailLabel: 'E-mail',
        emailPlaceholder: 'Enter your e-mail',
        passwordLabel: 'Password',
        passwordPlaceholder: 'Create a password',
        submit: 'Create account',
        haveAccount: 'Already have an account?',
        signIn: 'Sign in',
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
      paragraph: 'Conheça os pesquisadores, bolsistas e colaboradores do Laboratório de Visão Computacional.',
      filters: {
        all: 'Todos',
        researchers: 'Pesquisadores',
        scholars: 'Bolsistas',
        collaborators: 'Colaboradores',
      },
      grid: {
        openDetails: 'Ver detalhes de %s',
        empty: 'Nenhum integrante nesta categoria por enquanto.',
      },
      details: {
        close: 'Fechar detalhes',
        areaLabel: 'Área de atuação',
        aboutLabel: 'Sobre',
        email: 'E-mail',
        lattes: 'Currículo Lattes',
      },
      cta: {
        heading: 'Quer fazer parte do Inovisão?',
        paragraph: 'Estamos sempre em busca de pessoas apaixonadas por pesquisa e tecnologia.',
        action: 'Saiba mais',
      },
    },
    projects: {
      meta: {
        title: 'Inovisão — Projetos',
        description: 'Conheça os projetos de pesquisa desenvolvidos no laboratório Inovisão.',
      },
      heading: 'Projetos',
      paragraph:
        'Conheça os principais projetos de pesquisa, visão computacional e artigos PIBIC do Laboratório de Visão Computacional.',
      filters: {
        all: 'Todos',
        computerVision: 'Visão Computacional',
        pibic: 'Artigos PIBIC',
        appliedResearch: 'Pesquisa Aplicada',
        extension: 'Extensão',
      },
      grid: {
        openDetails: 'Ver detalhes de %s',
        empty: 'Nenhum projeto nesta categoria por enquanto.',
      },
      details: {
        close: 'Fechar detalhes',
        aboutLabel: 'Sobre o projeto',
        highlightsLabel: 'Destaques',
        link: 'Acessar o projeto',
      },
      cta: {
        heading: 'Quer colaborar com um projeto do Inovisão?',
        paragraph: 'Estamos sempre abertos a novas ideias, parcerias e iniciativas de pesquisa.',
        action: 'Saiba mais',
      },
    },
    login: {
      meta: {
        title: 'Inovisão — Login',
        description: 'Faça login na área de integrantes do Inovisão.',
      },
      back: 'Voltar',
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
    register: {
      meta: {
        title: 'Inovisão — Cadastro',
        description: 'Crie uma conta para acessar a área de integrantes do Inovisão.',
      },
      back: 'Voltar',
      form: {
        heading: 'Cadastro',
        nameLabel: 'Nome completo',
        namePlaceholder: 'Digite seu nome completo',
        emailLabel: 'E-mail',
        emailPlaceholder: 'Digite seu e-mail',
        passwordLabel: 'Senha',
        passwordPlaceholder: 'Crie uma senha',
        submit: 'Criar conta',
        haveAccount: 'Já possui uma conta?',
        signIn: 'Entrar',
      },
    },
  },
};
