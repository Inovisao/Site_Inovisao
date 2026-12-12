/*
 * O currículo do laboratório, para popular a trilha de uma vez.
 *
 * O conteúdo veio da sala de aula virtual do professor Hemerson Pistori
 * ("Imersão nas Ferramentas do Inovisão"), que já organiza o caminho de quem
 * chega: terminal e Git antes de Python, Python antes de visão computacional,
 * e IA por último. Repetir essa ordem aqui evita inventar um currículo
 * paralelo ao que o laboratório já usa.
 *
 * Roda uma vez só: com INOVISAO_SEED_TRILHA=true e a trilha vazia. Se já houver
 * um módulo cadastrado, sai sem tocar em nada — quem mexeu na trilha pelo
 * portal manda mais do que este arquivo.
 *
 * Os exercícios usam SÓ a biblioteca padrão do Python. O terminal do site roda
 * no navegador de quem estuda (Pyodide) e não carrega pacotes: um exercício com
 * numpy ou opencv falharia na mão da pessoa, sem ela ter errado nada.
 */
import type { Core } from '@strapi/strapi';

export const SEED_TRILHA_ENV = 'INOVISAO_SEED_TRILHA';

type Modulo = {
  chave: string;
  icon: 'branch' | 'code' | 'image' | 'brain' | 'checklist' | 'trophy';
  title: string;
  titleEn: string;
  description: string;
  descriptionEn: string;
  competencias: Competencia[];
};

type Competencia = {
  icon: 'branch' | 'python' | 'image' | 'brain';
  // beginner: dá para começar por aqui. next-step: pede o anterior.
  tag: 'beginner' | 'next-step';
  title: string;
  titleEn: string;
  description: string;
  descriptionEn: string;
  // url: onde estudar o item. Sem ela, o item diz o que aprender e não onde.
  itens: { label: string; labelEn: string; url?: string }[];
  exercicios?: Exercicio[];
};

type Exercicio = {
  title: string;
  titleEn: string;
  statement: string;
  statementEn: string;
  starterCode: string;
  expectedOutput: string;
  hint: string;
  hintEn: string;
};

const CURRICULO: Modulo[] = [
  {
    chave: 'ferramentas',
    icon: 'branch',
    title: 'Ferramentas do laboratório',
    titleEn: 'Lab tooling',
    description:
      'O que todo mundo usa no dia a dia antes de escrever a primeira linha de pesquisa: terminal, versionamento e ambientes.',
    descriptionEn:
      'What everyone uses daily before the first line of research: terminal, version control and environments.',
    competencias: [
      {
        icon: 'branch',
        tag: 'beginner',
        title: 'Terminal Linux e Bash',
        titleEn: 'Linux terminal and Bash',
        description: 'Navegar, mover arquivos e automatizar o repetitivo sem sair do teclado.',
        descriptionEn: 'Navigate, move files and automate the repetitive without leaving the keyboard.',
        itens: [
          {
            label: 'Navegação e manipulação de arquivos',
            labelEn: 'Navigating and handling files',
            url: 'https://linuxcommand.org/lc3_learning_the_shell.php',
          },
          {
            label: 'Permissões e processos',
            labelEn: 'Permissions and processes',
            url: 'https://linuxcommand.org/lc3_lts0090.php',
          },
          {
            label: 'Scripts de automação',
            labelEn: 'Automation scripts',
            url: 'https://www.gnu.org/software/bash/manual/bash.html',
          },
        ],
      },
      {
        icon: 'branch',
        tag: 'beginner',
        title: 'Git e Conda',
        titleEn: 'Git and Conda',
        description: 'Versionar o código e isolar as dependências de cada projeto.',
        descriptionEn: 'Version the code and isolate each project dependencies.',
        itens: [
          {
            label: 'Commits, branches e histórico',
            labelEn: 'Commits, branches and history',
            // O Pro Git tem tradução para o português, mantida pelo próprio projeto.
            url: 'https://git-scm.com/book/pt-br/v2',
          },
          {
            label: 'Pull request e revisão',
            labelEn: 'Pull request and review',
            url: 'https://docs.github.com/pt/pull-requests',
          },
          {
            label: 'Ambientes com Conda',
            labelEn: 'Environments with Conda',
            url: 'https://docs.conda.io/projects/conda/en/stable/user-guide/getting-started.html',
          },
        ],
      },
    ],
  },
  {
    chave: 'programacao',
    icon: 'code',
    title: 'Programação em Python',
    titleEn: 'Programming in Python',
    description:
      'A linguagem de quase tudo que o laboratório produz. Aqui os exercícios rodam no próprio navegador.',
    descriptionEn: 'The language behind most of what the lab produces. Exercises run in the browser itself.',
    competencias: [
      {
        icon: 'python',
        tag: 'beginner',
        title: 'Fundamentos de Python',
        titleEn: 'Python fundamentals',
        description: 'Tipos, listas, dicionários e as estruturas que aparecem em todo script de pesquisa.',
        descriptionEn: 'Types, lists, dictionaries and the structures found in every research script.',
        itens: [
          {
            label: 'Variáveis, listas e dicionários',
            labelEn: 'Variables, lists and dictionaries',
            // A documentação do Python tem tradução oficial em português.
            url: 'https://docs.python.org/pt-br/3/tutorial/datastructures.html',
          },
          {
            label: 'Condições e repetição',
            labelEn: 'Conditions and loops',
            url: 'https://docs.python.org/pt-br/3/tutorial/controlflow.html',
          },
          {
            label: 'Funções e reaproveitamento',
            labelEn: 'Functions and reuse',
            url: 'https://docs.python.org/pt-br/3/tutorial/modules.html',
          },
        ],
        exercicios: [
          {
            title: 'Média das medições',
            titleEn: 'Mean of measurements',
            statement:
              'Uma coleta devolveu quatro medições. Calcule a média e imprima com uma casa decimal.\n\nSaída esperada: 7.5',
            statementEn:
              'A collection returned four measurements. Compute the mean and print it with one decimal.\n\nExpected output: 7.5',
            starterCode: 'medicoes = [6, 7, 8, 9]\n\n# Imprima a média com uma casa decimal.\n',
            expectedOutput: '7.5',
            hint: 'sum(medicoes) / len(medicoes) dá a média; round(x, 1) arredonda para uma casa.',
            hintEn: 'sum(medicoes) / len(medicoes) gives the mean; round(x, 1) keeps one decimal.',
          },
          {
            title: 'Contagem por classe',
            titleEn: 'Count per class',
            statement:
              'Uma anotação de imagens produziu esta lista de rótulos. Conte quantas vezes cada um aparece e imprima em ordem alfabética, um por linha, no formato "rotulo: quantidade".\n\nSaída esperada:\nboi: 3\ncavalo: 1\novelha: 2',
            statementEn:
              'An image annotation produced this list of labels. Count each one and print them alphabetically, one per line, as "label: count".\n\nExpected output:\nboi: 3\ncavalo: 1\novelha: 2',
            starterCode:
              "rotulos = ['boi', 'ovelha', 'boi', 'cavalo', 'ovelha', 'boi']\n\n# Conte e imprima em ordem alfabética.\n",
            expectedOutput: 'boi: 3\ncavalo: 1\novelha: 2',
            hint: 'Um dicionário acumula as contagens; sorted(dicionario) devolve as chaves em ordem.',
            hintEn: 'A dictionary accumulates counts; sorted(dictionary) returns the keys in order.',
          },
          {
            title: 'Filtrar imagens da pasta',
            titleEn: 'Filter images in the folder',
            statement:
              'Nem todo arquivo de uma pasta de coleta é imagem. Imprima apenas os nomes que terminam em .jpg ou .png, um por linha, na ordem em que aparecem.\n\nSaída esperada:\nfoto01.jpg\nmapa.png\nfoto02.jpg',
            statementEn:
              'Not every file in a collection folder is an image. Print only the names ending in .jpg or .png, one per line, in order.\n\nExpected output:\nfoto01.jpg\nmapa.png\nfoto02.jpg',
            starterCode:
              "arquivos = ['foto01.jpg', 'notas.txt', 'mapa.png', 'dados.csv', 'foto02.jpg']\n\n# Imprima só as imagens.\n",
            expectedOutput: 'foto01.jpg\nmapa.png\nfoto02.jpg',
            hint: 'nome.endswith((".jpg", ".png")) testa os dois finais de uma vez.',
            hintEn: 'name.endswith((".jpg", ".png")) tests both endings at once.',
          },
        ],
      },
    ],
  },
  {
    chave: 'visao',
    icon: 'image',
    title: 'Visão computacional',
    titleEn: 'Computer vision',
    description:
      'Imagem como matriz de números: anotar, processar e medir. É o terreno próprio do laboratório.',
    descriptionEn: 'Images as number matrices: annotate, process and measure. The lab home ground.',
    competencias: [
      {
        icon: 'image',
        tag: 'beginner',
        title: 'Anotação de imagens',
        titleEn: 'Image annotation',
        description: 'O trabalho que sustenta todo detector: marcar, revisar e exportar anotação confiável.',
        descriptionEn: 'The work behind every detector: mark, review and export reliable annotation.',
        itens: [
          {
            label: 'Caixas delimitadoras e classes',
            labelEn: 'Bounding boxes and classes',
            url: 'https://docs.cvat.ai/docs/getting_started/',
          },
          {
            label: 'Formatos de anotação (JSON, YOLO)',
            labelEn: 'Annotation formats (JSON, YOLO)',
            url: 'https://docs.ultralytics.com/datasets/detect/',
          },
          {
            label: 'Revisão e consistência entre anotadores',
            labelEn: 'Review and inter-annotator consistency',
            url: 'https://docs.cvat.ai/docs/manual/',
          },
        ],
        exercicios: [
          {
            title: 'Área da caixa delimitadora',
            titleEn: 'Bounding box area',
            statement:
              'Uma anotação guarda a caixa como (x1, y1, x2, y2). Calcule a área em pixels e imprima o número inteiro.\n\nSaída esperada: 20000',
            statementEn:
              'An annotation stores the box as (x1, y1, x2, y2). Compute the area in pixels and print the integer.\n\nExpected output: 20000',
            starterCode: 'caixa = (120, 80, 320, 180)\n\n# Imprima a área em pixels.\n',
            expectedOutput: '20000',
            hint: 'Largura é x2 - x1 e altura é y2 - y1. A área é o produto das duas.',
            hintEn: 'Width is x2 - x1 and height is y2 - y1. Area is their product.',
          },
          {
            title: 'Limiar na matriz de pixels',
            titleEn: 'Threshold on the pixel matrix',
            statement:
              'Uma imagem em tons de cinza é uma matriz de números de 0 a 255. Aplique um limiar de 128: pixel acima vira 1, o resto vira 0. Imprima cada linha como números separados por espaço.\n\nSaída esperada:\n0 1 1\n0 0 1\n1 1 0',
            statementEn:
              'A grayscale image is a matrix of numbers from 0 to 255. Apply a threshold of 128: above becomes 1, the rest 0. Print each row as space-separated numbers.\n\nExpected output:\n0 1 1\n0 0 1\n1 1 0',
            starterCode:
              'imagem = [\n    [10, 200, 130],\n    [12, 90, 255],\n    [180, 140, 20],\n]\nlimiar = 128\n\n# Imprima a imagem limiarizada.\n',
            expectedOutput: '0 1 1\n0 0 1\n1 1 0',
            hint: 'Para cada linha, monte uma lista de 0 e 1 e use " ".join(map(str, valores)).',
            hintEn: 'For each row, build a list of 0s and 1s and use " ".join(map(str, values)).',
          },
        ],
      },
      {
        icon: 'image',
        tag: 'next-step',
        title: 'Python e OpenCV',
        titleEn: 'Python and OpenCV',
        description: 'Ler, transformar e salvar imagem com a biblioteca que o laboratório mais usa.',
        descriptionEn: 'Read, transform and save images with the library the lab uses most.',
        itens: [
          {
            label: 'Leitura, exibição e escrita de imagens',
            labelEn: 'Reading, showing and writing images',
            url: 'https://docs.opencv.org/4.x/d6/d00/tutorial_py_root.html',
          },
          {
            label: 'Filtros e operações morfológicas',
            labelEn: 'Filters and morphological operations',
            url: 'https://docs.opencv.org/4.x/d9/d61/tutorial_py_morphological_ops.html',
          },
          {
            label: 'Segmentação por cor e por limiar',
            labelEn: 'Color and threshold segmentation',
            url: 'https://docs.opencv.org/4.x/d7/d4d/tutorial_py_thresholding.html',
          },
        ],
      },
    ],
  },
  {
    chave: 'ia',
    icon: 'brain',
    title: 'Inteligência artificial',
    titleEn: 'Artificial intelligence',
    description: 'Do primeiro modelo sem código até treinar rede em PyTorch e medir o que ela acertou.',
    descriptionEn: 'From the first no-code model to training networks in PyTorch and measuring results.',
    competencias: [
      {
        icon: 'brain',
        tag: 'beginner',
        title: 'Primeiro modelo e avaliação',
        titleEn: 'First model and evaluation',
        description: 'Treinar, testar e entender o que a métrica está dizendo antes de confiar no resultado.',
        descriptionEn: 'Train, test and understand the metric before trusting the result.',
        itens: [
          {
            label: 'Treino sem código (Teachable Machine)',
            labelEn: 'No-code training (Teachable Machine)',
            url: 'https://teachablemachine.withgoogle.com/',
          },
          {
            label: 'Separação entre treino e teste',
            labelEn: 'Train and test split',
            url: 'https://scikit-learn.org/stable/modules/cross_validation.html',
          },
          {
            label: 'Acurácia, precisão e revocação',
            labelEn: 'Accuracy, precision and recall',
            url: 'https://scikit-learn.org/stable/modules/model_evaluation.html',
          },
        ],
        exercicios: [
          {
            title: 'Acurácia do modelo',
            titleEn: 'Model accuracy',
            statement:
              'Compare o que o modelo previu com o rótulo verdadeiro e imprima a acurácia em porcentagem, com uma casa decimal e o símbolo %.\n\nSaída esperada: 80.0%',
            statementEn:
              'Compare predictions with the true labels and print accuracy as a percentage with one decimal and the % sign.\n\nExpected output: 80.0%',
            starterCode:
              "previsto =  ['boi', 'boi', 'ovelha', 'boi', 'ovelha']\nverdadeiro = ['boi', 'ovelha', 'ovelha', 'boi', 'ovelha']\n\n# Imprima a acurácia, por exemplo 80.0%\n",
            expectedOutput: '80.0%',
            hint: 'zip() percorre as duas listas juntas; conte os pares iguais e divida pelo total.',
            hintEn: 'zip() walks both lists together; count matching pairs and divide by the total.',
          },
          {
            title: 'Matriz de confusão simples',
            titleEn: 'Simple confusion matrix',
            statement:
              'Para a classe "boi", conte verdadeiros positivos, falsos positivos e falsos negativos. Imprima três linhas no formato "VP: n".\n\nSaída esperada:\nVP: 2\nFP: 1\nFN: 0',
            statementEn:
              'For the class "boi", count true positives, false positives and false negatives. Print three lines as "VP: n".\n\nExpected output:\nVP: 2\nFP: 1\nFN: 0',
            starterCode:
              "previsto =  ['boi', 'boi', 'ovelha', 'boi', 'ovelha']\nverdadeiro = ['boi', 'ovelha', 'ovelha', 'boi', 'ovelha']\nclasse = 'boi'\n\n# Imprima VP, FP e FN nesta ordem.\n",
            expectedOutput: 'VP: 2\nFP: 1\nFN: 0',
            hint: 'VP: previu a classe e acertou. FP: previu a classe e errou. FN: era a classe e previu outra.',
            hintEn: 'TP: predicted the class and was right. FP: predicted it and was wrong. FN: it was the class but predicted another.',
          },
        ],
      },
      {
        icon: 'brain',
        tag: 'next-step',
        title: 'Redes neurais com PyTorch',
        titleEn: 'Neural networks with PyTorch',
        description: 'Grafo de computação, derivadas e o laço de treino que está por trás de toda rede.',
        descriptionEn: 'Computation graph, derivatives and the training loop behind every network.',
        itens: [
          {
            label: 'Tensores e grafo de computação',
            labelEn: 'Tensors and the computation graph',
            url: 'https://pytorch.org/tutorials/beginner/basics/tensorqs_tutorial.html',
          },
          {
            label: 'Derivadas parciais e gradiente',
            labelEn: 'Partial derivatives and gradient',
            url: 'https://pytorch.org/tutorials/beginner/basics/autogradqs_tutorial.html',
          },
          {
            label: 'Laço de treino e validação',
            labelEn: 'Training and validation loop',
            url: 'https://pytorch.org/tutorials/beginner/basics/optimization_tutorial.html',
          },
        ],
      },
    ],
  },
  {
    /*
     * Escrita científica fecha a trilha porque é o passo que depende de todos
     * os outros: só se escreve o artigo depois de ter resultado. É um módulo
     * sem exercício de terminal, e isso é da natureza dele — aqui se aprende
     * lendo a documentação e escrevendo o próprio texto, não rodando código.
     */
    chave: 'escrita',
    icon: 'checklist',
    title: 'Escrita científica com LaTeX',
    titleEn: 'Scientific writing with LaTeX',
    description:
      'Artigo, slide e pôster que não quebram na submissão. Tudo o que o laboratório publica passa por aqui.',
    descriptionEn: 'Papers, slides and posters that survive submission. Everything the lab publishes goes through here.',
    competencias: [
      {
        icon: 'branch',
        tag: 'beginner',
        title: 'Primeiros passos no LaTeX',
        titleEn: 'First steps in LaTeX',
        description: 'O que é, por que o laboratório escreve assim e como ler a mensagem quando a compilação falha.',
        descriptionEn: 'What it is, why the lab writes this way, and how to read the message when compilation fails.',
        itens: [
          {
            label: 'LaTeX em 30 minutos',
            labelEn: 'LaTeX in 30 minutes',
            url: 'https://www.overleaf.com/learn/latex/Learn_LaTeX_in_30_minutes',
          },
          {
            label: 'Criar o primeiro documento',
            labelEn: 'Create your first document',
            url: 'https://www.overleaf.com/learn/latex/Creating_a_document_in_LaTeX',
          },
          {
            // Erro de compilação é onde todo mundo trava na primeira semana.
            label: 'Entender o erro de compilação',
            labelEn: 'Understand the compilation error',
            url: 'https://www.overleaf.com/learn/latex/Errors',
          },
        ],
      },
      {
        icon: 'branch',
        tag: 'next-step',
        title: 'Estrutura do artigo',
        titleEn: 'Paper structure',
        description: 'Seções, numeração automática e referência cruzada que continua certa depois de reordenar tudo.',
        descriptionEn: 'Sections, automatic numbering and cross references that stay right after reordering.',
        itens: [
          {
            label: 'Seções, capítulos e sumário',
            labelEn: 'Sections, chapters and table of contents',
            url: 'https://www.overleaf.com/learn/latex/Sections_and_chapters',
          },
          {
            label: 'Referência cruzada a seções, equações e figuras',
            labelEn: 'Cross referencing sections, equations and figures',
            url: 'https://www.overleaf.com/learn/latex/Cross_referencing_sections,_equations_and_floats',
          },
          {
            label: 'Dividir um texto grande em arquivos',
            labelEn: 'Splitting a large document into files',
            url: 'https://www.overleaf.com/learn/latex/Management_in_a_large_project',
          },
        ],
      },
      {
        icon: 'image',
        tag: 'next-step',
        title: 'Matemática, figuras e tabelas',
        titleEn: 'Math, figures and tables',
        description: 'O que mais aparece num artigo de visão computacional: equação, imagem de resultado e tabela comparativa.',
        descriptionEn: 'What shows up most in a computer vision paper: equations, result images and comparison tables.',
        itens: [
          {
            label: 'Expressões matemáticas',
            labelEn: 'Mathematical expressions',
            url: 'https://www.overleaf.com/learn/latex/Mathematical_expressions',
          },
          {
            label: 'Inserir imagens',
            labelEn: 'Inserting images',
            url: 'https://www.overleaf.com/learn/latex/Inserting_Images',
          },
          { label: 'Tabelas', labelEn: 'Tables', url: 'https://www.overleaf.com/learn/latex/Tables' },
        ],
      },
      {
        icon: 'branch',
        tag: 'next-step',
        title: 'Bibliografia e português',
        titleEn: 'Bibliography and Portuguese',
        description: 'Citar sem digitar referência à mão, e escrever em português sem quebrar a hifenização.',
        descriptionEn: 'Cite without typing references by hand, and write in Portuguese without breaking hyphenation.',
        itens: [
          {
            label: 'Bibliografia com biblatex',
            labelEn: 'Bibliography with biblatex',
            url: 'https://www.overleaf.com/learn/latex/Bibliography_management_with_biblatex',
          },
          {
            // babel: sem ele o texto em português hifeniza como se fosse inglês.
            label: 'Escrever em português (babel)',
            labelEn: 'Writing in Portuguese (babel)',
            url: 'https://www.overleaf.com/learn/latex/International_language_support',
          },
          {
            label: 'Modelos prontos de conferência',
            labelEn: 'Ready-made conference templates',
            url: 'https://www.overleaf.com/latex/templates',
          },
        ],
      },
      {
        icon: 'brain',
        tag: 'next-step',
        title: 'Apresentar o trabalho',
        titleEn: 'Presenting the work',
        description: 'Slide e pôster saem do mesmo LaTeX do artigo; e onde consultar quando a dúvida é de sintaxe.',
        descriptionEn: 'Slides and posters come from the same LaTeX as the paper; and where to look up syntax.',
        itens: [
          { label: 'Slides com Beamer', labelEn: 'Slides with Beamer', url: 'https://www.overleaf.com/learn/latex/Beamer' },
          { label: 'Pôster', labelEn: 'Poster', url: 'https://www.overleaf.com/learn/latex/Posters' },
          {
            // lshort: a introdução livre mais usada, distribuída pelo CTAN.
            label: 'Introdução de referência (lshort, CTAN)',
            labelEn: 'Reference introduction (lshort, CTAN)',
            url: 'https://ctan.org/pkg/lshort',
          },
        ],
      },
    ],
  },
];

async function existeAlgo(strapi: Core.Strapi, uid: string) {
  const achados = await strapi.documents(uid as never).findMany({ limit: 1 } as never);
  return Array.isArray(achados) && achados.length > 0;
}

export async function seedTrilha(strapi: Core.Strapi) {
  if (process.env[SEED_TRILHA_ENV] !== 'true') return;

  if (await existeAlgo(strapi, 'api::trail-module.trail-module')) {
    strapi.log.info('[trilha] já existe módulo cadastrado; o currículo inicial não foi aplicado.');
    return;
  }

  let modulos = 0;
  let competencias = 0;
  let itens = 0;
  let exercicios = 0;

  for (const [ordemModulo, modulo] of CURRICULO.entries()) {
    const criado = await strapi.documents('api::trail-module.trail-module').create({
      data: {
        title: modulo.title,
        titleEn: modulo.titleEn,
        icon: modulo.icon,
        description: modulo.description,
        descriptionEn: modulo.descriptionEn,
        displayOrder: ordemModulo + 1,
      },
      status: 'published',
    });
    modulos += 1;

    for (const [ordemCompetencia, competencia] of modulo.competencias.entries()) {
      const criadaCompetencia = await strapi.documents('api::trail-competency.trail-competency').create({
        data: {
          title: competencia.title,
          titleEn: competencia.titleEn,
          icon: competencia.icon,
          tag: competencia.tag,
          description: competencia.description,
          descriptionEn: competencia.descriptionEn,
          module: criado.documentId,
          displayOrder: ordemCompetencia + 1,
        },
        status: 'published',
      });
      competencias += 1;

      for (const [ordemItem, item] of competencia.itens.entries()) {
        await strapi.documents('api::trail-competency-item.trail-competency-item').create({
          data: {
            label: item.label,
            labelEn: item.labelEn,
            url: item.url,
            competency: criadaCompetencia.documentId,
            displayOrder: ordemItem + 1,
          },
          status: 'published',
        });
        itens += 1;
      }

      for (const [ordemExercicio, exercicio] of (competencia.exercicios ?? []).entries()) {
        await strapi.documents('api::trail-exercise.trail-exercise').create({
          data: {
            title: exercicio.title,
            titleEn: exercicio.titleEn,
            statement: exercicio.statement,
            statementEn: exercicio.statementEn,
            language: 'python',
            starterCode: exercicio.starterCode,
            expectedOutput: exercicio.expectedOutput,
            hint: exercicio.hint,
            hintEn: exercicio.hintEn,
            competency: criadaCompetencia.documentId,
            displayOrder: ordemExercicio + 1,
          },
          status: 'published',
        });
        exercicios += 1;
      }
    }
  }

  strapi.log.info(
    `[trilha] currículo inicial aplicado: ${modulos} módulo(s), ${competencias} competência(s), ${itens} item(ns), ${exercicios} exercício(s).`,
  );
}
