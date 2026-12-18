import type { Locale } from './config';
import type { PeopleCategory, ProjectCategory, PublicationKind } from '../types/content';
import { memorialTranslations, type MemorialTranslations } from './memorial';

// Filtros da página de Integrantes: as categorias de PeopleCategory mais a
// opção de ver os membros anteriores no mesmo grid.
export type PeopleFilterId = 'all' | PeopleCategory | 'formerMembers';

// Mensagens de carregamento/erro usadas por todo bloco que busca dados no Strapi.
export interface DataStateTranslations {
  loading: string;
  // Aparece quando a espera passa de alguns segundos (o servidor dorme sem uso).
  slow: string;
  error: string;
  retry: string;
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
export interface PublicationsTranslations {
  meta: { title: string; description: string };
  heading: string;
  paragraph: string;
  directoryHeading: string;
  filterLabel: string;
  filters: Array<{ id: 'all' | PublicationKind; label: string }>;
  resultsLabel: string;
  emptyState: string;
  // Rótulos de cada publicação no cartão.
  labels: {
    authors: string;
    venue: string;
    openLabel: string;
    doiLabel: string;
    abstractLabel: string;
    // Integrantes do laboratório entre os autores; cada um leva ao cartão dele.
    membersLabel: string;
    memberLinkLabel: string;
    membersHref: string;
  };
  states: DataStateTranslations;
}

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
  auth: { heading: string; paragraph: string; loginLabel: string; registerLabel: string };
  // Cabeçalho do portal: identidade da pessoa logada.
  identity: { memberSince: string; trailLabel: string };
  // "Próximos passos": lista de ações derivada do estado de cada pessoa.
  nextSteps: {
    heading: string;
    allDone: string;
    completeProfile: string;
    createProfile: string;
    continueTrail: string;
    startTrail: string;
    fixRejected: string;
    awaitingReview: string;
    nextEvent: string;
    teamPending: string;
    queuePending: string;
  };
  // Equipe (coordenador) / laboratório (Host): pessoas e progresso na trilha.
  team: {
    headingCoordinator: string;
    headingHost: string;
    emptyState: string;
    emptyHost: string;
    pendingLabel: string;
  };
  // Passos da tela de espera do candidato.
  onboarding: { steps: Array<{ title: string; description: string }> };
  states: DataStateTranslations & {
    saving: string;
    saved: string;
    saveError: string;
    deleteError: string;
    // A tela continua com o que já tinha; só a atualização falhou.
    reloadError: string;
  };
  sectionsLabel: string;
  sections: Array<{ id: string; label: string }>;
  // Cabeçalho e lateral da área interna do integrante (Pós-Cadastro e Completo).
  memberChrome: {
    homeLabel: string;
    backToSite: string;
    signOut: string;
    expandNav: string;
    collapseNav: string;
    lockedHint: string;
    notificationsLabel: string;
    notificationsEmpty: string;
  };
  candidate: {
    heading: string;
    paragraph: string;
    contactLabel: string;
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
    kinds: { project: string; member: string; event: string; publication: string };
  };
  // Trilha de conhecimento: etapas definidas por coordenadores; progresso de cada pessoa.
  trail: {
    heading: string;
    paragraph: string;
    progressLabel: string;
    completeLabel: string;
    undoLabel: string;
    openLabel: string;
    emptyState: string;
    manageHint: string;
    stats: { done: string; remaining: string; percent: string };
    stages: { onboarding: string; fundamentals: string; research: string; advanced: string };
    kinds: { video: string; reading: string; course: string; practice: string; other: string };
    // Página da trilha (cabeçalho, módulos, competências e cursos).
    eyebrow: string;
    intro: string;
    tabs: { overview: string; courses: string; modules: string };
    overview: {
      modulesDone: string;
      paragraph: string;
      continueLabel: string;
      viewModulesLabel: string;
      nextModuleLabel: string;
      allDoneLabel: string;
      minutes: string;
      activities: string;
    };
    facts: { modules: string; mandatory: string; duration: string; progress: string };
    // Card de boas-vindas (entrada da futura apresentação institucional).
    welcome: {
      eyebrow: string;
      heading: string;
      paragraph: string;
      reading: string;
      minutes: string;
      material: string;
      cta: string;
      /*
       * O guia que o card abre. Quem chega ao laboratório não sabe o que é
       * módulo, competência ou exercício daqui — e descobrir sozinho custa a
       * primeira semana. Cada passo leva à seção que descreve.
       */
      guide: {
        close: string;
        steps: { title: string; text: string; link: string; aba: 'visao' | 'area' | 'modulos' | 'cursos' }[];
      };
    };
    modules: { heading: string; paragraph: string; openLabel: string };
    statuses: { notStarted: string; inProgress: string; completed: string; locked: string; awaitingReview: string };
    competencies: {
      heading: string;
      paragraph: string;
      tags: { beginner: string; nextStep: string };
      itemDone: string;
      itemPending: string;
      // Link do material de estudo do item, quando houver.
      studyLabel: string;
    };
    // Exercícios de programação: enunciado, editor e terminal (ver trail/TrailExercise.tsx).
    exercises: {
      heading: string;
      paragraph: string;
      emptyState: string;
      codigoLabel: string;
      saidaLabel: string;
      esperadoLabel: string;
      rodar: string;
      rodando: string;
      reiniciar: string;
      dica: string;
      acertou: string;
      saidaDiferente: string;
      semSaida: string;
      semRede: string;
      semCompilador: string;
  tempoEsgotado: string;
      feito: string;
      primeiraVez: string;
      // Exercício cadastrado sem vínculo com competência: vai para o fim.
      semCompetencia: string;
      // "{done} de {total} concluídos", ao lado do título do grupo.
      grupoProgresso: string;
    };
    // Aulas do professor, reaproveitadas do memorial.
    lectures: {
      heading: string;
      paragraph: string;
      playLabel: string;
      channelLabel: string;
      externalChannelLabel: string;
    };

    courses: {
      heading: string;
      paragraph: string;
      addLabel: string;
      allLabel: string;
      viewLabel: string;
      // Conclusão do curso, marcada pela própria pessoa.
      markLabel: string;
      undoLabel: string;
      doneLabel: string;
      filterLabel: string;
      hours: string;
      categories: { git: string; python: string; ai: string; vision: string; data: string };
      levels: { beginner: string; intermediate: string; advanced: string };
      emptyState: string;
      // Nenhum curso cadastrado: não é filtro, é catálogo vazio.
      semCursos: string;
      // Pesquisa, filtros, ordenação e paginação da lista de cursos.
      searchLabel: string;
      searchPlaceholder: string;
      categoryLabel: string;
      levelLabel: string;
      durationLabel: string;
      allCategories: string;
      allLevels: string;
      allDurations: string;
      durations: { short: string; medium: string; long: string };
      clearFilters: string;
      // {count} em destaque; a forma no singular vale para 1 curso.
      foundOne: string;
      foundMany: string;
      sortLabel: string;
      sorts: { relevance: string; name: string; duration: string };
      paginationLabel: string;
      previous: string;
      next: string;
      pageLabel: string;
      pageOf: string;
    };
    // Recursos que ainda não existem: o botão aparece, mas avisa que vem depois.
    comingSoon: string;
    // Aviso de progresso que o servidor não aceitou.
    saveError: string;
    dismissLabel: string;
    steps: { heading: string; paragraph: string };
    // Trilha sem nenhum módulo com conteúdo: para quem estuda e para quem cadastra.
    vazia: string;
    vaziaParaQuemMonta: string;
  };
  agenda: { heading: string; emptyState: string; manageHint: string };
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
    noteRequired: string;
    searchLabel: string;
    kindFilterLabel: string;
    allKindsLabel: string;
    submittedByLabel: string;
    // Aviso exibido ao coordenador, que decide só sobre a própria equipe.
    teamScopeHint: string;
    statusLabels: { pending: string; approved: string; rejected: string };
    /*
     * Cadastro de pessoa: três desfechos. "rejected" no cadastro de pessoa quer
     * dizer ajustes solicitados (a pessoa corrige e reenvia); recusar de vez
     * exclui a conta.
     */
    member: {
      changesRequestedStatus: string;
      requestChangesLabel: string;
      requestChangesConfirm: string;
      refuseBlocked: string;
      refuseLabel: string;
      refuseConfirm: string;
      refuseConfirmLabel: string;
      refuseCancelLabel: string;
    };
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
      // "{kind}" é substituído por pessoa, projeto ou publicação.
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
    createNotice: string;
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
    roles: { candidate: string; authenticated: string; coordinator: string; host: string };
    blockLabel: string;
    unblockLabel: string;
    blockedLabel: string;
    emptyState: string;
    selfLabel: string;
    noResults: string;
    searchLabel: string;
    searchPlaceholder: string;
    filterLabel: string;
    filters: Record<'all' | 'noProfile' | 'candidate' | 'authenticated' | 'coordinator' | 'host' | 'blocked', string>;
    unconfirmedLabel: string;
    noProfileLabel: string;
    profileOf: string;
    linkProfileLabel: string;
    changeProfileLabel: string;
    chooseProfileLabel: string;
    linkHint: string;
    accessLinkLabel: string;
    confirmLink: string;
    confirmRole: string;
    confirmBlock: string;
    invite: {
      openLabel: string;
      heading: string;
      paragraph: string;
      profileLabel: string;
      noProfileOption: string;
      nameLabel: string;
      emailLabel: string;
      submitLabel: string;
      emailTaken: string;
    };
    link: { heading: string; paragraph: string; fieldLabel: string; copyLabel: string; copiedLabel: string; closeLabel: string };
  };
  // Dock de demonstração (só no servidor de desenvolvimento): troca de persona.
  demo: {
    label: string;
    personas: { member: string; coordinator: string; host: string };
    memberStages: { pending: string; trail: string; complete: string };
  };
  // Formulários de cadastro: um por coleção.
  manage: {
    heading: string;
    saveLabel: string;
    publishLabel: string;
    savePendingLabel: string;
    hostHint: string;
    searchLabel: string;
    searchEmpty: string;
    rangeError: string;
    imageInvalid: string;
    removeImageLabel: string;
    cancelLabel: string;
    requiredLabel: string;
    requiredError: string;
    englishSuffix: string;
    // Título do grupo recolhido com a versão em inglês dos campos.
    englishGroup: string;
    noneLabel: string;
    yesLabel: string;
    noLabel: string;
    statusLabels: { current: string; former: string };
    linksHint: string;
    highlightsHint: string;
    // Explica ao integrante que ele só enxerga o que enviou.
    onlyMineHint: string;
    // Envios de quem não é Host, na aba Projetos.
    mineHeading: string;
    editPendingLabel: string;
    editRejectedLabel: string;
    // Parecer da auditoria, exibido na linha do cadastro quando houver.
    reviewNoteLabel: string;
    members: DashboardFormTranslations;
    projects: DashboardFormTranslations;
    events: DashboardFormTranslations;
    publications: DashboardFormTranslations;
    trailSteps: DashboardFormTranslations;
    // Cursos da trilha, cadastrados pela coordenação (ver api/trail-course).
    trailCourses: DashboardFormTranslations;
    // A trilha em si: módulos, competências e os itens de cada competência.
    trailModules: DashboardFormTranslations;
    trailCompetencies: DashboardFormTranslations;
    trailCompetencyItems: DashboardFormTranslations;
    // Exercícios de programação da trilha (ver api/trail-exercise).
    trailExercises: DashboardFormTranslations;
    publicationKinds: { journal: string; conference: string; thesis: string; chapter: string; other: string };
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
    // As três provas logo abaixo dos botões.
    proofLabel: string;
    proof: string[];
  };
  // "Por que o Inovisão": o que o laboratório entrega, em quatro pontos. Os
  // fatos citados aqui têm fonte na página do fundador (link no fim da seção).
  value: {
    eyebrow: string;
    heading: string;
    paragraph: string;
    items: Array<{ id: 'applied' | 'models' | 'recognition' | 'talent'; title: string; description: string }>;
    sourcesLabel: string;
    sourcesHref: string;
  };
  // Parcerias: como trabalhar com o laboratório e para quem é cada caminho.
  partners: {
    eyebrow: string;
    heading: string;
    paragraph: string;
    stepsHeading: string;
    steps: Array<{ title: string; description: string }>;
    audiencesHeading: string;
    // "contact" leva ao canal de contato (config/contact.ts); "apply", à área de candidatos.
    audiences: Array<{ id: 'business' | 'research' | 'students'; title: string; description: string; ctaLabel: string; action: 'contact' | 'apply' }>;
  };
  about: {
    heading: string;
    paragraphs: string[];
    // Homenagem ao fundador, ao lado do texto institucional; o link leva à página dedicada a ele.
    memorial: {
      label: string;
      name: string;
      years: string;
      portraitAlt: string;
      paragraphs: string[];
      tribute: string;
      linkLabel: string;
      href: string;
    };
  };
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
    // O botão principal leva ao canal de contato (config/contact.ts).
    primaryLabel: string;
    // Área de candidatos: usada também pelo cartão "Estudantes" das parcerias.
    applyHref: string;
    secondaryLabel: string;
  };
}

export interface Translations {
  navigation: {
    home: string;
    people: string;
    projects: string;
    publications: string;
    mainNavigationLabel: string;
    openMenu: string;
    closeMenu: string;
    // Nome acessível do link de idioma, escrito no idioma atual, descrevendo o destino da troca.
    languageSwitchLabel: string;
    // Menu adicional (ícone de três linhas): links utilitários, à parte da navegação principal.
    moreMenu: {
      // Rótulo visível do botão do menu (antes era só um ícone de três linhas).
      label: string;
      openLabel: string;
      closeLabel: string;
      // Título do grupo de páginas dentro do painel, visível só no mobile.
      pagesLabel: string;
      cnpqDirectory: string;
      datasets: string;
      // Entrada para a área de integrantes (painel).
      portal: string;
      // Destino que ainda não existe: o item aparece, mas não clica.
      soon: string;
    };
  };
  home: HomeTranslations;
  // Página em homenagem ao fundador (conteúdo em memorial.ts).
  memorial: MemorialTranslations;
  people: PeopleTranslations;
  projects: ProjectsTranslations;
  publications: PublicationsTranslations;
  login: {
    meta: { title: string; description: string };
    form: {
      heading: string;
      usernameLabel: string;
      usernamePlaceholder: string;
      passwordLabel: string;
      passwordPlaceholder: string;
      forgotPassword: string;
      // Sem provedor de e-mail no servidor, quem devolve o acesso é o Host.
      forgotNoEmail: string;
      tooManyAttempts: string;
      submit: string;
      noAccount: string;
      registerNow: string;
      terms: string;
      submitting: string;
      error: string;
      // O servidor não respondeu: a senha pode estar certa.
      connectionError: string;
      // Linha de apoio no topo do painel, abaixo do título.
      subtitle: string;
      closeLabel: string;
      // Entrada pela conta Google (ver lib/auth.ts).
      google: string;
      googleError: string;
      // Separa a entrada pelo Google do formulário de usuário e senha.
      orSeparator: string;
      // "Esqueci a senha": pede o e-mail e manda o link de redefinição.
      forgotHeading: string;
      forgotParagraph: string;
      forgotEmailLabel: string;
      forgotSubmit: string;
      forgotSent: string;
      forgotBack: string;
      forgotError: string;
    };
  };
  // Endereço que não existe (ou página retirada do ar).
  notFound: {
    meta: { title: string; description: string };
    heading: string;
    paragraph: string;
    home: string;
    people: string;
  };
  // Página aberta pelo link que chega por e-mail em "esqueci a senha".
  passwordReset: {
    meta: { title: string; description: string };
    heading: string;
    paragraph: string;
    passwordLabel: string;
    confirmLabel: string;
    submit: string;
    submitting: string;
    mismatch: string;
    weak: string;
    success: string;
    error: string;
    connectionError: string;
    missingCode: string;
    // Primeiro acesso de quem foi convidado pelo Host (?convite=1).
    inviteHeading: string;
    inviteParagraph: string;
    backToSite: string;
  };
  // Criação de conta (quem ainda não é integrante pede o cadastro por aqui).
  // Página de cadastro (/register, /pt-br/cadastro).
  register: {
    meta: { title: string; description: string };
    heading: string;
    paragraph: string;
    steps: Array<{ title: string; description: string }>;
    // Rótulo acessível do passo em que a pessoa está (o primeiro).
    currentStep: string;
    formHeading: string;
    formParagraph: string;
    // Nome e sobrenome formam o nome de usuário da conta (ver RegisterForm).
    firstNameLabel: string;
    firstNamePlaceholder: string;
    lastNameLabel: string;
    lastNamePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    confirmLabel: string;
    confirmPlaceholder: string;
    // Rótulo acessível do olho dentro de cada campo de senha.
    showPassword: string;
    hidePassword: string;
    // Regras da senha, uma por linha abaixo do campo (ver lib/passwordPolicy.ts).
    ruleLength: string;
    ruleUppercase: string;
    ruleNumber: string;
    ruleSymbol: string;
    // Abaixo do campo de confirmação.
    ruleMatch: string;
    weakPassword: string;
    tooManyAttempts: string;
    submit: string;
    submitting: string;
    mismatch: string;
    error: string;
    connectionError: string;
    haveAccount: string;
    backToLogin: string;
    // Servidor com confirmação de e-mail ligada: a conta espera o código de 6 dígitos.
    confirmationHeading: string;
    confirmationParagraph: string;
    confirmationFailedParagraph: string;
    codeLabel: string;
    codeHint: string;
    verify: string;
    verifying: string;
    codeInvalid: string;
    codeExpired: string;
    codeLocked: string;
    resendPrompt: string;
    resend: string;
    resendSent: string;
    // "{seconds}" vira a contagem até poder pedir outro código.
    resendWait: string;
    // A página não tem a barra de navegação: este link leva de volta à Home.
    backHome: string;
    // Aviso que abre ao entrar na página: o cadastro é só para integrantes.
    notice: {
      heading: string;
      paragraph: string;
      continue: string;
      // Separador entre as duas respostas.
      or: string;
      interest: string;
      join: string;
      // Saída do aviso sem responder: volta para o início.
      back: string;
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
      publications: 'Publications',
      mainNavigationLabel: 'Main navigation',
      openMenu: 'Open menu',
      closeMenu: 'Close menu',
      languageSwitchLabel: 'Switch to Portuguese (Brazil)',
      moreMenu: {
        label: 'Menu',
        openLabel: 'Open menu',
        closeLabel: 'Close menu',
        pagesLabel: 'Pages',
        cnpqDirectory: 'CNPQ Directory',
        datasets: 'Datasets',
        portal: 'Members portal',
        soon: 'Soon',
      },
    },
    memorial: memorialTranslations.en,
    home: {
      meta: {
        title: 'Inovisão — Computer Vision and Artificial Intelligence Laboratory',
        description:
          'Inovisão is the Computer Vision and Artificial Intelligence laboratory at Universidade Católica Dom Bosco (UCDB), in Campo Grande, Brazil.',
      },
      hero: {
        label: 'Feature section',
        title: 'Artificial intelligence that sees and solves real problems',
        subtitle:
          'Inovisão turns computer vision research into solutions for agriculture, livestock, aquaculture and other real-world challenges, together with partner institutions.',
        primaryCta: { label: 'Partner with us', href: '#parcerias' },
        secondaryCta: { label: 'Explore projects', href: '/projects' },
        scrollHint: 'Scroll to learn more',
        proofLabel: 'Why trust Inovisão',
        proof: [
          'First computer vision group in Mato Grosso do Sul',
          "World's most cited study on weed detection",
          'Awarded at WVC 2023',
        ],
      },
      value: {
        eyebrow: 'Why Inovisão',
        heading: 'Leading research with its feet in the field',
        paragraph:
          'For more than twenty years the laboratory has taken artificial intelligence out of the paper and into crops, fish farms and drone imagery.',
        items: [
          {
            id: 'applied',
            title: 'Applied research',
            description: 'Every project starts from a real problem, from the crop field to the fish tank, and ends in tested technology.',
          },
          {
            id: 'models',
            title: 'Models built for the problem',
            description: 'We design and train artificial intelligence and computer vision models for your kind of image and your kind of challenge.',
          },
          {
            id: 'recognition',
            title: 'International recognition',
            description:
              'In 2017 the group published what became the most cited study in the world on weed detection: 136 citations in 37 countries by 2021, according to Scopus.',
          },
          {
            id: 'talent',
            title: 'Training new talent',
            description: 'More than two decades training researchers in undergraduate research, master\u2019s and doctoral programs.',
          },
        ],
        sourcesLabel: 'Read the story and its sources',
        sourcesHref: '/hemerson-pistori',
      },
      partners: {
        eyebrow: 'Partnerships',
        heading: 'Do you have a challenge that involves images or data?',
        paragraph: 'Companies, producers and institutions can develop research and innovation projects together with the laboratory.',
        stepsHeading: 'How it works',
        steps: [
          { title: 'First conversation', description: 'You bring the challenge and we assess how computer vision can help.' },
          { title: 'Joint project', description: 'Together we define scope, data and team, and the solution is developed inside the laboratory.' },
          { title: 'Applied result', description: 'Models, prototypes and publications that go back to whoever brought the problem.' },
        ],
        audiencesHeading: 'Who it is for',
        audiences: [
          {
            id: 'business',
            title: 'Companies and producers',
            description: 'Bring a problem from your business to be studied with artificial intelligence.',
            ctaLabel: 'Talk to the coordination',
            action: 'contact',
          },
          {
            id: 'research',
            title: 'Research institutions',
            description: 'Join forces on projects, publications and funding calls.',
            ctaLabel: 'Propose a collaboration',
            action: 'contact',
          },
          {
            id: 'students',
            title: 'Students',
            description: 'Do undergraduate research, a master\u2019s or a doctorate in the laboratory.',
            ctaLabel: 'Apply now',
            action: 'apply',
          },
        ],
      },
      about: {
        heading: 'About Inovisão',
        paragraphs: [
          'Founded in 2004, Inovisão is a research, development, and innovation laboratory in computer vision and artificial intelligence at Universidade Católica Dom Bosco (UCDB), in Campo Grande, Mato Grosso do Sul, Brazil.',
          'Over the years, the laboratory has brought students and researchers together to develop technological solutions for real-world challenges, exploring the design and training of artificial intelligence models, computer vision techniques, and automation applications, as well as collaborations in robotics. Its research focuses mainly on agriculture, livestock farming, and aquaculture, while also reaching other fields of technological application.',
          'Through projects carried out with other institutions and research that has earned national and international recognition, Inovisão contributes to training new researchers, advancing scientific knowledge, and fostering technological development in Mato Grosso do Sul.',
        ],
        memorial: {
          label: 'In Memoriam',
          name: 'Prof. Dr. Hemerson Pistori',
          years: '1970 – † 2025',
          portraitAlt: 'Portrait of Prof. Dr. Hemerson Pistori',
          paragraphs: [
            'Founder of Inovisão in 2004, Professor Hemerson Pistori dedicated his career to research, innovation, and the training of new generations of scientists.',
            'His work helped make computer vision a field of reference in Mato Grosso do Sul. His legacy lives on in every research project, discovery, and researcher that is part of Inovisão.',
          ],
          tribute: 'With respect and gratitude, we honor the professor who started this journey.',
          linkLabel: 'Who Was Hemerson Pistori',
          href: '/hemerson-pistori',
        },
      },
      stats: {
        heading: 'Inovisão in numbers',
        projectsLabel: 'Registered projects',
        membersLabel: 'Active members',
        formerMembersLabel: 'Former members',
      },
      research: {
        heading: 'Where we work',
        paragraph: 'Research fronts where the laboratory has ongoing or completed projects.',
        countLabel: '{count} project(s)',
      },
      featuredProjects: {
        heading: 'Featured projects',
        paragraph: 'Research that left the laboratory to solve concrete problems.',
        viewAllLabel: 'See all projects',
        viewAllHref: '/projects',
      },
      team: {
        heading: 'The people behind it',
        paragraph: 'The professors, researchers and students who make the research happen.',
        viewAllLabel: 'See all members',
        viewAllHref: '/people',
        previewCount: 8,
      },
      cta: {
        heading: 'Shall we build the next solution together?',
        paragraph: 'Bring your challenge or come do research with us. Inovisão is open to partners, researchers and students interested in computer vision.',
        primaryLabel: 'Talk to the coordination',
        applyHref: '/dashboard?candidate=1',
        secondaryLabel: 'I want to research at Inovisão',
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
        { id: 'collaborators', label: 'Collaborators' },
        { id: 'formerMembers', label: 'Former Members' },
      ],
      resultsLabel: '{count} members are displayed.',
      emptyState: 'There are no members in this category at the moment.',
      portraitLabel: 'Portrait of {name}',
      joinCallout: {
        heading: 'Want to be part of Inovisão?',
        paragraph: 'We are always looking for people passionate about research and technology.',
        linkLabel: 'Apply',
        href: '/dashboard?candidate=1',
      },
      formerMembersHeading: 'Former Members',
      states: {
        loading: 'Loading members…',
        error: 'We could not load the team right now. Please try again in a moment.',
        slow: 'The server was asleep and is waking up. This can take up to two minutes; the page keeps trying on its own.',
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
        linkLabel: 'Apply',
        href: '/dashboard?candidate=1',
      },
      states: {
        loading: 'Loading projects…',
        error: 'We could not load the projects right now. Please try again in a moment.',
        slow: 'The server was asleep and is waking up. This can take up to two minutes; the page keeps trying on its own.',
        retry: 'Try again',
      },
    },
    publications: {
      meta: {
        title: 'Inovisão — Publications',
        description: 'Papers, conference work, and theses produced by the Inovisão laboratory.',
      },
      heading: 'Publications',
      paragraph: 'What the laboratory has published, registered by the members themselves.',
      directoryHeading: 'Publications list',
      filterLabel: 'Filter publications by type',
      filters: [
        { id: 'all', label: 'All' },
        { id: 'journal', label: 'Journal articles' },
        { id: 'conference', label: 'Conference papers' },
        { id: 'thesis', label: 'Theses' },
        { id: 'chapter', label: 'Book chapters' },
        { id: 'other', label: 'Other' },
      ],
      resultsLabel: '{count} publications are displayed.',
      emptyState: 'There is no publication of this type at the moment.',
      labels: {
        authors: 'Authors',
        venue: 'Published in',
        openLabel: 'Read publication',
        doiLabel: 'DOI',
        abstractLabel: 'Abstract',
        membersLabel: 'Lab members',
        memberLinkLabel: 'See {name} on the People page',
        membersHref: '/people',
      },
      states: {
        loading: 'Loading publications…',
        error: 'We could not load the publications right now. Please try again in a moment.',
        slow: 'The server was asleep and is waking up. This can take up to two minutes; the page keeps trying on its own.',
        retry: 'Try again',
      },
    },
    login: {
      meta: {
        title: 'Inovisão — Login',
        description: 'Login to the Inovisão members area.',
      },
      form: {
        heading: 'Members portal',
        usernameLabel: 'E-mail or username',
        usernamePlaceholder: 'Enter your e-mail or username',
        passwordLabel: 'Password',
        passwordPlaceholder: 'Enter your password',
        forgotPassword: 'Forgot password?',
        forgotNoEmail: 'Ask the lab coordination for an access link: they create it in the portal and send it to you, and you choose a new password.',
        tooManyAttempts: 'Too many attempts. Wait one minute and try again.',
        submit: 'Continue',
        noAccount: "Don't have an account?",
        registerNow: 'Register Now',
        terms: 'Terms & Services',
        submitting: 'Signing in…',
        error: 'Invalid username or password.',
        connectionError: 'We could not reach the server. Wait a moment and try again.',
        subtitle: 'Sign in to manage your profile, projects and publications.',
        closeLabel: 'Close the portal entrance',
        google: 'Continue with Google',
        googleError: 'We could not sign you in with Google. Please try again.',
        orSeparator: 'or',
        forgotHeading: 'Forgot your password?',
        forgotParagraph: 'Type your e-mail and we send a link to choose a new one.',
        forgotEmailLabel: 'E-mail',
        forgotSubmit: 'Send the link',
        forgotSent: 'If an account uses this e-mail, the link is on its way.',
        forgotBack: 'Back to login',
        forgotError: 'We could not send the e-mail right now. Please try again in a few minutes.',
      },
    },
    notFound: {
      meta: { title: 'Inovisão — Page not found', description: 'This address does not exist on the Inovisão website.' },
      heading: 'This page does not exist',
      paragraph: 'The address may have changed, or the link that brought you here is out of date.',
      home: 'Go to the home page',
      people: 'See the team',
    },
    passwordReset: {
      meta: { title: 'Inovisão — New password', description: 'Choose a new password for your Inovisão account.' },
      heading: 'Choose a new password',
      paragraph: 'Type it twice and you are back in.',
      passwordLabel: 'New password',
      confirmLabel: 'Confirm password',
      submit: 'Save password',
      submitting: 'Saving…',
      mismatch: 'The two passwords are different.',
      weak: 'The password needs at least 8 characters, one uppercase letter, one number and one symbol (e.g. ! # $ @).',
      success: 'Password changed. Taking you to the portal…',
      error: 'This link has expired or was already used. Ask for a new one.',
      connectionError: 'We could not reach the server. Your link is still valid: wait a moment and try again.',
      missingCode: 'Open this page from the link you received.',
      inviteHeading: 'Welcome to the Inovisão portal',
      inviteParagraph: 'Your account is ready. Choose a password to get in; after this, sign in with your e-mail.',
      backToSite: 'Back to the site',
    },
    register: {
      meta: {
        title: 'Inovisão — Create account',
        description: 'Create your account on the Inovisão members portal.',
      },
      heading: 'Join the Inovisão portal',
      paragraph: 'Create your account, fill in your profile and wait for the laboratory review.',
      steps: [
        { title: 'Create your account', description: 'First name, last name, e-mail and password.' },
        { title: 'Confirm your e-mail', description: 'Enter the 6-digit code sent to your e-mail.' },
        { title: 'Fill in your profile', description: 'Photo, role, research area, bio and links.' },
        { title: 'Wait for the review', description: 'A coordinator or the Host approves it. Then the whole portal opens up.' },
      ],
      currentStep: 'You are here',
      formHeading: 'Create account',
      formParagraph: 'Your sign-in details for the Inovisão portal.',
      firstNameLabel: 'First name',
      firstNamePlaceholder: 'Your first name',
      lastNameLabel: 'Last name',
      lastNamePlaceholder: 'Your last name',
      emailLabel: 'E-mail',
      emailPlaceholder: 'you@email.com',
      passwordLabel: 'Password',
      passwordPlaceholder: 'Create a password',
      confirmLabel: 'Confirm password',
      confirmPlaceholder: 'Repeat the password',
      showPassword: 'Show password',
      hidePassword: 'Hide password',
      ruleLength: 'At least 8 characters',
      ruleUppercase: 'At least one uppercase letter',
      ruleNumber: 'At least one number',
      ruleSymbol: 'At least one symbol (! # $ @…)',
      ruleMatch: 'Passwords match',
      weakPassword: 'The password does not meet all the rules listed yet.',
      tooManyAttempts: 'Too many attempts. Wait one minute and try again.',
      submit: 'Create account',
      submitting: 'Creating…',
      mismatch: 'The passwords do not match.',
      error: 'This e-mail already has an account. Sign in with it, or use “Forgot password?”.',
      connectionError: 'We could not reach the server. Wait a moment and try again.',
      confirmationHeading: 'Confirm your e-mail',
      confirmationParagraph: 'We sent a 6-digit code to the address below. Enter it to continue.',
      confirmationFailedParagraph: 'Your account was created, but we could not send the code. Ask for a new one in a moment — no need to register twice.',
      codeLabel: 'Confirmation code',
      codeHint: 'The code is valid for 15 minutes. Check your spam folder too.',
      verify: 'Confirm e-mail',
      verifying: 'Confirming…',
      codeInvalid: 'Incorrect code. Check it and try again.',
      codeExpired: 'This code has expired. Ask for a new one below.',
      codeLocked: 'Too many incorrect attempts. Ask for a new code below.',
      resendPrompt: 'Did not get the code?',
      resend: 'Send a new code',
      resendSent: 'New code sent.',
      resendWait: 'Send again in {seconds} s',
      backHome: 'Back to home',
      notice: {
        heading: 'This area is for Inovisão members only',
        paragraph:
          'Accounts on the portal are intended exclusively for people who are or have been part of the laboratory, such as students, researchers and faculty of Inovisão. Every request is reviewed before it is approved.',
        continue: 'I am a member',
        or: 'or',
        interest: 'Not part of Inovisão yet? Click below to see whether there are open positions and how to contact the coordination.',
        join: 'I want to join Inovisão',
        back: 'Back',
      },
      haveAccount: 'Already have an account?',
      backToLogin: 'Sign in',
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
        registerLabel: 'Create account',
      },
      identity: { memberSince: 'Member since {date}', trailLabel: 'Trail {percent}%' },
      nextSteps: {
        heading: 'Next steps',
        allDone: 'All caught up. Nothing waiting for you.',
        completeProfile: 'Complete your profile: {missing}',
        createProfile: 'Fill in your profile to appear on the site and receive your team',
        continueTrail: 'Continue the trail: {step}',
        startTrail: 'Start the knowledge trail',
        fixRejected: 'Adjust the declined registration: {title}',
        awaitingReview: '{count} submission(s) waiting for review',
        nextEvent: 'Next event: {title}, {when}',
        teamPending: '{count} submission(s) from your team need a decision',
        queuePending: '{count} submission(s) in the review queue',
      },
      team: {
        headingCoordinator: 'Your team',
        headingHost: 'Laboratory members',
        emptyState: 'No one has declared you as advisor yet.',
        emptyHost: 'No approved member yet. Invite people in Accounts.',
        pendingLabel: 'pending',
      },
      onboarding: {
        steps: [
          { title: 'Account created', description: 'You are in the portal.' },
          { title: 'Profile submitted', description: 'What will appear on the People page.' },
          { title: 'Under review', description: 'A coordinator or the Host checks it.' },
          { title: 'Approved', description: 'Published on the site and the portal opens up.' },
        ],
      },
      states: {
        loading: 'Loading data…',
        error: 'We could not reach the server. Try again — if it keeps failing, let the coordination know.',
        slow: 'The server was asleep and is waking up. This can take up to two minutes; the page keeps trying on its own.',
        retry: 'Try again',
        saving: 'Saving…',
        saved: 'Saved.',
        saveError: 'We could not save this. Check the fields and your connection, then try again.',
        deleteError: 'We could not delete this. Check your connection and try again.',
        reloadError: 'We could not refresh the data, so this screen may be out of date.',
      },
      sectionsLabel: 'Dashboard sections',
      memberChrome: {
        homeLabel: 'INOVISÃO home page',
        backToSite: 'Back to the site',
        signOut: 'Sign out',
        expandNav: 'Expand menu',
        collapseNav: 'Collapse menu',
        lockedHint: 'Unlocked after the Knowledge Trail',
        notificationsLabel: 'Notifications',
        notificationsEmpty: 'You have no notifications yet.',
      },
      sections: [
        { id: 'dashboard-profile', label: 'Profile' },
        { id: 'dashboard-overview', label: 'Overview' },
        { id: 'dashboard-projects', label: 'Projects' },
        { id: 'dashboard-trail', label: 'Knowledge Trail' },
        { id: 'dashboard-manage', label: 'Registrations' },
        { id: 'dashboard-review', label: 'Review' },
        { id: 'dashboard-users', label: 'Accounts' },
        { id: 'dashboard-activity', label: 'Activity' },
        { id: 'dashboard-agenda', label: 'Agenda' },
      ],
      candidate: {
        heading: 'Candidate area',
        paragraph:
          'There are no open applications for new candidates at the moment. To hear about upcoming positions, talk to the coordination: their contacts are on the People page.',
        contactLabel: 'Contact the coordination',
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
        eventsLabel: 'Lab agenda',
        trailLabel: 'Trail progress',
        noProjects: 'No project linked to you yet.',
        noEvents: 'Nothing scheduled in the lab for now.',
      },
      locked: {
        label: 'See the steps',
        title: '{remaining} of {total} steps left to open the portal',
        paragraph: 'Mark each entry step as done, at the end of this page. With all of them done, Overview, Profile and Projects open.',
      },
      activity: {
        heading: 'Recent activity',
        emptyState: 'Nothing registered yet.',
        createdLabel: 'created',
        updatedLabel: 'updated',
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
        eyebrow: 'Initial training',
        tabs: { overview: 'Overview', courses: 'Courses and lectures', modules: 'Coordination modules' },
        intro: 'New members must complete the mandatory learning trail before joining projects.',
        overview: {
          modulesDone: '{done} of {total} modules completed',
          paragraph: 'Follow the trail at your own pace and build the knowledge you need to work on Inovisão projects.',
          continueLabel: 'Keep learning',
          viewModulesLabel: 'View modules',
          nextModuleLabel: 'Next module',
          allDoneLabel: 'Trail completed',
          minutes: '≈ {count} min',
          activities: '{count} activities',
        },
        welcome: {
          eyebrow: 'First steps',
          heading: 'Welcome to Inovisão',
          paragraph: 'This is the path everyone walks when they arrive: what to study, in which order and where. Open the guide before you start.',
          reading: 'Guided reading',
          minutes: '≈ {count} min',
          material: 'Institutional material',
          cta: 'How the trail works',
          guide: {
            close: 'Close guide',
            steps: [
              {
                title: 'Six areas, in order',
                text: 'Each area is one part of the work in the lab, from the terminal to scientific writing. The order of the cards is the one the lab recommends. The study content is in Portuguese.',
                link: 'See the areas',
                aba: 'visao' as const,
              },
              {
                title: 'Context and questions',
                text: 'Each area starts with the core text and the official documentation, then multiple-choice questions, one per page, with a commented answer key.',
                link: 'Open the first area',
                aba: 'area' as const,
              },
              {
                title: 'Terminal and report',
                text: 'Practise in a terminal that checks the result — Linux, Git, Python or LaTeX — and close the area with a report: your grade, what to review and your own summary.',
                link: 'See the terminal practice',
                aba: 'area' as const,
              },
              {
                title: 'Courses and lectures',
                text: 'Longer material for when you want to go deeper, including lectures by professor Hemerson Pistori.',
                link: 'See the courses',
                aba: 'cursos' as const,
              },
            ],
          },
        },
        facts: {
          modules: '{count} modules',
          mandatory: 'Mandatory for new members',
          duration: '≈ {hours}h estimated duration',
          progress: 'Progress: {percent}%',
        },
        modules: {
          heading: 'Trail Modules',
          paragraph: 'Follow the recommended sequence, complete the activities and move forward in your development.',
          openLabel: 'Open module {title}',
        },
        statuses: {
          notStarted: 'Not started',
          inProgress: 'In progress',
          completed: 'Completed',
          locked: 'Locked',
          awaitingReview: 'Awaiting review',
        },
        competencies: {
          heading: 'Development by Competency',
          paragraph: 'Track your progress by competency, see what you have achieved and the next steps of your trail.',
          tags: { beginner: 'Beginner', nextStep: 'Next step' },
          itemDone: 'completed',
          studyLabel: 'Study',
          itemPending: 'pending',
        },
        exercises: {
          heading: 'Practice exercises',
          paragraph: 'Write the code, run it and compare the output. Python runs in your own browser.',
          emptyState: 'No exercise registered yet.',
          codigoLabel: 'Your code',
          saidaLabel: 'Output',
          esperadoLabel: 'Expected output',
          rodar: 'Run',
          rodando: 'Running…',
          reiniciar: 'Reset',
          dica: 'Hint',
          acertou: 'That is it — the output matches.',
          saidaDiferente: 'It ran, but the output is different. Compare below.',
          semSaida: '(the program printed nothing)',
          semRede: 'We could not run your code now. Check your connection and try again.',
          semCompilador: 'The C++ compiler is not configured on this site yet. Python exercises still work.',
          tempoEsgotado: 'The program ran for too long and was stopped. Look for a loop that never ends.',
          feito: 'Done',
          primeiraVez: 'The first Python run downloads the interpreter (a few MB). It is cached afterwards.',
          semCompetencia: 'Other exercises',
          grupoProgresso: '{done} of {total} done',
        },
        lectures: {
          heading: 'Lectures by professor Hemerson Pistori',
          paragraph: 'Recordings from his own channel, on the foundations and the practice of what this trail teaches.',
          playLabel: 'Play',
          channelLabel: 'Channel of professor Hemerson Pistori',
          externalChannelLabel: 'On the channel {canal}',
        },
        courses: {
          heading: 'Keep Learning',
          paragraph: 'Deepen your knowledge with materials and courses recommended for your trail.',
          addLabel: 'Add course',
          allLabel: 'All',
          viewLabel: 'View course',
          markLabel: 'Mark as done',
          undoLabel: 'Undo',
          doneLabel: 'Done',
          filterLabel: 'Filter courses by category',
          hours: '~ {count} hours',
          categories: { git: 'Git', python: 'Python', ai: 'AI', vision: 'Computer Vision', data: 'Data' },
          levels: { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' },
          emptyState: 'No course matches these filters.',
          semCursos: 'No course registered yet.',
          searchLabel: 'Search courses',
          searchPlaceholder: 'Search course, topic or technology...',
          categoryLabel: 'Category',
          levelLabel: 'Level',
          durationLabel: 'Duration',
          allCategories: 'All categories',
          allLevels: 'All levels',
          allDurations: 'Any duration',
          durations: { short: 'Up to 3 hours', medium: '4 to 6 hours', long: 'More than 6 hours' },
          clearFilters: 'Clear filters',
          foundOne: '{count} course found',
          foundMany: '{count} courses found',
          sortLabel: 'Sort by:',
          sorts: { relevance: 'Relevance', name: 'Name (A–Z)', duration: 'Duration' },
          paginationLabel: 'Course pages',
          previous: 'Previous',
          next: 'Next',
          pageLabel: 'Page {page}',
          pageOf: 'Page {page} of {total}',
        },
        comingSoon: 'Coming soon',
        saveError: 'Your last change was not saved. Check your connection and try again.',
        dismissLabel: 'Dismiss message',
        vazia: 'The coordination is still putting the trail together. Come back soon.',
        vaziaParaQuemMonta: 'The trail has no content yet. Register modules, competencies and items at the end of this page.',
        steps: {
          heading: 'Coordination steps',
          paragraph: 'Steps defined by coordinators and the Host. Mark each one as you complete it.',
        },
      },
      agenda: {
        heading: 'Upcoming',
        emptyState: 'Nothing scheduled yet.',
        manageHint: 'What you schedule here appears in the Overview of everyone in the portal. It does not go to the public site.',
      },
      review: {
        heading: 'Submission review',
        paragraph: 'Decide which people and projects go to the public website. Everything is registered as pending until approved here.',
        filterLabel: 'Filter submissions by status',
        filters: [
          { id: 'pending', label: 'Pending' },
          { id: 'approved', label: 'Approved' },
          { id: 'rejected', label: 'Returned' },
          { id: 'all', label: 'All' },
        ],
        emptyState: 'No submission with this status.',
        approveLabel: 'Approve',
        rejectLabel: 'Reject',
        revertLabel: 'Back to pending',
        noteLabel: 'Review note',
        notePlaceholder: 'Say what to adjust. Required when sending it back; optional when approving.',
        noteRequired: 'Write in the note what needs to change before sending it back.',
        searchLabel: 'Search by name or sender',
        kindFilterLabel: 'Submission type',
        allKindsLabel: 'All types',
        submittedByLabel: 'Submitted by {name}',
        teamScopeHint: 'You decide on the people you advise, what they submit and the projects you are responsible for.',
        statusLabels: { pending: 'Pending', approved: 'Approved', rejected: 'Rejected' },
        member: {
          changesRequestedStatus: 'Changes requested',
          requestChangesLabel: 'Request changes',
          requestChangesConfirm: 'This person is already published. They leave the site and lose portal access until they fix it and you approve again.',
          refuseBlocked: 'This person was already accepted once, so the account cannot be deleted here. To remove access, block it in Accounts.',
          refuseLabel: 'Refuse',
          refuseConfirm:
            'Refusing deletes this account, the registration and everything the person sent. They get an e-mail saying so. This cannot be undone.',
          refuseConfirmLabel: 'Refuse and delete',
          refuseCancelLabel: 'Cancel',
        },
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
          kindLabel: 'Edit to {kind}',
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
        createNotice: 'You do not have a profile yet. Fill it in here: after approval you appear on the site, and members can choose you as their advisor.',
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
        roles: {
          candidate: 'Candidate',
          authenticated: 'Member',
          coordinator: 'Coordinator (own team)',
          host: 'Host (reviewer)',
        },
        blockLabel: 'Block',
        unblockLabel: 'Unblock',
        blockedLabel: 'Blocked',
        emptyState: 'No account registered yet.',
        selfLabel: 'You',
        noResults: 'No account matches this search.',
        searchLabel: 'Search accounts',
        searchPlaceholder: 'Name or e-mail',
        filterLabel: 'Show',
        filters: {
          all: 'All accounts',
          noProfile: 'Without a profile',
          candidate: 'Candidates',
          authenticated: 'Members',
          coordinator: 'Coordinators',
          host: 'Hosts',
          blocked: 'Blocked',
        },
        unconfirmedLabel: 'E-mail not confirmed',
        noProfileLabel: 'No profile',
        profileOf: 'Profile: {name}',
        linkProfileLabel: 'Link profile',
        changeProfileLabel: 'Change profile',
        chooseProfileLabel: 'This account belongs to',
        linkHint: 'The linked person can edit the profile. A coordinator only receives a team after being linked.',
        accessLinkLabel: 'Access link',
        confirmLink: 'Create an access link for {name}? The current password stops working and they choose a new one through the link.',
        confirmRole: 'Change the role of {name} to “{role}”?',
        confirmBlock: 'Block {name}? The person can no longer sign in until you unblock the account.',
        invite: {
          openLabel: 'Invite person',
          heading: 'Invite to the portal',
          paragraph: 'The account is created right away. You get a link to send however you prefer; the person opens it and chooses a password.',
          profileLabel: 'Existing profile',
          noProfileOption: 'None: the person fills it in',
          nameLabel: 'Name',
          emailLabel: 'E-mail',
          submitLabel: 'Create account and link',
          emailTaken: 'This e-mail already has an account. Find it in the list and use “Access link”.',
        },
        link: {
          heading: 'Access link for {name}',
          paragraph: 'Send it only to this person. It works once, for 7 days; a new link cancels the previous one.',
          fieldLabel: 'Access link',
          copyLabel: 'Copy link',
          copiedLabel: 'Copied',
          closeLabel: 'Close',
        },
      },
      demo: {
        label: 'Demo',
        personas: { member: 'Member', coordinator: 'Coordinator', host: 'Host' },
        memberStages: {
          pending: 'Pre-registration Member',
          trail: 'Post-registration Member',
          complete: 'Complete Member',
        },
      },
      manage: {
        heading: 'Registrations',
        saveLabel: 'Save',
        publishLabel: 'Save and publish',
        savePendingLabel: 'Save as pending',
        hostHint: 'Everything that appears on the site. To give someone portal access, use Accounts.',
        searchLabel: 'Search',
        searchEmpty: 'Nothing found with this search.',
        rangeError: '{field}: enter a number between {min} and {max}.',
        imageInvalid: 'Choose an image of up to 10 MB.',
        removeImageLabel: 'Remove image',
        cancelLabel: 'Cancel',
        requiredLabel: 'required',
        requiredError: 'Still to fill in: {fields}.',
        englishSuffix: '(English)',
        englishGroup: 'English version (optional)',
        noneLabel: 'None',
        yesLabel: 'Yes',
        noLabel: 'No',
        statusLabels: { current: 'Active member', former: 'Former member' },
        linksHint: 'One link per line, in the format label|url — e.g. YouTube|https://youtube.com/@channel',
        highlightsHint: 'One highlight per line',
        onlyMineHint: 'You see and edit only the records you submitted.',
        mineHeading: 'My submissions',
        editPendingLabel: 'Edit under review',
        editRejectedLabel: 'Edit declined',
        reviewNoteLabel: 'Reviewer note',
        members: {
          heading: 'People',
          emptyState: 'No person registered yet.',
          newLabel: 'New person',
          editLabel: 'Edit',
          deleteLabel: 'Delete',
          confirmDelete: 'Delete this registration permanently? It leaves the site; if the person has an account, it stays and they can register again.',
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
            advisor: 'Advisor',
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
        publications: {
          heading: 'Publications',
          emptyState: 'No publication registered yet.',
          newLabel: 'New publication',
          editLabel: 'Edit',
          deleteLabel: 'Delete',
          confirmDelete: 'Delete this publication permanently?',
          fields: {
            title: 'Title',
            kind: 'Type',
            authors: 'Authors (as published)',
            venue: 'Journal or event',
            year: 'Year',
            url: 'Link',
            doi: 'DOI',
            abstract: 'Abstract',
            members: 'Lab members among the authors',
            displayOrder: 'Display order',
          },
        },
        trailExercises: {
          heading: 'Trail exercises',
          emptyState: 'No exercise registered yet.',
          newLabel: 'New exercise',
          editLabel: 'Edit',
          deleteLabel: 'Delete',
          confirmDelete: 'Delete this exercise permanently?',
          fields: {
            title: 'Title',
            language: 'Language',
            statement: 'Statement',
            starterCode: 'Starting code',
            stdin: 'Input the program receives',
            expectedOutput: 'Expected output',
            hint: 'Hint',
            competency: 'Competency',
            displayOrder: 'Order',
          },
        },
        trailModules: {
          heading: 'Trail modules',
          emptyState: 'No module defined yet.',
          newLabel: 'New module',
          editLabel: 'Edit',
          deleteLabel: 'Delete',
          confirmDelete: 'Delete this module permanently?',
          fields: {
            title: 'Title',
            description: 'Description',
            icon: 'Icon',
            featureTitle: 'Highlight title',
            featureDescription: 'Highlight text',
            featureIcon: 'Highlight icon',
            estimatedMinutes: 'Minutes',
            activities: 'Activities',
            displayOrder: 'Order',
          },
        },
        trailCompetencies: {
          heading: 'Competencies',
          emptyState: 'No competency defined yet.',
          newLabel: 'New competency',
          editLabel: 'Edit',
          deleteLabel: 'Delete',
          confirmDelete: 'Delete this competency permanently?',
          fields: {
            title: 'Title',
            description: 'Description',
            icon: 'Icon',
            tag: 'Badge',
            module: 'Module',
            displayOrder: 'Order',
          },
        },
        trailCompetencyItems: {
          heading: 'Competency items',
          emptyState: 'No item defined yet.',
          newLabel: 'New item',
          editLabel: 'Edit',
          deleteLabel: 'Delete',
          confirmDelete: 'Delete this item permanently?',
          fields: { label: 'Item', competency: 'Competency', displayOrder: 'Order' },
        },
        trailCourses: {
          heading: 'Trail courses',
          emptyState: 'No course registered yet.',
          newLabel: 'New course',
          editLabel: 'Edit',
          deleteLabel: 'Delete',
          confirmDelete: 'Delete this course permanently?',
          fields: {
            title: 'Title',
            description: 'Description',
            url: 'Link to the course',
            category: 'Area',
            level: 'Level',
            hours: 'Hours',
            illustration: 'Illustration',
            displayOrder: 'Order',
          },
        },
        trailSteps: {
          heading: 'Trail steps',
          emptyState: 'No step defined yet.',
          newLabel: 'New step',
          editLabel: 'Edit',
          deleteLabel: 'Delete',
          confirmDelete: 'Delete this step permanently?',
          fields: {
            title: 'Title',
            description: 'Description',
            url: 'Link (YouTube, article, course…)',
            kind: 'Type',
            stage: 'Stage',
            displayOrder: 'Order',
          },
        },
        publicationKinds: { journal: 'Journal article', conference: 'Conference paper', thesis: 'Thesis', chapter: 'Book chapter', other: 'Other' },
      },
    },
  },

  'pt-BR': {
    navigation: {
      home: 'Início',
      people: 'Integrantes',
      projects: 'Projetos',
      publications: 'Publicações',
      mainNavigationLabel: 'Navegação principal',
      openMenu: 'Abrir menu',
      closeMenu: 'Fechar menu',
      languageSwitchLabel: 'Mudar idioma para inglês',
      moreMenu: {
        label: 'Menu',
        openLabel: 'Abrir menu',
        closeLabel: 'Fechar menu',
        pagesLabel: 'Páginas',
        cnpqDirectory: 'Diretório CNPQ',
        datasets: 'Datasets',
        portal: 'Portal de integrantes',
        soon: 'Em breve',
      },
    },
    memorial: memorialTranslations['pt-BR'],
    home: {
      meta: {
        title: 'Inovisão — Laboratório de Visão Computacional e Inteligência Artificial',
        description:
          'O Inovisão é o laboratório de Visão Computacional e Inteligência Artificial da Universidade Católica Dom Bosco (UCDB), em Campo Grande, MS.',
      },
      hero: {
        label: 'Seção de destaque',
        title: 'Inteligência artificial que enxerga e resolve problemas reais',
        subtitle:
          'O Inovisão transforma pesquisa em visão computacional em soluções para a agropecuária, a aquicultura e outros desafios do mundo real, em colaboração com instituições parceiras.',
        primaryCta: { label: 'Seja um parceiro', href: '#parcerias' },
        secondaryCta: { label: 'Conheça os projetos', href: '/pt-br/projetos' },
        scrollHint: 'Role para saber mais',
        proofLabel: 'Por que confiar no Inovisão',
        proof: [
          'Primeiro grupo de visão computacional de MS',
          'Estudo mais citado do mundo em detecção de plantas daninhas',
          'Premiado no WVC 2023',
        ],
      },
      value: {
        eyebrow: 'Por que o Inovisão',
        heading: 'Pesquisa de ponta com os pés no campo',
        paragraph:
          'Há mais de vinte anos o laboratório tira a inteligência artificial do papel e leva para a lavoura, o tanque de piscicultura e a imagem de drone.',
        items: [
          {
            id: 'applied',
            title: 'Pesquisa aplicada',
            description: 'Cada projeto parte de um problema real, da lavoura ao tanque de piscicultura, e termina em tecnologia testada.',
          },
          {
            id: 'models',
            title: 'Modelos sob medida',
            description: 'Criamos e treinamos modelos de inteligência artificial e visão computacional para o seu tipo de imagem e de desafio.',
          },
          {
            id: 'recognition',
            title: 'Reconhecimento internacional',
            description:
              'Em 2017 o grupo publicou o estudo que se tornou o mais citado do mundo em detecção de plantas daninhas: 136 citações em 37 países até 2021, segundo o Scopus.',
          },
          {
            id: 'talent',
            title: 'Formação de talentos',
            description: 'Mais de duas décadas formando pesquisadores em iniciação científica, mestrado e doutorado.',
          },
        ],
        sourcesLabel: 'Conheça a história e as fontes',
        sourcesHref: '/pt-br/hemerson-pistori',
      },
      partners: {
        eyebrow: 'Parcerias',
        heading: 'Tem um desafio que envolve imagens ou dados?',
        paragraph: 'Empresas, produtores e instituições podem desenvolver projetos de pesquisa e inovação junto com o laboratório.',
        stepsHeading: 'Como funciona',
        steps: [
          { title: 'Conversa inicial', description: 'Você apresenta o desafio e nós avaliamos como a visão computacional pode ajudar.' },
          { title: 'Projeto em conjunto', description: 'Definimos juntos escopo, dados e equipe, e a solução é desenvolvida dentro do laboratório.' },
          { title: 'Resultado aplicado', description: 'Modelos, protótipos e publicações que voltam para quem trouxe o problema.' },
        ],
        audiencesHeading: 'Para quem é',
        audiences: [
          {
            id: 'business',
            title: 'Empresas e produtores',
            description: 'Leve um problema do seu negócio para ser estudado com inteligência artificial.',
            ctaLabel: 'Falar com a coordenação',
            action: 'contact',
          },
          {
            id: 'research',
            title: 'Instituições de pesquisa',
            description: 'Some forças em projetos, publicações e editais.',
            ctaLabel: 'Propor uma colaboração',
            action: 'contact',
          },
          {
            id: 'students',
            title: 'Estudantes',
            description: 'Faça iniciação científica, mestrado ou doutorado no laboratório.',
            ctaLabel: 'Candidatar-se',
            action: 'apply',
          },
        ],
      },
      about: {
        heading: 'Sobre o Inovisão',
        paragraphs: [
          'Fundado em 2004, o Inovisão é um laboratório de pesquisa, desenvolvimento e inovação em visão computacional e inteligência artificial da Universidade Católica Dom Bosco (UCDB), em Campo Grande, Mato Grosso do Sul.',
          'Ao longo de sua trajetória, o laboratório tem reunido estudantes e pesquisadores no desenvolvimento de soluções tecnológicas para desafios reais, explorando a criação e o treinamento de modelos de inteligência artificial, técnicas de visão computacional e aplicações em automação, além de colaborações na área de robótica. Suas pesquisas têm como foco principal a agropecuária e a aquicultura, abrangendo também outras áreas de aplicação tecnológica.',
          'Com projetos desenvolvidos em colaboração com outras instituições e pesquisas que alcançaram reconhecimento nacional e internacional, o Inovisão contribui para a formação de novos pesquisadores, o avanço do conhecimento científico e o desenvolvimento tecnológico de Mato Grosso do Sul.',
        ],
        memorial: {
          label: 'In Memoriam',
          name: 'Prof. Dr. Hemerson Pistori',
          years: '1970 – † 2025',
          portraitAlt: 'Retrato do Prof. Dr. Hemerson Pistori',
          paragraphs: [
            'Fundador do Inovisão em 2004, o professor Hemerson Pistori dedicou sua trajetória à pesquisa, à inovação e à formação de novas gerações de cientistas.',
            'Seu trabalho ajudou a tornar a visão computacional uma área de referência em Mato Grosso do Sul. Seu legado permanece vivo em cada pesquisa, descoberta e pesquisador que faz parte do Inovisão.',
          ],
          tribute: 'Com respeito e gratidão, nossa homenagem ao professor que deu início a esta história.',
          linkLabel: 'Quem foi Hemerson Pistori',
          href: '/pt-br/hemerson-pistori',
        },
      },
      stats: {
        heading: 'O Inovisão em números',
        projectsLabel: 'Projetos cadastrados',
        membersLabel: 'Integrantes ativos',
        formerMembersLabel: 'Ex-integrantes',
      },
      research: {
        heading: 'Onde atuamos',
        paragraph: 'Frentes de pesquisa em que o laboratório tem projetos em andamento ou concluídos.',
        countLabel: '{count} projeto(s)',
      },
      featuredProjects: {
        heading: 'Projetos em destaque',
        paragraph: 'Pesquisas que saíram do laboratório para resolver problemas concretos.',
        viewAllLabel: 'Ver todos os projetos',
        viewAllHref: '/pt-br/projetos',
      },
      team: {
        heading: 'Quem faz o Inovisão',
        paragraph: 'Professores, pesquisadores e estudantes que fazem a pesquisa acontecer.',
        viewAllLabel: 'Ver todos os integrantes',
        viewAllHref: '/pt-br/integrantes',
        previewCount: 8,
      },
      cta: {
        heading: 'Vamos construir a próxima solução juntos?',
        paragraph: 'Traga o seu desafio ou venha pesquisar com a gente. O Inovisão está aberto a parceiros, pesquisadores e estudantes interessados em visão computacional.',
        primaryLabel: 'Falar com a coordenação',
        applyHref: '/pt-br/painel?candidate=1',
        secondaryLabel: 'Quero pesquisar no Inovisão',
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
        { id: 'collaborators', label: 'Colaboradores' },
        { id: 'formerMembers', label: 'Membros Anteriores' },
      ],
      resultsLabel: '{count} integrantes exibidos.',
      emptyState: 'Não há integrantes nesta categoria no momento.',
      portraitLabel: 'Retrato de {name}',
      joinCallout: {
        heading: 'Quer fazer parte do Inovisão?',
        paragraph: 'Estamos sempre em busca de pessoas apaixonadas por pesquisa e tecnologia.',
        linkLabel: 'Candidatar-se',
        href: '/pt-br/painel?candidate=1',
      },
      formerMembersHeading: 'Membros Anteriores',
      states: {
        loading: 'Carregando integrantes…',
        error: 'Não conseguimos carregar os integrantes agora. Tente de novo em instantes.',
        slow: 'O servidor estava em repouso e está acordando. Pode levar até dois minutos; a página continua tentando sozinha.',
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
        linkLabel: 'Candidatar-se',
        href: '/pt-br/painel?candidate=1',
      },
      states: {
        loading: 'Carregando projetos…',
        error: 'Não conseguimos carregar os projetos agora. Tente de novo em instantes.',
        slow: 'O servidor estava em repouso e está acordando. Pode levar até dois minutos; a página continua tentando sozinha.',
        retry: 'Tentar novamente',
      },
    },
    publications: {
      meta: {
        title: 'Inovisão — Publicações',
        description: 'Artigos, trabalhos em eventos e teses produzidos pelo laboratório Inovisão.',
      },
      heading: 'Publicações',
      paragraph: 'O que o laboratório publicou, cadastrado pelos próprios integrantes.',
      directoryHeading: 'Lista de publicações',
      filterLabel: 'Filtrar publicações por tipo',
      filters: [
        { id: 'all', label: 'Todas' },
        { id: 'journal', label: 'Artigos em periódico' },
        { id: 'conference', label: 'Artigos em evento' },
        { id: 'thesis', label: 'Dissertações e teses' },
        { id: 'chapter', label: 'Capítulos de livro' },
        { id: 'other', label: 'Outros' },
      ],
      resultsLabel: '{count} publicações exibidas.',
      emptyState: 'Não há publicações deste tipo no momento.',
      labels: {
        authors: 'Autores',
        venue: 'Publicado em',
        openLabel: 'Ler publicação',
        doiLabel: 'DOI',
        abstractLabel: 'Resumo',
        membersLabel: 'Integrantes do laboratório',
        memberLinkLabel: 'Ver {name} na página de Integrantes',
        membersHref: '/pt-br/integrantes',
      },
      states: {
        loading: 'Carregando publicações…',
        error: 'Não conseguimos carregar as publicações agora. Tente de novo em instantes.',
        slow: 'O servidor estava em repouso e está acordando. Pode levar até dois minutos; a página continua tentando sozinha.',
        retry: 'Tentar novamente',
      },
    },
    login: {
      meta: {
        title: 'Inovisão — Login',
        description: 'Faça login na área de integrantes do Inovisão.',
      },
      form: {
        heading: 'Portal de integrantes',
        usernameLabel: 'E-mail ou usuário',
        usernamePlaceholder: 'Digite seu e-mail ou usuário',
        passwordLabel: 'Senha',
        passwordPlaceholder: 'Digite sua senha',
        forgotPassword: 'Esqueceu a senha?',
        forgotNoEmail: 'Peça um link de acesso à coordenação do laboratório: ela gera o link no portal, manda para você, e você escolhe uma senha nova.',
        tooManyAttempts: 'Muitas tentativas. Espere um minuto e tente de novo.',
        submit: 'Avançar',
        noAccount: 'Não possui uma conta?',
        registerNow: 'Cadastre-se',
        terms: 'Termos e Serviços',
        submitting: 'Entrando…',
        error: 'Usuário ou senha inválidos.',
        connectionError: 'Não conseguimos falar com o servidor. Espere um instante e tente de novo.',
        subtitle: 'Entre para cuidar do seu perfil, projetos e publicações.',
        closeLabel: 'Fechar a entrada do portal',
        google: 'Entrar com o Google',
        googleError: 'Não foi possível entrar com o Google. Tente de novo.',
        orSeparator: 'ou',
        forgotHeading: 'Esqueceu a senha?',
        forgotParagraph: 'Digite seu e-mail e enviamos um link para escolher outra.',
        forgotEmailLabel: 'E-mail',
        forgotSubmit: 'Enviar o link',
        forgotSent: 'Se existir uma conta com esse e-mail, o link está a caminho.',
        forgotBack: 'Voltar ao login',
        forgotError: 'Não conseguimos enviar o e-mail agora. Tente de novo em alguns minutos.',
      },
    },
    notFound: {
      meta: { title: 'Inovisão — Página não encontrada', description: 'Este endereço não existe no site do Inovisão.' },
      heading: 'Esta página não existe',
      paragraph: 'O endereço pode ter mudado, ou o link que trouxe você até aqui está desatualizado.',
      home: 'Ir para a página inicial',
      people: 'Conhecer a equipe',
    },
    passwordReset: {
      meta: { title: 'Inovisão — Nova senha', description: 'Escolha uma nova senha para sua conta do Inovisão.' },
      heading: 'Escolha uma nova senha',
      paragraph: 'Digite duas vezes e você volta para o portal.',
      passwordLabel: 'Nova senha',
      confirmLabel: 'Confirme a senha',
      submit: 'Salvar senha',
      submitting: 'Salvando…',
      mismatch: 'As duas senhas estão diferentes.',
      weak: 'A senha precisa ter pelo menos 8 caracteres, uma letra maiúscula, um número e um símbolo (por exemplo, ! # $ @).',
      success: 'Senha trocada. Levando você ao portal…',
      error: 'Este link expirou ou já foi usado. Peça um novo.',
      connectionError: 'Não conseguimos falar com o servidor. Seu link continua valendo: espere um instante e tente de novo.',
      missingCode: 'Abra esta página pelo link que você recebeu.',
      inviteHeading: 'Boas-vindas ao portal do Inovisão',
      inviteParagraph: 'Sua conta está pronta. Escolha uma senha para entrar; depois, é só usar o seu e-mail.',
      backToSite: 'Voltar ao site',
    },
    register: {
      meta: {
        title: 'Inovisão — Criar conta',
        description: 'Crie sua conta no portal de integrantes do Inovisão.',
      },
      heading: 'Entre para o portal do Inovisão',
      paragraph: 'Crie sua conta, preencha seu cadastro e aguarde a análise do laboratório.',
      steps: [
        { title: 'Crie sua conta', description: 'Nome, sobrenome, e-mail e senha.' },
        { title: 'Confirme seu e-mail', description: 'Digite o código de 6 dígitos enviado ao seu e-mail.' },
        { title: 'Preencha seu cadastro', description: 'Foto, função, área de pesquisa, bio e links.' },
        { title: 'Aguarde a análise', description: 'Um coordenador ou o Host aprova. Aí o portal inteiro se abre.' },
      ],
      currentStep: 'Você está aqui',
      formHeading: 'Criar conta',
      formParagraph: 'Seus dados de acesso ao portal do Inovisão.',
      firstNameLabel: 'Nome',
      firstNamePlaceholder: 'Seu nome',
      lastNameLabel: 'Sobrenome',
      lastNamePlaceholder: 'Seu sobrenome',
      emailLabel: 'E-mail',
      emailPlaceholder: 'seu@email.com',
      passwordLabel: 'Senha',
      passwordPlaceholder: 'Crie uma senha',
      confirmLabel: 'Confirmar senha',
      confirmPlaceholder: 'Repita a senha',
      showPassword: 'Mostrar senha',
      hidePassword: 'Ocultar senha',
      ruleLength: 'Pelo menos 8 caracteres',
      ruleUppercase: 'Pelo menos uma letra maiúscula',
      ruleNumber: 'Pelo menos um número',
      ruleSymbol: 'Pelo menos um símbolo (! # $ @…)',
      ruleMatch: 'As senhas coincidem',
      weakPassword: 'A senha ainda não cumpre todas as regras indicadas.',
      tooManyAttempts: 'Muitas tentativas. Espere um minuto e tente de novo.',
      submit: 'Criar conta',
      submitting: 'Criando…',
      mismatch: 'As senhas não conferem.',
      error: 'Este e-mail já tem uma conta. Entre com ele ou use “Esqueceu a senha?”.',
      connectionError: 'Não conseguimos falar com o servidor. Espere um instante e tente de novo.',
      confirmationHeading: 'Confirme seu e-mail',
      confirmationParagraph: 'Enviamos um código de 6 dígitos para o endereço abaixo. Digite-o para continuar.',
      confirmationFailedParagraph: 'Sua conta foi criada, mas não conseguimos enviar o código. Peça um novo daqui a pouco — não é preciso se cadastrar outra vez.',
      codeLabel: 'Código de confirmação',
      codeHint: 'O código vale por 15 minutos. Confira também a caixa de spam.',
      verify: 'Confirmar e-mail',
      verifying: 'Confirmando…',
      codeInvalid: 'Código incorreto. Confira e tente novamente.',
      codeExpired: 'Este código expirou. Peça um novo abaixo.',
      codeLocked: 'Muitas tentativas incorretas. Peça um novo código abaixo.',
      resendPrompt: 'Não recebeu o código?',
      resend: 'Enviar novo código',
      resendSent: 'Novo código enviado.',
      resendWait: 'Reenviar em {seconds} s',
      backHome: 'Voltar ao início',
      notice: {
        heading: 'Área exclusiva para integrantes do Inovisão',
        paragraph:
          'O cadastro no portal é destinado exclusivamente a quem já fez ou faz parte do laboratório, como alunos, pesquisadores e professores do Inovisão. Cada solicitação passa por uma análise antes de ser aprovada.',
        continue: 'Sou integrante',
        or: 'ou',
        interest: 'Ainda não faz parte do Inovisão? Clique abaixo para ver se há vagas abertas e como falar com a coordenação.',
        join: 'Quero fazer parte do Inovisão',
        back: 'Voltar',
      },
      haveAccount: 'Já tem uma conta?',
      backToLogin: 'Entrar',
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
        registerLabel: 'Criar conta',
      },
      identity: { memberSince: 'No laboratório desde {date}', trailLabel: 'Trilha {percent}%' },
      nextSteps: {
        heading: 'Próximos passos',
        allDone: 'Tudo em dia. Nada esperando por você.',
        completeProfile: 'Complete seu cadastro: {missing}',
        createProfile: 'Preencha seu cadastro para aparecer no site e receber sua equipe',
        continueTrail: 'Continue a trilha: {step}',
        startTrail: 'Comece a trilha de conhecimento',
        fixRejected: 'Ajuste o cadastro recusado: {title}',
        awaitingReview: '{count} envio(s) aguardando análise',
        nextEvent: 'Próximo compromisso: {title}, {when}',
        teamPending: '{count} envio(s) da sua equipe esperam decisão',
        queuePending: '{count} envio(s) na fila de auditoria',
      },
      team: {
        headingCoordinator: 'Sua equipe',
        headingHost: 'Integrantes do laboratório',
        emptyState: 'Ninguém declarou você como orientador ainda.',
        emptyHost: 'Nenhum integrante aprovado ainda. Convide as pessoas em Contas.',
        pendingLabel: 'pendente',
      },
      onboarding: {
        steps: [
          { title: 'Conta criada', description: 'Você já está no portal.' },
          { title: 'Cadastro enviado', description: 'O que vai aparecer na página de Integrantes.' },
          { title: 'Em análise', description: 'Um coordenador ou o Host confere.' },
          { title: 'Aprovado', description: 'Publicado no site e o portal se abre.' },
        ],
      },
      states: {
        loading: 'Carregando dados…',
        error: 'Não conseguimos falar com o servidor. Tente de novo; se continuar, avise a coordenação.',
        slow: 'O servidor estava em repouso e está acordando. Pode levar até dois minutos; a página continua tentando sozinha.',
        retry: 'Tentar novamente',
        saving: 'Salvando…',
        saved: 'Salvo.',
        saveError: 'Não foi possível salvar. Confira os campos e a conexão e tente de novo.',
        deleteError: 'Não foi possível excluir. Veja sua conexão e tente de novo.',
        reloadError: 'Não conseguimos atualizar os dados: o que está na tela pode estar desatualizado.',
      },
      sectionsLabel: 'Seções do painel',
      memberChrome: {
        homeLabel: 'Página inicial do INOVISÃO',
        backToSite: 'Voltar ao site',
        signOut: 'Sair',
        expandNav: 'Expandir menu',
        collapseNav: 'Recolher menu',
        lockedHint: 'Liberado após a Trilha de Conhecimento',
        notificationsLabel: 'Notificações',
        notificationsEmpty: 'Você ainda não tem notificações.',
      },
      sections: [
        { id: 'dashboard-profile', label: 'Perfil' },
        { id: 'dashboard-overview', label: 'Visão Geral' },
        { id: 'dashboard-projects', label: 'Projetos' },
        { id: 'dashboard-trail', label: 'Trilha de Conhecimento' },
        { id: 'dashboard-manage', label: 'Cadastros' },
        { id: 'dashboard-review', label: 'Auditoria' },
        { id: 'dashboard-users', label: 'Contas' },
        { id: 'dashboard-activity', label: 'Atividades' },
        { id: 'dashboard-agenda', label: 'Agenda' },
      ],
      candidate: {
        heading: 'Área de candidato',
        paragraph:
          'No momento não há inscrições abertas para novos candidatos. Para saber das próximas vagas, fale com a coordenação: os contatos estão na página de Integrantes.',
        contactLabel: 'Falar com a coordenação',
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
        eventsLabel: 'Agenda do laboratório',
        trailLabel: 'Progresso na trilha',
        noProjects: 'Nenhum projeto vinculado a você ainda.',
        noEvents: 'Nada marcado no laboratório por enquanto.',
      },
      locked: {
        label: 'Ver as etapas',
        title: 'Faltam {remaining} de {total} etapas para abrir o portal',
        paragraph: 'Marque cada etapa de entrada como concluída, no fim desta página. Com todas prontas, Visão Geral, Perfil e Projetos se abrem.',
      },
      activity: {
        heading: 'Atividades recentes',
        emptyState: 'Nada cadastrado ainda.',
        createdLabel: 'cadastrou',
        updatedLabel: 'atualizou',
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
        eyebrow: 'Formação inicial',
        tabs: { overview: 'Visão geral', courses: 'Cursos e aulas', modules: 'Módulos da coordenação' },
        intro: 'Novos integrantes devem concluir a trilha de aprendizagem obrigatória antes de participar de projetos.',
        overview: {
          modulesDone: '{done} de {total} módulos concluídos',
          paragraph: 'Siga a trilha no seu ritmo e desenvolva os conhecimentos necessários para atuar nos projetos da Inovisão.',
          continueLabel: 'Continuar aprendendo',
          viewModulesLabel: 'Ver módulos',
          nextModuleLabel: 'Próximo módulo',
          allDoneLabel: 'Trilha concluída',
          minutes: '≈ {count} min',
          activities: '{count} atividades',
        },
        welcome: {
          eyebrow: 'Primeiros passos',
          heading: 'Boas-vindas ao Inovisão',
          paragraph: 'Este é o caminho que todo mundo percorre ao chegar: o que estudar, em que ordem e onde. Abra o guia antes de começar.',
          reading: 'Leitura guiada',
          minutes: '≈ {count} min',
          material: 'Material institucional',
          cta: 'Como a trilha funciona',
          guide: {
            close: 'Fechar o guia',
            steps: [
              {
                title: 'Seis áreas, na ordem',
                text: 'Cada área é uma parte do trabalho no laboratório, do terminal à escrita científica. A ordem dos cartões é a que o laboratório recomenda.',
                link: 'Ver as áreas',
                aba: 'visao' as const,
              },
              {
                title: 'Contexto e questões',
                text: 'Cada área começa pelo texto-base e pela documentação oficial, e segue com questões de múltipla escolha, uma por página, com gabarito comentado.',
                link: 'Abrir a primeira área',
                aba: 'area' as const,
              },
              {
                title: 'Terminal e relatório',
                text: 'Pratique num terminal que confere o resultado — Linux, Git, Python ou LaTeX — e feche a área com um relatório: a nota, onde revisar e a sua síntese.',
                link: 'Ver a prática no terminal',
                aba: 'area' as const,
              },
              {
                title: 'Cursos e aulas',
                text: 'Material mais longo para quando quiser se aprofundar, com as aulas do professor Hemerson Pistori.',
                link: 'Ver os cursos',
                aba: 'cursos' as const,
              },
            ],
          },
        },
        facts: {
          modules: '{count} módulos',
          mandatory: 'Obrigatório para novos integrantes',
          duration: '≈ {hours}h de duração estimada',
          progress: 'Progresso: {percent}%',
        },
        modules: {
          heading: 'Módulos da Trilha',
          paragraph: 'Siga a sequência recomendada, conclua as atividades e avance no seu desenvolvimento.',
          openLabel: 'Abrir módulo {title}',
        },
        statuses: {
          notStarted: 'Não iniciado',
          inProgress: 'Em andamento',
          completed: 'Concluído',
          locked: 'Bloqueado',
          awaitingReview: 'Aguardando avaliação',
        },
        competencies: {
          heading: 'Desenvolvimento por Competência',
          paragraph: 'Acompanhe seu progresso por competência, veja o que já conquistou e os próximos passos da sua trilha.',
          tags: { beginner: 'Iniciante', nextStep: 'Próximo passo' },
          itemDone: 'concluído',
          studyLabel: 'Estudar',
          itemPending: 'pendente',
        },
        exercises: {
          heading: 'Exercícios para treinar',
          paragraph: 'Escreva o código, execute e compare a saída. Python roda no seu próprio navegador.',
          emptyState: 'Nenhum exercício cadastrado ainda.',
          codigoLabel: 'Seu código',
          saidaLabel: 'Saída',
          esperadoLabel: 'Saída esperada',
          rodar: 'Executar',
          rodando: 'Executando…',
          reiniciar: 'Recomeçar',
          dica: 'Dica',
          acertou: 'É isso — a saída confere.',
          saidaDiferente: 'Executou, mas a saída saiu diferente. Compare abaixo.',
          semSaida: '(o programa não imprimiu nada)',
          semRede: 'Não conseguimos executar agora. Veja sua conexão e tente de novo.',
          semCompilador: 'O compilador de C++ ainda não está configurado neste site. Os exercícios de Python funcionam.',
          tempoEsgotado: 'O programa rodou tempo demais e foi encerrado. Procure um laço que não termina.',
          feito: 'Concluído',
          primeiraVez: 'A primeira execução em Python baixa o interpretador (alguns MB). Depois disso fica no cache.',
          semCompetencia: 'Outros exercícios',
          grupoProgresso: '{done} de {total} concluídos',
        },
        lectures: {
          heading: 'Aulas do professor Hemerson Pistori',
          paragraph: 'Gravações do canal dele, sobre os fundamentos e a prática do que esta trilha ensina.',
          playLabel: 'Assistir',
          channelLabel: 'Canal do professor Hemerson Pistori',
          externalChannelLabel: 'No canal {canal}',
        },
        courses: {
          heading: 'Continue Aprendendo',
          paragraph: 'Aprofunde seus conhecimentos com materiais e cursos recomendados para a sua trilha.',
          addLabel: 'Adicionar curso',
          allLabel: 'Todos',
          viewLabel: 'Ver curso',
          markLabel: 'Concluí',
          undoLabel: 'Desfazer',
          doneLabel: 'Concluído',
          filterLabel: 'Filtrar cursos por categoria',
          hours: '~ {count} horas',
          categories: { git: 'Git', python: 'Python', ai: 'IA', vision: 'Visão Computacional', data: 'Dados' },
          levels: { beginner: 'Iniciante', intermediate: 'Intermediário', advanced: 'Avançado' },
          emptyState: 'Nenhum curso encontrado com esses filtros.',
          semCursos: 'Nenhum curso cadastrado ainda.',
          searchLabel: 'Buscar cursos',
          searchPlaceholder: 'Buscar curso, tema ou tecnologia...',
          categoryLabel: 'Categoria',
          levelLabel: 'Nível',
          durationLabel: 'Duração',
          allCategories: 'Todas as categorias',
          allLevels: 'Todos os níveis',
          allDurations: 'Qualquer duração',
          durations: { short: 'Até 3 horas', medium: '4 a 6 horas', long: 'Mais de 6 horas' },
          clearFilters: 'Limpar filtros',
          foundOne: '{count} curso encontrado',
          foundMany: '{count} cursos encontrados',
          sortLabel: 'Ordenar por:',
          sorts: { relevance: 'Relevância', name: 'Nome (A–Z)', duration: 'Duração' },
          paginationLabel: 'Páginas de cursos',
          previous: 'Anterior',
          next: 'Próxima',
          pageLabel: 'Página {page}',
          pageOf: 'Página {page} de {total}',
        },
        comingSoon: 'Em breve',
        saveError: 'O que você acabou de marcar não foi gravado. Veja sua conexão e tente de novo.',
        dismissLabel: 'Fechar aviso',
        vazia: 'A coordenação ainda está montando a trilha. Volte em breve.',
        vaziaParaQuemMonta: 'A trilha ainda não tem conteúdo. Cadastre módulos, competências e itens no fim desta página.',
        steps: {
          heading: 'Etapas da coordenação',
          paragraph: 'Etapas definidas pelos coordenadores e pelo Host. Marque cada uma conforme concluir.',
        },
      },
      agenda: {
        heading: 'Próximos compromissos',
        emptyState: 'Nada agendado ainda.',
        manageHint: 'O que você marcar aqui aparece na Visão Geral de todos do portal. Não vai para o site público.',
      },
      review: {
        heading: 'Auditoria de submissões',
        paragraph: 'Decida quais pessoas e projetos vão para o site público. Todo cadastro nasce pendente até ser aprovado aqui.',
        filterLabel: 'Filtrar submissões por situação',
        filters: [
          { id: 'pending', label: 'Pendentes' },
          { id: 'approved', label: 'Aprovadas' },
          { id: 'rejected', label: 'Devolvidas' },
          { id: 'all', label: 'Todas' },
        ],
        emptyState: 'Nenhuma submissão nesta situação.',
        approveLabel: 'Aprovar',
        rejectLabel: 'Recusar',
        revertLabel: 'Voltar para pendente',
        noteLabel: 'Parecer',
        notePlaceholder: 'Diga o que ajustar. Obrigatório ao devolver; opcional ao aprovar.',
        noteRequired: 'Escreva no parecer o que precisa mudar antes de devolver.',
        searchLabel: 'Buscar por nome ou por quem enviou',
        kindFilterLabel: 'Tipo de envio',
        allKindsLabel: 'Todos os tipos',
        submittedByLabel: 'Enviado por {name}',
        teamScopeHint: 'Você decide sobre as pessoas que orienta, o que elas enviam e os projetos de que é responsável.',
        statusLabels: { pending: 'Pendente', approved: 'Aprovado', rejected: 'Recusado' },
        member: {
          changesRequestedStatus: 'Ajustes solicitados',
          requestChangesLabel: 'Solicitar ajustes',
          requestChangesConfirm: 'Esta pessoa já está publicada. Ela sai do site e perde o acesso ao portal até corrigir e você aprovar de novo.',
          refuseBlocked: 'Esta pessoa já foi aceita uma vez, e a conta dela não pode ser excluída por aqui. Para tirar o acesso, bloqueie em Contas.',
          refuseLabel: 'Recusar',
          refuseConfirm:
            'Recusar exclui esta conta, o cadastro e tudo o que a pessoa enviou. Ela recebe um e-mail avisando. Não dá para desfazer.',
          refuseConfirmLabel: 'Recusar e excluir',
          refuseCancelLabel: 'Cancelar',
        },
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
          kindLabel: 'Edição de {kind}',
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
        createNotice: 'Você ainda não tem cadastro. Preencha aqui: depois de aprovado, você aparece no site e os integrantes podem escolher você como orientador.',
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
        roles: {
          candidate: 'Candidato',
          authenticated: 'Integrante',
          coordinator: 'Coordenador (própria equipe)',
          host: 'Host (auditor)',
        },
        blockLabel: 'Bloquear',
        unblockLabel: 'Desbloquear',
        blockedLabel: 'Bloqueado',
        emptyState: 'Nenhuma conta cadastrada ainda.',
        selfLabel: 'Você',
        noResults: 'Nenhuma conta corresponde a esta busca.',
        searchLabel: 'Buscar contas',
        searchPlaceholder: 'Nome ou e-mail',
        filterLabel: 'Mostrar',
        filters: {
          all: 'Todas as contas',
          noProfile: 'Sem cadastro',
          candidate: 'Candidatos',
          authenticated: 'Integrantes',
          coordinator: 'Coordenadores',
          host: 'Hosts',
          blocked: 'Bloqueadas',
        },
        unconfirmedLabel: 'E-mail não confirmado',
        noProfileLabel: 'Sem cadastro',
        profileOf: 'Cadastro: {name}',
        linkProfileLabel: 'Ligar cadastro',
        changeProfileLabel: 'Trocar cadastro',
        chooseProfileLabel: 'Esta conta é de',
        linkHint: 'A pessoa ligada passa a editar o cadastro. O coordenador só recebe uma equipe depois de ligado.',
        accessLinkLabel: 'Link de acesso',
        confirmLink: 'Gerar um link de acesso para {name}? A senha atual deixa de valer, e a pessoa escolhe outra pelo link.',
        confirmRole: 'Mudar o papel de {name} para “{role}”?',
        confirmBlock: 'Bloquear {name}? A pessoa deixa de entrar até você desbloquear a conta.',
        invite: {
          openLabel: 'Convidar pessoa',
          heading: 'Convidar para o portal',
          paragraph: 'A conta é criada na hora. Você recebe um link para mandar por onde preferir; a pessoa abre e escolhe a senha.',
          profileLabel: 'Cadastro já existente',
          noProfileOption: 'Nenhum: a pessoa preenche',
          nameLabel: 'Nome',
          emailLabel: 'E-mail',
          submitLabel: 'Criar conta e link',
          emailTaken: 'Este e-mail já tem uma conta. Procure na lista e use “Link de acesso”.',
        },
        link: {
          heading: 'Link de acesso de {name}',
          paragraph: 'Mande só para esta pessoa. Vale uma vez, por 7 dias; gerar outro cancela o anterior.',
          fieldLabel: 'Link de acesso',
          copyLabel: 'Copiar link',
          copiedLabel: 'Copiado',
          closeLabel: 'Fechar',
        },
      },
      demo: {
        label: 'Demonstração',
        personas: { member: 'Integrante', coordinator: 'Coordenador', host: 'Host' },
        memberStages: {
          pending: 'Integrante Pré-Cadastro',
          trail: 'Integrante Pós-Cadastro',
          complete: 'Integrante Completo',
        },
      },
      manage: {
        heading: 'Cadastros',
        saveLabel: 'Salvar',
        publishLabel: 'Salvar e publicar',
        savePendingLabel: 'Salvar como pendente',
        hostHint: 'Tudo o que aparece no site. Para dar acesso ao portal a alguém, use Contas.',
        searchLabel: 'Buscar',
        searchEmpty: 'Nada encontrado com essa busca.',
        rangeError: '{field}: informe um número entre {min} e {max}.',
        imageInvalid: 'Escolha uma imagem de até 10 MB.',
        removeImageLabel: 'Remover imagem',
        cancelLabel: 'Cancelar',
        requiredLabel: 'obrigatório',
        requiredError: 'Falta preencher: {fields}.',
        englishSuffix: '(inglês)',
        englishGroup: 'Versão em inglês (opcional)',
        noneLabel: 'Nenhum',
        yesLabel: 'Sim',
        noLabel: 'Não',
        statusLabels: { current: 'Integrante ativo', former: 'Ex-integrante' },
        linksHint: 'Um link por linha, no formato rótulo|url — ex.: YouTube|https://youtube.com/@canal',
        highlightsHint: 'Um destaque por linha',
        onlyMineHint: 'Você vê e edita apenas os cadastros que enviou.',
        mineHeading: 'Meus envios',
        editPendingLabel: 'Edição em análise',
        editRejectedLabel: 'Edição recusada',
        reviewNoteLabel: 'Parecer da auditoria',
        members: {
          heading: 'Integrantes',
          emptyState: 'Nenhuma pessoa cadastrada ainda.',
          newLabel: 'Nova pessoa',
          editLabel: 'Editar',
          deleteLabel: 'Excluir',
          confirmDelete: 'Excluir este cadastro definitivamente? Ele sai do site; se a pessoa tiver conta, ela continua e pode se cadastrar de novo.',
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
            advisor: 'Orientador',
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
        publications: {
          heading: 'Publicações',
          emptyState: 'Nenhuma publicação cadastrada ainda.',
          newLabel: 'Nova publicação',
          editLabel: 'Editar',
          deleteLabel: 'Excluir',
          confirmDelete: 'Excluir esta publicação definitivamente?',
          fields: {
            title: 'Título',
            kind: 'Tipo',
            authors: 'Autores (como publicado)',
            venue: 'Periódico ou evento',
            year: 'Ano',
            url: 'Link',
            doi: 'DOI',
            abstract: 'Resumo',
            members: 'Integrantes do laboratório entre os autores',
            displayOrder: 'Ordem de exibição',
          },
        },
        trailExercises: {
          heading: 'Exercícios da trilha',
          emptyState: 'Nenhum exercício cadastrado ainda.',
          newLabel: 'Novo exercício',
          editLabel: 'Editar',
          deleteLabel: 'Excluir',
          confirmDelete: 'Excluir este exercício definitivamente?',
          fields: {
            title: 'Título',
            language: 'Linguagem',
            statement: 'Enunciado',
            starterCode: 'Código inicial',
            stdin: 'Entrada que o programa recebe',
            expectedOutput: 'Saída esperada',
            hint: 'Dica',
            competency: 'Competência',
            displayOrder: 'Ordem',
          },
        },
        trailModules: {
          heading: 'Módulos da trilha',
          emptyState: 'Nenhum módulo definido ainda.',
          newLabel: 'Novo módulo',
          editLabel: 'Editar',
          deleteLabel: 'Excluir',
          confirmDelete: 'Excluir este módulo definitivamente?',
          fields: {
            title: 'Título',
            description: 'Descrição',
            icon: 'Ícone',
            featureTitle: 'Título do destaque',
            featureDescription: 'Texto do destaque',
            featureIcon: 'Ícone do destaque',
            estimatedMinutes: 'Minutos',
            activities: 'Atividades',
            displayOrder: 'Ordem',
          },
        },
        trailCompetencies: {
          heading: 'Competências',
          emptyState: 'Nenhuma competência definida ainda.',
          newLabel: 'Nova competência',
          editLabel: 'Editar',
          deleteLabel: 'Excluir',
          confirmDelete: 'Excluir esta competência definitivamente?',
          fields: {
            title: 'Título',
            description: 'Descrição',
            icon: 'Ícone',
            tag: 'Selo',
            module: 'Módulo',
            displayOrder: 'Ordem',
          },
        },
        trailCompetencyItems: {
          heading: 'Itens das competências',
          emptyState: 'Nenhum item definido ainda.',
          newLabel: 'Novo item',
          editLabel: 'Editar',
          deleteLabel: 'Excluir',
          confirmDelete: 'Excluir este item definitivamente?',
          fields: { label: 'Item', competency: 'Competência', displayOrder: 'Ordem' },
        },
        trailCourses: {
          heading: 'Cursos da trilha',
          emptyState: 'Nenhum curso cadastrado ainda.',
          newLabel: 'Novo curso',
          editLabel: 'Editar',
          deleteLabel: 'Excluir',
          confirmDelete: 'Excluir este curso definitivamente?',
          fields: {
            title: 'Título',
            description: 'Descrição',
            url: 'Link do curso',
            category: 'Área',
            level: 'Nível',
            hours: 'Horas',
            illustration: 'Ilustração',
            displayOrder: 'Ordem',
          },
        },
        trailSteps: {
          heading: 'Etapas da trilha',
          emptyState: 'Nenhuma etapa definida ainda.',
          newLabel: 'Nova etapa',
          editLabel: 'Editar',
          deleteLabel: 'Excluir',
          confirmDelete: 'Excluir esta etapa definitivamente?',
          fields: {
            title: 'Título',
            description: 'Descrição',
            url: 'Link (YouTube, artigo, curso…)',
            kind: 'Tipo',
            stage: 'Fase',
            displayOrder: 'Ordem',
          },
        },
        publicationKinds: { journal: 'Artigo em periódico', conference: 'Artigo em evento', thesis: 'Dissertação/Tese', chapter: 'Capítulo de livro', other: 'Outro' },
      },
    },
  },
};
