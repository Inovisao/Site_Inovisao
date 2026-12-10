/*
 * Executar o código que o integrante escreve na trilha.
 *
 * Duas linguagens, dois caminhos, pela razão prática de cada uma:
 *
 * - Python roda no próprio navegador, com Pyodide (o interpretador compilado
 *   para WebAssembly). Nada sai da máquina de quem estuda, não há servidor para
 *   manter, e funciona mesmo que a API do portal esteja fora do ar. O preço é o
 *   primeiro carregamento, de alguns megabytes, que só acontece quando alguém
 *   abre um exercício — e fica no cache do navegador depois disso.
 *
 * - C++ precisa de um compilador de verdade. Não existe um leve o bastante para
 *   o navegador: o que há ou é um interpretador que não conhece <vector> e
 *   <string> (medimos), ou passa de 40 MB. Então o código vai para um executor
 *   remoto compatível com a API do Piston, configurado em PUBLIC_RUNNER_URL.
 *   Sem essa variável, o exercício de C++ diz que o compilador não está
 *   configurado, em vez de falhar com um erro sem sentido.
 */

export type LinguagemExercicio = 'python' | 'cpp';

export interface ResultadoExecucao {
  saida: string;
  erro: string;
  /** Falso quando nem chegou a executar (compilador ausente, rede fora). */
  executou: boolean;
}

const VERSAO_PYODIDE = 'v0.26.4';
const RUNNER_URL = import.meta.env.PUBLIC_RUNNER_URL ?? '';

interface Pyodide {
  runPythonAsync: (codigo: string) => Promise<unknown>;
  setStdout: (opcoes: { batched: (texto: string) => void }) => void;
  setStderr: (opcoes: { batched: (texto: string) => void }) => void;
  setStdin: (opcoes: { stdin: () => string }) => void;
}

let pyodidePromessa: Promise<Pyodide> | null = null;

/**
 * Carrega o Pyodide uma vez por aba. A promessa é guardada (e não o resultado)
 * para que dois exercícios abertos ao mesmo tempo não baixem tudo duas vezes.
 */
function carregarPyodide(): Promise<Pyodide> {
  if (!pyodidePromessa) {
    pyodidePromessa = import(/* @vite-ignore */ `https://cdn.jsdelivr.net/pyodide/${VERSAO_PYODIDE}/full/pyodide.mjs`)
      .then((modulo: { loadPyodide: (o: { indexURL: string }) => Promise<Pyodide> }) =>
        modulo.loadPyodide({ indexURL: `https://cdn.jsdelivr.net/pyodide/${VERSAO_PYODIDE}/full/` }),
      )
      .catch((erro) => {
        // Sem isto, uma falha de rede deixaria a promessa rejeitada para sempre
        // e nenhuma tentativa seguinte funcionaria.
        pyodidePromessa = null;
        throw erro;
      });
  }
  return pyodidePromessa;
}

export async function executarPython(codigo: string, entrada = ''): Promise<ResultadoExecucao> {
  let pyodide: Pyodide;
  try {
    pyodide = await carregarPyodide();
  } catch {
    return { saida: '', erro: 'offline', executou: false };
  }

  const saida: string[] = [];
  const erro: string[] = [];
  const linhas = entrada.length > 0 ? entrada.split('\n') : [];
  let proximaLinha = 0;

  pyodide.setStdout({ batched: (texto) => saida.push(texto) });
  pyodide.setStderr({ batched: (texto) => erro.push(texto) });
  // input() lê a entrada do exercício, linha a linha, como faria um terminal.
  pyodide.setStdin({ stdin: () => linhas[proximaLinha++] ?? '' });

  try {
    await pyodide.runPythonAsync(codigo);
  } catch (falha) {
    // Erro de sintaxe ou exceção: é resultado do exercício, não defeito do site.
    erro.push(String((falha as Error).message ?? falha));
  }

  return { saida: saida.join('\n'), erro: erro.join('\n'), executou: true };
}

interface RespostaPiston {
  compile?: { stdout?: string; stderr?: string };
  run?: { stdout?: string; stderr?: string };
  message?: string;
}

export async function executarCpp(codigo: string, entrada = ''): Promise<ResultadoExecucao> {
  if (!RUNNER_URL) return { saida: '', erro: 'sem-compilador', executou: false };

  try {
    const resposta = await fetch(RUNNER_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        language: 'c++',
        version: '*',
        files: [{ name: 'main.cpp', content: codigo }],
        stdin: entrada,
      }),
    });

    if (!resposta.ok) return { saida: '', erro: 'offline', executou: false };

    const corpo = (await resposta.json()) as RespostaPiston;
    // Erro de compilação é o que o aluno mais vai ver: precisa aparecer inteiro.
    const erroCompilacao = corpo.compile?.stderr?.trim() ?? '';
    if (erroCompilacao) return { saida: '', erro: erroCompilacao, executou: true };

    return {
      saida: corpo.run?.stdout ?? '',
      erro: corpo.run?.stderr ?? corpo.message ?? '',
      executou: true,
    };
  } catch {
    return { saida: '', erro: 'offline', executou: false };
  }
}

export const executar = (linguagem: LinguagemExercicio, codigo: string, entrada = ''): Promise<ResultadoExecucao> =>
  linguagem === 'python' ? executarPython(codigo, entrada) : executarCpp(codigo, entrada);

/**
 * Compara o que saiu com o que o exercício espera.
 *
 * Espaço no fim de linha e linha em branco no fim são diferença de digitação,
 * não de raciocínio: quem acertou a lógica não pode ser reprovado por um "\n"
 * a mais. O resto é comparado exatamente.
 */
export const saidaConfere = (obtida: string, esperada: string): boolean => {
  const normalizar = (texto: string) =>
    texto
      .replace(/\r\n/g, '\n')
      .split('\n')
      .map((linha) => linha.replace(/\s+$/, ''))
      .join('\n')
      .replace(/\n+$/, '');

  return normalizar(obtida) === normalizar(esperada);
};
