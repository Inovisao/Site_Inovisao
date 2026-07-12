import type { NivelTrilha, Topico } from "@/types/trilha";

export const trilhas: NivelTrilha[] = [
  {
    id: "basico",
    nome: "Básico",
    slug: "basico",
    cor: "#22c55e",
    icone: "🟢",
    descricao: "Fundamentos essenciais para qualquer integrante do Inovisão.",
    topicos: [
      {
        id: "python",
        nome: "Python",
        slug: "python",
        descricao:
          "Aprenda os fundamentos da programação em Python, a linguagem mais utilizada em ciência de dados e pesquisa.",
        objetivos: [
          "Compreender conceitos básicos de programação",
          "Dominar estruturas de dados fundamentais",
          "Escrever scripts Python funcionais",
          "Entender paradigmas de programação",
        ],
        preRequisitos: ["Conhecimento básico de computadores"],
        aulas: [
          "Aula 1: Configuração do ambiente",
          "Aula 2: Sintaxe básica",
          "Aula 3: Estruturas de controle",
          "Aula 4: Funções e módulos",
        ],
        sugestoesPraticas: [
          "Escrever scripts simples de automação",
          "Resolver problemas no HackerRank",
          "Criar um mini-projeto de calculadora",
        ],
        materiaisRecomendados: [
          "Real Python - Python Basics",
          "Documentação oficial do Python",
          "Codecademy - Python Course",
        ],
        observacoes: [
          "Python é essencial para todos os projetos do laboratório",
          "Pratique regularmente para consolidar conhecimento",
        ],
        subtopicos: [
          { id: "intro", nome: "Introdução ao Python", slug: "introducao-ao-python" },
          { id: "variaveis", nome: "Variáveis", slug: "variaveis" },
          { id: "sistema-variaveis", nome: "Sistema de variáveis", slug: "sistema-de-variaveis" },
          { id: "tipos", nome: "Tipos de dados", slug: "tipos-de-dados" },
          { id: "operadores", nome: "Operadores", slug: "operadores" },
          { id: "entrada-saida", nome: "Entrada e saída", slug: "entrada-e-saida" },
          { id: "condicionais", nome: "Condicionais", slug: "condicionais" },
          { id: "lacos", nome: "Laços", slug: "lacos" },
          { id: "funcoes", nome: "Funções", slug: "funcoes" },
          { id: "listas", nome: "Listas", slug: "listas" },
          { id: "tuplas", nome: "Tuplas", slug: "tuplas" },
          { id: "dicionarios", nome: "Dicionários", slug: "dicionarios" },
          { id: "modulos", nome: "Módulos", slug: "modulos" },
        ],
      },
      {
        id: "terminal",
        nome: "Terminal",
        slug: "terminal",
        descricao:
          "Domine a linha de comando para navegar, gerenciar arquivos e executar scripts com eficiência.",
        objetivos: [
          "Navegar o sistema de arquivos via terminal",
          "Executar comandos essenciais",
          "Gerenciar permissões e processos",
          "Automatizar tarefas via scripts",
        ],
        preRequisitos: ["Acesso a um terminal Linux, macOS ou WSL"],
        aulas: [
          "Aula 1: Introdução ao terminal",
          "Aula 2: Navegação e manipulação de arquivos",
          "Aula 3: Permissões e proprietários",
          "Aula 4: Pipes e redirecionamento",
        ],
        sugestoesPraticas: [
          "Criar estrutura de diretórios para projetos",
          "Automatizar backups com scripts bash",
          "Praticar com desafios no OverTheWire",
        ],
        materiaisRecomendados: [
          "Linux Command Line Basics",
          "MIT - The Missing Semester",
          "GNU Coreutils Manual",
        ],
        observacoes: [
          "Familiaridade com terminal é crucial para pesquisa",
          "Diferentes sistemas operacionais têm variações",
        ],
        subtopicos: [
          { id: "terminal-conceito", nome: "O que é terminal", slug: "o-que-e-terminal" },
          { id: "navegacao", nome: "Navegação", slug: "navegacao" },
          { id: "pwd", nome: "pwd", slug: "pwd" },
          { id: "ls", nome: "ls", slug: "ls" },
          { id: "cd", nome: "cd", slug: "cd" },
          { id: "mkdir", nome: "mkdir", slug: "mkdir" },
          { id: "rm", nome: "rm", slug: "rm" },
          { id: "cp", nome: "cp", slug: "cp" },
          { id: "mv", nome: "mv", slug: "mv" },
          { id: "touch", nome: "touch", slug: "touch" },
          { id: "scripts", nome: "Execução de scripts", slug: "execucao-de-scripts" },
        ],
      },
      {
        id: "git-github",
        nome: "Git e GitHub",
        slug: "git-e-github",
        descricao:
          "Controle de versão essencial para colaboração e rastreamento de projetos de pesquisa.",
        objetivos: [
          "Entender conceitos de controle de versão",
          "Usar Git para gerenciar projetos",
          "Colaborar via GitHub",
          "Resolver conflitos de merge",
        ],
        preRequisitos: ["Terminal básico", "Conta GitHub"],
        aulas: [
          "Aula 1: Conceitos de Git",
          "Aula 2: Repositórios locais",
          "Aula 3: Trabalho remoto",
          "Aula 4: Colaboração e branches",
        ],
        sugestoesPraticas: [
          "Criar repositório para projeto pessoal",
          "Fazer contribuições em projetos open source",
          "Praticar resolução de conflitos",
        ],
        materiaisRecomendados: [
          "Pro Git Book",
          "GitHub Learning Lab",
          "Atlassian Git Tutorials",
        ],
        observacoes: [
          "Todos os projetos do laboratório usam Git",
          "Boas práticas de commit são fundamentais",
        ],
        subtopicos: [
          { id: "git", nome: "Git", slug: "git" },
          { id: "github", nome: "GitHub", slug: "github" },
          { id: "clone", nome: "Clone", slug: "clone" },
          { id: "commit", nome: "Commit", slug: "commit" },
          { id: "push", nome: "Push", slug: "push" },
          { id: "pull", nome: "Pull", slug: "pull" },
          { id: "branch", nome: "Branch", slug: "branch" },
          { id: "merge", nome: "Merge", slug: "merge" },
          { id: "pull-request", nome: "Pull Request", slug: "pull-request" },
        ],
      },
    ],
  },
  {
    id: "intermediario",
    nome: "Intermediário",
    slug: "intermediario",
    cor: "#eab308",
    icone: "🟡",
    descricao: "Ferramentas utilizadas durante os projetos.",
    topicos: [
      {
        id: "miniconda",
        nome: "Miniconda",
        slug: "miniconda",
        descricao:
          "Gerenciador de ambientes Python para isolamento de dependências e reprodutibilidade.",
        objetivos: [
          "Instalar e configurar Miniconda",
          "Criar e gerenciar ambientes virtuais",
          "Instalar e atualizar pacotes",
          "Exportar e compartilhar ambientes",
        ],
        preRequisitos: ["Python básico", "Terminal"],
        aulas: [
          "Aula 1: Instalação do Miniconda",
          "Aula 2: Criação de ambientes",
          "Aula 3: Gerenciamento de pacotes",
          "Aula 4: Reprodutibilidade",
        ],
        sugestoesPraticas: [
          "Criar ambientes para diferentes projetos",
          "Exportar environment.yml",
          "Compartilhar ambientes com colegas",
        ],
        materiaisRecomendados: [
          "Conda Documentation",
          "Managing Python Environments",
          "Best Practices for Python Environments",
        ],
        observacoes: [
          "Essencial para evitar conflitos de dependências",
          "Sempre use ambientes virtuais em projetos",
        ],
        subtopicos: [
          { id: "instalacao", nome: "Instalação", slug: "instalacao" },
          { id: "ambientes", nome: "Ambientes virtuais", slug: "ambientes-virtuais" },
          { id: "criacao", nome: "Criação de ambientes", slug: "criacao-de-ambientes" },
          { id: "ativacao", nome: "Ativação", slug: "ativacao" },
          { id: "bibliotecas", nome: "Instalação de bibliotecas", slug: "instalacao-de-bibliotecas" },
          { id: "atualizacao", nome: "Atualização", slug: "atualizacao" },
          { id: "exportacao", nome: "Exportação de ambientes", slug: "exportacao-de-ambientes" },
        ],
      },
      {
        id: "overleaf",
        nome: "Overleaf",
        slug: "overleaf",
        descricao:
          "Plataforma colaborativa para escrita científica em LaTeX, ideal para artigos e relatórios técnicos.",
        objetivos: [
          "Entender a estrutura de documentos LaTeX",
          "Criar documentos científicos no Overleaf",
          "Gerenciar referências com BibTeX",
          "Colaborar em tempo real com colegas",
        ],
        preRequisitos: ["Escrita acadêmica básica"],
        aulas: [
          "Aula 1: Introdução ao LaTeX",
          "Aula 2: Estrutura de documentos",
          "Aula 3: Figuras, tabelas e equações",
          "Aula 4: Referências e colaboração",
        ],
        sugestoesPraticas: [
          "Criar um relatório simples em LaTeX",
          "Adicionar figuras e tabelas",
          "Montar uma bibliografia com BibTeX",
        ],
        materiaisRecomendados: [
          "Overleaf Learn",
          "LaTeX Wikibook",
          "Templates acadêmicos do Overleaf",
        ],
        observacoes: [
          "Muito usado para publicações científicas",
          "Ajuda a manter padrão visual e organização do texto",
        ],
        subtopicos: [
          { id: "latex", nome: "Introdução ao LaTeX", slug: "introducao-ao-latex" },
          { id: "estrutura", nome: "Estrutura do documento", slug: "estrutura-do-documento" },
          { id: "secoes", nome: "Seções", slug: "secoes" },
          { id: "figuras", nome: "Figuras", slug: "figuras" },
          { id: "tabelas", nome: "Tabelas", slug: "tabelas" },
          { id: "bibliografia", nome: "Bibliografia", slug: "bibliografia" },
          { id: "bibtex", nome: "BibTeX", slug: "bibtex" },
          { id: "escrita", nome: "Escrita científica", slug: "escrita-cientifica" },
        ],
      },
    ],
  },
  {
    id: "avancado",
    nome: "Avançado",
    slug: "avancado",
    cor: "#ef4444",
    icone: "🔴",
    descricao: "Machine Learning, Deep Learning e práticas avançadas de pesquisa.",
    topicos: [
      {
        id: "machine-learning-deep-learning",
        nome: "Machine Learning e Deep Learning",
        slug: "machine-learning-deep-learning",
        descricao:
          "Aprenda conceitos e práticas de aprendizado de máquina e redes neurais aplicados a projetos de pesquisa.",
        objetivos: [
          "Compreender o fluxo de projetos de Machine Learning",
          "Preparar datasets para treinamento",
          "Treinar, avaliar e versionar modelos",
          "Documentar experimentos de forma científica",
        ],
        preRequisitos: ["Python", "Estatística básica", "Noções de álgebra linear"],
        aulas: [
          "Aula 1: Introdução ao Machine Learning",
          "Aula 2: Preparação de dados",
          "Aula 3: Treinamento e avaliação",
          "Aula 4: Deep Learning e documentação",
        ],
        sugestoesPraticas: [
          "Treinar um classificador simples",
          "Organizar um dataset real",
          "Comparar métricas entre modelos",
        ],
        materiaisRecomendados: [
          "Hands-On Machine Learning",
          "Deep Learning Book",
          "Documentação do scikit-learn e PyTorch",
        ],
        observacoes: [
          "Resultados precisam ser reprodutíveis",
          "Documente hipóteses, métricas e decisões de cada experimento",
        ],
        subtopicos: [
          { id: "intro-ml", nome: "Introdução ao Machine Learning", slug: "introducao-ao-machine-learning" },
          { id: "intro-dl", nome: "Introdução ao Deep Learning", slug: "introducao-ao-deep-learning" },
          { id: "datasets", nome: "Organização de datasets", slug: "organizacao-de-datasets" },
          { id: "limpeza", nome: "Limpeza de dados", slug: "limpeza-de-dados" },
          { id: "pre-processamento", nome: "Pré-processamento", slug: "pre-processamento" },
          { id: "augmentation", nome: "Data Augmentation", slug: "data-augmentation" },
          { id: "treinamento", nome: "Treinamento de modelos", slug: "treinamento-de-modelos" },
          { id: "fine-tuning", nome: "Fine Tuning", slug: "fine-tuning" },
          { id: "avaliacao", nome: "Avaliação", slug: "avaliacao" },
          { id: "metricas", nome: "Métricas", slug: "metricas" },
          { id: "testes", nome: "Testes", slug: "testes" },
          { id: "inferencia", nome: "Inferência", slug: "inferencia" },
          { id: "versionamento", nome: "Versionamento de experimentos", slug: "versionamento-de-experimentos" },
          { id: "documentacao", nome: "Documentação científica", slug: "documentacao-cientifica" },
          { id: "publicacao", nome: "Publicação de resultados", slug: "publicacao-de-resultados" },
        ],
      },
    ],
  },
];

export function buscarTodosTopicos(): Topico[] {
  return trilhas.flatMap((nivel) => nivel.topicos);
}

export function buscarNivelPorSlug(slug: string): NivelTrilha | undefined {
  return trilhas.find((nivel) => nivel.slug === slug);
}

export function buscarTopicoNaTrilha(nivelSlug: string, topicoSlug: string): Topico | undefined {
  return buscarNivelPorSlug(nivelSlug)?.topicos.find((topico) => topico.slug === topicoSlug);
}
