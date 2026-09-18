import type { Locale } from './config';
import type { PeopleCategory, ProjectCategory } from '../types/content';

// ---------------------------------------------------------------------------
// Este arquivo guarda APENAS textos de interface (títulos, rótulos, mensagens).
// Conteúdo — integrantes, projetos e agenda — não mora aqui: vem do Strapi, do
// que os próprios integrantes cadastram no painel (ver src/lib/strapi.ts).
// ---------------------------------------------------------------------------

// Mensagens de carregamento/erro usadas por todo bloco que busca dados no Strapi.
export interface DataStateTranslations {
  loading: string;
  error: string;
  retry: string;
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
  formerMembersHeading: string;
  states: DataStateTranslations;
}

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
  states: DataStateTranslations;
}

// Rótulos de um formulário de cadastro do painel. Os campos em si são descritos
// em cada formulário; aqui ficam só os textos.
export interface DashboardFormTranslations {
  heading: string;
  emptyState: string;
  newLabel: string;
  editLabel: string;
  deleteLabel: string;
  confirmDelete: string;
  fields: Record<string, string>;
}

export interface DashboardTranslations {
  meta: { title: string; description: string };
  // "{name}" é substituído pelo usuário da sessão do Strapi.
  greeting: string;
  paragraph: string;
  signOut: string;
  // Tela exibida quando não há sessão salva.
  auth: { heading: string; paragraph: string; loginLabel: string };
  states: DataStateTranslations & { saving: string; saved: string };
  sectionsLabel: string;
  sections: Array<{ id: string; label: string }>;
  candidate: {
    heading: string;
    paragraph: string;
    emailLabel: string;
    emailPlaceholder: string;
    submitLabel: string;
    success: string;
    invalid: string;
  };
  // Números reais, contados a partir do que está cadastrado.
  metrics: {
    heading: string;
    projects: string;
    members: string;
    formerMembers: string;
    upcomingEvents: string;
  };
  projects: {
    heading: string;
    progressLabel: string;
    deadlineLabel: string;
    teamLabel: string;
    viewAllLabel: string;
    viewAllHref: string;
    emptyState: string;
  };
  memberOverview: {
    heading: string;
    projectsLabel: string;
    eventsLabel: string;
    trailLabel: string;
    noProjects: string;
    noEvents: string;
    futureCalendar: string;
  };
  locked: {
    label: string;
    title: string;
    paragraph: string;
  };
  // Atividades derivadas da data de atualização de cada registro no Strapi.
  activity: {
    heading: string;
    emptyState: string;
    createdLabel: string;
    updatedLabel: string;
    kinds: { project: string; member: string; event: string };
  };
  agenda: { heading: string; emptyState: string };
  // Auditoria das submissões: só aparece para quem entra com o papel Host.
  review: {
    heading: string;
    paragraph: string;
    filterLabel: string;
    filters: Array<{ id: 'pending' | 'approved' | 'rejected' | 'all'; label: string }>;
    emptyState: string;
    approveLabel: string;
    rejectLabel: string;
    revertLabel: string;
    noteLabel: string;
    notePlaceholder: string;
    submittedByLabel: string;
    statusLabels: { pending: string; approved: string; rejected: string };
<<<<<<< Updated upstream
    kinds: { member: string; project: string };
=======
    kinds: { member: string; project: string; publication: string };
    // Dossiê: tudo o que o auditor precisa ver antes de decidir sobre alguém.
    dossier: {
      openLabel: string;
      closeLabel: string;
      profileHeading: string;
      trailHeading: string;
      publicationsHeading: string;
      projectsHeading: string;
      linksHeading: string;
      emptyState: string;
      noAdvisor: string;
    };
    // Revisão de um cadastro já publicado: o auditor compara antes e depois.
    revision: {
      kindLabel: string;
      beforeLabel: string;
      afterLabel: string;
      changedLabel: string;
      approveLabel: string;
      rejectLabel: string;
    };
    // Histórico: decisões já tomadas, com quem decidiu e quando.
    history: {
      heading: string;
      emptyState: string;
      decidedLabel: string;
    };
>>>>>>> Stashed changes
  };
  // Tela de quem ainda não teve o cadastro aprovado.
  profile: {
    heading: string;
    singleSectionLabel: string;
    startLabel: string;
    submitLabel: string;
    statusHeadings: { none: string; pending: string; rejected: string };
    statusParagraphs: { none: string; pending: string; rejected: string };
    reviewNoteLabel: string;
  };
  // Aba Perfil: o cadastro aprovado como o site mostra, com edição sujeita a revisão.
  memberProfile: {
    heading: string;
    paragraph: string;
    editLabel: string;
    editHeading: string;
    submitEditLabel: string;
    emptyState: string;
    revisionPending: { heading: string; paragraph: string };
    revisionRejected: { heading: string; paragraph: string };
    changedFieldsLabel: string;
    sentAtLabel: string;
  };
  // Contas do portal (só Host).
  users: {
    heading: string;
    paragraph: string;
    roleLabel: string;
    roles: { candidate: string; authenticated: string; host: string };
    blockLabel: string;
    unblockLabel: string;
    blockedLabel: string;
    emptyState: string;
    selfLabel: string;
  };
<<<<<<< Updated upstream
=======
  // Dock de demonstração (só no servidor de desenvolvimento): troca de persona.
  demo: {
    label: string;
    personas: { member: string; coordinator: string; host: string };
    memberStages: { pending: string; trail: string; complete: string };
  };
>>>>>>> Stashed changes
  // Formulários de cadastro: um por coleção.
  manage: {
    heading: string;
    saveLabel: string;
    cancelLabel: string;
    idLabel: string;
    requiredLabel: string;
    englishSuffix: string;
    noneLabel: string;
    yesLabel: string;
    noLabel: string;
    statusLabels: { current: string; former: string };
    linksHint: string;
    highlightsHint: string;
    members: DashboardFormTranslations;
    projects: DashboardFormTranslations;
    events: DashboardFormTranslations;
  };
}

export interface HomeTranslations {
  meta: { title: string; description: string };
  hero: {
    label: string;
    // Textos sobrepostos ao hero; o desenho da faixa continua o mesmo (fundo.png).
    title: string;
    subtitle: string;
    primaryCta: { label: string; href: string };
    secondaryCta: { label: string; href: string };
    scrollHint: string;
  };
  about: { heading: string; paragraph: string };
  // Contadores alimentados pelo que está cadastrado (nada é digitado aqui).
  stats: {
    heading: string;
    projectsLabel: string;
    membersLabel: string;
    formerMembersLabel: string;
  };
  // As frentes de pesquisa são as categorias que realmente têm projetos cadastrados.
  research: { heading: string; paragraph: string; countLabel: string };
  featuredProjects: {
    heading: string;
    paragraph: string;
    viewAllLabel: string;
    viewAllHref: string;
  };
  team: {
    heading: string;
    paragraph: string;
    viewAllLabel: string;
    viewAllHref: string;
    // Quantos integrantes cadastrados aparecem na faixa da Home.
    previewCount: number;
  };
  cta: {
    heading: string;
    paragraph: string;
    primaryLabel: string;
    primaryHref: string;
    secondaryLabel: string;
    secondaryHref: string;
  };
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
  home: HomeTranslations;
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
      submitting: string;
      error: string;
    };
  };
  dashboard: DashboardTranslations;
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
      hero: {
        label: 'Feature section',
        title: 'Computer Vision and Artificial Intelligence',
        subtitle:
          'Inovisão is the research laboratory of Universidade Católica Dom Bosco (UCDB), in Campo Grande, Mato Grosso do Sul.',
        primaryCta: { label: 'Explore projects', href: '/projects' },
        secondaryCta: { label: 'Meet the team', href: '/people' },
        scrollHint: 'Scroll to learn more',
      },
      about: {
        heading: 'About Inovisão',
        paragraph:
          'Inovisão is the Computer Vision and Artificial Intelligence laboratory at Universidade Católica Dom Bosco (UCDB), in Campo Grande, Mato Grosso do Sul.',
      },
      stats: {
        heading: 'Inovisão in numbers',
        projectsLabel: 'Registered projects',
        membersLabel: 'Active members',
        formerMembersLabel: 'Former members',
      },
      research: {
        heading: 'What we research',
        paragraph: 'The fronts below come from the categories of the projects registered by the laboratory.',
        countLabel: '{count} project(s)',
      },
      featuredProjects: {
        heading: 'Featured projects',
        paragraph: 'Projects marked as featured in the members area.',
        viewAllLabel: 'See all projects',
        viewAllHref: '/projects',
      },
      team: {
        heading: 'The people behind it',
        paragraph: 'Professors, researchers, and students registered in the members area.',
        viewAllLabel: 'See all members',
        viewAllHref: '/people',
        previewCount: 8,
      },
      cta: {
        heading: 'Want to research with us?',
        paragraph: 'Inovisão is always open to students, researchers, and partners interested in computer vision.',
<<<<<<< Updated upstream
        primaryLabel: 'Meet the team',
        primaryHref: '/people',
        secondaryLabel: 'See the projects',
        secondaryHref: '/projects',
=======
        primaryLabel: 'Apply now',
        primaryHref: '/dashboard?candidate=1',
        secondaryLabel: 'Meet the team',
        secondaryHref: '/people',
>>>>>>> Stashed changes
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
<<<<<<< Updated upstream
=======
        { id: 'collaborators', label: 'Collaborators' },
        { id: 'formerMembers', label: 'Former Members' },
>>>>>>> Stashed changes
      ],
      resultsLabel: '{count} members are displayed.',
      emptyState: 'There are no members in this category at the moment.',
      portraitLabel: 'Portrait of {name}',
      joinCallout: {
        heading: 'Want to be part of Inovisão?',
        paragraph: 'We are always looking for people passionate about research and technology.',
<<<<<<< Updated upstream
        linkLabel: 'Learn more',
        href: '/projects',
=======
        linkLabel: 'Apply',
        href: '/dashboard?candidate=1',
>>>>>>> Stashed changes
      },
      formerMembersHeading: 'Former Members',
      states: {
        loading: 'Loading members…',
        error: 'Could not load the members. Check that the backend is running.',
        retry: 'Try again',
      },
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
<<<<<<< Updated upstream
        linkLabel: 'Learn more',
        href: '/people',
=======
        linkLabel: 'Apply',
        href: '/dashboard?candidate=1',
>>>>>>> Stashed changes
      },
      states: {
        loading: 'Loading projects…',
        error: 'Could not load the projects. Check that the backend is running.',
        retry: 'Try again',
      },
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
        submitting: 'Signing in…',
        error: 'Invalid username or password.',
      },
    },
    dashboard: {
      meta: {
        title: 'Inovisão — Members area',
        description: 'Members area of the Inovisão laboratory: register projects, people, and schedule.',
      },
      greeting: 'Hello, {name}',
      paragraph: 'Everything registered here is what the public website shows.',
      signOut: 'Sign out',
      auth: {
        heading: 'Members area',
        paragraph: 'Sign in with your Inovisão account to register projects, people, and schedule.',
        loginLabel: 'Open login',
      },
      states: {
        loading: 'Loading data…',
        error: 'Could not talk to the server. Check that the backend is running.',
        retry: 'Try again',
        saving: 'Saving…',
        saved: 'Saved.',
      },
      sectionsLabel: 'Dashboard sections',
      sections: [
        { id: 'dashboard-profile', label: 'Profile' },
        { id: 'dashboard-overview', label: 'Overview' },
        { id: 'dashboard-projects', label: 'Projects' },
<<<<<<< Updated upstream
=======
        { id: 'dashboard-trail', label: 'Knowledge Trail' },
>>>>>>> Stashed changes
        { id: 'dashboard-manage', label: 'Registrations' },
        { id: 'dashboard-review', label: 'Review' },
        { id: 'dashboard-users', label: 'Accounts' },
        { id: 'dashboard-activity', label: 'Activity' },
        { id: 'dashboard-agenda', label: 'Agenda' },
      ],
      candidate: {
        heading: 'Candidate area',
        paragraph:
          'There are no open applications for new candidates at the moment. Leave your e-mail and we will let you know when new opportunities open.',
        emailLabel: 'E-mail',
        emailPlaceholder: 'you@example.com',
        submitLabel: 'Notify me',
        success: 'E-mail registered. We will let you know when new applications open.',
        invalid: 'Enter a valid e-mail address.',
      },
      metrics: {
        heading: 'Overview',
        projects: 'Registered projects',
        members: 'Active members',
        formerMembers: 'Former members',
        upcomingEvents: 'Upcoming events',
      },
      projects: {
        heading: 'Projects',
        progressLabel: '{progress}% complete',
        deadlineLabel: 'Next milestone',
        teamLabel: 'Team',
        viewAllLabel: 'See public page',
        viewAllHref: '/projects',
        emptyState: 'No project registered yet.',
      },
      memberOverview: {
        heading: 'Your overview',
        projectsLabel: 'Your projects',
        eventsLabel: 'Your upcoming events',
        trailLabel: 'Trail progress',
        noProjects: 'No project linked to you yet.',
        noEvents: 'No personal upcoming event yet.',
        futureCalendar: 'This space is prepared for the future personal and group calendar.',
      },
      locked: {
        label: 'Locked until the trail is complete',
        title: 'Complete the trail to unlock this area',
        paragraph: 'The knowledge trail is the required entry path. Once every step is completed, Overview and Projects open normally.',
      },
      activity: {
        heading: 'Recent activity',
        emptyState: 'Nothing registered yet.',
        createdLabel: 'created',
        updatedLabel: 'updated',
<<<<<<< Updated upstream
        kinds: { project: 'Project', member: 'Member', event: 'Event' },
=======
        kinds: { project: 'Project', member: 'Member', event: 'Event', publication: 'Publication' },
      },
      trail: {
        heading: 'Knowledge Trail',
        paragraph: 'The path the laboratory suggests for every member. Mark each step as you complete it.',
        progressLabel: '{done} of {total} steps',
        completeLabel: 'Mark as done',
        undoLabel: 'Undo',
        openLabel: 'Open material',
        emptyState: 'No step defined yet.',
        manageHint: 'Steps are defined by coordinators and the Host.',
        stats: { done: 'Completed', remaining: 'Remaining', percent: 'Progress' },
        stages: { onboarding: 'Onboarding', fundamentals: 'Fundamentals', research: 'Research', advanced: 'Advanced' },
        kinds: { video: 'Video', reading: 'Reading', course: 'Course', practice: 'Practice', other: 'Other' },
>>>>>>> Stashed changes
      },
      agenda: {
        heading: 'Upcoming',
        emptyState: 'Nothing scheduled yet.',
      },
      review: {
        heading: 'Submission review',
        paragraph: 'Decide which people and projects go to the public website. Everything is registered as pending until approved here.',
        filterLabel: 'Filter submissions by status',
        filters: [
          { id: 'pending', label: 'Pending' },
          { id: 'approved', label: 'Approved' },
          { id: 'rejected', label: 'Rejected' },
          { id: 'all', label: 'All' },
        ],
        emptyState: 'No submission with this status.',
        approveLabel: 'Approve',
        rejectLabel: 'Reject',
        revertLabel: 'Back to pending',
        noteLabel: 'Review note',
        notePlaceholder: 'Optional: explain the decision to whoever submitted it.',
        submittedByLabel: 'Submitted by {name}',
        statusLabels: { pending: 'Pending', approved: 'Approved', rejected: 'Rejected' },
<<<<<<< Updated upstream
        kinds: { member: 'Person', project: 'Project' },
=======
        kinds: { member: 'Person', project: 'Project', publication: 'Publication' },
        dossier: {
          openLabel: 'View dossier',
          closeLabel: 'Close dossier',
          profileHeading: 'Profile',
          trailHeading: 'Knowledge Trail',
          publicationsHeading: 'Publications',
          projectsHeading: 'Projects',
          linksHeading: 'Links',
          emptyState: 'Nothing registered.',
          noAdvisor: 'No advisor declared',
        },
        revision: {
          kindLabel: 'Profile edit',
          beforeLabel: 'Before (published)',
          afterLabel: 'After (requested)',
          changedLabel: 'Changed fields',
          approveLabel: 'Approve edit',
          rejectLabel: 'Decline edit',
        },
        history: {
          heading: 'Decision history',
          emptyState: 'No decision recorded yet.',
          decidedLabel: '{name} decided {time}',
        },
>>>>>>> Stashed changes
      },
      profile: {
        heading: 'My registration',
        singleSectionLabel: 'Registration',
        startLabel: 'Register',
        submitLabel: 'Submit registration',
        statusHeadings: {
          none: 'Start your registration',
          pending: 'Registration under review',
          rejected: 'Registration declined',
        },
        statusParagraphs: {
          none: 'Fill in your data and photo. The review team will check it before it goes live.',
          pending: 'Your data was submitted and is waiting for review. You can keep editing it in the meantime.',
          rejected: 'Your registration was declined. Adjust the data and it goes back to the queue.',
        },
        reviewNoteLabel: 'Reviewer note',
      },
      memberProfile: {
        heading: 'My profile',
        paragraph: 'This is how your approved registration appears on the public Members page.',
        editLabel: 'Edit profile',
        editHeading: 'Edit profile',
        submitEditLabel: 'Submit edit for review',
        emptyState: 'No approved registration linked to this account yet.',
        revisionPending: {
          heading: 'Edit sent for review',
          paragraph: 'Your published profile stays as it is until the coordinator approves the changes.',
        },
        revisionRejected: {
          heading: 'Edit declined',
          paragraph: 'The published profile was kept. Adjust the changes and send them again.',
        },
        changedFieldsLabel: 'Changed fields',
        sentAtLabel: 'Sent {time}',
      },
      users: {
        heading: 'Portal accounts',
        paragraph: 'Decide who gets in and what each person can do.',
        roleLabel: 'Role',
        roles: { candidate: 'Candidate', authenticated: 'Member', host: 'Host (reviewer)' },
        blockLabel: 'Block',
        unblockLabel: 'Unblock',
        blockedLabel: 'Blocked',
        emptyState: 'No account registered yet.',
        selfLabel: 'You',
      },
<<<<<<< Updated upstream
=======
      demo: {
        label: 'Demo',
        personas: { member: 'Member', coordinator: 'Coordinator', host: 'Host' },
        memberStages: {
          pending: 'Pre-registration Member',
          trail: 'Post-registration Member',
          complete: 'Complete Member',
        },
      },
>>>>>>> Stashed changes
      manage: {
        heading: 'Registrations',
        saveLabel: 'Save',
        cancelLabel: 'Cancel',
        idLabel: 'ID',
        requiredLabel: 'required',
        englishSuffix: '(English)',
        noneLabel: 'None',
        yesLabel: 'Yes',
        noLabel: 'No',
        statusLabels: { current: 'Active member', former: 'Former member' },
        linksHint: 'One link per line, in the format label|url',
        highlightsHint: 'One highlight per line',
        members: {
          heading: 'People',
          emptyState: 'No person registered yet.',
          newLabel: 'New person',
          editLabel: 'Edit',
          deleteLabel: 'Delete',
          confirmDelete: 'Delete this person permanently?',
          fields: {
            name: 'Full name',
            status: 'Status',
            category: 'Category',
            role: 'Role',
            researchArea: 'Research area',
            bio: 'Bio',
            photo: 'Photo',
            photoPosition: 'Photo position (CSS object-position)',
            academicBackground: 'Academic background',
            startDate: 'Start date',
            endDate: 'End date',
            birthDate: 'Date of birth',
            links: 'Links',
            displayOrder: 'Display order',
          },
        },
        projects: {
          heading: 'Projects',
          emptyState: 'No project registered yet.',
          newLabel: 'New project',
          editLabel: 'Edit',
          deleteLabel: 'Delete',
          confirmDelete: 'Delete this project permanently?',
          fields: {
            title: 'Title',
            category: 'Category',
            summary: 'Summary (card)',
            description: 'Description (details panel)',
            highlights: 'Highlights',
            cover: 'Cover image',
            coverPosition: 'Cover position (CSS object-position)',
            featured: 'Show on the home page',
            progress: 'Progress (%)',
            nextMilestone: 'Next milestone',
            owner: 'Owner',
            team: 'Team',
            displayOrder: 'Display order',
          },
        },
        events: {
          heading: 'Schedule',
          emptyState: 'No event registered yet.',
          newLabel: 'New event',
          editLabel: 'Edit',
          deleteLabel: 'Delete',
          confirmDelete: 'Delete this event permanently?',
          fields: {
            title: 'Title',
            startsAt: 'Date and time',
            place: 'Place',
          },
        },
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
      hero: {
        label: 'Seção de destaque',
        title: 'Visão Computacional e Inteligência Artificial',
        subtitle:
          'O Inovisão é o laboratório de pesquisa da Universidade Católica Dom Bosco (UCDB), em Campo Grande, Mato Grosso do Sul.',
        primaryCta: { label: 'Conheça os projetos', href: '/pt-br/projetos' },
        secondaryCta: { label: 'Conheça a equipe', href: '/pt-br/integrantes' },
        scrollHint: 'Role para saber mais',
      },
      about: {
        heading: 'Sobre o Inovisão',
        paragraph:
          'O Inovisão é o laboratório de Visão Computacional e Inteligência Artificial da Universidade Católica Dom Bosco (UCDB), em Campo Grande, Mato Grosso do Sul.',
      },
      stats: {
        heading: 'O Inovisão em números',
        projectsLabel: 'Projetos cadastrados',
        membersLabel: 'Integrantes ativos',
        formerMembersLabel: 'Ex-integrantes',
      },
      research: {
        heading: 'O que pesquisamos',
        paragraph: 'As frentes abaixo vêm das categorias dos projetos cadastrados pelo laboratório.',
        countLabel: '{count} projeto(s)',
      },
      featuredProjects: {
        heading: 'Projetos em destaque',
        paragraph: 'Projetos marcados como destaque na área de integrantes.',
        viewAllLabel: 'Ver todos os projetos',
        viewAllHref: '/pt-br/projetos',
      },
      team: {
        heading: 'Quem faz o Inovisão',
        paragraph: 'Professores, pesquisadores e estudantes cadastrados na área de integrantes.',
        viewAllLabel: 'Ver todos os integrantes',
        viewAllHref: '/pt-br/integrantes',
        previewCount: 8,
      },
      cta: {
        heading: 'Quer pesquisar com a gente?',
        paragraph: 'O Inovisão está sempre aberto a estudantes, pesquisadores e parceiros interessados em visão computacional.',
<<<<<<< Updated upstream
        primaryLabel: 'Conheça a equipe',
        primaryHref: '/pt-br/integrantes',
        secondaryLabel: 'Veja os projetos',
        secondaryHref: '/pt-br/projetos',
=======
        primaryLabel: 'Candidatar-se',
        primaryHref: '/pt-br/painel?candidate=1',
        secondaryLabel: 'Conheça a equipe',
        secondaryHref: '/pt-br/integrantes',
>>>>>>> Stashed changes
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
<<<<<<< Updated upstream
=======
        { id: 'collaborators', label: 'Colaboradores' },
        { id: 'formerMembers', label: 'Membros Anteriores' },
>>>>>>> Stashed changes
      ],
      resultsLabel: '{count} integrantes exibidos.',
      emptyState: 'Não há integrantes nesta categoria no momento.',
      portraitLabel: 'Retrato de {name}',
      joinCallout: {
        heading: 'Quer fazer parte do Inovisão?',
        paragraph: 'Estamos sempre em busca de pessoas apaixonadas por pesquisa e tecnologia.',
<<<<<<< Updated upstream
        linkLabel: 'Saiba mais',
        href: '/pt-br/projetos',
=======
        linkLabel: 'Candidatar-se',
        href: '/pt-br/painel?candidate=1',
>>>>>>> Stashed changes
      },
      formerMembersHeading: 'Membros Anteriores',
      states: {
        loading: 'Carregando integrantes…',
        error: 'Não foi possível carregar os integrantes. Verifique se o backend está no ar.',
        retry: 'Tentar novamente',
      },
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
<<<<<<< Updated upstream
        linkLabel: 'Saiba mais',
        href: '/pt-br/integrantes',
=======
        linkLabel: 'Candidatar-se',
        href: '/pt-br/painel?candidate=1',
>>>>>>> Stashed changes
      },
      states: {
        loading: 'Carregando projetos…',
        error: 'Não foi possível carregar os projetos. Verifique se o backend está no ar.',
        retry: 'Tentar novamente',
      },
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
        submitting: 'Entrando…',
        error: 'Usuário ou senha inválidos.',
      },
    },
    dashboard: {
      meta: {
        title: 'Inovisão — Área de integrantes',
        description: 'Área de integrantes do laboratório Inovisão: cadastro de projetos, pessoas e agenda.',
      },
      greeting: 'Olá, {name}',
      paragraph: 'Tudo o que é cadastrado aqui é o que aparece no site público.',
      signOut: 'Sair',
      auth: {
        heading: 'Área de integrantes',
        paragraph: 'Entre com sua conta do Inovisão para cadastrar projetos, pessoas e agenda.',
        loginLabel: 'Abrir login',
      },
      states: {
        loading: 'Carregando dados…',
        error: 'Não foi possível falar com o servidor. Verifique se o backend está no ar.',
        retry: 'Tentar novamente',
        saving: 'Salvando…',
        saved: 'Salvo.',
      },
      sectionsLabel: 'Seções do painel',
      sections: [
        { id: 'dashboard-profile', label: 'Perfil' },
        { id: 'dashboard-overview', label: 'Visão Geral' },
        { id: 'dashboard-projects', label: 'Projetos' },
<<<<<<< Updated upstream
=======
        { id: 'dashboard-trail', label: 'Trilha de Conhecimento' },
>>>>>>> Stashed changes
        { id: 'dashboard-manage', label: 'Cadastros' },
        { id: 'dashboard-review', label: 'Auditoria' },
        { id: 'dashboard-users', label: 'Contas' },
        { id: 'dashboard-activity', label: 'Atividades' },
        { id: 'dashboard-agenda', label: 'Agenda' },
      ],
      candidate: {
        heading: 'Área de candidato',
        paragraph:
          'No momento não há inscrições abertas para novos candidatos. Deixe seu e-mail e avisaremos quando novas oportunidades abrirem.',
        emailLabel: 'E-mail',
        emailPlaceholder: 'voce@exemplo.com',
        submitLabel: 'Quero ser avisado',
        success: 'E-mail registrado! Avisaremos quando novas inscrições abrirem.',
        invalid: 'Informe um e-mail válido.',
      },
      metrics: {
        heading: 'Visão Geral',
        projects: 'Projetos cadastrados',
        members: 'Integrantes ativos',
        formerMembers: 'Ex-integrantes',
        upcomingEvents: 'Próximos compromissos',
      },
      projects: {
        heading: 'Projetos',
        progressLabel: '{progress}% concluído',
        deadlineLabel: 'Próxima entrega',
        teamLabel: 'Equipe',
        viewAllLabel: 'Ver página pública',
        viewAllHref: '/pt-br/projetos',
        emptyState: 'Nenhum projeto cadastrado ainda.',
      },
      memberOverview: {
        heading: 'Sua visão geral',
        projectsLabel: 'Seus projetos',
        eventsLabel: 'Seus próximos compromissos',
        trailLabel: 'Progresso na trilha',
        noProjects: 'Nenhum projeto vinculado a você ainda.',
        noEvents: 'Nenhum compromisso pessoal próximo ainda.',
        futureCalendar: 'Este espaço está preparado para o futuro calendário pessoal e do grupo.',
      },
      locked: {
        label: 'Bloqueado até concluir a trilha',
        title: 'Conclua a trilha para liberar esta área',
        paragraph: 'A Trilha de Conhecimento é a entrada obrigatória. Quando todas as etapas forem concluídas, Visão Geral e Projetos abrem normalmente.',
      },
      activity: {
        heading: 'Atividades recentes',
        emptyState: 'Nada cadastrado ainda.',
        createdLabel: 'cadastrou',
        updatedLabel: 'atualizou',
<<<<<<< Updated upstream
        kinds: { project: 'Projeto', member: 'Integrante', event: 'Compromisso' },
=======
        kinds: { project: 'Projeto', member: 'Integrante', event: 'Compromisso', publication: 'Publicação' },
      },
      trail: {
        heading: 'Trilha de Conhecimento',
        paragraph: 'O caminho que o laboratório sugere para cada integrante. Marque cada etapa conforme concluir.',
        progressLabel: '{done} de {total} etapas',
        completeLabel: 'Marcar como concluída',
        undoLabel: 'Desfazer',
        openLabel: 'Abrir material',
        emptyState: 'Nenhuma etapa definida ainda.',
        manageHint: 'As etapas são definidas pelos coordenadores e pelo Host.',
        stats: { done: 'Concluídas', remaining: 'Restantes', percent: 'Progresso' },
        stages: { onboarding: 'Boas-vindas', fundamentals: 'Fundamentos', research: 'Pesquisa', advanced: 'Avançado' },
        kinds: { video: 'Vídeo', reading: 'Leitura', course: 'Curso', practice: 'Prática', other: 'Outro' },
>>>>>>> Stashed changes
      },
      agenda: {
        heading: 'Próximos compromissos',
        emptyState: 'Nada agendado ainda.',
      },
      review: {
        heading: 'Auditoria de submissões',
        paragraph: 'Decida quais pessoas e projetos vão para o site público. Todo cadastro nasce pendente até ser aprovado aqui.',
        filterLabel: 'Filtrar submissões por situação',
        filters: [
          { id: 'pending', label: 'Pendentes' },
          { id: 'approved', label: 'Aprovadas' },
          { id: 'rejected', label: 'Recusadas' },
          { id: 'all', label: 'Todas' },
        ],
        emptyState: 'Nenhuma submissão nesta situação.',
        approveLabel: 'Aprovar',
        rejectLabel: 'Recusar',
        revertLabel: 'Voltar para pendente',
        noteLabel: 'Parecer',
        notePlaceholder: 'Opcional: explique a decisão para quem enviou.',
        submittedByLabel: 'Enviado por {name}',
        statusLabels: { pending: 'Pendente', approved: 'Aprovado', rejected: 'Recusado' },
<<<<<<< Updated upstream
        kinds: { member: 'Pessoa', project: 'Projeto' },
=======
        kinds: { member: 'Pessoa', project: 'Projeto', publication: 'Publicação' },
        dossier: {
          openLabel: 'Ver dossiê',
          closeLabel: 'Fechar dossiê',
          profileHeading: 'Perfil',
          trailHeading: 'Trilha de Conhecimento',
          publicationsHeading: 'Publicações',
          projectsHeading: 'Projetos',
          linksHeading: 'Links',
          emptyState: 'Nada cadastrado.',
          noAdvisor: 'Sem orientador declarado',
        },
        revision: {
          kindLabel: 'Edição de perfil',
          beforeLabel: 'Antes (publicado)',
          afterLabel: 'Depois (solicitado)',
          changedLabel: 'Campos alterados',
          approveLabel: 'Aprovar edição',
          rejectLabel: 'Recusar edição',
        },
        history: {
          heading: 'Histórico de decisões',
          emptyState: 'Nenhuma decisão registrada ainda.',
          decidedLabel: '{name} decidiu {time}',
        },
>>>>>>> Stashed changes
      },
      profile: {
        heading: 'Meu cadastro',
        singleSectionLabel: 'Cadastro',
        startLabel: 'Cadastrar-se',
        submitLabel: 'Enviar cadastro',
        statusHeadings: {
          none: 'Comece seu cadastro',
          pending: 'Cadastro em análise',
          rejected: 'Cadastro recusado',
        },
        statusParagraphs: {
          none: 'Preencha seus dados e sua foto. A auditoria confere antes de publicar.',
          pending: 'Seus dados foram enviados e aguardam a análise. Você pode continuar editando enquanto isso.',
          rejected: 'Seu cadastro foi recusado. Ajuste os dados e ele volta para a fila.',
        },
        reviewNoteLabel: 'Parecer da auditoria',
      },
      memberProfile: {
        heading: 'Meu perfil',
        paragraph: 'É assim que seu cadastro aprovado aparece na página pública de Integrantes.',
        editLabel: 'Editar perfil',
        editHeading: 'Editar perfil',
        submitEditLabel: 'Enviar edição para análise',
        emptyState: 'Nenhum cadastro aprovado está ligado a esta conta ainda.',
        revisionPending: {
          heading: 'Edição enviada para análise',
          paragraph: 'Seu perfil publicado continua como está até o coordenador aprovar as alterações.',
        },
        revisionRejected: {
          heading: 'Edição recusada',
          paragraph: 'O perfil publicado foi mantido. Ajuste as alterações e envie de novo.',
        },
        changedFieldsLabel: 'Campos alterados',
        sentAtLabel: 'Enviada {time}',
      },
      users: {
        heading: 'Contas do portal',
        paragraph: 'Decida quem entra e o que cada pessoa pode fazer.',
        roleLabel: 'Papel',
        roles: { candidate: 'Candidato', authenticated: 'Integrante', host: 'Host (auditor)' },
        blockLabel: 'Bloquear',
        unblockLabel: 'Desbloquear',
        blockedLabel: 'Bloqueado',
        emptyState: 'Nenhuma conta cadastrada ainda.',
        selfLabel: 'Você',
      },
<<<<<<< Updated upstream
=======
      demo: {
        label: 'Demonstração',
        personas: { member: 'Integrante', coordinator: 'Coordenador', host: 'Host' },
        memberStages: {
          pending: 'Integrante Pré-Cadastro',
          trail: 'Integrante Pós-Cadastro',
          complete: 'Integrante Completo',
        },
      },
>>>>>>> Stashed changes
      manage: {
        heading: 'Cadastros',
        saveLabel: 'Salvar',
        cancelLabel: 'Cancelar',
        idLabel: 'ID',
        requiredLabel: 'obrigatório',
        englishSuffix: '(inglês)',
        noneLabel: 'Nenhum',
        yesLabel: 'Sim',
        noLabel: 'Não',
        statusLabels: { current: 'Integrante ativo', former: 'Ex-integrante' },
        linksHint: 'Um link por linha, no formato rótulo|url',
        highlightsHint: 'Um destaque por linha',
        members: {
          heading: 'Integrantes',
          emptyState: 'Nenhuma pessoa cadastrada ainda.',
          newLabel: 'Nova pessoa',
          editLabel: 'Editar',
          deleteLabel: 'Excluir',
          confirmDelete: 'Excluir esta pessoa definitivamente?',
          fields: {
            name: 'Nome completo',
            status: 'Situação',
            category: 'Categoria',
            role: 'Função',
            researchArea: 'Área de pesquisa',
            bio: 'Biografia',
            photo: 'Foto',
            photoPosition: 'Posição da foto (object-position do CSS)',
            academicBackground: 'Formação acadêmica',
            startDate: 'Data de entrada',
            endDate: 'Data de saída',
            birthDate: 'Data de nascimento',
            links: 'Links',
            displayOrder: 'Ordem de exibição',
          },
        },
        projects: {
          heading: 'Projetos',
          emptyState: 'Nenhum projeto cadastrado ainda.',
          newLabel: 'Novo projeto',
          editLabel: 'Editar',
          deleteLabel: 'Excluir',
          confirmDelete: 'Excluir este projeto definitivamente?',
          fields: {
            title: 'Título',
            category: 'Categoria',
            summary: 'Resumo (cartão)',
            description: 'Descrição (painel de detalhes)',
            highlights: 'Destaques',
            cover: 'Imagem de capa',
            coverPosition: 'Posição da capa (object-position do CSS)',
            featured: 'Exibir na página inicial',
            progress: 'Progresso (%)',
            nextMilestone: 'Próxima entrega',
            owner: 'Responsável',
            team: 'Equipe',
            displayOrder: 'Ordem de exibição',
          },
        },
        events: {
          heading: 'Agenda',
          emptyState: 'Nenhum compromisso cadastrado ainda.',
          newLabel: 'Novo compromisso',
          editLabel: 'Editar',
          deleteLabel: 'Excluir',
          confirmDelete: 'Excluir este compromisso definitivamente?',
          fields: {
            title: 'Título',
            startsAt: 'Data e hora',
            place: 'Local',
          },
        },
      },
    },
  },
};
