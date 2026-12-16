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

const RUNNER_URL = import.meta.env.PUBLIC_RUNNER_URL ?? '';

/*
 * Quanto tempo um exercício pode rodar antes de ser encerrado.
 *
 * Não é proteção contra código malicioso — disso cuida o isolamento do worker.
 * É para quem escreveu um laço sem fim: em vez de esperar para sempre, recebe
 * de volta um aviso.
 */
const LIMITE_MS = 15_000;

/*
 * Quanto esperar pelo interpretador (~12 MB na primeira vez). É outro relógio
 * porque é outro problema: contado junto com a execução, quem tinha internet
 * lenta ouvia que o próprio código tinha um laço que não termina.
 */
const LIMITE_DOWNLOAD_MS = 120_000;

export async function executarPython(codigo: string, entrada = ''): Promise<ResultadoExecucao> {
  if (typeof Worker === 'undefined') return { saida: '', erro: 'offline', executou: false };

  const worker = new Worker(new URL('./workers/python.worker.ts', import.meta.url), { type: 'module' });

  return new Promise<ResultadoExecucao>((resolver) => {
    const encerrar = (resultado: ResultadoExecucao) => {
      clearTimeout(relogio);
      worker.terminate();
      resolver(resultado);
    };

    let relogio = setTimeout(() => encerrar({ saida: '', erro: 'offline', executou: false }), LIMITE_DOWNLOAD_MS);

    let rodando = false;
    worker.onmessage = (evento: MessageEvent<ResultadoExecucao | { pronto: true }>) => {
      if ('pronto' in evento.data) {
        // Só o primeiro vale: o código do exercício também alcança o
        // postMessage, e repetir o aviso adiaria o limite para sempre.
        if (rodando) return;
        rodando = true;
        clearTimeout(relogio);
        relogio = setTimeout(() => encerrar({ saida: '', erro: 'tempo-esgotado', executou: true }), LIMITE_MS);
        return;
      }
      encerrar(evento.data);
    };
    worker.onerror = () => encerrar({ saida: '', erro: 'offline', executou: false });
    worker.postMessage({ codigo, entrada });
  });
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
