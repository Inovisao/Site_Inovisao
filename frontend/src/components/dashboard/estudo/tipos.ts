/*
 * Áreas de estudo da trilha.
 *
 * Cada área (Linux, Git, Python…) é estudada em quatro etapas, sempre na mesma
 * ordem:
 *   1. Contexto   — texto-base, o que mais cai e a documentação oficial.
 *   2. Questões   — múltipla escolha, uma por página, com gabarito comentado.
 *   3. Terminal   — tarefas práticas, uma por página, conferidas pelo portal.
 *   4. Relatório  — desempenho calculado e a síntese escrita pela pessoa.
 *
 * O conteúdo mora no código (estudo/areas/*.ts), revisado como o de uma banca:
 * cada questão tem uma única alternativa correta e um comentário que explica
 * por que as outras estão erradas. O progresso de cada pessoa mora no próprio
 * cadastro, no campo privado trailStudy (ver EstudoDaTrilha).
 */

export type Letra = 'a' | 'b' | 'c' | 'd' | 'e';

export interface Questao {
  // Estável: é a chave da resposta gravada no cadastro. Não renomear.
  id: string;
  // Assunto dentro da área, para o relatório apontar onde revisar.
  assunto: string;
  nivel: 'basico' | 'intermediario' | 'avancado';
  enunciado: string;
  // Trecho de código ou saída de terminal que acompanha o enunciado.
  codigo?: string;
  alternativas: Record<Letra, string>;
  correta: Letra;
  comentario: string;
}

export interface TopicoDeContexto {
  titulo: string;
  // Parágrafos curtos; `código` entre crases vira fonte monoespaçada.
  paragrafos: string[];
  exemplo?: { legenda: string; codigo: string };
}

export interface Documentacao {
  titulo: string;
  url: string;
  descricao: string;
}

/*
 * Tarefa de terminal. Cada área usa o terminal que faz sentido para ela:
 *   - shell: Linux e Git simulados no navegador (sistema de arquivos de mentira,
 *            nada sai da máquina);
 *   - python: Python de verdade, no Pyodide (ver lib/execucao.ts);
 *   - latex: o portal confere a estrutura do documento escrito.
 */
export type Tarefa = TarefaShell | TarefaPython | TarefaLatex;

interface TarefaBase {
  id: string;
  titulo: string;
  enunciado: string;
  dica: string;
  // Mostrada depois de acertar: o comando ou código de referência.
  resolucao: string;
}

export interface TarefaShell extends TarefaBase {
  tipo: 'shell';
  // Nome da verificação em shell.ts (verificacoes): o portal confere o estado
  // do sistema de arquivos e do repositório, não o texto digitado.
  verificacao: string;
}

export interface TarefaPython extends TarefaBase {
  tipo: 'python';
  codigoInicial: string;
  saidaEsperada: string;
  entrada?: string;
}

export interface TarefaLatex extends TarefaBase {
  tipo: 'latex';
  codigoInicial: string;
  // Cada exigência: padrão que o documento precisa conter e a mensagem, no
  // estilo do log do LaTeX, quando falta.
  exigencias: { padrao: string; erro: string }[];
}

export interface AreaDeEstudo {
  id: string;
  titulo: string;
  // Nome curto, para a aba.
  rotulo: string;
  resumo: string;
  icone: 'terminal' | 'git' | 'python' | 'visao' | 'ia' | 'latex';
  cor: string;
  minutos: number;
  // Palavras que ligam a área às competências cadastradas pela coordenação.
  palavrasChave: string[];
  contexto: {
    introducao: string;
    objetivos: string[];
    topicos: TopicoDeContexto[];
    // "O que mais cai": os pontos que a pessoa precisa dominar.
    pontosChave: string[];
    documentacao: Documentacao[];
  };
  questoes: Questao[];
  tarefas: Tarefa[];
}

/* ---------- Progresso gravado no cadastro (campo privado trailStudy) ---------- */

export interface RelatorioDaArea {
  // Desempenho no momento da entrega.
  acertos: number;
  questoes: number;
  tarefas: number;
  totalTarefas: number;
  nota: number;
  // Síntese escrita pela pessoa.
  aprendi: string;
  duvidas: string;
  aplicacao: string;
  // 1 (não aprendi) a 5 (domino).
  autoavaliacao: number;
  entregueEm: string;
}

export interface EstudoDaArea {
  respostas?: Partial<Record<string, Letra>>;
  tarefas?: string[];
  // Comandos digitados no terminal simulado (Linux, Git): o estado é refeito
  // a partir deles ao reabrir a área.
  comandos?: string[];
  // Código em andamento das tarefas de Python e LaTeX, por id da tarefa.
  rascunhos?: Record<string, string>;
  relatorio?: RelatorioDaArea;
  // Etapa em que a pessoa parou, para voltar ao mesmo lugar.
  etapa?: Etapa;
  // Leu todas as páginas do contexto: libera as questões (ver regras.ts).
  contextoLido?: boolean;
}

export type EstudoDaTrilha = Record<string, EstudoDaArea>;

export type Etapa = 'contexto' | 'questoes' | 'terminal' | 'relatorio';
export const ETAPAS: Etapa[] = ['contexto', 'questoes', 'terminal', 'relatorio'];
