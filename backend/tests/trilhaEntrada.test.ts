import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildTrailProgress, competencyProgress, summarizeTrail, trilhaDeEntradaConcluida } from '../../frontend/src/components/dashboard/trail/trailCatalog';
import type { TrailCompetency } from '../../frontend/src/components/dashboard/trail/trailCatalog';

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

/*
 * O número do topo da trilha. Contando módulos terminados, ele ficava em 0%
 * por semanas e discordava do cartão do módulo, que já mostrava progresso.
 */
const modulo = { id: 'm1', key: 'm1', icon: 'branch', title: { 'pt-br': 'M', en: 'M' }, description: { 'pt-br': '', en: '' }, estimatedMinutes: 0, activities: 0, displayOrder: 1 } as never;
const competencia = (itens: string[]) =>
  ({ id: 'c1', moduleId: 'm1', icon: 'branch', tag: 'beginner', title: { 'pt-br': 'C', en: 'C' }, description: { 'pt-br': '', en: '' }, items: itens.map((id) => ({ id, label: { 'pt-br': id, en: id } })), displayOrder: 1 }) as never;

test('o progresso do topo anda a cada item estudado', () => {
  const competencias = [competencia(['a', 'b', 'c', 'd'])];
  const comUm = summarizeTrail([modulo], { modules: {}, completedItems: ['a'], completedCourses: [] }, competencias);
  assert.equal(comUm.percent, 25, 'um item de quatro precisa mover o número do topo');

  const vazio = summarizeTrail([modulo], { modules: {}, completedItems: [], completedCourses: [] }, competencias);
  assert.equal(vazio.percent, 0);

  const tudo = summarizeTrail(
    [modulo],
    { modules: {}, completedItems: ['a', 'b', 'c', 'd'], completedCourses: [] },
    competencias,
  );
  assert.equal(tudo.percent, 100);
});

test('o progresso de uma competência conta só os itens dela', () => {
  // Duas competências do MESMO módulo: era aqui que marcar um item de uma
  // subia o número da outra, porque o cartão mostrava o total do módulo.
  const terminal: TrailCompetency = {
    id: 'c-terminal',
    moduleId: 'm-ferramentas',
    title: { 'pt-br': 'Terminal', en: 'Terminal' },
    description: { 'pt-br': '', en: '' },
    items: [{ id: 'i1', title: { 'pt-br': 'a', en: 'a' } }, { id: 'i2', title: { 'pt-br': 'b', en: 'b' } }],
  } as TrailCompetency;
  const git: TrailCompetency = {
    ...terminal,
    id: 'c-git',
    items: [{ id: 'i3', title: { 'pt-br': 'c', en: 'c' } }, { id: 'i4', title: { 'pt-br': 'd', en: 'd' } }],
  } as TrailCompetency;

  const progresso = buildTrailProgress([terminal, git], ['i3']);

  assert.deepEqual(competencyProgress(progresso, git), { status: 'in-progress', percent: 50 });
  assert.deepEqual(competencyProgress(progresso, terminal), { status: 'not-started', percent: 0 });
});
