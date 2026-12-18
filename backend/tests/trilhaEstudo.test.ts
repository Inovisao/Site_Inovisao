import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ESTUDO_MAX_BYTES, estudoValido, trailSummary } from '../src/utils/memberValidation';

/*
 * O estudo da trilha é escrito pelo navegador de cada pessoa. O servidor não
 * corrige nada (as questões são de estudo, não de prova), mas impede que o
 * campo vire depósito: formato de objeto por área, ids curtos e teto de tamanho.
 */

test('aceita o estudo no formato do portal, e o vazio', () => {
  assert.equal(estudoValido(null), true);
  assert.equal(estudoValido({}), true);
  assert.equal(
    estudoValido({ linux: { respostas: { 'linux-01': 'b' }, tarefas: ['linux-t1'], relatorio: { aprendi: 'muito', nota: 80 } } }),
    true,
  );
});

test('recusa lista, texto, id estranho e área que não é objeto', () => {
  assert.equal(estudoValido([]), false);
  assert.equal(estudoValido('x'), false);
  assert.equal(estudoValido({ 'Linux Áreas': {} }), false);
  assert.equal(estudoValido({ linux: 'tudo certo' }), false);
});

test('recusa estudo acima do teto de tamanho', () => {
  const grande = { linux: { relatorio: { aprendi: 'x'.repeat(ESTUDO_MAX_BYTES) } } };
  assert.equal(estudoValido(grande), false);
});

test('a auditoria vê quantas áreas têm relatório, não o conteúdo', () => {
  const resumo = trailSummary({ trailStudy: { linux: { relatorio: { nota: 90 } }, git: { respostas: {} }, python: { relatorio: {} } } });
  assert.equal(resumo.studies, 2);
  assert.equal(trailSummary({}).studies, 0);
});
