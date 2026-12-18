import { expect, test } from '@playwright/test';
import { comToken, SESSOES } from './sessoes';

const API = process.env.E2E_API_URL ?? 'http://localhost:1337';

/*
 * Defeitos encontrados na auditoria de 16/12/2026 (docs/plano-melhorias-por-area.md),
 * um teste para cada um que dá para ver no navegador.
 */

const menuDoPainel = (page: import('@playwright/test').Page) =>
  page.getByRole('navigation', { name: 'Seções do painel' });

test('registro em análise não sai de carona dentro de um aprovado', async ({ request }) => {
  const host = comToken('host');
  const marca = `sigiloso-${Date.now()}`;
  const membros = await (await request.get(`${API}/api/members`)).json();
  const aprovado = membros.data[0].documentId;

  const criado = await request.post(`${API}/api/projects`, {
    data: {
      data: { title: marca, summary: marca, description: marca, category: 'appliedResearch', owner: aprovado, team: [aprovado] },
    },
    ...comToken('integrante'),
  });
  expect(criado.ok(), `o projeto deveria ser criado (HTTP ${criado.status()}): ${await criado.text()}`).toBeTruthy();
  const { documentId, submissionStatus } = (await criado.json()).data;

  try {
    expect(submissionStatus).toBe('pending');
    for (const caminho of [
      '/api/members?populate=*&pagination[pageSize]=100',
      '/api/members?populate[projects][fields][0]=title&populate[ownedProjects][fields][0]=title',
      `/api/projects/${documentId}`,
      // O roteador aceita maiúsculas; a proteção precisa aceitar também.
      '/API/members?populate=*&pagination[pageSize]=100',
    ]) {
      const resposta = await request.get(`${API}${caminho}`);
      expect(await resposta.text(), `vazou em ${caminho}`).not.toContain(marca);
    }
  } finally {
    await request.delete(`${API}/api/projects/${documentId}`, host);
  }
});

test('o visitante não deduz o parecer filtrando por ele', async ({ request }) => {
  for (const consulta of [
    'filters[reviewNote][$contains]=a',
    'filters[projects][submissionStatus][$eq]=pending',
    'sort=owner.name',
    '_q=a',
  ]) {
    for (const raiz of ['/api', '/API']) {
      const resposta = await request.get(`${API}${raiz}/members?${consulta}`);
      expect(resposta.status(), `${raiz} ${consulta}`).toBe(400);
    }
    // Ter conta não muda nada: só o Host consulta esses campos.
    const comConta = await request.get(`${API}/api/members?${consulta}`, comToken('integrante'));
    expect(comConta.status(), `com conta: ${consulta}`).toBe(400);
  }
});

test('a agenda interna não é pública', async ({ request }) => {
  expect([401, 403]).toContain((await request.get(`${API}/api/events`)).status());
  expect((await request.get(`${API}/api/events`, comToken('integrante'))).ok()).toBeTruthy();
});

test('o link de uma pessoa abre a página já no cartão dela', async ({ page }) => {
  await page.goto('/pt-br/integrantes');
  const cartoes = page.getByRole('button', { name: /Abrir detalhes de/ });
  await expect(cartoes.first()).toBeVisible();
  // O último da página é o que fica fora da tela sem a rolagem.
  const ancora = await cartoes.last().evaluate((cartao) => cartao.id || cartao.closest('[id]')?.id);
  expect(ancora).toBeTruthy();

  await page.goto('about:blank');
  await page.goto(`/pt-br/integrantes#${ancora}`);
  await expect(page.locator(`[id="${ancora}"]`)).toBeInViewport();
});

test('no celular, a página não baixa imagem pesada', async ({ browser }) => {
  // O símbolo e a foto do topo somavam 1,2 MB: numa rede de celular, segundos de
  // espera antes de qualquer conteúdo.
  const contexto = await browser.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 3 });
  const page = await contexto.newPage();
  const pesadas: string[] = [];
  page.on('response', async (resposta) => {
    if (!resposta.url().includes('/imagens/')) return;
    const bytes = (await resposta.body().catch(() => Buffer.alloc(0))).length;
    if (bytes > 200_000) pesadas.push(`${resposta.url()} (${Math.round(bytes / 1024)} KB)`);
  });
  for (const rota of ['/pt-br', '/pt-br/projetos']) await page.goto(rota, { waitUntil: 'networkidle' });
  expect(pesadas).toEqual([]);
  await contexto.close();
});

test('sem conexão, o login não acusa a senha', async ({ page }) => {
  await page.route(`${API}/api/auth/local`, (rota) => rota.abort());
  await page.goto('/pt-br/painel');
  await page.getByRole('button', { name: 'Abrir login' }).click();
  const painel = page.getByRole('dialog');
  await painel.getByLabel('E-mail ou usuário', { exact: true }).fill('demo.integrante');
  await painel.getByLabel('Senha', { exact: true }).fill('qualquer-senha');
  await painel.getByRole('button', { name: 'Avançar' }).click();

  await expect(painel.getByText('Não conseguimos falar com o servidor')).toBeVisible();
  await expect(painel.getByText('Usuário ou senha inválidos.')).toBeHidden();
});

test('sem os dados, a Home não afirma que o laboratório tem zero pessoas', async ({ page }) => {
  await page.route(`${API}/api/**`, (rota) => rota.abort());
  await page.goto('/pt-br');
  await page.waitForTimeout(1500);
  const numeros = await page.locator('main').getByText(/^0$/).count();
  expect(numeros).toBe(0);
});

test('a espera longa é explicada em vez de parecer travada', async ({ page }) => {
  await page.route(`${API}/api/projects**`, async (rota) => {
    await new Promise((pronto) => setTimeout(pronto, 8000));
    await rota.continue().catch(() => undefined);
  });
  await page.goto('/pt-br/projetos');
  await expect(page.getByText('O servidor estava em repouso')).toBeVisible({ timeout: 8000 });
  await expect(page.getByText('O servidor estava em repouso')).toBeHidden({ timeout: 10_000 });
});

test('servidor acordando: a página insiste sozinha em vez de mostrar erro', async ({ page }) => {
  let tentativas = 0;
  await page.route(`${API}/api/projects**`, async (rota) => {
    tentativas += 1;
    if (tentativas === 1) return rota.abort();
    const resposta = await rota.fetch();
    const corpo = await resposta.json();
    if (corpo.data?.[0]) corpo.data[0].title = 'Projeto que chegou na segunda';
    await rota.fulfill({ response: resposta, json: corpo });
  });
  await page.goto('/pt-br/projetos');
  await expect(page.getByRole('button', { name: /Projeto que chegou na segunda/ })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Não conseguimos carregar')).toHaveCount(0);
  expect(tentativas).toBeGreaterThan(1);
});

test('as animações carregam: nada fica invisível esperando por elas', async ({ page }) => {
  // As animações chegam num pacote à parte (ComMovimento.tsx). Se ele não
  // carregar, o conteúdo fica parado no estado inicial, transparente — e o
  // toBeVisible do Playwright não acusa opacidade zero.
  for (const rota of ['/pt-br', '/pt-br/integrantes', '/pt-br/projetos']) {
    await page.goto(rota);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2500);
    const invisiveis = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('main *')].filter((el) => {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.bottom < 0 || r.top > window.innerHeight) return false;
        if (!el.textContent?.trim()) return false;
        return Number(getComputedStyle(el).opacity) < 0.05 && el.style.opacity !== '';
      }).map((el) => el.textContent!.trim().slice(0, 40)),
    );
    expect(invisiveis, rota).toEqual([]);
  }
});

test('a área de interessados leva à coordenação, sem prometer aviso', async ({ page }) => {
  await page.goto('/pt-br/painel?candidate=1');
  await expect(page.getByRole('link', { name: 'Falar com a coordenação' })).toHaveAttribute('href', '/pt-br/integrantes');
  await expect(page.getByRole('textbox')).toHaveCount(0);
});

test.describe('host', () => {
  test.use({ storageState: SESSOES.host });

  test('escrever um parecer não derruba o painel', async ({ page }) => {
    await page.goto('/pt-br/painel');
    await menuDoPainel(page).getByRole('button', { name: /Auditoria/ }).click();

    const cadastro = page.locator('li', { has: page.getByText('Ana Clara Ribeiro', { exact: true }) }).first();
    const parecer = cadastro.getByLabel('Parecer');
    await parecer.pressSequentially('Trocar a foto');
    await expect(parecer).toHaveValue('Trocar a foto');
    await expect(page.getByRole('heading', { name: 'Auditoria de submissões' })).toBeVisible();
  });

  test('marcar uma pessoa na equipe do projeto mantém as outras', async ({ page }) => {
    await page.goto('/pt-br/painel');
    await menuDoPainel(page).getByRole('button', { name: /Cadastros/ }).click();
    await page.getByRole('button', { name: 'Novo projeto' }).click();

    const equipe = page.getByRole('group', { name: /Equipe/ });
    const pessoas = equipe.getByRole('checkbox');
    await pessoas.nth(0).check();
    await pessoas.nth(1).check();
    await expect(pessoas.nth(0)).toBeChecked();
    await expect(pessoas.nth(1)).toBeChecked();

    // E salvar sem o obrigatório diz o que falta, em português.
    await page.getByRole('button', { name: /^(Salvar|Cadastrar)/ }).first().click();
    await expect(page.getByRole('alert').filter({ hasText: 'Falta preencher' })).toBeVisible();
  });

  test('uma recarga que falha avisa e mantém o painel', async ({ page }) => {
    await page.goto('/pt-br/painel');
    await menuDoPainel(page).getByRole('button', { name: /Cadastros/ }).click();
    await expect(page.getByRole('button', { name: 'Novo projeto' })).toBeVisible();

    await page.route(`${API}/api/projects**`, (rota) =>
      rota.request().method() === 'GET' ? rota.abort() : rota.fulfill({ json: { data: { documentId: 'x' } } }),
    );
    await page.getByRole('button', { name: 'Novo projeto' }).click();
    await page.getByLabel(/^Título/).first().fill('Projeto que não chega ao servidor');
    await page.getByLabel(/^Resumo/).first().fill('Resumo');
    await page.getByLabel(/^Descrição/).first().fill('Descrição');
    await page.getByRole('button', { name: /^(Salvar|Cadastrar)/ }).first().click();

    await expect(page.getByText('Não conseguimos atualizar os dados')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Novo projeto' })).toBeVisible();
  });
});

test.describe('coordenador', () => {
  test.use({ storageState: SESSOES.coordenador });

  test('tem onde editar o próprio cadastro', async ({ page }) => {
    await page.goto('/pt-br/painel');
    await menuDoPainel(page).getByRole('button', { name: /Perfil/ }).click();
    await expect(page.locator('#dashboard-profile, [id^="dashboard-profile"]').first()).toBeVisible();
  });
});

test('projeto abre em dois cartões, com endereço clicável, e devolve o foco ao fechar', async ({ page }) => {
  await page.route(`${API}/api/projects**`, async (rota) => {
    const resposta = await rota.fetch();
    const corpo = await resposta.json();
    corpo.data[0].title = 'Projeto com site';
    corpo.data[0].description = 'Veja em https://exemplo.test/app.';
    await rota.fulfill({ response: resposta, json: corpo });
  });
  await page.goto('/pt-br/projetos');
  const cartao = page.getByRole('button', { name: /Projeto com site/ });
  await cartao.click();

  const painel = page.getByRole('dialog', { name: 'Projeto com site' });
  // O ponto final é da frase, não do endereço.
  await expect(painel.getByRole('link', { name: 'exemplo.test/app' })).toHaveAttribute('href', 'https://exemplo.test/app');
  await page.keyboard.press('Escape');
  await expect(painel).toBeHidden();
  await expect(cartao).toBeFocused();
});
