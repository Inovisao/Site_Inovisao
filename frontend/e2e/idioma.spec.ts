import { expect, test } from '@playwright/test';

/*
 * Troca de idioma: a página equivalente, no outro idioma, sem perder o lugar.
 * A transição mantém as ilhas vivas (transition:persist), então o teste
 * confere o destino e o conteúdo traduzido.
 */

test('a bandeira leva à página equivalente no outro idioma', async ({ page }) => {
  await page.goto('/pt-br/publicacoes');
  await page.getByRole('link', { name: 'Mudar idioma para inglês' }).click();

  await expect(page).toHaveURL(/\/publications$/);
  await expect(page.getByRole('heading', { name: 'Publications', level: 1 })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Journal articles' })).toBeVisible();
});
