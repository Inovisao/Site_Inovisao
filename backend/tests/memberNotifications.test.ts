import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  approvalEmail,
  changesRequestedEmail,
  isChangesRequest,
  isFirstApproval,
  refusedEmail,
} from '../src/utils/memberNotifications';
import { canRefuseRegistration } from '../src/utils/registrationRefusal';

/*
 * Os três desfechos do cadastro de integrante: aprovado, ajustes solicitados
 * e recusado — cada um com o seu e-mail, e a recusa só para quem pode sair.
 */

test('only the first approval sends the approval e-mail', () => {
  assert.equal(isFirstApproval('pending', 'approved'), true);
  assert.equal(isFirstApproval('rejected', 'approved'), true);
  assert.equal(isFirstApproval(undefined, 'approved'), true);
  // Aprovar de novo o que já estava no ar não é novidade para ninguém.
  assert.equal(isFirstApproval('approved', 'approved'), false);
  assert.equal(isFirstApproval('pending', 'rejected'), false);
  assert.equal(isFirstApproval('pending', undefined), false);
});

test('a new request for changes sends one e-mail, not one per note edit', () => {
  assert.equal(isChangesRequest('pending', 'rejected'), true);
  assert.equal(isChangesRequest('approved', 'rejected'), true);
  assert.equal(isChangesRequest('rejected', 'rejected'), false);
  assert.equal(isChangesRequest('pending', 'approved'), false);
});

test('the approval e-mail opens the members area and points to the portal', () => {
  const message = approvalEmail('Ana Souza', 'https://inovisao.exemplo.br/');
  assert.match(message.subject, /aprovado/);
  assert.ok(message.text.includes('Olá, Ana Souza!'));
  assert.ok(message.text.includes('área de integrantes'));
  // A barra do fim não pode virar "//pt-br/painel".
  assert.ok(message.text.includes('https://inovisao.exemplo.br/pt-br/painel'));
  // Sem o endereço do site, nenhum link quebrado é inventado.
  assert.ok(!approvalEmail('', undefined).text.includes('http'));
});

test('the changes e-mail carries the reviewer note', () => {
  const message = changesRequestedEmail('Ana', 'Envie uma foto de rosto.', 'https://inovisao.exemplo.br');
  assert.match(message.subject, /ajustes/);
  assert.ok(message.text.includes('Envie uma foto de rosto.'));
  assert.ok(message.text.includes('envie de novo para análise'));
});

test('the refusal e-mail says the account was deleted, and escapes the note in HTML', () => {
  const message = refusedEmail('Ana', '<script>x</script>');
  assert.ok(message.text.includes('excluídos'));
  assert.ok(!message.html.includes('<script>'));
});

test('only candidates who never got in can be refused', () => {
  const base = { submissionStatus: 'pending', accessGranted: false, ownerId: 7, ownerRoleType: 'candidate', requesterId: 1 };
  assert.deepEqual(canRefuseRegistration(base), { ok: true });
  assert.deepEqual(canRefuseRegistration({ ...base, submissionStatus: 'rejected' }), { ok: true });
  // Já aprovado (ou com acesso): nunca é excluído por aqui.
  assert.deepEqual(canRefuseRegistration({ ...base, submissionStatus: 'approved' }), { ok: false, reason: 'approved' });
  assert.deepEqual(canRefuseRegistration({ ...base, accessGranted: true }), { ok: false, reason: 'approved' });
  assert.deepEqual(canRefuseRegistration({ ...base, ownerId: null }), { ok: false, reason: 'no-account' });
  assert.deepEqual(canRefuseRegistration({ ...base, requesterId: 7 }), { ok: false, reason: 'self' });
  // Integrante a quem pediram ajustes: perdeu o acesso, mas já foi aceito.
  assert.deepEqual(canRefuseRegistration({ ...base, submissionStatus: 'rejected', ownerRoleType: 'authenticated' }), { ok: false, reason: 'protected-role' });
  assert.deepEqual(canRefuseRegistration({ ...base, ownerRoleType: 'host' }), { ok: false, reason: 'protected-role' });
  assert.deepEqual(canRefuseRegistration({ ...base, ownerRoleType: 'coordinator' }), { ok: false, reason: 'protected-role' });
});
