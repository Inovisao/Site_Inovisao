import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ensureTrailEditor, stampSubmitter } from '../src/utils/submission';

/*
 * Exercícios da trilha: quem define e quem só resolve.
 *
 * O exercício é material de ensino, como o resto da trilha — Host e coordenação
 * cadastram, integrante autenticado lê. O controller é só a cola entre a rota e
 * estas regras, então o que vale testar é a regra de papel e o registro de quem
 * submeteu. O teste de ponta a ponta (frontend/e2e/exercicios.spec.ts) confere
 * os mesmos limites no servidor de verdade.
 */

const UID = 'api::trail-exercise.trail-exercise';

const contexto = (papel: string | null) => {
  const recusado: { motivo?: string } = {};
  return {
    recusado,
    ctx: {
      state: { user: papel ? { id: 1, username: 'alguem', role: { type: papel } } : null },
      params: {},
      request: { body: { data: {} } },
      query: {},
      forbidden: (motivo?: string) => {
        recusado.motivo = motivo ?? 'forbidden';
      },
    },
  };
};

const semConsulta = { query: () => ({ findOne: async () => null }) };

test('exercício da trilha: host e coordenação cadastram, integrante não', async () => {
  for (const papel of ['host', 'coordinator']) {
    const { ctx, recusado } = contexto(papel);
    assert.equal(await ensureTrailEditor(semConsulta as never, ctx as never), true, `${papel} deveria cadastrar`);
    assert.equal(recusado.motivo, undefined);
  }

  // Integrante autenticado lê a trilha, mas não escreve nela.
  const integrante = contexto('authenticated');
  assert.equal(await ensureTrailEditor(semConsulta as never, integrante.ctx as never), false);
  assert.match(integrante.recusado.motivo ?? '', /coordinators/);

  // Candidato e visitante também param aqui, antes de qualquer escrita.
  for (const papel of ['candidate', null]) {
    const { ctx, recusado } = contexto(papel);
    assert.equal(await ensureTrailEditor(semConsulta as never, ctx as never), false, `${papel} não deveria cadastrar`);
    assert.ok(recusado.motivo, `${papel} deveria receber 403`);
  }
});

test('o exercício criado guarda quem o submeteu', async () => {
  const escritas: Array<{ uid: string; documentId: string; data: Record<string, unknown> }> = [];
  const strapi = {
    documents: (uid: string) => ({
      update: async ({ documentId, data }: { documentId: string; data: Record<string, unknown> }) => {
        escritas.push({ uid, documentId, data });
      },
    }),
  };

  await stampSubmitter(strapi as never, UID, 'ex-1', { id: 9, username: 'coord' });
  assert.deepEqual(escritas, [
    { uid: UID, documentId: 'ex-1', data: { submittedBy: 9, submittedByUsername: 'coord' } },
  ]);

  // Sem sessão não há o que registrar, e tentar escrever quebraria a criação.
  await stampSubmitter(strapi as never, UID, 'ex-1', null);
  assert.equal(escritas.length, 1);
});
