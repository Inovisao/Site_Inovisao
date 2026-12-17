import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { comToken, SESSOES } from './sessoes';

const API = process.env.E2E_API_URL ?? 'http://localhost:1337';

/*
 * O caminho de quem chega no lançamento: o Host convida, a pessoa abre o link,
 * escolhe a senha e encontra um painel que serve para ela.
 */

const menu = (page: Page) => page.getByRole('navigation', { name: 'Seções do painel' });
const SENHA_NOVA = 'Senha-Nova#123';

type Conta = { id: number; email: string; roleType: string; profileId: string | null };
const contas = async (request: APIRequestContext) =>
  (await (await request.get(`${API}/api/session/users`, comToken('host'))).json()) as Conta[];

const convidar = async (request: APIRequestContext, data: Record<string, unknown>) => {
  const resposta = await request.post(`${API}/api/session/invites`, { data, ...comToken('host') });
  expect(resposta.ok(), await resposta.text()).toBeTruthy();
  return (await resposta.json()) as { user: Conta; code: string };
};

// Conta de teste não fica usável depois: bloqueada, não entra nem aparece como integrante.
const encerrar = (request: APIRequestContext, id: number) =>
  request.put(`${API}/api/session/users/${id}`, { data: { blocked: true }, ...comToken('host') });

test.describe('convite', () => {
  test.use({ storageState: SESSOES.host });

  test('o Host convida um coordenador, que escolhe a senha e preenche o cadastro', async ({ page, request, browser }) => {
    const email = `coord.${Date.now()}@exemplo.test`;
    await page.goto('/pt-br/painel');
    await menu(page).getByRole('button', { name: /Contas/ }).click();
    await page.mouse.move(1100, 400);
    await page.getByRole('button', { name: 'Convidar pessoa' }).click();
    await page.getByLabel('Nome', { exact: true }).fill('Coordenadora Convidada');
    await page.getByLabel('E-mail', { exact: true }).fill(email);
    await page.locator('form').getByLabel('Papel').selectOption('coordinator');
    await page.getByRole('button', { name: 'Criar conta e link' }).click();

    const link = await page.getByRole('textbox', { name: 'Link de acesso' }).inputValue();
    expect(link).toContain('convite=1');
    const conta = (await contas(request)).find((item) => item.email === email)!;
    expect(conta.roleType).toBe('coordinator');

    const contexto = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    try {
      const visita = await contexto.newPage();
      await visita.goto(link);
      await visita.getByLabel('Nova senha').fill(SENHA_NOVA);
      await visita.getByLabel('Confirme a senha').fill(SENHA_NOVA);
      await visita.getByRole('button', { name: 'Salvar senha' }).click();
      await visita.waitForURL(/painel/);

      // Sem cadastro, o painel diz o que fazer, e a aba Perfil tem o formulário.
      await visita.getByRole('button', { name: /Preencha seu cadastro/ }).first().click();
      await expect(visita.getByText('Você ainda não tem cadastro.')).toBeVisible();
      await expect(visita.getByRole('button', { name: 'Enviar cadastro' })).toBeVisible();
    } finally {
      await contexto.close();
      await encerrar(request, conta.id);
    }
  });

  test('a conta convidada já nasce ligada ao cadastro que existia', async ({ request }) => {
    const token = comToken('host');
    const criado = await request.post(`${API}/api/members`, {
      data: {
        data: { name: 'Pessoa Convidada', sex: 'undisclosed', status: 'current', category: 'volunteers', bioOptOut: true, birthDateHidden: true, researchArea: 'Visão', submissionStatus: 'approved' },
      },
      ...token,
    });
    expect(criado.ok(), await criado.text()).toBeTruthy();
    const cadastro = (await criado.json()).data.documentId as string;
    let conta: Conta | undefined;
    try {
      conta = (await convidar(request, { email: `membro.${Date.now()}@exemplo.test`, memberId: cadastro })).user;
      expect(conta.profileId).toBe(cadastro);
      // O mesmo cadastro não serve a duas contas.
      const repetido = await request.post(`${API}/api/session/invites`, {
        data: { email: `outro.${Date.now()}@exemplo.test`, memberId: cadastro },
        ...token,
      });
      expect(repetido.status()).toBe(400);
    } finally {
      await request.delete(`${API}/api/members/${cadastro}`, token);
      if (conta) await encerrar(request, conta.id);
    }
  });

  test('só o Host convida', async ({ request }) => {
    for (const quem of ['coordenador', 'integrante'] as const) {
      const resposta = await request.post(`${API}/api/session/invites`, {
        data: { email: 'x@exemplo.test', name: 'Alguém', roleType: 'host' },
        ...comToken(quem),
      });
      expect(resposta.status(), quem).toBe(403);
    }
  });
});

test('a foto enviada pelo portal é servida pelo próprio servidor', async ({ request }) => {
  // PNG de 1x1.
  const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  const envio = await request.post(`${API}/api/upload`, {
    multipart: { files: { name: 'pixel.png', mimeType: 'image/png', buffer: pixel } },
    ...comToken('host'),
  });
  expect(envio.ok(), await envio.text()).toBeTruthy();
  const [arquivo] = await envio.json();
  expect(arquivo.url).toContain('/api/arquivos/');

  const foto = await request.get(arquivo.url.startsWith('http') ? arquivo.url : `${API}${arquivo.url}`);
  expect(foto.ok()).toBeTruthy();
  expect(foto.headers()['content-type']).toContain('image/png');
  // O servidor recomprime a imagem; o que importa é voltar um PNG inteiro.
  expect((await foto.body()).subarray(0, 4)).toEqual(pixel.subarray(0, 4));
});

for (const [quem, secoes] of [
  ['integrante', ['Visão Geral', 'Perfil', 'Projetos', 'Trilha']],
  ['coordenador', ['Visão Geral', 'Perfil', 'Projetos', 'Trilha', 'Agenda', 'Auditoria']],
  ['host', ['Visão Geral', 'Projetos', 'Trilha', 'Cadastros', 'Auditoria', 'Contas']],
] as const) {
  test.describe(`painel: ${quem}`, () => {
    test.use({ storageState: SESSOES[quem] });

    test('mesmo cabeçalho e mesma lateral, e todas as seções cabem no celular', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto('/pt-br/painel');
      await expect(page.getByRole('button', { name: /^Notificações/ })).toBeVisible();
      for (const secao of secoes) {
        await menu(page).getByRole('button', { name: new RegExp(secao) }).click();
        await page.mouse.move(380, 500);
        const sobra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(sobra, `${secao} passa da largura da tela`).toBeLessThanOrEqual(0);
      }
    });
  });
}

test.describe('trilha de entrada', () => {
  test.use({ storageState: SESSOES.integrante });

  const comEtapasDe = (page: Page, quando: string) =>
    page.route(`${API}/api/trail-steps**`, async (rota) => {
      const resposta = await rota.fetch();
      const corpo = await resposta.json();
      corpo.data = corpo.data.map((etapa: object) => ({ ...etapa, createdAt: quando }));
      await rota.fulfill({ response: resposta, json: corpo });
    });

  test('quem deve etapas vê quantas faltam e chega nelas com um clique', async ({ page }) => {
    await comEtapasDe(page, '2020-01-01T00:00:00.000Z');
    await page.goto('/pt-br/painel');
    await expect(page.getByText(/Faltam \d+ de \d+ etapas para abrir o portal/)).toBeVisible();
    await page.getByRole('button', { name: 'Ver as etapas' }).click();
    await expect(page.locator('#trail-steps-heading')).toBeInViewport();
  });

  test('etapa criada depois do cadastro não tranca quem já estava dentro', async ({ page }) => {
    await comEtapasDe(page, '2099-01-01T00:00:00.000Z');
    await page.goto('/pt-br/painel');
    await expect(page.getByRole('heading', { name: 'Próximos passos' })).toBeVisible();
  });
});

test.describe('auditoria', () => {
  test.use({ storageState: SESSOES.host });

  test('devolver um cadastro pede o parecer', async ({ page }) => {
    await page.goto('/pt-br/painel');
    await menu(page).getByRole('button', { name: /Auditoria/ }).click();
    const cadastro = page.locator('li', { has: page.getByText('Ana Clara Ribeiro', { exact: true }) }).first();
    await cadastro.getByRole('button', { name: 'Solicitar ajustes' }).click();
    await expect(cadastro.getByRole('alert')).toContainText('Escreva no parecer');
  });

  test('a busca filtra a fila', async ({ page }) => {
    await page.goto('/pt-br/painel');
    await menu(page).getByRole('button', { name: /Auditoria/ }).click();
    await page.getByRole('searchbox', { name: /Buscar por nome/ }).fill('ninguém com este nome');
    await expect(page.getByText('Nenhuma submissão nesta situação.')).toBeVisible();
  });
});
