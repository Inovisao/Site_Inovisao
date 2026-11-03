import { expect, test } from '@playwright/test';
import { SESSOES } from './sessoes';

/*
 * Página de cadastro: tela cheia, sem a barra de navegação, com o aviso de que
 * a conta é só para integrantes. O aviso entra sozinho pouco depois da página
 * carregar; quem é integrante fecha e segue, quem quer fazer parte vai para a
 * área de candidato.
 */

test('o cadastro abre em tela cheia e avisa que é só para integrantes', async ({ page }) => {
  await page.goto('/pt-br/cadastro');

  await expect(page.getByRole('link', { name: 'Voltar ao início' })).toHaveAttribute('href', '/pt-br');
  await expect(page.getByRole('navigation', { name: 'Navegação principal' })).toHaveCount(0);

  const aviso = page.getByRole('dialog', { name: 'Área exclusiva para integrantes do Inovisão' });
  await expect(aviso).toBeVisible({ timeout: 5000 });
  await expect(aviso.getByRole('link', { name: 'Quero fazer parte do Inovisão' })).toHaveAttribute(
    'href',
    '/pt-br/painel?candidate=1',
  );

  await aviso.getByRole('button', { name: 'Sou integrante' }).click();
  await expect(aviso).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Criar conta', level: 2 })).toBeVisible();
});

test('a senha só é aceita quando cumpre todas as regras', async ({ page }) => {
  await page.goto('/pt-br/cadastro');
  await page.getByRole('button', { name: 'Sou integrante' }).click({ timeout: 5000 });

  await page.getByLabel('Nome', { exact: true }).fill('Teste');
  await page.getByLabel('Sobrenome', { exact: true }).fill('Regras');
  await page.getByLabel('E-mail', { exact: true }).fill('teste.regras@exemplo.br');
  await page.getByLabel('Senha', { exact: true }).fill('senhafraca');
  await page.getByLabel('Confirmar senha', { exact: true }).fill('senhafraca');
  await page.getByRole('button', { name: 'Criar conta' }).click();

  await expect(page.getByRole('alert')).toHaveText('A senha ainda não cumpre todas as regras indicadas.');
});

test.describe('candidata com cadastro enviado', () => {
  test.use({ storageState: SESSOES.candidata });

  test('o painel leva de volta ao cadastro, na etapa 4, enquanto a análise não sai', async ({ page }) => {
    await page.goto('/pt-br/painel');

    await expect(page).toHaveURL(/\/pt-br\/cadastro$/);
    await expect(page.getByRole('heading', { name: 'Cadastro em análise', level: 2 })).toBeVisible();
    // A etapa atual da trilha à esquerda é a 4, e o aviso de "só integrantes" não aparece.
    await expect(page.locator('[aria-current=step]')).toContainText('Aguarde a análise');
    await expect(page.getByRole('dialog')).toHaveCount(0);

    // Editar abre o questionário (etapa 3) já preenchido.
    await page.getByRole('button', { name: 'Editar cadastro' }).click();
    await expect(page.getByRole('heading', { name: 'Edite seu cadastro', level: 2 })).toBeVisible();
    await expect(page.locator('[data-member-field=name] input')).not.toHaveValue('');
  });
});
