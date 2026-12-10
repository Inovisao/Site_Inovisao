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

  // O nome acessível do cartão é o texto dele, terminando na ação — é o que
  // faz comando de voz funcionar com o nome que está na tela.
  const cartoes = page.getByRole('button', { name: /Abrir detalhes de/ });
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
  await expect(page.getByRole('button', { name: /Abrir detalhes de/ }).first()).toBeVisible();
  expect(await page.getByText('Pendente', { exact: true }).count()).toBe(0);
});

test.describe('no celular', () => {
  // Largura de telefone: é onde as páginas saem da barra e passam a viver no menu.
  test.use({ viewport: { width: 390, height: 844 } });

  test('o menu abre, leva a uma página e fecha', async ({ page }) => {
    await page.goto('/pt-br');

    const botao = page.getByRole('button', { name: 'Abrir menu' });
    await expect(botao).toBeVisible();
    // Um só controle de menu no header: antes havia dois, sem rótulo, lado a lado.
    expect(await page.getByRole('button', { name: /menu/i }).count()).toBe(1);

    await botao.click();
    const painel = page.getByRole('menu');
    await expect(painel).toBeVisible();

    await painel.getByRole('menuitem', { name: 'Publicações' }).click();
    await expect(page).toHaveURL(/\/pt-br\/publicacoes$/);
    await expect(page.getByRole('menu')).toBeHidden();
  });

  test('o menu não oferece link que não leva a lugar nenhum', async ({ page }) => {
    await page.goto('/pt-br');
    await page.getByRole('button', { name: 'Abrir menu' }).click();

    const links = page.getByRole('menu').getByRole('menuitem');
    for (const link of await links.all()) {
      const href = await link.getAttribute('href');
      // Item sem destino aparece como "em breve", não como link morto ("#").
      if (href === null) continue;
      expect(href, `o item "${(await link.textContent())?.trim()}" precisa de um destino real`).not.toBe('#');
      expect(href).not.toBe('');
    }
    await expect(page.getByRole('menu').getByText('Em breve').first()).toBeVisible();
  });
});

test('o progresso de cada pessoa não sai na API pública, nem por relação', async ({ request }) => {
  // A API devolve todo campo que não for privado, e uma relação populada traz o
  // registro inteiro junto: já vazou por aí. Como são três campos e vários
  // caminhos, o teste procura o nome deles na resposta inteira.
  const proibidos = ['trailProgress', 'completedTrailItems', 'completedTrailCourses'];
  const caminhos = [
    '/api/members?pagination[pageSize]=200&populate=*',
    '/api/projects?pagination[pageSize]=200&populate=*',
    '/api/publications?pagination[pageSize]=200&populate=*',
  ];

  for (const caminho of caminhos) {
    const resposta = await request.get(`${API}${caminho}`);
    expect(resposta.ok(), `${caminho} deveria responder ao visitante`).toBeTruthy();
    const corpo = await resposta.text();
    for (const campo of proibidos) {
      expect(corpo, `${campo} apareceu em ${caminho}`).not.toContain(campo);
    }
  }

  // Filtrar por um campo privado também não pode servir de adivinhação.
  const porFiltro = await request.get(`${API}/api/members?filters[completedTrailCourses][$notNull]=true`);
  expect([400, 403]).toContain(porFiltro.status());
});

test('a leitura pública pode ficar em cache; a de quem está logado, não', async ({ request }) => {
  const publica = await request.get(`${API}/api/members?pagination[pageSize]=1`);
  expect(publica.ok()).toBeTruthy();
  // Sem isto, cada visitante faz o Strapi consultar o banco de novo.
  expect(publica.headers()['cache-control']).toContain('public');
  expect(publica.headers()['vary']).toContain('Authorization');

  // Com credencial, a resposta depende de quem perguntou e não pode ser guardada.
  const comToken = await request.get(`${API}/api/members?pagination[pageSize]=1`, {
    headers: { Authorization: 'Bearer token-invalido' },
  });
  expect(comToken.headers()['cache-control']).toContain('no-store');
});

test('revisão pendente não aparece para o visitante, nem dentro de uma relação', async ({ request }) => {
  // Uma revisão guarda o texto novo antes de alguém aprovar. Para o teste valer,
  // ele mesmo cria uma: sem isso, passaria só porque não havia nenhuma no banco.
  const senha = process.env.INOVISAO_DEV_ADMIN_PASSWORD ?? 'Inovisao@2026';
  const entrada = await request.post(`${API}/api/auth/local`, {
    data: { identifier: 'demo.integrante', password: senha },
  });
  expect(entrada.ok(), 'a conta de demonstração precisa existir').toBeTruthy();
  const { jwt } = await entrada.json();
  const comToken = { headers: { Authorization: `Bearer ${jwt}` } };

  const sessao = await (await request.get(`${API}/api/session/me`, comToken)).json();
  expect(sessao.profileStatus, 'o perfil precisa estar aprovado para virar revisão').toBe('approved');

  const marca = `rascunho-que-nao-pode-vazar-${Date.now()}`;
  const edicao = await request.put(`${API}/api/members/${sessao.profileId}`, {
    data: { data: { bio: marca } },
    ...comToken,
  });
  expect(edicao.ok(), 'a edição do próprio cadastro deveria virar revisão').toBeTruthy();

  try {
    for (const caminho of ['/api/members?populate=*', '/api/projects?populate=*', '/api/publications?populate=*']) {
      const resposta = await request.get(`${API}${caminho}&pagination[pageSize]=200`);
      expect(resposta.ok()).toBeTruthy();
      const corpo = await resposta.text();
      expect(corpo, `o rascunho apareceu em ${caminho}`).not.toContain(marca);

      const dados = JSON.parse(corpo);
      const vazou: string[] = [];
      const procurar = (valor: unknown, onde: string) => {
        if (Array.isArray(valor)) return valor.forEach((item, i) => procurar(item, `${onde}[${i}]`));
        if (valor && typeof valor === 'object') {
          for (const [chave, dentro] of Object.entries(valor as Record<string, unknown>)) {
            if (chave === 'pendingChanges' && dentro !== null) vazou.push(`${onde}.${chave}`);
            procurar(dentro, `${onde}.${chave}`);
          }
        }
      };
      procurar(dados.data, caminho);
      expect(vazou, `revisão pendente visível em ${vazou.join(', ')}`).toEqual([]);
    }
  } finally {
    // Desfaz a revisão, para o teste não deixar rastro na fila de auditoria.
    await request.put(`${API}/api/members/${sessao.profileId}`, {
      data: { data: { bio: null } },
      ...comToken,
    });
  }
});

test('cada página se apresenta para buscadores e para quem compartilha o link', async ({ page }) => {
  // Um link do laboratório colado numa conversa precisa mostrar título, texto e
  // imagem; sem Open Graph parece link quebrado.
  for (const caminho of ['/pt-br', '/pt-br/integrantes', '/publications']) {
    await page.goto(caminho);
    for (const seletor of [
      'meta[property="og:title"]',
      'meta[property="og:description"]',
      'meta[property="og:image"]',
      'link[rel="canonical"]',
      'link[hreflang="pt-BR"]',
      'link[hreflang="en"]',
    ]) {
      await expect(page.locator(seletor), `${caminho} sem ${seletor}`).toHaveCount(1);
    }
  }

  // O que é de quem já tem conta não deve ser indexado.
  const robots = await (await page.request.get('/robots.txt')).text();
  expect(robots).toContain('Disallow: /pt-br/painel');
  expect((await page.request.get('/sitemap.xml')).ok()).toBeTruthy();
});

test('com a API fora do ar, o visitante entende o que houve', async ({ page }) => {
  // Produção real: o servidor da API pode estar dormindo ou caído. Quem visita
  // o site do laboratório não administra servidor nenhum — a mensagem precisa
  // falar com ela, e a página não pode afirmar o que não sabe.
  await page.route('**/api/members**', (rota) => rota.abort());
  await page.goto('/pt-br/integrantes');

  const aviso = page.getByRole('alert').or(page.getByText(/não conseguimos carregar/i)).first();
  await expect(aviso).toBeVisible({ timeout: 15000 });
  await expect(page.getByText(/backend/i)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Tentar novamente' })).toBeVisible();

  // Nem contagem inventada, nem título de seção sem nada embaixo.
  await expect(page.getByText(/integrantes exibidos/i)).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Membros Anteriores' })).toHaveCount(0);
});

test.describe('no celular, nenhuma página escapa da tela', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('as páginas públicas não rolam de lado', async ({ page }) => {
    // Rolagem horizontal em telefone é o defeito de layout mais comum e o mais
    // chato: a pessoa arrasta para ler e o texto foge.
    for (const caminho of ['/pt-br', '/pt-br/integrantes', '/pt-br/projetos', '/pt-br/publicacoes', '/pt-br/cadastro', '/pt-br/hemerson-pistori']) {
      await page.goto(caminho);
      await page.waitForLoadState('networkidle');
      const sobra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(sobra, `${caminho} rola ${sobra}px de lado`).toBeLessThanOrEqual(1);
    }
  });
});

test('datas aparecem como data, não como código', async ({ page }) => {
  // O cadastro guarda a data inteira; a tela mostrava "2015-03-01 - 2020-12-15",
  // que ninguém lê como data — e em inglês seria entendido ao contrário.
  await page.goto('/pt-br/integrantes');
  await page.getByRole('button', { name: /Abrir detalhes de/ }).first().waitFor();

  const comIso = await page.getByText(/\d{4}-\d{2}-\d{2}/).count();
  expect(comIso, 'alguma data ainda aparece no formato do banco').toBe(0);
});
