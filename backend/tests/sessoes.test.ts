import assert from 'node:assert/strict';
import { test } from 'node:test';
import { codigoNoPrazo, marcarTroca, sessaoValeu } from '../src/utils/sessoes';
import { podeEnviar } from '../src/extensions/upload/strapi-server';

const agora = new Date('2026-12-17T12:00:00.700Z');
const segundos = Math.floor(agora.getTime() / 1000);

test('trocar a senha encerra as sessões anteriores, menos a da própria troca', () => {
  const data: Record<string, unknown> = { password: 'x' };
  marcarTroca(data, agora);
  assert.equal(sessaoValeu(segundos - 1, data.sessoesDesde), false);
  assert.equal(sessaoValeu(segundos, data.sessoesDesde), true);
  assert.equal(sessaoValeu(undefined, data.sessoesDesde), false);
  // Conta que nunca trocou a senha segue dentro.
  assert.equal(sessaoValeu(segundos - 1, null), true);
});

test('outras gravações na conta não mexem nas sessões', () => {
  const data: Record<string, unknown> = { blocked: true, resetPasswordToken: null };
  marcarTroca(data, agora);
  assert.deepEqual(Object.keys(data), ['blocked', 'resetPasswordToken']);
});

test('o código de acesso vale 7 dias, e código sem prazo não vale', () => {
  const data: Record<string, unknown> = { resetPasswordToken: 'abc' };
  marcarTroca(data, agora);
  const dia = 24 * 60 * 60 * 1000;
  assert.equal(codigoNoPrazo(data.codigoValidoAte, agora.getTime() + 6 * dia), true);
  assert.equal(codigoNoPrazo(data.codigoValidoAte, agora.getTime() + 8 * dia), false);
  assert.equal(codigoNoPrazo(null), false);
});

test('uma conta não envia fotos sem limite', () => {
  for (let n = 0; n < 30; n += 1) assert.equal(podeEnviar(1, 1, 0), true);
  assert.equal(podeEnviar(1, 1, 1000), false);
  assert.equal(podeEnviar(2, 1, 1000), true);
  assert.equal(podeEnviar(1, 1, 60 * 60 * 1000 + 1), true);
});
