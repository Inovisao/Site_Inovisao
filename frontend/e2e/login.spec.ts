import { expect, test } from '@playwright/test';

/*
 * Entrada do portal: a gaveta que abre pela direita.
 *
 * Não há mais item "Login" no menu — quem quer entrar vai ao Portal de
 * integrantes, e é a própria página do portal que pede a identificação. O teste
 * percorre esse caminho e confere o que importa na gaveta: os dois modos de
 * entrar, o foco preso e o fechamento sem deixar a página travada.
 */

const abrir = async (page: import('@playwright/test').Page) => {
  await page.goto('/pt-br/painel');
  await page.getByRole('button', { name: 'Abrir login' }).click();
  return page.getByRole('dialog');
};

test('o menu leva ao portal, sem um item de login à parte', async ({ page }) => {
  await page.goto('/pt-br');

  // Logo depois de carregar, o menu ainda pode não ter "acordado" (hidratação):
  // um clique cedo demais se perde. Clica de novo até o menu abrir.
  const menu = page.getByRole('menu');
  await expect(async () => {
    if (!(await menu.isVisible())) await page.getByRole('button', { name: 'Abrir menu' }).click();
    await expect(menu).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 10_000 });

  await expect(menu.getByRole('menuitem', { name: 'Portal de integrantes' })).toHaveAttribute('href', '/pt-br/painel');
  await expect(menu.getByRole('menuitem', { name: 'Login' })).toHaveCount(0);
});

// O servidor diz o que está configurado, e a entrada só oferece o que funciona.
const comEntradas = (page: import('@playwright/test').Page, google: boolean, email: boolean) =>
  page.route('**/api/session/options', (rota) => rota.fulfill({ json: { confirmation: false, google, email } }));

test('a entrada do portal abre pela direita com os dois caminhos', async ({ page }) => {
  await comEntradas(page, true, true);
  const painel = await abrir(page);

  await expect(painel).toBeVisible();
  await expect(painel.getByRole('heading', { name: 'Portal de integrantes' })).toBeVisible();
  // Entrada pelo Google: um link para o Strapi, não um botão que não leva a nada.
  await expect(painel.getByRole('link', { name: 'Entrar com o Google' })).toHaveAttribute(
    'href',
    /\/api\/connect\/google$/,
  );
  await expect(painel.getByLabel('E-mail ou usuário', { exact: true })).toBeFocused();
  await expect(painel.getByRole('button', { name: 'Avançar' })).toBeVisible();
});

test('a entrada fecha com Esc e devolve a página', async ({ page }) => {
  const painel = await abrir(page);
  await expect(painel).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(painel).toBeHidden();
  // A rolagem da página volta: o painel trava o corpo enquanto está aberto.
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).not.toBe('hidden');
});

test('usuário ou senha errados avisam, em vez de falhar calados', async ({ page }) => {
  const painel = await abrir(page);

  await painel.getByLabel('E-mail ou usuário', { exact: true }).fill('ninguem');
  await painel.getByLabel('Senha', { exact: true }).fill('senha-errada');
  await painel.getByRole('button', { name: 'Avançar' }).click();

  await expect(painel.getByRole('alert')).toHaveText('Usuário ou senha inválidos.');
});

test('sem Google nem e-mail configurados, a entrada não oferece o que falharia', async ({ page }) => {
  await comEntradas(page, false, false);
  const painel = await abrir(page);

  await expect(painel.getByRole('button', { name: 'Avançar' })).toBeVisible();
  await expect(painel.getByRole('link', { name: 'Entrar com o Google' })).toHaveCount(0);
  await painel.getByRole('button', { name: 'Esqueceu a senha?' }).click();
  await expect(painel.getByRole('button', { name: 'Enviar o link' })).toHaveCount(0);
});

test('esqueci a senha pede o e-mail sem dizer quem tem conta', async ({ page }) => {
  await comEntradas(page, false, true);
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
  await expect(page.getByRole('status')).toHaveText('Abra esta página pelo link que você recebeu.');
});

test('um código inválido avisa, em vez de travar a página', async ({ page }) => {
  await page.goto('/pt-br/redefinir-senha?code=codigo-que-nao-existe');

  // Senha que cumpre as regras: o que tem de falhar aqui é o código, não a senha.
  await page.getByLabel('Nova senha').fill('Senha-Nova#123');
  await page.getByLabel('Confirme a senha').fill('Senha-Nova#123');
  await page.getByRole('button', { name: 'Salvar senha' }).click();

  await expect(page.getByRole('alert')).toHaveText('Este link expirou ou já foi usado. Peça um novo.');
});

test('a nova senha fraca é recusada antes de ir ao servidor', async ({ page }) => {
  await page.goto('/pt-br/redefinir-senha?code=qualquer');

  await page.getByLabel('Nova senha').fill('senhafraca');
  await page.getByLabel('Confirme a senha').fill('senhafraca');
  await page.getByRole('button', { name: 'Salvar senha' }).click();

  await expect(page.getByRole('alert')).toHaveText(
    'A senha precisa ter pelo menos 8 caracteres, uma letra maiúscula, um número e um símbolo (por exemplo, ! # $ @).',
  );
});
