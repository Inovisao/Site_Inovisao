import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { executarPython } from '../../frontend/src/lib/execucao';

/*
 * O relógio do exercício. O worker de verdade baixa ~12 MB antes de rodar a
 * primeira linha; contar esse tempo como execução acusava de "laço que não
 * termina" quem só tinha internet lenta.
 */
class WorkerFalso {
  static ultimo: WorkerFalso;
  onmessage: ((evento: { data: unknown }) => void) | null = null;
  onerror: (() => void) | null = null;
  encerrado = false;
  constructor() {
    WorkerFalso.ultimo = this;
  }
  postMessage() {}
  terminate() {
    this.encerrado = true;
  }
}

const comRelogio = async (caso: () => Promise<void>) => {
  const original = (globalThis as { Worker?: unknown }).Worker;
  (globalThis as { Worker?: unknown }).Worker = WorkerFalso;
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    await caso();
  } finally {
    mock.timers.reset();
    (globalThis as { Worker?: unknown }).Worker = original;
  }
};

test('baixar o Python devagar não conta como programa travado', () =>
  comRelogio(async () => {
    const execucao = executarPython('print(1)');
    mock.timers.tick(40_000);
    WorkerFalso.ultimo.onmessage?.({ data: { pronto: true } });
    mock.timers.tick(5_000);
    WorkerFalso.ultimo.onmessage?.({ data: { saida: '1', erro: '', executou: true } });
    assert.deepEqual(await execucao, { saida: '1', erro: '', executou: true });
  }));

test('depois de pronto, o laço sem fim é encerrado em 15 segundos', () =>
  comRelogio(async () => {
    const execucao = executarPython('while True: pass');
    WorkerFalso.ultimo.onmessage?.({ data: { pronto: true } });
    mock.timers.tick(15_000);
    assert.equal((await execucao).erro, 'tempo-esgotado');
    assert.equal(WorkerFalso.ultimo.encerrado, true);
  }));

test('interpretador que nunca chega é problema de rede, não do código', () =>
  comRelogio(async () => {
    const execucao = executarPython('print(1)');
    mock.timers.tick(120_000);
    assert.deepEqual(await execucao, { saida: '', erro: 'offline', executou: false });
  }));

test('o programa não consegue renovar o próprio prazo', () =>
  comRelogio(async () => {
    // O Python alcança o postMessage do worker: repetir "pronto" não pode
    // reiniciar o relógio, senão o limite deixa de existir.
    const execucao = executarPython('while True: js.postMessage(pronto)');
    WorkerFalso.ultimo.onmessage?.({ data: { pronto: true } });
    mock.timers.tick(10_000);
    WorkerFalso.ultimo.onmessage?.({ data: { pronto: true } });
    mock.timers.tick(5_000);
    assert.equal(WorkerFalso.ultimo.encerrado, true);
    assert.equal((await execucao).erro, 'tempo-esgotado');
  }));
