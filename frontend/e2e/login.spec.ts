import { expect, test } from '@playwright/test';

/*
 * Painel de login: a gaveta que abre pela direita.
 *
 * É a porta de entrada do portal e vive fora das páginas (fica no header, em
 * todas elas), então o teste confere o que importa: abre, oferece os dois
 * caminhos de entrada, prende o foco e fecha sem deixar a página travada.
 */

const abrir = async (page: import('@playwright/test').Page) => {
  await page.goto('/pt-br');
  await page.getByRole('button', { name: 'Abrir menu' }).click();
  await page.getByRole('menuitem', { name: 'Login' }).click();
  return page.getByRole('dialog');
};

test('o login abre pela direita com os dois caminhos de entrada', async ({ page }) => {
  const painel = await abrir(page);

  await expect(painel).toBeVisible();
  await expect(painel.getByRole('heading', { name: 'Login' })).toBeVisible();
  // Entrada pelo Google: um link para o Strapi, não um botão que não leva a nada.
  await expect(painel.getByRole('link', { name: 'Entrar com o Google' })).toHaveAttribute(
    'href',
    /\/api\/connect\/google$/,
  );
  await expect(painel.getByLabel('Usuário', { exact: true })).toBeFocused();
  await expect(painel.getByRole('button', { name: 'Avançar' })).toBeVisible();
});

test('o login fecha com Esc e devolve a página', async ({ page }) => {
  const painel = await abrir(page);
  await expect(painel).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(painel).toBeHidden();
  // A rolagem da página volta: o painel trava o corpo enquanto está aberto.
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).not.toBe('hidden');
});

test('usuário ou senha errados avisam, em vez de falhar calados', async ({ page }) => {
  const painel = await abrir(page);

  await painel.getByLabel('Usuário', { exact: true }).fill('ninguem');
  await painel.getByLabel('Senha', { exact: true }).fill('senha-errada');
  await painel.getByRole('button', { name: 'Avançar' }).click();

  await expect(painel.getByRole('alert')).toHaveText('Usuário ou senha inválidos.');
});

test('esqueci a senha pede o e-mail sem dizer quem tem conta', async ({ page }) => {
  const painel = await abrir(page);

  await painel.getByRole('button', { name: 'Esqueceu a senha?' }).click();
  await expect(painel.getByRole('heading', { name: 'Esqueceu a senha?' })).toBeVisible();

  await painel.getByLabel('E-mail').fill('ninguem@exemplo.br');
  await painel.getByRole('button', { name: 'Enviar o link' }).click();

  // A mensagem é a mesma exista ou não a conta: confirmar entregaria quem é do laboratório.
  await expect(painel.getByRole('status')).toHaveText('Se existir uma conta com esse e-mail, o link está a caminho.');

  await painel.getByRole('button', { name: 'Voltar ao login' }).click();
  await expect(painel.getByRole('button', { name: 'Avançar' })).toBeVisible();
});

test('a página de nova senha explica quando o link não traz o código', async ({ page }) => {
  await page.goto('/pt-br/redefinir-senha');

  await expect(page.getByRole('heading', { name: 'Escolha uma nova senha', level: 1 })).toBeVisible();
  await expect(page.getByRole('status')).toHaveText('Abra esta página pelo link que enviamos por e-mail.');
});

test('um código inválido avisa, em vez de travar a página', async ({ page }) => {
  await page.goto('/pt-br/redefinir-senha?code=codigo-que-nao-existe');

  await page.getByLabel('Nova senha').fill('senha-nova-123');
  await page.getByLabel('Confirme a senha').fill('senha-nova-123');
  await page.getByRole('button', { name: 'Salvar senha' }).click();

  await expect(page.getByRole('alert')).toHaveText('Este link expirou ou já foi usado. Peça um novo.');
});
