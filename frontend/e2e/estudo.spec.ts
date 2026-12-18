import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { AREAS } from '../src/components/dashboard/estudo/areas';
import { abrirAbaDaTrilha, comToken, SESSOES } from './sessoes';

const API = process.env.E2E_API_URL ?? 'http://localhost:1337';
const linux = AREAS.find((a) => a.id === 'linux')!;

/*
 * Plataforma de estudos da trilha, de ponta a ponta, com o servidor de verdade:
 * a visão geral com as áreas, as quatro etapas de uma área e o que fica
 * gravado no cadastro de quem estuda.
 */
test.describe('estudo da trilha', () => {
  test.use({ storageState: SESSOES.integrante });
  // Uma pessoa só, um cadastro só: os testes não podem gravar ao mesmo tempo.
  test.describe.configure({ mode: 'serial' });

  const zerar = async (request: import('@playwright/test').APIRequestContext) => {
    const sessao = await (await request.get(`${API}/api/session/me`, comToken('integrante'))).json();
    expect(sessao.profileId, 'a integrante do teste precisa de cadastro').toBeTruthy();
    const r = await request.put(`${API}/api/members/${sessao.profileId}`, { data: { data: { trailStudy: {} } }, ...comToken('integrante') });
    expect(r.ok(), `zerar o estudo (HTTP ${r.status()})`).toBeTruthy();
  };
  const estudoGravado = async (request: import('@playwright/test').APIRequestContext) =>
    (await (await request.get(`${API}/api/session/me`, comToken('integrante'))).json()).trailStudy ?? {};

  test.beforeEach(async ({ request }) => zerar(request));
  test.afterAll(async ({ request }) => zerar(request));

  test('a visão geral explica o método e leva a cada área', async ({ page }) => {
    await page.goto('/pt-br/painel');
    await abrirAbaDaTrilha(page, { aba: /Visão geral/ });

    await expect(page.getByRole('heading', { name: 'Estude cada área como se fosse para uma prova' })).toBeVisible();
    for (const area of AREAS) await expect(page.getByRole('button', { name: area.titulo, exact: true })).toBeVisible();
    await expect(page.getByText('Áreas concluídas')).toBeVisible();

    // O cartão abre a área; a área tem as quatro etapas, na ordem.
    await page.getByRole('button', { name: 'Python', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Python', level: 3 })).toBeVisible();
    const etapas = page.getByRole('navigation', { name: 'Etapas da área' }).getByRole('button');
    await expect(etapas).toHaveText([/Passo 1\s*Contexto/, /Passo 2\s*Questões/, /Passo 3\s*Terminal/, /Passo 4\s*Relatório/]);
    await expect(page.getByRole('tab', { selected: true })).toHaveText('Python');
    // E a documentação oficial abre fora do portal.
    const docs = page.getByRole('region', { name: 'Documentação oficial' }).getByRole('link').first();
    await expect(docs).toHaveAttribute('target', '_blank');
    await expect(docs).toHaveAttribute('href', /^https:\/\//);

    await page.getByRole('button', { name: '← Todas as áreas' }).click();
    await expect(page.getByRole('heading', { name: 'Áreas de estudo' })).toBeVisible();
  });

  test('questão por página: confirmar trava a resposta e mostra o gabarito comentado', async ({ page, request }) => {
    await page.goto('/pt-br/painel');
    await abrirAbaDaTrilha(page, { aba: /^Linux$/ });
    await page.getByRole('button', { name: /Passo 2\s*Questões/ }).click();

    const [q1, q2] = linux.questoes;
    await expect(page.getByText('Questão 1 de 10')).toBeVisible();
    const confirmar = page.getByRole('button', { name: 'Confirmar resposta' });
    await expect(confirmar).toBeDisabled();

    await page.getByRole('radio', { name: new RegExp(`^Alternativa ${q1.correta.toUpperCase()}:`) }).check();
    await confirmar.click();
    await expect(page.getByText('Resposta correta')).toBeVisible();
    await expect(page.getByRole('radio').first()).toBeDisabled();

    await page.getByRole('button', { name: 'Próxima questão →' }).click();
    const errada = (['a', 'b', 'c', 'd', 'e'] as const).find((l) => l !== q2.correta)!;
    await page.getByRole('radio', { name: new RegExp(`^Alternativa ${errada.toUpperCase()}:`) }).check();
    await page.getByRole('button', { name: 'Confirmar resposta' }).click();
    await expect(page.getByText(`Resposta incorreta — gabarito: ${q2.correta.toUpperCase()}`)).toBeVisible();

    await expect.poll(async () => (await estudoGravado(request)).linux?.respostas).toEqual({ [q1.id]: q1.correta, [q2.id]: errada });
  });

  test('o terminal confere o resultado e volta como estava depois de recarregar', async ({ page, request }) => {
    await page.goto('/pt-br/painel');
    await abrirAbaDaTrilha(page, { aba: /^Linux$/ });
    await page.getByRole('button', { name: /Passo 3\s*Terminal/ }).click();

    const terminal = page.getByRole('textbox', { name: /aluno@inovisao/ });
    await terminal.fill('pwd');
    await terminal.press('Enter');
    await expect(page.getByRole('log', { name: 'Saída do terminal' })).toContainText('/home/aluno');
    await terminal.fill('ls -a');
    await terminal.press('Enter');
    await expect(page.getByText('Tarefa concluída: Reconheça o terreno')).toBeVisible();

    // A segunda tarefa: estrutura de pastas com um comando só.
    await terminal.fill('mkdir -p projetos/deteccao/resultados && cd projetos');
    await terminal.press('Enter');
    await expect(page.getByText('Tarefa concluída: Estrutura do projeto')).toBeVisible();
    await expect(page.getByRole('textbox', { name: /~\/projetos\$/ })).toBeVisible();

    await expect.poll(async () => (await estudoGravado(request)).linux?.tarefas ?? []).toEqual(['linux-t1', 'linux-t2']);
    await expect.poll(async () => (await estudoGravado(request)).linux?.comandos ?? []).toHaveLength(3);

    await page.reload();
    await abrirAbaDaTrilha(page, { aba: /^Linux$/ });
    // Volta na etapa em que parou, com o terminal refeito: mesma pasta, mesmo histórico.
    await expect(page.getByRole('textbox', { name: /~\/projetos\$/ })).toBeVisible();
    await expect(page.getByRole('log', { name: 'Saída do terminal' })).toContainText('mkdir -p projetos/deteccao/resultados');
    await expect(page.getByRole('button', { name: '1, concluída' })).toBeVisible();
  });

  test('relatório: só entrega com todas as questões respondidas, e fica gravado', async ({ page, request }) => {
    await page.goto('/pt-br/painel');
    await abrirAbaDaTrilha(page, { aba: /^Linux$/ });
    await page.getByRole('button', { name: /Passo 4\s*Relatório/ }).click();

    await page.getByRole('button', { name: 'Entregar relatório' }).click();
    await expect(page.getByRole('alert')).toContainText('Responda as 10 questões que faltam');

    await page.getByRole('button', { name: /Passo 2\s*Questões/ }).click();
    for (const [i, q] of linux.questoes.entries()) {
      await expect(page.getByText(`Questão ${i + 1} de 10`)).toBeVisible();
      await page.getByRole('radio', { name: new RegExp(`^Alternativa ${q.correta.toUpperCase()}:`) }).check();
      await page.getByRole('button', { name: 'Confirmar resposta' }).click();
      await page.getByRole('button', { name: i === 9 ? 'Ver resultado' : 'Próxima questão →' }).click();
    }
    await expect(page.getByText('Bloco de questões concluído')).toBeVisible();

    await page.getByRole('button', { name: /Passo 4\s*Relatório/ }).click();
    // Questões todas certas e nenhuma tarefa: 60 de 100.
    await expect(page.getByText('Revisar', { exact: true }).first()).toBeVisible();
    await page.getByLabel(/O que você aprendeu/).fill('Navegar com cd e pwd, listar ocultos com ls -a e combinar comandos com pipe.');
    await page.getByRole('radio', { name: /3 · Aprendi o básico/ }).check();
    await page.getByRole('button', { name: 'Entregar relatório' }).click();
    await expect(page.getByText(/Entregue em .* · nota 60/)).toBeVisible();

    await expect.poll(async () => (await estudoGravado(request)).linux?.relatorio?.nota).toBe(60);

    // A visão geral passa a contar a área como concluída.
    await page.getByRole('tab', { name: 'Visão geral' }).click();
    const cartao = page.getByRole('button', { name: 'Linux e terminal', exact: true });
    await expect(cartao).toHaveAccessibleDescription('Concluída · nota 60');
  });

  test('sem barreiras graves de acessibilidade na visão geral e numa área', async ({ page }) => {
    await page.goto('/pt-br/painel');
    await abrirAbaDaTrilha(page, { aba: /Visão geral/ });
    await expect(page.getByRole('heading', { name: 'Áreas de estudo' })).toBeVisible();
    const analisar = async () => {
      const resultado = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).include('#dashboard-trail').analyze();
      return resultado.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? '')).map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`);
    };
    expect(await analisar()).toEqual([]);

    await abrirAbaDaTrilha(page, { aba: /^Git$/ });
    await page.getByRole('button', { name: /Passo 2\s*Questões/ }).click();
    expect(await analisar()).toEqual([]);
    await page.getByRole('button', { name: /Passo 3\s*Terminal/ }).click();
    expect(await analisar()).toEqual([]);
  });
});
