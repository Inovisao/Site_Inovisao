import { expect, test, type Page } from '@playwright/test';
import { comToken, SESSOES } from './sessoes';

const API = process.env.E2E_API_URL ?? 'http://localhost:1337';

/*
 * Envios e revisões: quem não é Host cadastra e corrige projetos e publicações,
 * e o pedido que chega à auditoria traz só o que a pessoa mudou de verdade.
 */

const menuDoPainel = (page: Page) => page.getByRole('navigation', { name: 'Seções do painel' });

const abrir = async (page: Page, secao: RegExp) => {
  await page.goto('/pt-br/painel');
  await menuDoPainel(page).getByRole('button', { name: secao }).click();
  // O menu aberto cobre o começo do conteúdo enquanto o ponteiro está nele.
  await page.mouse.move(1100, 400);
};

test('foto que sumiu do servidor dá lugar às iniciais', async ({ page }) => {
  // No disco (uploads) ou no banco (api/arquivos): o arquivo não existe mais.
  await page.route(/\/(uploads|api\/arquivos)\//, (rota) => rota.fulfill({ status: 404 }));
  await page.goto('/pt-br/integrantes');
  const retrato = page.getByRole('img', { name: /Hemerson/ }).first();
  // A foto é trocada no meio da rolagem, quando falha: por isso a nova tentativa.
  await expect(async () => {
    await retrato.scrollIntoViewIfNeeded({ timeout: 1000 });
    await expect(retrato).toHaveText(/^[A-Z]{1,2}$/, { timeout: 1000 });
  }).toPass();
  await expect(page.locator('img:is([src*="/uploads/"], [src*="/api/arquivos/"]):visible')).toHaveCount(0);
});

test.describe('coordenador', () => {
  test.use({ storageState: SESSOES.coordenador });

  test('envia um projeto, que entra pendente, e pode excluí-lo', async ({ page }) => {
    const titulo = `Projeto enviado ${Date.now()}`;
    await abrir(page, /Projetos/);
    await expect(page.getByRole('heading', { name: 'Meus envios' })).toBeVisible();

    await page.getByRole('button', { name: 'Novo projeto' }).click();
    await page.getByLabel(/^Título/).first().fill(titulo);
    await page.getByRole('button', { name: /^(Salvar|Cadastrar)/ }).first().click();

    const linha = page.locator('li', { has: page.getByRole('button', { name: 'Excluir' }) }).filter({ hasText: titulo });
    await expect(linha).toContainText('Pendente');

    page.once('dialog', (aviso) => void aviso.accept());
    await linha.getByRole('button', { name: 'Excluir' }).click();
    await expect(linha).toHaveCount(0);
  });

  test('no celular, os envios cabem na tela', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/pt-br/painel');
    await menuDoPainel(page).getByRole('button', { name: /Projetos/ }).click();
    const caixa = page.locator('article', { has: page.getByRole('button', { name: 'Novo projeto' }) });
    await expect(caixa).toBeVisible();
    const borda = await caixa.boundingBox();
    expect(borda!.x + borda!.width).toBeLessThanOrEqual(390);
  });

  test('a barra de andamento cresce do zero, sem nascer cheia', async ({ page }) => {
    // Nos dados de demonstração o andamento é 0%: qualquer largura é defeito.
    await page.addInitScript(() => {
      const janela = window as unknown as { maior: number };
      janela.maior = 0;
      const medir = () => {
        const barra = document.querySelector('#dashboard-projects [role="progressbar"][aria-valuenow="0"] > div');
        if (barra) janela.maior = Math.max(janela.maior, barra.getBoundingClientRect().width);
        requestAnimationFrame(medir);
      };
      medir();
    });
    await abrir(page, /Projetos/);
    await expect(page.getByText('0% concluído').first()).toBeVisible();
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => (window as unknown as { maior: number }).maior)).toBeLessThan(2);
  });

  test('a revisão traz só o que mudou, reabre de onde parou e some se a edição for desfeita', async ({ page, request }) => {
    const token = comToken('coordenador');
    const sessao = await (await request.get(`${API}/api/session/me`, token)).json();
    type Projeto = {
      documentId: string;
      title: string;
      summary: string;
      submissionStatus: string;
      submittedByUsername?: string;
      owner?: { documentId: string };
      team?: Array<{ documentId: string }>;
      pendingChanges?: { fields: Record<string, unknown> } | null;
    };
    const projetos = async () =>
      (await (await request.get(`${API}/api/projects?populate=*&pagination[pageSize]=100`, token)).json()).data as Projeto[];
    const alvo = (await projetos()).find(
      (projeto) => projeto.submissionStatus === 'approved' && projeto.submittedByUsername === sessao.username,
    )!;
    expect(alvo, 'os dados de demonstração têm um projeto aprovado do coordenador').toBeTruthy();

    const gravar = async (summary: string) => {
      // O mesmo corpo que o formulário envia: as relações vão sempre, mudadas ou não.
      const data = {
        summary,
        owner: { set: alvo.owner ? [alvo.owner.documentId] : [] },
        team: { set: (alvo.team ?? []).map((pessoa) => pessoa.documentId).reverse() },
      };
      expect((await request.put(`${API}/api/projects/${alvo.documentId}`, { data: { data }, ...token })).ok()).toBeTruthy();
      return (await projetos()).find((projeto) => projeto.documentId === alvo.documentId)!;
    };

    try {
      const editado = await gravar('Resumo em análise');
      expect(editado.summary, 'o que está no ar não muda').toBe(alvo.summary);
      expect(editado.pendingChanges?.fields).toEqual({ summary: 'Resumo em análise' });

      await abrir(page, /Projetos/);
      const linha = page.locator('li', { has: page.getByRole('button', { name: 'Excluir' }) }).filter({ hasText: alvo.title });
      await expect(linha).toContainText('Edição em análise');
      await linha.getByRole('button', { name: 'Editar' }).click();
      await expect(page.getByLabel(/^Resumo/).first()).toHaveValue('Resumo em análise');
    } finally {
      const desfeito = await gravar(alvo.summary);
      expect(desfeito.pendingChanges ?? null, 'desfazer a edição tira o pedido da fila').toBeNull();
    }
  });
});

test.describe('host', () => {
  test.use({ storageState: SESSOES.host });

  test('define o orientador de uma pessoa pela tela', async ({ page, request }) => {
    const token = comToken('host');
    const pessoas = async () =>
      (await (await request.get(`${API}/api/members?populate=*&pagination[pageSize]=100`, token)).json()).data as Array<{
        documentId: string;
        name: string;
        advisor?: { documentId: string; name: string } | null;
      }>;
    // Quem já tem orientador: tirar e devolver não altera o resto da suíte.
    const alvo = (await pessoas()).find((pessoa) => pessoa.advisor)!;
    const salvo = async () => (await pessoas()).find((pessoa) => pessoa.documentId === alvo.documentId)?.advisor?.documentId;

    const escolher = async (valor: string) => {
      await page.locator('li', { hasText: alvo.name }).getByRole('button', { name: 'Editar' }).first().click();
      await page.getByLabel(/^Orientador/).selectOption(valor);
      await page.getByRole('button', { name: /^Salvar/ }).first().click();
      await expect(page.getByLabel(/^Orientador/)).toHaveCount(0);
    };

    await abrir(page, /Cadastros/);
    await page.getByRole('tab', { name: /Integrantes/ }).click();
    try {
      await escolher('');
      expect(await salvo()).toBeUndefined();
      await escolher(alvo.advisor!.documentId);
      expect(await salvo()).toBe(alvo.advisor!.documentId);
    } finally {
      await request.put(`${API}/api/members/${alvo.documentId}`, {
        data: { data: { advisor: { set: [alvo.advisor!.documentId] } } },
        ...token,
      });
    }
  });
});
