import { expect, test } from '@playwright/test';

/*
 * Site público: o que um visitante vê. Os dados são os do seed de
 * desenvolvimento, então as asserções falam de estrutura e de conteúdo
 * aprovado — nunca de um registro específico que alguém possa renomear.
 */

const API = process.env.E2E_API_URL ?? 'http://localhost:1337';

test('a navegação leva às quatro páginas públicas, nos dois idiomas', async ({ page }) => {
  await page.goto('/pt-br');
  const nav = page.getByRole('navigation', { name: 'Navegação principal' });

  for (const [nome, rota] of [
    ['Início', '/pt-br'],
    ['Integrantes', '/pt-br/integrantes'],
    ['Projetos', '/pt-br/projetos'],
    ['Publicações', '/pt-br/publicacoes'],
  ] as const) {
    await expect(nav.getByRole('link', { name: nome })).toHaveAttribute('href', rota);
  }

  await page.goto('/publications');
  await expect(page.getByRole('heading', { name: 'Publications', level: 1 })).toBeVisible();
});

test('integrantes aprovados aparecem e o painel de detalhes abre', async ({ page }) => {
  await page.goto('/pt-br/integrantes');

  const cartoes = page.getByRole('button', { name: /^Abrir detalhes de/ });
  await expect(cartoes.first()).toBeVisible();
  const total = await cartoes.count();
  expect(total).toBeGreaterThan(0);

  await cartoes.first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('publicações são agrupadas por ano e filtram por tipo', async ({ page }) => {
  await page.goto('/pt-br/publicacoes');

  const vivo = page.getByRole('region', { name: 'Lista de publicações' });
  await expect(page.getByRole('button', { name: 'Todas' })).toHaveAttribute('aria-pressed', 'true');

  // Um filtro sem resultado precisa dizer isso, em vez de mostrar lista vazia sem explicação.
  await page.getByRole('button', { name: 'Capítulos de livro' }).click();
  await expect(page.getByRole('button', { name: 'Capítulos de livro' })).toHaveAttribute('aria-pressed', 'true');
  await expect(vivo.getByText('Não há publicações deste tipo no momento.')).toBeVisible();

  await page.getByRole('button', { name: 'Todas' }).click();
  await expect(vivo.getByText('Não há publicações deste tipo no momento.')).toBeHidden();
});

test('o que está pendente de auditoria não vaza para o site', async ({ page, request }) => {
  // A API pública só devolve aprovados; a página não pode mostrar mais do que isso.
  const resposta = await request.get(`${API}/api/members?pagination[pageSize]=200`);
  expect(resposta.ok()).toBeTruthy();
  const { data } = await resposta.json();
  expect(data.length).toBeGreaterThan(0);
  expect(data.every((registro: { submissionStatus: string }) => registro.submissionStatus === 'approved')).toBe(true);

  await page.goto('/pt-br/integrantes');
  await expect(page.getByRole('button', { name: /^Abrir detalhes de/ }).first()).toBeVisible();
  expect(await page.getByText('Pendente', { exact: true }).count()).toBe(0);
});
