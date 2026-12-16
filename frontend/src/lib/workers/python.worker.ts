/*
 * O Python dos exercícios roda aqui, e não na página.
 *
 * Duas razões, as duas práticas:
 *
 * 1. Isolamento. O Pyodide dá ao código Python acesso ao ambiente que o
 *    hospeda (`import js`). Na janela do portal, isso alcançaria o localStorage
 *    — onde mora o token da sessão —, e um exercício cadastrado com código
 *    inicial malicioso roubaria a credencial de quem clicasse em "Executar".
 *    Worker não tem localStorage nem DOM: não há o que roubar.
 *
 * 2. Laço infinito. Um `while True:` na janela congela o painel inteiro, sem
 *    nem o botão de parar responder. Aqui, quem chama encerra o worker (ver
 *    executarPython em src/lib/execucao.ts).
 */

const VERSAO_PYODIDE = 'v0.26.4';

interface Pyodide {
  runPythonAsync: (codigo: string) => Promise<unknown>;
  setStdout: (opcoes: { batched: (texto: string) => void }) => void;
  setStderr: (opcoes: { batched: (texto: string) => void }) => void;
  setStdin: (opcoes: { stdin: () => string }) => void;
}

let pyodide: Pyodide | null = null;

async function carregar(): Promise<Pyodide> {
  if (!pyodide) {
    const modulo = (await import(
      /* @vite-ignore */ `https://cdn.jsdelivr.net/pyodide/${VERSAO_PYODIDE}/full/pyodide.mjs`
    )) as { loadPyodide: (o: { indexURL: string }) => Promise<Pyodide> };
    pyodide = await modulo.loadPyodide({ indexURL: `https://cdn.jsdelivr.net/pyodide/${VERSAO_PYODIDE}/full/` });
  }
  return pyodide;
}

self.onmessage = async (evento: MessageEvent<{ codigo: string; entrada: string }>) => {
  const { codigo, entrada } = evento.data;

  let interpretador: Pyodide;
  try {
    interpretador = await carregar();
  } catch {
    self.postMessage({ saida: '', erro: 'offline', executou: false });
    return;
  }

  // Daqui em diante o tempo é do programa, e não do download: quem chama só
  // agora liga o relógio do laço infinito.
  self.postMessage({ pronto: true });

  const saida: string[] = [];
  const erro: string[] = [];
  const linhas = entrada.length > 0 ? entrada.split('\n') : [];
  let proxima = 0;

  interpretador.setStdout({ batched: (texto) => saida.push(texto) });
  interpretador.setStderr({ batched: (texto) => erro.push(texto) });
  // input() lê a entrada do exercício, linha a linha, como um terminal faria.
  interpretador.setStdin({ stdin: () => linhas[proxima++] ?? '' });

  try {
    await interpretador.runPythonAsync(codigo);
  } catch (falha) {
    // Exceção e erro de sintaxe são resultado do exercício, não falha do site.
    erro.push(String((falha as Error)?.message ?? falha));
  }

  self.postMessage({ saida: saida.join('\n'), erro: erro.join('\n'), executou: true });
};
