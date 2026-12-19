import AxeBuilder from '@axe-core/playwright';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { AREAS } from '../src/components/dashboard/estudo/areas';
import { paginasDoContexto } from '../src/components/dashboard/estudo/EtapaContexto';
import { acertosMinimos } from '../src/components/dashboard/estudo/regras';
import type { EstudoDaTrilha } from '../src/components/dashboard/estudo/tipos';
import { abrirAbaDaTrilha, comToken, SESSOES } from './sessoes';

const API = process.env.E2E_API_URL ?? 'http://localhost:1337';
const linux = AREAS.find((a) => a.id === 'linux')!;
const todasCertas = Object.fromEntries(linux.questoes.map((q) => [q.id, q.correta]));

/*
 * Plataforma de estudos da trilha, com o servidor de verdade: cada passo só
 * abre quando o anterior é cumprido, cada área só abre com a anterior entregue,
 * e o que a pessoa faz fica gravado no cadastro dela.
 */
test.describe('estudo da trilha', () => {
  test.use({ storageState: SESSOES.integrante });
  // Uma pessoa só, um cadastro só: os testes não podem gravar ao mesmo tempo.
  test.describe.configure({ mode: 'serial' });

  const gravar = async (request: APIRequestContext, trailStudy: EstudoDaTrilha) => {
    const sessao = await (await request.get(`${API}/api/session/me`, comToken('integrante'))).json();
    expect(sessao.profileId, 'a integrante do teste precisa de cadastro').toBeTruthy();
    const r = await request.put(`${API}/api/members/${sessao.profileId}`, { data: { data: { trailStudy } }, ...comToken('integrante') });
    expect(r.ok(), `gravar o estudo (HTTP ${r.status()})`).toBeTruthy();
  };
  const estudoGravado = async (request: APIRequestContext): Promise<EstudoDaTrilha> =>
    (await (await request.get(`${API}/api/session/me`, comToken('integrante'))).json()).trailStudy ?? {};
  const passo = (page: Page, nome: RegExp) => page.getByRole('navigation', { name: 'Etapas da área' }).getByRole('button', { name: nome });
  const responder = async (page: Page, letraDe: (i: number) => string) => {
    for (let i = 0; i < linux.questoes.length; i++) {
      await page.getByRole('radio', { name: new RegExp(`^Alternativa ${letraDe(i).toUpperCase()}:`) }).check();
      await page.getByRole('button', { name: 'Confirmar resposta' }).click();
      await page.getByRole('button', { name: i === linux.questoes.length - 1 ? 'Ver resultado' : 'Próxima questão →' }).click();
    }
  };

  test.beforeEach(async ({ request }) => gravar(request, {}));
  test.afterAll(async ({ request }) => gravar(request, {}));

  test('só a primeira área abre, e o contexto se lê página por página', async ({ page, request }) => {
    await page.goto('/pt-br/painel');
    await abrirAbaDaTrilha(page, { aba: /Visão geral/ });
    await expect(page.getByRole('heading', { name: 'Estude cada área como se fosse para uma prova' })).toBeVisible();

    // A primeira área abre; as outras esperam a anterior.
    await expect(page.getByRole('button', { name: linux.titulo, exact: true })).toBeEnabled();
    for (const area of AREAS.slice(1)) await expect(page.getByRole('button', { name: area.titulo, exact: true })).toBeDisabled();
    await expect(page.locator('#situacao-git')).toHaveText('Bloqueada · conclua Linux');

    await page.getByRole('button', { name: linux.titulo, exact: true }).click();
    // Os passos seguintes ficam trancados até o contexto ser lido.
    await expect(passo(page, /Passo 1\s*Contexto/)).toBeEnabled();
    for (const nome of [/Passo 2\s*Questões/, /Passo 3\s*Terminal/, /Passo 4\s*Relatório/]) await expect(passo(page, nome)).toBeDisabled();

    const total = paginasDoContexto(linux);
    await expect(page.getByText(`Leia as ${total} páginas para liberar as questões.`)).toBeVisible();
    for (let i = 1; i < total; i++) {
      await expect(page.getByText(`Página ${i} de ${total}`)).toBeVisible();
      await page.getByRole('button', { name: 'Próxima página →' }).click();
    }
    // A última página reúne o que mais cai e a documentação oficial, que abre fora do portal.
    await expect(page.getByRole('heading', { name: 'Revisão: o que mais cai' })).toBeVisible();
    const doc = page.getByRole('region', { name: 'Documentação oficial' }).getByRole('link').first();
    await expect(doc).toHaveAttribute('target', '_blank');

    await page.getByRole('button', { name: 'Concluir leitura: ir para as questões →' }).click();
    await expect(page.getByText(`Questão 1 de ${linux.questoes.length}`)).toBeVisible();
    await expect.poll(async () => (await estudoGravado(request)).linux?.contextoLido).toBe(true);
  });

  test('questão por página: o gabarito aparece, e o terminal só abre com o mínimo de acertos', async ({ page, request }) => {
    await gravar(request, { linux: { contextoLido: true, etapa: 'questoes' } });
    await page.goto('/pt-br/painel');
    await abrirAbaDaTrilha(page, { aba: /^Linux$/ });

    const [q1] = linux.questoes;
    const confirmar = page.getByRole('button', { name: 'Confirmar resposta' });
    await expect(confirmar).toBeDisabled();
    await page.getByRole('radio', { name: new RegExp(`^Alternativa ${q1.correta.toUpperCase()}:`) }).check();
    await confirmar.click();
    await expect(page.getByText('Resposta correta')).toBeVisible();
    await expect(page.getByRole('radio').first()).toBeDisabled();
    await expect(page.getByRole('button', { name: /Terminal →/ })).toBeDisabled();
    await page.getByRole('button', { name: 'Próxima questão →' }).click();

    // Errar as outras nove deixa abaixo do mínimo: o terminal continua trancado.
    const q2 = linux.questoes[1];
    const errada = (q: (typeof linux.questoes)[number]) => (['a', 'b', 'c', 'd', 'e'] as const).find((l) => l !== q.correta)!;
    await page.getByRole('radio', { name: new RegExp(`^Alternativa ${errada(q2).toUpperCase()}:`) }).check();
    await page.getByRole('button', { name: 'Confirmar resposta' }).click();
    await expect(page.getByText(`Resposta incorreta — gabarito: ${q2.correta.toUpperCase()}`)).toBeVisible();
    await page.getByRole('button', { name: 'Próxima questão →' }).click();
    for (let i = 2; i < linux.questoes.length; i++) {
      await page.getByRole('radio', { name: new RegExp(`^Alternativa ${errada(linux.questoes[i]).toUpperCase()}:`) }).check();
      await page.getByRole('button', { name: 'Confirmar resposta' }).click();
      await page.getByRole('button', { name: i === linux.questoes.length - 1 ? 'Ver resultado' : 'Próxima questão →' }).click();
    }
    await expect(page.getByRole('heading', { name: 'Ainda não foi desta vez' })).toBeVisible();
    await expect(page.getByText(`Acerte pelo menos ${acertosMinimos(linux)} de ${linux.questoes.length}: você acertou 1. Refaça o bloco.`)).toBeVisible();
    await expect(passo(page, /Passo 3\s*Terminal/)).toBeDisabled();
    await expect.poll(async () => Object.keys((await estudoGravado(request)).linux?.respostas ?? {}).length).toBe(linux.questoes.length);

    // Refazer e acertar tudo libera o terminal.
    page.once('dialog', (aviso) => void aviso.accept());
    await page.getByRole('button', { name: 'Refazer as questões' }).click();
    await responder(page, (i) => linux.questoes[i].correta);
    await expect(page.getByRole('heading', { name: 'Bloco de questões concluído' })).toBeVisible();
    await page.getByRole('button', { name: /Terminal →/ }).click();
    await expect(page.getByText(`Tarefa 1 de ${linux.tarefas.length}`)).toBeVisible();
  });

  test('o terminal libera uma tarefa por vez e volta como estava depois de recarregar', async ({ page, request }) => {
    await gravar(request, { linux: { contextoLido: true, respostas: todasCertas, etapa: 'terminal' } });
    await page.goto('/pt-br/painel');
    await abrirAbaDaTrilha(page, { aba: /^Linux$/ });

    const tarefas = page.getByRole('navigation', { name: 'Tarefas' });
    await expect(tarefas.getByRole('button', { name: '2, bloqueada' })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Próxima tarefa →' })).toBeDisabled();
    await expect(page.getByRole('button', { name: /Relatório →/ })).toBeDisabled();

    const terminal = page.getByRole('textbox', { name: /aluno@inovisao/ });
    await terminal.fill('pwd');
    await terminal.press('Enter');
    await expect(page.getByRole('log', { name: 'Saída do terminal' })).toContainText('/home/aluno');
    await terminal.fill('ls -a');
    await terminal.press('Enter');
    await expect(page.getByText('Tarefa concluída: Reconheça o terreno')).toBeVisible();
    await expect(tarefas.getByRole('button', { name: '2, pendente' })).toBeEnabled();

    await page.getByRole('button', { name: 'Próxima tarefa →' }).click();
    await terminal.fill('mkdir -p projetos/deteccao/resultados && cd projetos');
    await terminal.press('Enter');
    await expect(page.getByText('Tarefa concluída: Estrutura do projeto')).toBeVisible();

    await expect.poll(async () => (await estudoGravado(request)).linux?.tarefas ?? []).toEqual(['linux-t1', 'linux-t2']);
    await expect.poll(async () => (await estudoGravado(request)).linux?.comandos ?? []).toHaveLength(3);

    await page.reload();
    await abrirAbaDaTrilha(page, { aba: /^Linux$/ });
    // Volta no passo em que parou, com o terminal refeito: mesma pasta, mesmo histórico.
    await expect(page.getByRole('textbox', { name: /~\/projetos\$/ })).toBeVisible();
    await expect(page.getByRole('log', { name: 'Saída do terminal' })).toContainText('mkdir -p projetos/deteccao/resultados');
    await expect(tarefas.getByRole('button', { name: '1, concluída' })).toBeVisible();
  });

  test('o relatório entregue conclui a área e libera a próxima', async ({ page, request }) => {
    await gravar(request, { linux: { contextoLido: true, respostas: todasCertas, tarefas: linux.tarefas.map((t) => t.id), etapa: 'relatorio' } });
    await page.goto('/pt-br/painel');
    await abrirAbaDaTrilha(page, { aba: /^Linux$/ });

    await page.getByRole('button', { name: 'Entregar relatório' }).click();
    await expect(page.getByText('Escreva pelo menos 40 caracteres.')).toBeVisible();
    await page.getByLabel(/O que você aprendeu/).fill('Navegar com cd e pwd, listar ocultos com ls -a e combinar comandos com pipe.');
    await page.getByRole('radio', { name: /4 · Aprendi bem/ }).check();
    await page.getByRole('button', { name: 'Entregar relatório' }).click();
    await expect(page.getByText(/Entregue em .* · nota 100/)).toBeVisible();
    await expect.poll(async () => (await estudoGravado(request)).linux?.relatorio?.nota).toBe(100);

    await page.getByRole('tab', { name: 'Visão geral' }).click();
    await expect(page.locator('#situacao-linux')).toHaveText('Concluída · nota 100');
    await expect(page.getByRole('button', { name: 'Git e versionamento', exact: true })).toBeEnabled();
  });

  test('uma área bloqueada mostra só o que falta para abrir', async ({ page }) => {
    await page.goto('/pt-br/painel');
    await abrirAbaDaTrilha(page, { aba: /^Git/ });
    await expect(page.getByRole('heading', { name: 'Git e versionamento ainda está bloqueada' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Etapas da área' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Ir para Linux' }).click();
    await expect(page.getByRole('heading', { name: 'Linux e terminal', level: 3 })).toBeVisible();
  });

  test('sem barreiras graves de acessibilidade', async ({ page, request }) => {
    await gravar(request, { linux: { contextoLido: true, respostas: todasCertas, etapa: 'terminal' } });
    await page.goto('/pt-br/painel');
    await abrirAbaDaTrilha(page, { aba: /Visão geral/ });
    await expect(page.getByRole('heading', { name: 'Áreas de estudo' })).toBeVisible();
    const analisar = async () => {
      const resultado = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).include('#dashboard-trail').analyze();
      return resultado.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? '')).map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`);
    };
    expect(await analisar()).toEqual([]);

    await abrirAbaDaTrilha(page, { aba: /^Linux$/ });
    await expect(page.getByText(`Tarefa 1 de ${linux.tarefas.length}`)).toBeVisible();
    expect(await analisar()).toEqual([]);
    await passo(page, /Passo 2\s*Questões/).click();
    expect(await analisar()).toEqual([]);
    await passo(page, /Passo 1\s*Contexto/).click();
    expect(await analisar()).toEqual([]);
  });
});
