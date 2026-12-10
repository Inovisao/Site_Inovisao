import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { SESSOES } from './sessoes';

/*
 * Acessibilidade das telas que mais gente usa.
 *
 * O site é de um laboratório de universidade pública em convênio: tem gente
 * lendo por teclado, por leitor de tela e com pouca visão. Aqui a verificação é
 * automática — ela não cobre tudo, mas pega o que é objetivo: contraste,
 * rótulo de campo, nome de botão, ordem de cabeçalho, estrutura de página.
 *
 * Falha só em "serious" e "critical": alertas menores viram ruído e ninguém
 * mais olha o resultado.
 */

const GRAVES = ['serious', 'critical'];

const analisar = async (page: import('@playwright/test').Page, caminho: string) => {
  await page.goto(caminho);
  await page.waitForLoadState('networkidle');

  const resultado = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const graves = resultado.violations.filter((v) => GRAVES.includes(v.impact ?? ''));

  // A mensagem precisa dizer o que consertar, não só que falhou.
  const detalhe = graves
    .map(
      (v) =>
        `${v.id} (${v.impact}): ${v.help}\n` +
        v.nodes
          .slice(0, 3)
          .map((no) => `   • ${no.html.slice(0, 160)}\n     ${no.failureSummary?.replace(/\n/g, ' ')}`)
          .join('\n'),
    )
    .join('\n');
  expect(graves, `${caminho}:\n${detalhe}`).toEqual([]);
};

for (const caminho of ['/pt-br', '/pt-br/integrantes', '/pt-br/projetos', '/pt-br/publicacoes', '/pt-br/cadastro']) {
  test(`sem barreira grave em ${caminho}`, async ({ page }) => {
    await analisar(page, caminho);
  });
}

test.describe('portal', () => {
  test.use({ storageState: SESSOES.integrante });

  test('sem barreira grave no painel', async ({ page }) => {
    await analisar(page, '/pt-br/painel');
  });
});
