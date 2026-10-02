import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SESSION_INFO_FIELDS } from '../../frontend/src/lib/adminApi';
import sessionController from '../src/api/session/controllers/session';

/*
 * Contrato de /api/session/me.
 *
 * O painel decide o que cada pessoa enxerga a partir dessa resposta. Já
 * aconteceu duas vezes de um campo sumir e o portal trancar todo mundo do lado
 * de fora sem erro nenhum: a lista de campos vem do próprio cliente
 * (SESSION_INFO_FIELDS), então remover um campo aqui quebra o teste.
 */

const fakeStrapi = (roleType: string, profile: Record<string, unknown> | null) => ({
  query: () => ({ findOne: async () => ({ id: 1, role: { type: roleType, name: roleType } }) }),
  documents: () => ({ findMany: async () => (profile ? [profile] : []) }),
});

const run = async (roleType: string, profile: Record<string, unknown> | null) => {
  const ctx: Record<string, unknown> = {
    state: { user: { id: 1, username: 'pessoa' } },
    unauthorized: () => assert.fail('A sessão existe'),
  };
  (globalThis as { strapi?: unknown }).strapi = fakeStrapi(roleType, profile);
  await sessionController.me(ctx as never);
  return ctx.body as Record<string, unknown>;
};

test('session/me sends every field the dashboard reads', async () => {
  const body = await run('authenticated', { documentId: 'perfil', submissionStatus: 'approved', accessGranted: true });

  for (const field of SESSION_INFO_FIELDS) {
    assert.ok(field in body, `/api/session/me deixou de mandar "${field}", que o painel usa`);
  }
});

test('session/me reports role, review powers and profile state', async () => {
  const host = await run('host', { documentId: 'perfil', submissionStatus: 'approved', accessGranted: true });
  assert.deepEqual(
    { roleType: host.roleType, isHost: host.isHost, isCoordinator: host.isCoordinator },
    { roleType: 'host', isHost: true, isCoordinator: false },
  );

  const coordinator = await run('coordinator', { documentId: 'perfil', submissionStatus: 'approved', accessGranted: true });
  assert.equal(coordinator.isCoordinator, true);

  // Sem cadastro, a pessoa é candidata e não tem acesso ao painel completo.
  const candidate = await run('candidate', null);
  assert.deepEqual(
    { roleType: candidate.roleType, profileStatus: candidate.profileStatus, accessGranted: candidate.accessGranted, profileId: candidate.profileId },
    { roleType: 'candidate', profileStatus: 'none', accessGranted: false, profileId: null },
  );
});

test('access survives an edit that sends the profile back to the queue', async () => {
  // Cadastro aprovado uma vez e agora pendente por uma revisão: o portal continua aberto.
  const body = await run('authenticated', { documentId: 'perfil', submissionStatus: 'pending', accessGranted: true });
  assert.equal(body.accessGranted, true);
  assert.equal(body.profileStatus, 'pending');
});
