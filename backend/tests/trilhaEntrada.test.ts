import assert from 'node:assert/strict';
import { test } from 'node:test';
import { trilhaDeEntradaConcluida } from '../../frontend/src/components/dashboard/trail/trailCatalog';

/*
 * A trava do portal mora no frontend, mas é o seed do backend que decide se
 * existe etapa de entrada — e a combinação das duas pontas foi o que trancou
 * todo mundo. O teste fica aqui porque é aqui que roda a suíte de unidade.
 */

const UMA = [{ id: 'etapa-1' }];

test('sem etapa cadastrada, não há o que cumprir: o portal abre', () => {
  /*
   * Este é o caso de produção: o currículo entra como módulos, competências e
   * exercícios, e nenhuma etapa. Tratar lista vazia como pendente trancava
   * Perfil, Visão Geral e Projetos para sempre, sem nada que a pessoa pudesse
   * fazer para destrancar.
   */
  assert.equal(trilhaDeEntradaConcluida({ carregado: true, etapas: [], concluidas: [] }), true);
});

test('enquanto os dados não chegaram, ninguém é liberado', () => {
  // Lista vazia por ainda não ter chegado não é lista vazia por não existir.
  assert.equal(trilhaDeEntradaConcluida({ carregado: false, etapas: [], concluidas: [] }), false);
  assert.equal(trilhaDeEntradaConcluida({ carregado: false, etapas: UMA, concluidas: ['etapa-1'] }), false);
});

test('com etapa cadastrada, vale o que a pessoa concluiu', () => {
  assert.equal(trilhaDeEntradaConcluida({ carregado: true, etapas: UMA, concluidas: [] }), false);
  assert.equal(trilhaDeEntradaConcluida({ carregado: true, etapas: UMA, concluidas: ['etapa-1'] }), true);
  assert.equal(
    trilhaDeEntradaConcluida({ carregado: true, etapas: [...UMA, { id: 'etapa-2' }], concluidas: ['etapa-1'] }),
    false,
  );
});
