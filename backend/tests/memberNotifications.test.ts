import assert from 'node:assert/strict';
import { test } from 'node:test';
import { approvalEmail, isFirstApproval } from '../src/utils/memberNotifications';

/*
 * Aviso de aprovação: a etapa 4 do cadastro termina com um e-mail, e só na
 * primeira aprovação.
 */

test('only the first approval sends the e-mail', () => {
  assert.equal(isFirstApproval('pending', 'approved'), true);
  assert.equal(isFirstApproval('rejected', 'approved'), true);
  assert.equal(isFirstApproval(undefined, 'approved'), true);
  // Aprovar de novo o que já estava no ar não é novidade para ninguém.
  assert.equal(isFirstApproval('approved', 'approved'), false);
  assert.equal(isFirstApproval('pending', 'rejected'), false);
  assert.equal(isFirstApproval('pending', undefined), false);
});

test('the e-mail greets the person and points to the portal', () => {
  const message = approvalEmail('Ana Souza', 'https://inovisao.exemplo.br/');
  assert.match(message.subject, /aprovado/);
  assert.ok(message.text.includes('Olá, Ana Souza!'));
  // A barra do fim não pode virar "//pt-br/painel".
  assert.ok(message.text.includes('https://inovisao.exemplo.br/pt-br/painel'));
  assert.ok(message.html.startsWith('<p>'));
});

test('without the site address, no broken link is invented', () => {
  const message = approvalEmail('', undefined);
  assert.ok(message.text.startsWith('Olá!'));
  assert.ok(!message.text.includes('http'));
});
