import type { AreaDeEstudo, EstudoDaArea, TarefaLatex } from './tipos';

/*
 * LaTeX: o portal não compila o documento, confere a estrutura. Comentários
 * (% até o fim da linha, exceto \%) saem antes, para que código comentado não
 * conte como feito. Devolve as mensagens do que falta, no estilo do log.
 */
export function semComentarios(codigo: string): string {
  return codigo
    .split('\n')
    .map((linha) => linha.replace(/(^|[^\\])%.*$/, '$1'))
    .join('\n');
}

export function conferirLatex(codigo: string, tarefa: TarefaLatex): string[] {
  const limpo = semComentarios(codigo);
  const erros = tarefa.exigencias.filter(({ padrao }) => !new RegExp(padrao).test(limpo)).map(({ erro }) => erro);
  const abertos = (limpo.match(/\\begin\{[^}]+\}/g) ?? []).map((t) => t.slice(7, -1));
  const fechados = (limpo.match(/\\end\{[^}]+\}/g) ?? []).map((t) => t.slice(5, -1));
  for (const ambiente of new Set(abertos)) {
    const diferenca = abertos.filter((a) => a === ambiente).length - fechados.filter((f) => f === ambiente).length;
    if (diferenca > 0) erros.push(`! LaTeX Error: \\begin{${ambiente}} sem o \\end{${ambiente}} correspondente.`);
  }
  const chaves = [...limpo.replace(/\\[{}]/g, '')].reduce((n, c) => n + (c === '{' ? 1 : c === '}' ? -1 : 0), 0);
  if (chaves !== 0) erros.push(`! Missing ${chaves > 0 ? '}' : '{'} inserted (há chaves sem par).`);
  return erros;
}

/* ---------------------------------------------------------------- desempenho */

export interface Desempenho {
  respondidas: number;
  acertos: number;
  questoes: number;
  tarefas: number;
  totalTarefas: number;
  // 0 a 100: 60% questões, 40% tarefas.
  nota: number;
  porAssunto: { assunto: string; acertos: number; total: number }[];
}

export function desempenho(area: AreaDeEstudo, estudo: EstudoDaArea | undefined): Desempenho {
  const respostas = estudo?.respostas ?? {};
  const feitas = new Set(estudo?.tarefas ?? []);
  const assuntos = new Map<string, { acertos: number; total: number }>();
  let respondidas = 0;
  let acertos = 0;
  for (const q of area.questoes) {
    const linha = assuntos.get(q.assunto) ?? { acertos: 0, total: 0 };
    linha.total++;
    if (respostas[q.id]) respondidas++;
    if (respostas[q.id] === q.correta) {
      acertos++;
      linha.acertos++;
    }
    assuntos.set(q.assunto, linha);
  }
  const tarefas = area.tarefas.filter((t) => feitas.has(t.id)).length;
  const fracao = (a: number, b: number) => (b ? a / b : 0);
  const nota = Math.round(100 * (0.6 * fracao(acertos, area.questoes.length) + 0.4 * fracao(tarefas, area.tarefas.length)));
  return {
    respondidas,
    acertos,
    questoes: area.questoes.length,
    tarefas,
    totalTarefas: area.tarefas.length,
    nota,
    porAssunto: [...assuntos].map(([assunto, v]) => ({ assunto, ...v })),
  };
}

export type Veredito = 'apto' | 'revisar' | 'refazer';
export const veredito = (nota: number): Veredito => (nota >= 70 ? 'apto' : nota >= 50 ? 'revisar' : 'refazer');
