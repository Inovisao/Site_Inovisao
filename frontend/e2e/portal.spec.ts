import { expect, test } from '@playwright/test';
import { SESSOES } from './sessoes';

/*
 * Portal: o que cada papel enxerga depois de entrar. São os caminhos onde já
 * apareceram dois bugs de acesso — pessoa aprovada presa na tela de espera —
 * então o teste entra de verdade e confere o que a sessão libera.
 *
 * A sessão vem pronta de e2e/.auth (ver fixtures.setup.ts): o Strapi limita
 * tentativas de login, e logar a cada caso tornava a suíte instável.
 */

test('sem sessão, o portal oferece entrar ou criar conta', async ({ page }) => {
  await page.goto('/pt-br/painel');
  await expect(page.getByRole('button', { name: 'Abrir login' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Criar conta' })).toBeVisible();
});

test.describe('integrante', () => {
  test.use({ storageState: SESSOES.integrante });

  test('quem tem cadastro aprovado entra no portal, não na tela de espera', async ({ page }) => {
    await page.goto('/pt-br/painel');

    const menu = page.getByRole('navigation', { name: 'Seções do painel' });
    await expect(menu.getByRole('button', { name: /Perfil/ })).toBeVisible();
    await expect(menu.getByRole('button', { name: /Trilha/ })).toBeVisible();
    // A tela de espera de candidato não pode aparecer para quem já foi aprovado.
    await expect(page.getByRole('heading', { name: 'Área de candidato' })).toBeHidden();
  });

  test('integrante não enxerga auditoria nem contas', async ({ page }) => {
    await page.goto('/pt-br/painel');

    const menu = page.getByRole('navigation', { name: 'Seções do painel' });
    await expect(menu.getByRole('button', { name: /Auditoria/ })).toBeHidden();
    await expect(menu.getByRole('button', { name: /Contas/ })).toBeHidden();
  });

  test('a trilha de conhecimento marca e desmarca uma etapa', async ({ page }) => {
    await page.goto('/pt-br/painel');
    await page.getByRole('navigation', { name: 'Seções do painel' }).getByRole('button', { name: /Trilha/ }).click();
    // A lateral abre com o mouse em cima e cobre o começo do conteúdo: como uma
    // pessoa faria, o mouse sai dela antes de usar a página.
    await page.mouse.move(900, 400);

    const etapa = page.getByRole('button', { name: /Marcar como concluída|Desfazer/ }).first();
    await expect(etapa).toBeVisible();

    // Espera a gravação de verdade: só o aria-pressed deixaria passar uma corrida
    // entre o clique e a recarga dos dados.
    const marcar = async (de: boolean) => {
      const gravacao = page.waitForResponse(
        (resposta) => resposta.url().includes('/api/members/') && resposta.request().method() === 'PUT',
      );
      await etapa.click();
      const resposta = await gravacao;
      expect(resposta.ok(), `o progresso na trilha deveria ser gravado (HTTP ${resposta.status()}: ${await resposta.text()})`).toBeTruthy();
      await expect(etapa).toHaveAttribute('aria-pressed', String(!de));
    };

    const marcadaAntes = (await etapa.getAttribute('aria-pressed')) === 'true';
    await marcar(marcadaAntes);
    // Devolve ao estado original, para o teste não deixar rastro no banco.
    await marcar(!marcadaAntes);
  });

  test('os cursos da trilha combinam pesquisa, filtros e paginação', async ({ page }) => {
    await page.goto('/pt-br/painel');
    await page.getByRole('navigation', { name: 'Seções do painel' }).getByRole('button', { name: /Trilha/ }).click();
    await page.mouse.move(900, 400);

    const contador = page.locator('#trail-courses-results p');
    const paginas = page.getByRole('navigation', { name: 'Páginas de cursos' });
    await expect(contador).toHaveText('12 cursos encontrados');
    await expect(paginas).toContainText('Página 1 de 2');
    await expect(paginas.getByRole('button', { name: 'Anterior' })).toBeDisabled();

    await paginas.getByRole('button', { name: 'Próxima' }).click();
    await expect(paginas).toContainText('Página 2 de 2');
    await expect(paginas.getByRole('button', { name: 'Próxima' })).toBeDisabled();

    // Mudar um filtro volta para a primeira página; os filtros somam.
    await page.getByRole('button', { name: /^Categoria/ }).click();
    await page.getByRole('option', { name: 'Git', exact: true }).click();
    await expect(contador).toHaveText('3 cursos encontrados');
    await expect(paginas).toContainText('Página 1 de 1');
    await page.getByRole('button', { name: /^Duração/ }).click();
    await page.getByRole('option', { name: 'Até 3 horas' }).click();
    await expect(contador).toHaveText('2 cursos encontrados');

    await page.getByRole('button', { name: 'Limpar filtros' }).click();
    await page.getByRole('searchbox', { name: 'Buscar cursos' }).fill('opencv');
    await expect(contador).toHaveText('1 curso encontrado');
  });
});

test.describe('coordenador', () => {
  test.use({ storageState: SESSOES.coordenador });

  test('audita a própria equipe e não administra contas', async ({ page }) => {
    await page.goto('/pt-br/painel');

    const menu = page.getByRole('navigation', { name: 'Seções do painel' });
    await menu.getByRole('button', { name: /Auditoria/ }).click();

    await expect(page.getByRole('heading', { name: 'Auditoria de submissões' })).toBeVisible();
    // Alçada: o coordenador decide sobre a equipe, e o aviso precisa dizer isso.
    await expect(page.getByText('Você decide sobre as pessoas que orienta')).toBeVisible();
    await expect(menu.getByRole('button', { name: /Contas/ })).toBeHidden();
  });
});

test.describe('host', () => {
  test.use({ storageState: SESSOES.host });

  test('audita tudo e administra as contas do portal', async ({ page }) => {
    await page.goto('/pt-br/painel');

    const menu = page.getByRole('navigation', { name: 'Seções do painel' });
    await expect(menu.getByRole('button', { name: /Auditoria/ })).toBeVisible();
    await menu.getByRole('button', { name: /Contas/ }).click();

    await expect(page.getByRole('heading', { name: 'Contas do portal' })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Papel' }).first()).toBeVisible();
  });

  test('o cadastro de pessoa tem três desfechos, e recusar pede confirmação', async ({ page }) => {
    await page.goto('/pt-br/painel');
    await page.getByRole('navigation', { name: 'Seções do painel' }).getByRole('button', { name: /Auditoria/ }).click();

    // Cadastro pendente da candidata de demonstração.
    const cadastro = page.locator('li', { has: page.getByText('Ana Clara Ribeiro', { exact: true }) }).first();
    await expect(cadastro.getByRole('button', { name: 'Aprovar' })).toBeVisible();
    await expect(cadastro.getByRole('button', { name: 'Solicitar ajustes' })).toBeVisible();

    // Recusar exclui a conta: só depois de confirmar. Aqui o teste cancela, sem apagar nada.
    await cadastro.getByRole('button', { name: 'Recusar', exact: true }).click();
    const confirmacao = cadastro.getByRole('alertdialog');
    await expect(confirmacao).toContainText('Não dá para desfazer');
    await confirmacao.getByRole('button', { name: 'Cancelar' }).click();
    await expect(confirmacao).toBeHidden();
    await expect(page.getByText('Ana Clara Ribeiro', { exact: true })).toBeVisible();
  });
});
