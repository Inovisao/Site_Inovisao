import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advancedSettings } from '../src/utils/authSettings';

/*
 * Confirmação de e-mail no cadastro. As opções moram no banco, então quem decide
 * é o ambiente e a subida aplica — e o que já estava configurado tem de
 * sobreviver, porque o papel padrão das novas contas mora na mesma chave.
 */

test('the environment turns confirmation on and points back to the site', () => {
  const settings = advancedSettings(
    { default_role: 'candidate' },
    { confirmation: 'true', siteUrl: 'https://inovisao.exemplo.br/' },
  );

  assert.equal(settings.email_confirmation, true);
  // A barra do fim não pode virar "//pt-br/painel".
  assert.equal(settings.email_confirmation_redirection, 'https://inovisao.exemplo.br/pt-br/painel');
  assert.equal(settings.default_role, 'candidate', 'o papel padrão das novas contas não pode ser perdido');
});

test('without the variable, registration keeps working without e-mail', () => {
  assert.equal(advancedSettings({}, {}).email_confirmation, false);
  // Sem endereço do site não inventamos URL de retorno.
  assert.ok(!('email_confirmation_redirection' in advancedSettings({}, { confirmation: 'true' })));
});

test('two accounts can never share one e-mail', () => {
  assert.equal(advancedSettings({ unique_email: false }, {}).unique_email, true);
});

test('the password reset link points at the site, not at the admin', () => {
  const settings = advancedSettings({}, { siteUrl: 'https://inovisao.exemplo.br' });

  assert.equal(settings.email_reset_password, 'https://inovisao.exemplo.br/pt-br/redefinir-senha');
  // Sem endereço do site, não inventamos link nenhum.
  assert.ok(!('email_reset_password' in advancedSettings({}, {})));
});
