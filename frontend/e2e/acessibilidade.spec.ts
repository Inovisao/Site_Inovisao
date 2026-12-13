import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { abrirAbaDaTrilha, comToken, SESSOES } from './sessoes';

const API = process.env.E2E_API_URL ?? 'http://localhost:1337';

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

const analisar = async (page: import('@playwright/test').Page, caminho: string, abrir?: () => Promise<void>, escopo?: string) => {
  await page.goto(caminho);
  await page.waitForLoadState('networkidle');
  // Seções do portal só existem no DOM depois de abertas.
  if (abrir) await abrir();

  // Com escopo, analisa só aquela parte: a trilha inteira mais o resto do
  // portal estourava o tempo com a suíte em paralelo, e o painel já tem o seu
  // próprio teste.
  const construtor = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']);
  const resultado = await (escopo ? construtor.include(escopo) : construtor).analyze();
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

  test('sem barreira grave na trilha', async ({ page, request }) => {
    // A tela mais densa do portal, analisada inteira pelo axe: sozinho leva
    // segundos, mas com a suíte toda em paralelo não cabe no tempo padrão.
    test.slow();
    /*
     * A trilha fica fora do que o teste do painel alcança: ela só entra no DOM
     * depois do clique. É a tela mais densa do portal — editor de código,
     * terminal, grupos de exercício, cartões de curso — e era justamente a que
     * ninguém estava verificando.
     */
    /*
     * Com um exercício cadastrado, a verificação alcança o editor de código, o
     * terminal e o título do grupo. Só o exercício: cadastrar um módulo tiraria
     * a trilha de demonstração do ar para os testes que rodam ao lado deste.
     */
    const coordenador = comToken('coordenador');
    const titulo = `Exercício acessível ${Date.now()}`;
    const criado = await request.post(`${API}/api/trail-exercises`, {
      data: {
        data: {
          title: titulo,
          language: 'python',
          statement: 'Imprima 1.',
          starterCode: 'print(1)',
          expectedOutput: '1',
          displayOrder: 1,
        },
      },
      ...coordenador,
    });
    expect(criado.ok(), `cadastrar o exercício (HTTP ${criado.status()})`).toBeTruthy();
    const exercicioId = (await criado.json()).data.documentId;

    try {
      await analisar(
        page,
        '/pt-br/painel',
        async () => {
          await abrirAbaDaTrilha(page, { conteudo: /Exercícios/ });
          await expect(page.getByRole('heading', { name: titulo })).toBeVisible();
        },
        '#dashboard-trail',
      );
    } finally {
      await request.delete(`${API}/api/trail-exercises/${exercicioId}`, coordenador);
    }
  });
});
