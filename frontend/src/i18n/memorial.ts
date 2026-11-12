import type { Locale } from './config';

/*
 * Conteúdo da página em homenagem ao Prof. Dr. Hemerson Pistori, fundador do
 * Inovisão. Fica separado de translations.ts pelo volume, mas é exposto pelo
 * mesmo getTranslations (t.memorial).
 *
 * Regra desta página: só entra o que tem registro documental. Cada fato aponta
 * para as fontes listadas em SOURCE_URLS, que aparecem ao final da página.
 * Antes de acrescentar algo, confira a fonte; na dúvida, não inclua.
 */

export type MemorialSourceId =
  | 'ucdbNota'
  | 'ufmsAula'
  | 'ucdbMedalha'
  | 'fundect'
  | 'ucdbAlevinos'
  | 'ucdbFundacaoMs'
  | 'ucdbWvc'
  | 'ucdbPartners'
  | 'ucdbMaisCitado'
  | 'sbcNota'
  | 'papoDeCiencia'
  | 'videoEmpregos'
  | 'siteAcademico'
  | 'portfolio'
  | 'lattes'
  | 'orcid'
  | 'escavador';

export const SOURCE_URLS: Record<MemorialSourceId, string> = {
  ucdbNota: 'https://site.ucdb.br/noticia/nota-de-pesar-professor-dr-hemerson-pistori',
  ufmsAula: 'https://www.ufms.br/programa-de-pos-graduacao-em-recursos-naturais-convida-para-aula-magna/',
  ucdbMedalha: 'https://site.ucdb.br/noticia/conselho-de-reitores-de-ms-homenageia-colaboradores-da-ucdb',
  fundect: 'https://www.fundect.ms.gov.br/cientistas-recebem-premios-pesquisador-fundect-2023/',
  ucdbAlevinos: 'https://site.ucdb.br/Noticia/grupo-inovisao-aperfeicoa-contador-de-alevinos',
  ucdbFundacaoMs:
    'https://site.ucdb.br/noticia/grupo-inovisao-inicia-parceria-com-fundacao-ms-para-uso-de-inteligencia-artificial-na-agricultura',
  ucdbWvc: 'https://site.ucdb.br/Noticia/grupo-inovisao-ganha-dois-premios-em-evento-nacional',
  ucdbPartners: 'https://site.ucdb.br/Noticia/docente-da-ucdb-e-o-novo-presidente-no-brasil-da-nebraska-partners-of-the-americas',
  ucdbMaisCitado:
    'https://site.ucdb.br/noticia/artigo-do-grupo-inovisao-da-ucdb-e-o-mais-citado-no-mundo-na-area-da-inteligencia-artificial-aplicada-a-deteccao-de-plantas-daninhas',
  sbcNota: 'https://www.sbc.org.br/nota-de-pesar-professor-hemerson-pistori/',
  papoDeCiencia: 'https://www.youtube.com/watch?v=6RrNnqMJPro',
  videoEmpregos: 'https://www.youtube.com/watch?v=Jz4INtUTAw8',
  siteAcademico: 'https://pistori.weebly.com/',
  portfolio: 'https://pistori.weebly.com/projects.html',
  lattes: 'http://lattes.cnpq.br/8684549377565696',
  orcid: 'https://orcid.org/0000-0001-8181-760X',
  escavador: 'https://www.escavador.com/sobre/762503/hemerson-pistori',
};

// Canal com as aulas do professor: aparece em destaque, não como fonte de fatos.
export const YOUTUBE_URL = 'https://www.youtube.com/@HemersonPistori';

// Repositórios públicos do Inovisão.
export const GITHUB_URL = 'https://github.com/Inovisao';

// Fato com as fontes que o comprovam (exibidas como links logo abaixo do texto).
interface SourcedEntry {
  sources: MemorialSourceId[];
}

// Bloco de destaque com chamada para um link externo (Lattes, YouTube).
export interface MemorialHighlight {
  platform: string;
  heading: string;
  paragraph: string;
  ctaLabel: string;
}

export interface MemorialTranslations {
  meta: { title: string; description: string };
  breadcrumb: { label: string; home: string; about: string; current: string };
  hero: {
    label: string;
    name: string;
    // Separado em duas partes para a cruz poder ser um elemento próprio: no
    // texto corrido ela renderiza como marca de nota de rodapé, pequena e
    // flutuando acima da linha de base (ver a classe "cruz" nos componentes).
    years: { nascimento: string; falecimento: string };
    // A cruz (†) é lida como "dagger", ou simplesmente ignorada, por leitor de
    // tela. "years" fica só no visual e esta frase é o que se ouve.
    yearsAccessible: string;
    roles: string[];
    rolesLabel: string;
    intro: string;
    portraitAlt: string;
  };
  biography: { heading: string; paragraphs: string[] };
  timeline: {
    heading: string;
    intro: string;
    items: Array<SourcedEntry & { period: string; title: string; description: string; highlight?: boolean }>;
  };
  founding: {
    heading: string;
    paragraphs: string[];
    year: string;
    yearLabel: string;
    caption: string;
    // Repositórios públicos do laboratório, na mesma faixa da criação do Inovisão.
    github: { heading: string; paragraph: string; linkLabel: string };
  };
  research: {
    heading: string;
    intro: string;
    items: Array<SourcedEntry & { title: string; description: string }>;
  };
  recognition: {
    heading: string;
    intro: string;
    items: Array<
      SourcedEntry & {
        period: string;
        kind: string;
        title: string;
        description: string;
        // Fotografia da cerimônia, quando existe. "id" aponta para
        // components/memorial/photos.ts.
        photo?: { id: string; alt: string };
      }
    >;
    communityHeading: string;
    community: Array<SourcedEntry & { period: string; description: string }>;
  };
  // Destaque para o CurrÃ­culo Lattes, onde estÃ¡ o registro completo da produÃ§Ã£o dele.
  lattesHighlight: MemorialHighlight;
  // Destaque para o canal no YouTube, com as aulas e os ensinamentos dele.
  youtubeHighlight: MemorialHighlight;
  // Cortes do canal, com prévia que começa ao rolar. Os títulos são indexados
  // pelo "id" de cada corte declarado em components/memorial/clips.ts.
  clips: {
    eyebrow: string;
    heading: string;
    intro: string;
    titulos: Record<string, string>;
    // Só no inglês: avisa que os vídeos são falados em português.
    avisoIdioma?: string;
    // Filtro da lista, por tema (ver MemorialClipTema em clips.ts).
    filtroLabel: string;
    temas: { todos: string; fundamentos: string; pratica: string; mundo: string };
    listaLabel: string;
    assistirComSom: string;
    tocandoAgora: string;
    anterior: string;
    proximo: string;
    // "{atual}" e "{total}" são trocados pelos números.
    contador: string;
    abrirNoYoutube: string;
    verCanal: string;
    ativarSom: string;
    pausarPrevias: string;
    retomarPrevias: string;
    novaAba: string;
    participacaoEm: string;
    emFoco: string;
  };
  // Menu interno da página: uma entrada por seção, na ordem em que aparecem.
  nav: { label: string; items: Array<{ id: string; label: string }> };
  // "Antes da revolução": o que ele já fazia enquanto o assunto ainda não era
  // de todo mundo. Cada marco carrega a própria fonte.
  beforeBoom: {
    eyebrow: string;
    heading: string;
    paragraphs: string[];
    milestones: Array<SourcedEntry & { year: string; title: string; description: string }>;
    quote: SourcedEntry & { text: string; attribution: string };
  };
  mentorship: {
    heading: string;
    paragraphs: string[];
    themesLabel: string;
    themes: string[];
    // Duas fotografias do dia a dia: o congresso e a visita de estudantes.
    photos: Array<{ id: string; alt: string; caption: string }>;
  } & SourcedEntry;
  legacy: {
    heading: string;
    paragraphs: string[];
    tribute: string;
    // Corte em destaque: o trecho em que ele fala sobre aprender por paixão.
    // Limites em components/memorial/clips.ts (CLIPE_LEGADO).
    clip: {
      eyebrow: string;
      titulo: string;
      descricao: string;
      ativarSom: string;
      desativarSom: string;
      pausar: string;
      retomar: string;
      novaAba: string;
      participacaoEm: string;
      emFoco: string;
    };
  };
  sources: {
    heading: string;
    intro: string;
    sourceLabel: string;
    sourcesLabel: string;
    newTabLabel: string;
    groups: Array<{ heading: string; ids: MemorialSourceId[] }>;
    entries: Record<MemorialSourceId, { title: string; publisher: string; short: string; note: string }>;
  };
  backLink: { label: string; href: string };
}

const SOURCE_GROUP_IDS = {
  institutional: [
    'ucdbNota',
    'ufmsAula',
    'ucdbMedalha',
    'fundect',
    'ucdbWvc',
    'ucdbAlevinos',
    'ucdbFundacaoMs',
    'ucdbPartners',
    'ucdbMaisCitado',
    'sbcNota',
    'papoDeCiencia',
    'videoEmpregos',
  ] as MemorialSourceId[],
  academic: ['siteAcademico', 'portfolio', 'lattes', 'orcid', 'escavador'] as MemorialSourceId[],
};

const ptBR: MemorialTranslations = {
  meta: {
    title: 'Prof. Dr. Hemerson Pistori (1970–2025) — Fundador do Inovisão',
    description:
      'Trajetória, pesquisas, reconhecimentos e legado do Prof. Dr. Hemerson Pistori, fundador do Inovisão, laboratório de visão computacional e inteligência artificial da UCDB.',
  },
  breadcrumb: {
    label: 'Você está em',
    home: 'Início',
    about: 'Sobre o Inovisão',
    current: 'Hemerson Pistori',
  },
  hero: {
    label: 'In Memoriam',
    name: 'Prof. Dr. Hemerson Pistori',
    // ATENÇÃO: o ano de nascimento não vem de fonte. A data da morte
    // (17/03/2025) e a idade (54 anos) estão confirmadas em UCDB, SBC e
    // imprensa, mas nenhuma delas publica o nascimento — 1970 é dedução da
    // idade, e 1971 caberia igualmente se o aniversário fosse antes de 17/03.
    // Por isso o JSON-LD em getMemorialStructuredData declara "deathDate" e
    // omite "birthDate": só se afirma à máquina o que tem fonte.
    years: { nascimento: '1970', falecimento: '2025' },
    yearsAccessible: 'Nasceu em 1970 e faleceu em 17 de março de 2025.',
    roles: ['Cientista da Computação', 'Fundador do Inovisão', 'Professor', 'Pesquisador'],
    rolesLabel: 'Atuação',
    intro:
      'Pioneiro da visão computacional em Mato Grosso do Sul, Hemerson Pistori dedicou sua trajetória à ciência, à educação e ao desenvolvimento de tecnologias capazes de transformar conhecimento em soluções para a sociedade. Fundador do Inovisão em 2004, deixou um legado de pesquisa, inovação e formação de novas gerações de cientistas.',
    portraitAlt: 'Retrato do Prof. Dr. Hemerson Pistori, sorrindo, de óculos e camiseta preta com o símbolo do Inovisão.',
  },
  biography: {
    heading: 'Quem foi Hemerson Pistori?',
    paragraphs: [
      'Hemerson Pistori foi cientista da computação, professor universitário e pesquisador brasileiro. Sua trajetória esteve profundamente ligada ao desenvolvimento da ciência e da tecnologia em Mato Grosso do Sul.',
      'Graduado em Ciência da Computação pela Universidade Federal de Mato Grosso do Sul (UFMS), mestre em Ciência da Computação pela Universidade Estadual de Campinas (Unicamp) e doutor em Engenharia Elétrica pela Universidade de São Paulo (USP), construiu uma carreira dedicada à pesquisa, à inovação tecnológica e à formação de pesquisadores.',
      'Na Universidade Católica Dom Bosco (UCDB), onde lecionou por mais de três décadas, participou ativamente da consolidação da pesquisa científica institucional. Como pró-reitor de Pesquisa e Pós-Graduação, contribuiu para a expansão da pós-graduação e para iniciativas voltadas à inovação.',
      'Em 2004, fundou o Inovisão, grupo pioneiro em visão computacional no estado, dedicado a desenvolver pesquisas e soluções tecnológicas com aplicações em diferentes áreas do conhecimento.',
      'Ao longo da carreira, orientou estudantes de graduação e pós-graduação, publicou trabalhos científicos e participou de colaborações nacionais e internacionais. Seu trabalho contribuiu tanto para o avanço científico quanto para a formação de profissionais que seguem desenvolvendo pesquisas e tecnologias.',
    ],
  },
  timeline: {
    heading: 'Trajetória acadêmica e profissional',
    intro: 'Marcos com registro documental. Acontecimentos registrados apenas pelo ano aparecem somente com o ano.',
    items: [
      {
        period: '1993',
        title: 'Graduação em Ciência da Computação',
        description: 'Universidade Federal de Mato Grosso do Sul (UFMS).',
        sources: ['orcid', 'escavador'],
      },
      {
        period: '1994',
        title: 'Início da docência na UCDB',
        description: 'Segundo a nota oficial da UCDB, atuava como docente da instituição desde 1994.',
        sources: ['ucdbNota'],
      },
      {
        period: '1998',
        title: 'Mestrado em Ciência da Computação',
        description: 'Universidade Estadual de Campinas (Unicamp).',
        sources: ['escavador', 'lattes'],
      },
      {
        period: '2003',
        title: 'Doutorado em Engenharia Elétrica',
        description:
          'Universidade de São Paulo (USP), com a tese “Tecnologia Adaptativa em Engenharia de Computação: Estado da Arte e Aplicações”.',
        sources: ['escavador', 'orcid'],
      },
      {
        period: '2004',
        title: 'Fundação do Inovisão',
        description: 'Cria na UCDB o Inovisão, o primeiro grupo de pesquisa em visão computacional de Mato Grosso do Sul.',
        sources: ['ufmsAula'],
        highlight: true,
      },
      {
        period: '2009–2017',
        title: 'Pró-Reitor de Pesquisa e Pós-Graduação da UCDB',
        description:
          'Período de expansão dos programas de mestrado e doutorado da universidade e de fortalecimento da pesquisa e da inovação.',
        sources: ['ucdbNota', 'ucdbMedalha'],
      },
      {
        period: '2011–2012',
        title: 'Pós-doutorado',
        description: 'University of Bristol, Inglaterra, conforme registro no currículo acadêmico.',
        sources: ['escavador', 'lattes'],
      },
      {
        period: '2023',
        title: 'Reconhecimentos científicos e educacionais',
        description:
          'Recebe a Medalha Darcy Ribeiro e conquista o 2º lugar em Ciências Exatas no Prêmio Fundect Pesquisador Sul-Mato-Grossense.',
        sources: ['ucdbMedalha', 'fundect'],
      },
    ],
  },
  founding: {
    heading: 'A criação do Inovisão',
    paragraphs: [
      'Em 2004, Hemerson Pistori fundou o Inovisão na Universidade Católica Dom Bosco, dando início a um projeto dedicado à pesquisa e ao desenvolvimento de tecnologias em visão computacional.',
      'O grupo surgiu com o propósito de integrar pesquisa, desenvolvimento e inovação, explorando o potencial da inteligência artificial para resolver problemas concretos, especialmente em áreas ligadas ao agronegócio.',
      'Com o passar dos anos, o Inovisão ampliou suas pesquisas, estabeleceu parcerias com outras instituições e contribuiu para a formação de estudantes e pesquisadores.',
      'Mais do que um laboratório, o Inovisão tornou-se um espaço de aprendizado, colaboração e desenvolvimento científico.',
    ],
    year: '2004',
    yearLabel: 'Fundação do Inovisão',
    caption: 'Primeiro grupo de visão computacional de Mato Grosso do Sul, segundo a UFMS.',
    github: {
      heading: 'Nossos projetos no GitHub',
      paragraph:
        'O Inovisão compartilha parte de seus projetos, códigos e ferramentas de pesquisa em repositórios públicos, incentivando o compartilhamento de conhecimento e a colaboração científica. Dessa forma, estudantes, pesquisadores e desenvolvedores podem conhecer e explorar nossas tecnologias, acompanhar seu desenvolvimento e encontrar recursos para seus próprios estudos, pesquisas e projetos, respeitando as licenças de uso de cada repositório.',
      linkLabel: 'Explore os repositórios no GitHub',
    },
  },
  research: {
    heading: 'Pesquisas e projetos',
    intro:
      'Exemplos históricos de linhas de pesquisa do Inovisão com participação documentada do professor. Foram trabalhos de equipe e não representam, necessariamente, os projetos ativos hoje.',
    items: [
      {
        title: 'Visão computacional na agricultura',
        description:
          'Inteligência artificial para identificar plantas daninhas, doenças e pragas em lavouras. Em 2023, o grupo iniciou uma parceria com a Fundação MS para identificar e contar insetos em lavouras de soja.',
        sources: ['portfolio', 'ucdbFundacaoMs'],
      },
      {
        title: 'Contagem automática de alevinos',
        description:
          'Visão computacional para automatizar a contagem de alevinos e larvas de peixes na piscicultura, em parceria com o Instituto Federal de Mato Grosso do Sul (IFMS) e o Projeto Pacu.',
        sources: ['ucdbAlevinos'],
      },
      {
        title: 'Visão computacional na pecuária',
        description:
          'Análise de imagens de animais, incluindo a estimativa de peso. A tese de Diego Sant’Ana, orientada por Hemerson Pistori, tratou da pesagem de ovinos a partir de imagens e foi premiada no WVC 2023.',
        sources: ['portfolio', 'ucdbWvc'],
      },
      {
        title: 'Drones e imagens aéreas',
        description:
          'Imagens aéreas e técnicas computacionais aplicadas, por exemplo, ao monitoramento de plantações de eucalipto e à inspeção de coberturas de edifícios.',
        sources: ['portfolio'],
      },
      {
        title: 'Outras áreas de pesquisa',
        description:
          'O portfólio acadêmico do professor registra ainda projetos em saúde animal, monitoramento ambiental — como a detecção de focos de incêndio no Pantanal — e microbiologia.',
        sources: ['portfolio'],
      },
    ],
  },
  recognition: {
    heading: 'Conquistas e reconhecimentos',
    intro: 'Reconhecimentos recebidos pelo professor e premiações conquistadas pelo grupo em trabalhos que orientou ou dos quais foi coautor.',
    items: [
      {
        period: '2023',
        kind: 'Reconhecimento ao professor',
        title: 'Medalha Darcy Ribeiro',
        description:
          'Concedida em reconhecimento à sua contribuição para a educação superior, em especial para a UCDB, em cerimônia na Assembleia Legislativa de Mato Grosso do Sul.',
        sources: ['ucdbMedalha'],
        photo: {
          id: 'medalhaDarcyRibeiro',
          alt: 'Hemerson Pistori, com a medalha ao pescoço e o certificado nas mãos, ao lado de outras duas pessoas na cerimônia.',
        },
      },
      {
        period: '2023',
        kind: 'Reconhecimento ao professor',
        title: 'Prêmio Fundect Pesquisador Sul-Mato-Grossense',
        description:
          '2º lugar em Ciências Exatas, na categoria Pesquisador Destaque, conforme a lista oficial de premiados divulgada pela Fundect em dezembro de 2023.',
        sources: ['fundect'],
        photo: {
          id: 'premioFundect',
          alt: 'Hemerson Pistori sorrindo, de camiseta do Inovisão, erguendo o troféu do prêmio sobre a cabeça.',
        },
      },
      {
        period: '2023',
        kind: 'Premiação do grupo',
        title: 'Inovisão premiado no WVC 2023',
        description:
          'No XVIII Workshop de Visão Computacional, a tese de Diego Sant’Ana, orientada por Hemerson Pistori, recebeu o prêmio de melhor tese do ano. O artigo “The influence of lighting on fingerlings counting”, de pesquisadores do grupo com Hemerson entre os coautores, ficou em 2º lugar na categoria de melhor artigo.',
        sources: ['ucdbWvc'],
      },
      {
        period: '1994–2025',
        kind: 'Trajetória',
        title: 'Contribuições à pesquisa e à educação',
        description:
          'Docente, orientador e pesquisador na UCDB, foi professor titular dos programas de pós-graduação em Desenvolvimento Local e em Ciências Ambientais e Sustentabilidade Agropecuária. Como pró-reitor, contribuiu para a expansão da pós-graduação e para o incentivo à inovação científica.',
        sources: ['ucdbNota', 'ucdbMedalha'],
      },
    ],
    communityHeading: 'Participação na comunidade científica',
    community: [
      {
        period: '2007–2010',
        description: 'Representante brasileiro na International Association for Pattern Recognition (IAPR).',
        sources: ['ufmsAula'],
      },
      {
        period: '2010–2012',
        description:
          'Integrante do comitê gestor da Comissão Especial de Computação Gráfica e Processamento de Imagens da Sociedade Brasileira de Computação (SBC).',
        sources: ['ufmsAula'],
      },
      {
        period: '2023',
        description: 'Presidente no Brasil do comitê local MS-Nebraska da Partners of the Americas, voltada ao intercâmbio e à cooperação internacional.',
        sources: ['ucdbPartners'],
      },
    ],
  },
  lattesHighlight: {
    heading: 'Toda a trajetória no Currículo Lattes',
    paragraph:
      'O Currículo Lattes reúne o registro da carreira acadêmica de Hemerson Pistori: formação, projetos de pesquisa, publicações, orientações e demais produções. É o melhor lugar para conhecer em detalhe tudo o que ele construiu ao longo de sua trajetória.',
    ctaLabel: 'Acessar o Currículo Lattes',
    platform: 'Plataforma Lattes, do CNPq',
  },
  youtubeHighlight: {
    platform: 'Canal no YouTube',
    heading: 'Aulas e ensinamentos no YouTube',
    paragraph:
      'Além da sala de aula, Hemerson Pistori compartilhou seu conhecimento em seu canal no YouTube, com aulas, dicas e ensinamentos. Um acervo que continua aberto a estudantes, pesquisadores e a todos que desejam seguir aprendendo com ele.',
    ctaLabel: 'Assistir no YouTube',
  },
  clips: {
    eyebrow: 'Nas palavras dele',
    heading: 'Cortes e participações',
    intro:
      'Aulas curtas e conversas em que ele explica, do próprio jeito, as ideias a que dedicou a carreira — do canal dele e de podcasts em que foi convidado. Escolha um corte na lista; a prévia começa sem som, e um toque liga o áudio.',
    titulos: {
      papoDeCiencia: 'Inteligência Artificial: O Futuro é Agora — Papo de Ciência #12',
      empregos: 'Inteligência Artificial e o Futuro dos Empregos (2017)',
      despertar: 'O despertar das máquinas que enxergam, falam e aprendem',
      daninhas: 'A primeira IA do mundo para identificar plantas daninhas da soja em imagens de drone',
      aprendizagem: 'Aprendizagem de máquina e aprendizagem profunda',
      estagioIa: 'Qual o estágio atual da inteligência artificial',
      artigos: 'Os 12 artigos mais importantes na história da inteligência artificial',
      rag: 'RAG — Geração Aumentada por Recuperação',
      prompt: 'Engenharia de prompt',
    },
    filtroLabel: 'Filtrar os cortes por tema',
    temas: { todos: 'Todos', fundamentos: 'Para entender IA', pratica: 'Técnicas na prática', mundo: 'IA no mundo real' },
    listaLabel: 'Lista de cortes',
    assistirComSom: 'Assistir com som',
    tocandoAgora: 'Tocando agora',
    anterior: 'Corte anterior',
    proximo: 'Próximo corte',
    contador: '{atual} de {total}',
    abrirNoYoutube: 'Abrir no YouTube',
    verCanal: 'Ver o canal completo',
    ativarSom: 'Ativar o som deste corte',
    pausarPrevias: 'Pausar a prévia',
    retomarPrevias: 'Retomar a prévia',
    novaAba: 'abre no YouTube, em nova aba',
    participacaoEm: 'Participação no canal',
    emFoco: 'Tocando a prévia deste corte, sem som.',
  },
  nav: {
    label: 'Seções desta página',
    items: [
      { id: 'quem-foi', label: 'Quem foi' },
      { id: 'inovisao', label: 'Inovisão' },
      { id: 'pesquisas', label: 'Pesquisas' },
      { id: 'reconhecimentos', label: 'Conquistas' },
      { id: 'antes', label: 'Pioneirismo' },
      { id: 'cortes', label: 'Cortes e aulas' },
      { id: 'formacao', label: 'Formação' },
      { id: 'legado', label: 'Legado' },
      { id: 'fontes', label: 'Fontes' },
    ],
  },
  beforeBoom: {
    eyebrow: 'Antes da revolução',
    heading: 'Ele já acreditava quando quase ninguém olhava',
    paragraphs: [
      'Quando a inteligência artificial virou assunto de todo mundo, no fim de 2022, Hemerson Pistori já trabalhava com ela havia quase duas décadas. O Inovisão nasceu em 2004, dezoito anos antes.',
      'O que hoje se chama de revolução, ele vinha tratando como trabalho de pesquisa: formar gente, publicar, e testar em lavoura, em tanque de piscicultura e em imagem de drone. Uma aposta de longo prazo, feita no Centro-Oeste, longe dos grandes centros de pesquisa.',
    ],
    milestones: [
      {
        year: '2004',
        title: 'Funda o Inovisão',
        description:
          'Cria na UCDB o primeiro grupo de pesquisa em visão computacional de Mato Grosso do Sul, quando a área ainda era assunto de poucos no país.',
        sources: ['ufmsAula'],
      },
      {
        year: 'Abril de 2017',
        title: 'Já falava do efeito da IA sobre o trabalho',
        description:
          'Publica uma aula de 43 minutos sobre inteligência artificial e o futuro dos empregos — cinco anos e meio antes de o ChatGPT tornar a discussão inescapável.',
        sources: ['videoEmpregos'],
      },
      {
        year: '2017',
        title: 'A pesquisa que virou referência mundial',
        description:
          'Sob sua orientação, o grupo mostra experimentalmente que redes convolucionais identificam plantas daninhas na soja a partir de imagens de drone. O artigo se tornaria o mais citado do mundo no tema: 136 citações em 37 países até 2021, segundo o Scopus.',
        sources: ['ucdbMaisCitado'],
      },
    ],
    quote: {
      text: 'Fomos pioneiros na aplicação de inteligência artificial e drones para detecção de plantas daninhas.',
      attribution: 'Hemerson Pistori, em 2021',
      sources: ['ucdbMaisCitado'],
    },
  },
  mentorship: {
    heading: 'Colaborações e formação de pesquisadores',
    paragraphs: [
      'A contribuição de Hemerson Pistori foi além das próprias pesquisas. Ao longo de mais de três décadas na UCDB, orientou estudantes de graduação e pós-graduação e ajudou a formar novas gerações de pesquisadores.',
      'Em nota oficial, a UCDB destacou sua dedicação à docência e sua contribuição para a formação de milhares de alunos. A UFMS, por sua vez, registrou que o Inovisão já havia formado pesquisadores em nível de iniciação científica, mestrado e doutorado.',
      'Seus projetos aproximaram a computação de áreas como agricultura, pecuária, piscicultura, saúde e meio ambiente, em cooperação com instituições parceiras no Brasil e no exterior.',
    ],
    photos: [
      {
        id: 'congresso2024',
        alt: 'Hemerson Pistori e um estudante diante do painel do SBGames, SVR, SIBGRAPI e ICEC de 2024.',
        caption: 'Com um orientando no SBGames, SVR, SIBGRAPI e ICEC de 2024, realizados juntos na UEA, em Manaus.',
      },
      {
        id: 'visitaEstudantes',
        alt: 'Hemerson Pistori ao lado de um grupo de estudantes, diante do painel com a sigla UCDB.',
        caption: 'Recebendo estudantes do ensino médio em visita ao laboratório, na UCDB.',
      },
    ],
    themesLabel: 'Frentes de contribuição',
    themes: [
      'Orientação de estudantes de graduação e pós-graduação',
      'Formação de novos pesquisadores',
      'Pesquisas multidisciplinares',
      'Colaborações científicas nacionais e internacionais',
      'Fortalecimento da pesquisa e da inovação na UCDB',
      'Desenvolvimento científico de Mato Grosso do Sul',
    ],
    sources: ['ucdbNota', 'ufmsAula'],
  },
  legacy: {
    heading: 'Seu legado',
    paragraphs: [
      'O legado de Hemerson Pistori permanece presente nas pesquisas que ajudou a construir, nos profissionais que contribuiu para formar e na continuidade do trabalho desenvolvido pelo Inovisão.',
      'Sua dedicação à ciência, à educação e à inovação deixou contribuições importantes para a Universidade Católica Dom Bosco e para a comunidade científica de Mato Grosso do Sul.',
      'O Inovisão segue sua trajetória de pesquisa e desenvolvimento, preservando a história de seu fundador e valorizando os princípios de conhecimento, colaboração e inovação que marcaram sua atuação.',
    ],
    tribute: 'Com respeito e gratidão, nossa homenagem ao professor que deu início a esta história.',
    clip: {
      eyebrow: 'Nas palavras dele',
      titulo: 'Sobre aprender, e sobre o que continua sendo nosso',
      descricao:
        'Perguntado se a inteligência artificial deixaria as pessoas preguiçosas, ele respondeu falando de escola: que o papel da educação é despertar paixão por aprender, não treinar alguém para um emprego — e que criar segue sendo a parte humana. Trecho de uma hora de conversa, em dezembro de 2023.',
      ativarSom: 'Ativar o som do trecho',
      desativarSom: 'Desativar o som do trecho',
      pausar: 'Pausar a prévia',
      retomar: 'Retomar a prévia',
      novaAba: 'abre no YouTube, em nova aba',
      participacaoEm: 'Participação no canal',
      emFoco: 'Tocando a prévia deste trecho, sem som.',
    },
  },
  sources: {
    heading: 'Fontes e referências',
    intro: 'Documentos institucionais e registros acadêmicos consultados na elaboração desta página.',
    sourceLabel: 'Fonte',
    sourcesLabel: 'Fontes',
    newTabLabel: '(abre em nova aba)',
    groups: [
      { heading: 'Notas e notícias institucionais', ids: SOURCE_GROUP_IDS.institutional },
      { heading: 'Registros acadêmicos', ids: SOURCE_GROUP_IDS.academic },
    ],
    entries: {
      ucdbNota: {
        title: 'Nota de pesar: Professor Dr. Hemerson Pistori',
        publisher: 'UCDB, 2025',
        short: 'UCDB (2025)',
        note: 'Falecimento em 17/03/2025, aos 54 anos; docência desde 1994; pró-reitoria de 2009 a 2017.',
      },
      ufmsAula: {
        title: 'Programa de Pós-Graduação em Recursos Naturais convida para aula magna',
        publisher: 'UFMS',
        short: 'UFMS',
        note: 'Fundação do Inovisão em 2004 e participação na IAPR e na SBC.',
      },
      ucdbMedalha: {
        title: 'Conselho de Reitores de MS homenageia colaboradores da UCDB',
        publisher: 'UCDB, 2023',
        short: 'UCDB (2023)',
        note: 'Medalha Darcy Ribeiro.',
      },
      fundect: {
        title: 'Cientistas recebem prêmios Pesquisador Fundect 2023',
        publisher: 'Fundect, 2023',
        short: 'Fundect',
        note: '2º lugar em Ciências Exatas.',
      },
      ucdbWvc: {
        title: 'Grupo Inovisão ganha dois prêmios em evento nacional',
        publisher: 'UCDB, 2023',
        short: 'UCDB',
        note: 'Premiações no WVC 2023.',
      },
      ucdbAlevinos: {
        title: 'Grupo Inovisão aperfeiçoa contador de alevinos',
        publisher: 'UCDB, 2023',
        short: 'UCDB',
        note: 'Pesquisas em piscicultura com IFMS e Projeto Pacu.',
      },
      ucdbFundacaoMs: {
        title: 'Grupo Inovisão inicia parceria com Fundação MS para uso de inteligência artificial na agricultura',
        publisher: 'UCDB, 2023',
        short: 'UCDB',
        note: 'Identificação e contagem de insetos em lavouras de soja.',
      },
      ucdbPartners: {
        title: 'Docente da UCDB é o novo presidente no Brasil da Nebraska Partners of the Americas',
        publisher: 'UCDB, 2023',
        short: 'UCDB',
        note: 'Cooperação internacional.',
      },
      ucdbMaisCitado: {
        title: 'Artigo do grupo Inovisão da UCDB é o mais citado no mundo na área da inteligência artificial aplicada à detecção de plantas daninhas',
        publisher: 'UCDB, 2021',
        short: 'UCDB (2021)',
        note: 'Estudo de 2017; 136 citações em 37 países, segundo o Scopus à época.',
      },
      sbcNota: {
        title: 'Nota de pesar: Professor Hemerson Pistori',
        publisher: 'Sociedade Brasileira de Computação, 2025',
        short: 'SBC (2025)',
        note: 'Inovisão como pioneiro em visão computacional e IA no Centro-Oeste.',
      },
      papoDeCiencia: {
        title: 'Inteligência Artificial: O Futuro é Agora — Papo de Ciência #12',
        publisher: 'Mídia Ciência, 2023',
        short: 'Papo de Ciência (2023)',
        note: 'Episódio de 21 de dezembro de 2023, com cerca de 59 minutos.',
      },
      videoEmpregos: {
        title: 'Inteligência Artificial e o Futuro dos Empregos',
        publisher: 'Canal de Hemerson Pistori, 2017',
        short: 'YouTube (2017)',
        note: 'Publicado em 27 de abril de 2017, com cerca de 43 minutos.',
      },
      siteAcademico: {
        title: 'Site acadêmico do Prof. Hemerson Pistori',
        publisher: 'pistori.weebly.com',
        short: 'site acadêmico',
        note: 'Projetos, artigos, softwares e atividades científicas.',
      },
      portfolio: {
        title: 'Portfólio de projetos',
        publisher: 'pistori.weebly.com',
        short: 'portfólio de projetos',
        note: 'Projetos em andamento e concluídos registrados pelo professor.',
      },
      lattes: {
        title: 'Currículo Lattes',
        publisher: 'CNPq',
        short: 'Lattes',
        note: 'Currículo acadêmico oficial.',
      },
      orcid: {
        title: 'Registro ORCID',
        publisher: 'ORCID',
        short: 'ORCID',
        note: 'Identificador acadêmico internacional.',
      },
      escavador: {
        title: 'Perfil acadêmico com dados do Currículo Lattes',
        publisher: 'Escavador',
        short: 'Escavador',
        note: 'Formação acadêmica: graduação (1993), mestrado (1998), doutorado (2003) e pós-doutorado (2011–2012).',
      },
    },
  },
  backLink: { label: 'Voltar para Sobre o Inovisão', href: '/pt-br#sobre' },
};

const en: MemorialTranslations = {
  meta: {
    title: 'Prof. Dr. Hemerson Pistori (1970–2025) — Founder of Inovisão',
    description:
      'The career, research, recognition, and legacy of Prof. Dr. Hemerson Pistori, founder of Inovisão, the computer vision and artificial intelligence laboratory at UCDB.',
  },
  breadcrumb: {
    label: 'You are here',
    home: 'Home',
    about: 'About Inovisão',
    current: 'Hemerson Pistori',
  },
  hero: {
    label: 'In Memoriam',
    name: 'Prof. Dr. Hemerson Pistori',
    // ATENÇÃO: o ano de nascimento não vem de fonte. A data da morte
    // (17/03/2025) e a idade (54 anos) estão confirmadas em UCDB, SBC e
    // imprensa, mas nenhuma delas publica o nascimento — 1970 é dedução da
    // idade, e 1971 caberia igualmente se o aniversário fosse antes de 17/03.
    // Por isso o JSON-LD em getMemorialStructuredData declara "deathDate" e
    // omite "birthDate": só se afirma à máquina o que tem fonte.
    years: { nascimento: '1970', falecimento: '2025' },
    yearsAccessible: 'Born in 1970, died on March 17, 2025.',
    roles: ['Computer Scientist', 'Founder of Inovisão', 'Professor', 'Researcher'],
    rolesLabel: 'Roles',
    intro:
      'A pioneer of computer vision in Mato Grosso do Sul, Hemerson Pistori devoted his career to science, education, and technologies that turn knowledge into solutions for society. As the founder of Inovisão in 2004, he left a legacy of research, innovation, and new generations of scientists.',
    portraitAlt: 'Portrait of Prof. Dr. Hemerson Pistori, smiling, wearing glasses and a black T-shirt with the Inovisão symbol.',
  },
  biography: {
    heading: 'Who Was Hemerson Pistori?',
    paragraphs: [
      'Hemerson Pistori was a Brazilian computer scientist, university professor, and researcher whose career was closely tied to the growth of science and technology in Mato Grosso do Sul.',
      'He earned his bachelor’s degree in Computer Science from the Universidade Federal de Mato Grosso do Sul (UFMS), his master’s in Computer Science from the Universidade Estadual de Campinas (Unicamp), and his doctorate in Electrical Engineering from the Universidade de São Paulo (USP). He built a career devoted to research, technological innovation, and training researchers.',
      'At Universidade Católica Dom Bosco (UCDB), where he taught for more than three decades, he played an active role in consolidating the university’s research. As Pro-Rector for Research and Graduate Studies, he helped expand graduate education and supported initiatives focused on innovation.',
      'In 2004, he founded Inovisão, a pioneering computer vision group in the state, dedicated to research and technological solutions with applications across many fields.',
      'Throughout his career, he supervised undergraduate and graduate students, published scientific work, and took part in national and international collaborations. His work advanced science and helped train professionals who continue to develop research and technology today.',
    ],
  },
  timeline: {
    heading: 'Academic Journey',
    intro: 'Milestones backed by documentary records. Events recorded only by year are shown with the year alone.',
    items: [
      {
        period: '1993',
        title: 'Bachelor’s degree in Computer Science',
        description: 'Universidade Federal de Mato Grosso do Sul (UFMS).',
        sources: ['orcid', 'escavador'],
      },
      {
        period: '1994',
        title: 'Begins teaching at UCDB',
        description: 'According to UCDB’s official statement, he had been a member of the faculty since 1994.',
        sources: ['ucdbNota'],
      },
      {
        period: '1998',
        title: 'Master’s degree in Computer Science',
        description: 'Universidade Estadual de Campinas (Unicamp).',
        sources: ['escavador', 'lattes'],
      },
      {
        period: '2003',
        title: 'Doctorate in Electrical Engineering',
        description:
          'Universidade de São Paulo (USP), with the dissertation “Tecnologia Adaptativa em Engenharia de Computação: Estado da Arte e Aplicações” (Adaptive Technology in Computer Engineering: State of the Art and Applications).',
        sources: ['escavador', 'orcid'],
      },
      {
        period: '2004',
        title: 'Founding of Inovisão',
        description: 'Creates Inovisão at UCDB, the first computer vision research group in Mato Grosso do Sul.',
        sources: ['ufmsAula'],
        highlight: true,
      },
      {
        period: '2009–2017',
        title: 'Pro-Rector for Research and Graduate Studies at UCDB',
        description:
          'A period in which the university expanded its master’s and doctoral programs and strengthened research and innovation.',
        sources: ['ucdbNota', 'ucdbMedalha'],
      },
      {
        period: '2011–2012',
        title: 'Postdoctoral research',
        description: 'University of Bristol, England, as listed in his academic record.',
        sources: ['escavador', 'lattes'],
      },
      {
        period: '2023',
        title: 'Scientific and educational recognition',
        description:
          'Receives the Darcy Ribeiro Medal and places 2nd in Exact Sciences at the Fundect Pesquisador Sul-Mato-Grossense Award.',
        sources: ['ucdbMedalha', 'fundect'],
      },
    ],
  },
  founding: {
    heading: 'The Founding of Inovisão',
    paragraphs: [
      'In 2004, Hemerson Pistori founded Inovisão at Universidade Católica Dom Bosco, starting a project dedicated to research and technology development in computer vision.',
      'The group was created to bring together research, development, and innovation, exploring the potential of artificial intelligence to solve concrete problems, especially in agribusiness.',
      'Over the years, Inovisão broadened its research, established partnerships with other institutions, and helped train students and researchers.',
      'More than a laboratory, Inovisão became a place for learning, collaboration, and scientific growth.',
    ],
    year: '2004',
    yearLabel: 'Founding of Inovisão',
    caption: 'The first computer vision group in Mato Grosso do Sul, according to UFMS.',
    github: {
      heading: 'Our Projects on GitHub',
      paragraph:
        'Inovisão shares part of its projects, code, and research tools in public repositories, encouraging knowledge sharing and scientific collaboration. Students, researchers, and developers can explore our technologies, follow their development, and find resources for their own studies, research, and projects, in accordance with each repository’s license.',
      linkLabel: 'Explore the repositories on GitHub',
    },
  },
  research: {
    heading: 'Research and Projects',
    intro:
      'Historical examples of Inovisão research lines with the professor’s documented involvement. They were team efforts and do not necessarily reflect the projects active today.',
    items: [
      {
        title: 'Computer vision in agriculture',
        description:
          'Artificial intelligence to identify weeds, diseases, and pests in crops. In 2023, the group began a partnership with Fundação MS to identify and count insects in soybean fields.',
        sources: ['portfolio', 'ucdbFundacaoMs'],
      },
      {
        title: 'Automatic fingerling counting',
        description:
          'Computer vision to automate the counting of fingerlings and fish larvae in aquaculture, in partnership with the Instituto Federal de Mato Grosso do Sul (IFMS) and Projeto Pacu.',
        sources: ['ucdbAlevinos'],
      },
      {
        title: 'Computer vision in livestock farming',
        description:
          'Image analysis of animals, including weight estimation. Diego Sant’Ana’s doctoral dissertation, supervised by Hemerson Pistori, addressed weighing sheep from images and received an award at WVC 2023.',
        sources: ['portfolio', 'ucdbWvc'],
      },
      {
        title: 'Drones and aerial imagery',
        description:
          'Aerial images and computational techniques applied, for example, to monitoring eucalyptus plantations and inspecting building roofs.',
        sources: ['portfolio'],
      },
      {
        title: 'Other research areas',
        description:
          'The professor’s academic portfolio also lists projects in animal health, environmental monitoring — such as detecting active fires in the Pantanal — and microbiology.',
        sources: ['portfolio'],
      },
    ],
  },
  recognition: {
    heading: 'Achievements and Recognition',
    intro: 'Honors received by the professor, and awards won by the group for work he supervised or co-authored.',
    items: [
      {
        period: '2023',
        kind: 'Personal honor',
        title: 'Darcy Ribeiro Medal',
        description:
          'Awarded in recognition of his contribution to higher education, especially at UCDB, in a ceremony at the Legislative Assembly of Mato Grosso do Sul.',
        sources: ['ucdbMedalha'],
        photo: {
          id: 'medalhaDarcyRibeiro',
          alt: 'Hemerson Pistori, wearing the medal and holding the certificate, alongside two other people at the ceremony.',
        },
      },
      {
        period: '2023',
        kind: 'Personal honor',
        title: 'Fundect Pesquisador Sul-Mato-Grossense Award',
        description:
          '2nd place in Exact Sciences, in the Outstanding Researcher category, according to the official list of awardees published by Fundect in December 2023.',
        sources: ['fundect'],
        photo: {
          id: 'premioFundect',
          alt: 'Hemerson Pistori smiling, in an Inovisão T-shirt, raising the award trophy above his head.',
        },
      },
      {
        period: '2023',
        kind: 'Group award',
        title: 'Inovisão honored at WVC 2023',
        description:
          'At the 18th Workshop de Visão Computacional, Diego Sant’Ana’s dissertation, supervised by Hemerson Pistori, received the best thesis of the year award. The paper “The influence of lighting on fingerlings counting”, by researchers from the group with Hemerson among the co-authors, took 2nd place for best paper.',
        sources: ['ucdbWvc'],
      },
      {
        period: '1994–2025',
        kind: 'Career',
        title: 'Contributions to research and education',
        description:
          'A professor, supervisor, and researcher at UCDB, he was a full professor in the graduate programs in Local Development and in Environmental Sciences and Agricultural Sustainability. As pro-rector, he helped expand graduate education and encouraged scientific innovation.',
        sources: ['ucdbNota', 'ucdbMedalha'],
      },
    ],
    communityHeading: 'Service to the scientific community',
    community: [
      {
        period: '2007–2010',
        description: 'Brazilian representative to the International Association for Pattern Recognition (IAPR).',
        sources: ['ufmsAula'],
      },
      {
        period: '2010–2012',
        description:
          'Member of the steering committee of the Special Committee on Computer Graphics and Image Processing of the Brazilian Computer Society (SBC).',
        sources: ['ufmsAula'],
      },
      {
        period: '2023',
        description: 'President in Brazil of the MS-Nebraska local committee of Partners of the Americas, an organization devoted to exchange and international cooperation.',
        sources: ['ucdbPartners'],
      },
    ],
  },
  lattesHighlight: {
    heading: 'His Full Career on the Lattes CV',
    paragraph:
      'The Lattes CV, Brazil’s official academic record, brings together Hemerson Pistori’s academic career: education, research projects, publications, supervisions, and other work. It is the best place to explore in detail everything he built over the years. The CV is in Portuguese.',
    ctaLabel: 'Open the Lattes CV',
    platform: 'Lattes Platform, by CNPq',
  },
  youtubeHighlight: {
    platform: 'YouTube channel',
    heading: 'Lessons and Teachings on YouTube',
    paragraph:
      'Beyond the classroom, Hemerson Pistori shared his knowledge on his YouTube channel, with lessons, tips, and teachings. The collection remains open to students, researchers, and anyone who wants to keep learning from him.',
    ctaLabel: 'Watch on YouTube',
  },
  clips: {
    eyebrow: 'In his own words',
    heading: 'Clips and Appearances',
    intro:
      'Short lessons and conversations where he explains, in his own way, the ideas he devoted his career to \u2014 from his own channel and from podcasts he was invited to. Pick a clip from the list; the preview starts muted, and one tap turns the sound on.',
    titulos: {
      papoDeCiencia: 'Artificial Intelligence: The Future Is Now — Papo de Ciência #12',
      empregos: 'Artificial Intelligence and the Future of Jobs (2017)',
      despertar: 'The awakening of machines that see, speak, and learn',
      daninhas: "The world's first AI to identify soybean weeds in drone imagery",
      aprendizagem: 'Machine learning and deep learning',
      estagioIa: 'Where artificial intelligence stands today',
      artigos: 'The 12 most important papers in the history of artificial intelligence',
      rag: 'RAG — Retrieval-Augmented Generation',
      prompt: 'Prompt engineering',
    },
    avisoIdioma: 'The videos are spoken in Portuguese. YouTube offers automatic captions and translation.',
    filtroLabel: 'Filter clips by theme',
    temas: { todos: 'All', fundamentos: 'Understanding AI', pratica: 'Hands-on techniques', mundo: 'AI in the real world' },
    listaLabel: 'Clip list',
    assistirComSom: 'Watch with sound',
    tocandoAgora: 'Now playing',
    anterior: 'Previous clip',
    proximo: 'Next clip',
    contador: '{atual} of {total}',
    abrirNoYoutube: 'Open on YouTube',
    verCanal: 'See the full channel',
    ativarSom: 'Turn on sound for this clip',
    pausarPrevias: 'Pause preview',
    retomarPrevias: 'Resume preview',
    novaAba: 'opens on YouTube, in a new tab',
    participacaoEm: 'Guest appearance on',
    emFoco: 'Playing this clip preview, muted.',
  },
  nav: {
    label: 'Sections on this page',
    items: [
      { id: 'quem-foi', label: 'Who he was' },
      { id: 'inovisao', label: 'Inovisão' },
      { id: 'pesquisas', label: 'Research' },
      { id: 'reconhecimentos', label: 'Recognition' },
      { id: 'antes', label: 'Ahead of his time' },
      { id: 'cortes', label: 'Clips and lessons' },
      { id: 'formacao', label: 'Mentorship' },
      { id: 'legado', label: 'Legacy' },
      { id: 'fontes', label: 'Sources' },
    ],
  },
  beforeBoom: {
    eyebrow: 'Before the boom',
    heading: 'He believed in it when almost no one was looking',
    paragraphs: [
      'By the time artificial intelligence became everyone\u2019s subject, in late 2022, Hemerson Pistori had been working with it for nearly two decades. Inovis\u00e3o was founded in 2004, eighteen years earlier.',
      'What is now called a revolution, he had been treating as research: training people, publishing, and testing in crop fields, in fish tanks, and in drone imagery. A long-term bet, made in Brazil\u2019s Center-West, far from the major research hubs.',
    ],
    milestones: [
      {
        year: '2004',
        title: 'Founds Inovis\u00e3o',
        description:
          'Creates at UCDB the first computer vision research group in Mato Grosso do Sul, when the field was still the concern of very few in the country.',
        sources: ['ufmsAula'],
      },
      {
        year: 'April 2017',
        title: 'Already discussing AI\u2019s effect on work',
        description:
          'Publishes a 43-minute lecture on artificial intelligence and the future of jobs \u2014 five and a half years before ChatGPT made the discussion unavoidable.',
        sources: ['videoEmpregos'],
      },
      {
        year: '2017',
        title: 'The research that became a world reference',
        description:
          'Under his supervision, the group experimentally shows that convolutional networks can identify weeds in soybean crops from drone imagery. The paper would become the most cited in the world on the subject: 136 citations across 37 countries by 2021, per Scopus.',
        sources: ['ucdbMaisCitado'],
      },
    ],
    quote: {
      text: 'We were pioneers in applying artificial intelligence and drones to weed detection.',
      attribution: 'Hemerson Pistori, in 2021',
      sources: ['ucdbMaisCitado'],
    },
  },
  mentorship: {
    heading: 'Collaboration and Training Researchers',
    paragraphs: [
      'Hemerson Pistori’s contribution went beyond his own research. Over more than three decades at UCDB, he supervised undergraduate and graduate students and helped train new generations of researchers.',
      'In its official statement, UCDB highlighted his dedication to teaching and his part in educating thousands of students. UFMS, in turn, noted that Inovisão had already trained researchers at the undergraduate research, master’s, and doctoral levels.',
      'His projects brought computing together with fields such as agriculture, livestock farming, aquaculture, health, and the environment, in cooperation with partner institutions in Brazil and abroad.',
    ],
    photos: [
      {
        id: 'congresso2024',
        alt: 'Hemerson Pistori and a student in front of the banner for SBGames, SVR, SIBGRAPI and ICEC 2024.',
        caption: 'With a graduate student at SBGames, SVR, SIBGRAPI and ICEC 2024, held jointly at UEA in Manaus.',
      },
      {
        id: 'visitaEstudantes',
        alt: 'Hemerson Pistori beside a group of students, in front of a wall bearing the UCDB logo.',
        caption: 'Hosting high-school students visiting the laboratory at UCDB.',
      },
    ],
    themesLabel: 'Areas of contribution',
    themes: [
      'Supervising undergraduate and graduate students',
      'Training new researchers',
      'Multidisciplinary research',
      'National and international scientific collaboration',
      'Strengthening research and innovation at UCDB',
      'Scientific development in Mato Grosso do Sul',
    ],
    sources: ['ucdbNota', 'ufmsAula'],
  },
  legacy: {
    heading: 'His Legacy',
    paragraphs: [
      'Hemerson Pistori’s legacy lives on in the research he helped build, in the professionals he helped train, and in the ongoing work of Inovisão.',
      'His dedication to science, education, and innovation made lasting contributions to Universidade Católica Dom Bosco and to the scientific community of Mato Grosso do Sul.',
      'Inovisão continues its path of research and development, preserving the story of its founder and upholding the values of knowledge, collaboration, and innovation that defined his work.',
    ],
    tribute: 'With respect and gratitude, we honor the professor who started this journey.',
    clip: {
      eyebrow: 'In his own words',
      titulo: 'On learning, and on what stays ours',
      descricao:
        'Asked whether artificial intelligence would make people lazy, he answered by talking about school: that education\u2019s job is to awaken a passion for learning, not to train someone for a job \u2014 and that creating remains the human part. An excerpt from an hour-long conversation, in December 2023.',
      ativarSom: 'Turn on sound for this excerpt',
      desativarSom: 'Turn off sound for this excerpt',
      pausar: 'Pause the preview',
      retomar: 'Resume the preview',
      novaAba: 'opens on YouTube, in a new tab',
      participacaoEm: 'Guest appearance on',
      emFoco: 'Playing this excerpt preview, muted.',
    },
  },
  sources: {
    heading: 'Sources and References',
    intro: 'Institutional documents and academic records consulted for this page. Most sources are in Portuguese.',
    sourceLabel: 'Source',
    sourcesLabel: 'Sources',
    newTabLabel: '(opens in a new tab)',
    groups: [
      { heading: 'Institutional statements and news', ids: SOURCE_GROUP_IDS.institutional },
      { heading: 'Academic records', ids: SOURCE_GROUP_IDS.academic },
    ],
    entries: {
      ucdbNota: {
        title: 'Condolence note: Professor Dr. Hemerson Pistori',
        publisher: 'UCDB, 2025',
        short: 'UCDB (2025)',
        note: 'Passing on March 17, 2025, at 54; teaching since 1994; pro-rectorship from 2009 to 2017.',
      },
      ufmsAula: {
        title: 'Graduate Program in Natural Resources invites the public to its inaugural lecture',
        publisher: 'UFMS',
        short: 'UFMS',
        note: 'Founding of Inovisão in 2004 and roles at IAPR and SBC.',
      },
      ucdbMedalha: {
        title: 'Council of Rectors of MS honors UCDB staff',
        publisher: 'UCDB, 2023',
        short: 'UCDB (2023)',
        note: 'Darcy Ribeiro Medal.',
      },
      fundect: {
        title: 'Scientists receive the Fundect Researcher 2023 awards',
        publisher: 'Fundect, 2023',
        short: 'Fundect',
        note: '2nd place in Exact Sciences.',
      },
      ucdbWvc: {
        title: 'Inovisão group wins two awards at a national event',
        publisher: 'UCDB, 2023',
        short: 'UCDB',
        note: 'Awards at WVC 2023.',
      },
      ucdbAlevinos: {
        title: 'Inovisão group improves its fingerling counter',
        publisher: 'UCDB, 2023',
        short: 'UCDB',
        note: 'Aquaculture research with IFMS and Projeto Pacu.',
      },
      ucdbFundacaoMs: {
        title: 'Inovisão group starts partnership with Fundação MS to use artificial intelligence in agriculture',
        publisher: 'UCDB, 2023',
        short: 'UCDB',
        note: 'Identifying and counting insects in soybean fields.',
      },
      ucdbPartners: {
        title: 'UCDB professor is the new president in Brazil of Nebraska Partners of the Americas',
        publisher: 'UCDB, 2023',
        short: 'UCDB',
        note: 'International cooperation.',
      },
      ucdbMaisCitado: {
        title: "UCDB's Inovisão group has the world's most cited paper on artificial intelligence applied to weed detection",
        publisher: 'UCDB, 2021',
        short: 'UCDB (2021)',
        note: '2017 study; 136 citations across 37 countries, per Scopus at the time.',
      },
      sbcNota: {
        title: 'Condolence note: Professor Hemerson Pistori',
        publisher: 'Brazilian Computer Society, 2025',
        short: 'SBC (2025)',
        note: 'Inovisão as a pioneer in computer vision and AI in the Center-West.',
      },
      papoDeCiencia: {
        title: 'Artificial Intelligence: The Future Is Now — Papo de Ciência #12',
        publisher: 'Mídia Ciência, 2023',
        short: 'Papo de Ciência (2023)',
        note: 'Episode from December 21, 2023, running about 59 minutes.',
      },
      videoEmpregos: {
        title: 'Artificial Intelligence and the Future of Jobs',
        publisher: "Hemerson Pistori's channel, 2017",
        short: 'YouTube (2017)',
        note: 'Published on April 27, 2017, running about 43 minutes.',
      },
      siteAcademico: {
        title: 'Prof. Hemerson Pistori’s academic website',
        publisher: 'pistori.weebly.com',
        short: 'academic website',
        note: 'Projects, papers, software, and scientific activities.',
      },
      portfolio: {
        title: 'Project portfolio',
        publisher: 'pistori.weebly.com',
        short: 'project portfolio',
        note: 'Ongoing and completed projects listed by the professor.',
      },
      lattes: {
        title: 'Lattes CV',
        publisher: 'CNPq',
        short: 'Lattes',
        note: 'Official Brazilian academic CV.',
      },
      orcid: {
        title: 'ORCID record',
        publisher: 'ORCID',
        short: 'ORCID',
        note: 'International researcher identifier.',
      },
      escavador: {
        title: 'Academic profile based on the Lattes CV',
        publisher: 'Escavador',
        short: 'Escavador',
        note: 'Education: bachelor’s (1993), master’s (1998), doctorate (2003), and postdoctoral research (2011–2012).',
      },
    },
  },
  backLink: { label: 'Back to About Inovisão', href: '/#sobre' },
};

export const memorialTranslations: Record<Locale, MemorialTranslations> = { en, 'pt-BR': ptBR };

// Dados estruturados (schema.org/Person) para buscadores. Usa só fatos
// documentados; a data de nascimento fica de fora por não ter registro oficial.
export const getMemorialStructuredData = (locale: Locale): string => {
  const content = memorialTranslations[locale];
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: 'Hemerson Pistori',
    honorificPrefix: 'Prof. Dr.',
    description: content.meta.description,
    image: '/imagens/hemerson_pistori.jpg',
    deathDate: '2025-03-17',
    jobTitle: content.hero.roles,
    worksFor: { '@type': 'CollegeOrUniversity', name: 'Universidade Católica Dom Bosco (UCDB)' },
    alumniOf: [
      { '@type': 'CollegeOrUniversity', name: 'Universidade Federal de Mato Grosso do Sul (UFMS)' },
      { '@type': 'CollegeOrUniversity', name: 'Universidade Estadual de Campinas (Unicamp)' },
      { '@type': 'CollegeOrUniversity', name: 'Universidade de São Paulo (USP)' },
    ],
    founder: { '@type': 'ResearchOrganization', name: 'Inovisão', foundingDate: '2004' },
    sameAs: [SOURCE_URLS.lattes, SOURCE_URLS.orcid, SOURCE_URLS.siteAcademico],
  });
};
