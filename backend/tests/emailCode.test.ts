import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkCode, encodeCode, generateCode, MAX_CODE_ATTEMPTS } from '../src/utils/emailCode';
import { isStrongPassword } from '../src/utils/passwordPolicy';

/*
 * Confirmação de e-mail por código: seis dígitos, com prazo e com limite de
 * tentativas — sem os dois, um código curto se adivinha.
 */

const NOW = 1_700_000_000_000;
const token = (attempts = 0, expiresAt = NOW + 60_000) => encodeCode({ code: '042317', expiresAt, attempts });

test('the code always has six digits, leading zeros included', () => {
  for (let i = 0; i < 200; i += 1) assert.match(generateCode(), /^\d{6}$/);
});

test('the right code confirms', () => {
  assert.deepEqual(checkCode(token(), '042317', NOW), { result: 'ok' });
});

test('a wrong code counts the attempt', () => {
  assert.deepEqual(checkCode(token(), '000000', NOW), { result: 'wrong', token: token(1) });
});

test('after the last attempt even the right code stops working', () => {
  assert.deepEqual(checkCode(token(MAX_CODE_ATTEMPTS - 1), '111111', NOW), { result: 'locked' });
  assert.deepEqual(checkCode(token(MAX_CODE_ATTEMPTS), '042317', NOW), { result: 'locked' });
});

test('an expired code, or none at all, asks for a new one', () => {
  assert.deepEqual(checkCode(token(0, NOW - 1), '042317', NOW), { result: 'expired' });
  assert.deepEqual(checkCode(null, '042317', NOW), { result: 'expired' });
  // O token longo do link antigo do Strapi não é um código.
  assert.deepEqual(checkCode('a3f9c2e1b0d4', '042317', NOW), { result: 'expired' });
});

test('passwords need 8 characters, an uppercase letter, a number and a symbol', () => {
  assert.equal(isStrongPassword('Senha12!'), true);
  // 7 caracteres já não bastam.
  assert.equal(isStrongPassword('Senha1!'), false, 'curta demais');
  assert.equal(isStrongPassword('senha12!'), false, 'sem maiúscula');
  assert.equal(isStrongPassword('Senhaaa!'), false, 'sem número');
  assert.equal(isStrongPassword('Senha123'), false, 'sem símbolo');
  assert.equal(isStrongPassword(undefined), false);
});
