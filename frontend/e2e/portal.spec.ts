import { expect, test, type Page } from '@playwright/test';
import { abrirAbaDaTrilha, comToken, SESSOES } from './sessoes';

const API = process.env.E2E_API_URL ?? 'http://localhost:1337';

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

  test('o portal nunca abre numa seção trancada', async ({ page }) => {
    /*
     * Quem ainda deve a trilha de entrada tem Perfil, Visão Geral e Projetos
     * trancados. O painel abria na Visão Geral assim mesmo e só pulava para a
     * trilha segundos depois: a pessoa via por quatro segundos justamente o
     * que a regra diz que ela não pode ver, e a tela saltava sozinha.
     */
    /*
     * A resposta sai atrasada de propósito. Com a API local respondendo em
     * milissegundos a janela do defeito fecha antes de qualquer verificação —
     * e é justamente num servidor lento (o plano gratuito acordando) que a
     * pessoa fica olhando a tela errada.
     */
    await page.route(`${API}/api/trail-steps**`, async (rota) => {
      await new Promise((pronto) => setTimeout(pronto, 2500));
      // Etapas anteriores ao cadastro: só essas trancam o portal (ver etapasDeEntrada).
      const resposta = await rota.fetch();
      const corpo = await resposta.json();
      corpo.data = corpo.data.map((etapa: object) => ({ ...etapa, createdAt: '2020-01-01T00:00:00.000Z' }));
      await rota.fulfill({ response: resposta, json: corpo });
    });

    await page.goto('/pt-br/painel');
    const menu = page.getByRole('navigation', { name: 'Seções do painel' });
    const visaoGeral = menu.getByRole('button', { name: /Visão Geral/ });
    await expect(visaoGeral).toBeVisible();

    for (let i = 0; i < 12; i += 1) {
      const mostrando = await page.getByRole('heading', { name: 'Sua visão geral' }).isVisible();
      expect(mostrando, 'a Visão Geral apareceu antes de se saber se ela está liberada').toBeFalsy();
      await page.waitForTimeout(300);
    }

    // E, no fim, quem deve a trilha está na trilha.
    await expect(menu.getByRole('button', { name: /Trilha/ })).toHaveAttribute('aria-current', 'page');
  });

  test('a trilha explica como se usa, e nenhum botão dela é enfeite', async ({ page }) => {
    await page.goto('/pt-br/painel');
    await page.getByRole('navigation', { name: 'Seções do painel' }).getByRole('button', { name: /Trilha/ }).click();
    await page.mouse.move(900, 400);

    /*
     * O card de boas-vindas abria uma apresentação que nunca existiu: era um
     * botão "Em breve" na primeira coisa que o recém-chegado vê. Agora ele
     * abre o que a pessoa precisa antes de qualquer material — o que é módulo,
     * competência, exercício e curso — e cada passo leva à seção que descreve.
     */
    const guia = page.getByRole('button', { name: 'Como a trilha funciona' });
    await expect(guia).toHaveAttribute('aria-expanded', 'false');
    await guia.click();
    await expect(page.getByRole('button', { name: 'Fechar o guia' })).toBeVisible();

    // O passo abre a aba que ele descreve. Era âncora enquanto a trilha era
    // uma página só; agora o destino é outra aba, e âncora para conteúdo que
    // não está montado não leva a lugar nenhum.
    await page.getByRole('button', { name: 'Ver a prática no terminal' }).click();
    await expect(page.getByRole('heading', { name: 'Linux e terminal' })).toBeVisible();
    const abaAtiva = page.getByRole('tab', { selected: true });
    await expect(abaAtiva).not.toHaveText('Visão geral');

    // E nenhum controle da trilha fica só de enfeite.
    const enfeites = await page.locator('#dashboard-trail [aria-disabled="true"], #dashboard-trail a[href="#"]').count();
    expect(enfeites, 'há controle sem ação na trilha').toBe(0);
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

  test('concluir um curso fica gravado e não tira o cadastro do ar', async ({ page, request }) => {
    /*
     * O curso é cadastrado aqui, e não tirado do catálogo de demonstração: ele
     * some assim que qualquer teste vizinho cadastra um módulo, e a falha
     * apareceria neste teste, longe da causa.
     */
    const coordenador = comToken('coordenador');
    const titulo = `Curso para concluir ${Date.now()}`;
    const curso = await request.post(`${API}/api/trail-courses`, {
      data: { data: { title: titulo, category: 'python', level: 'beginner', hours: 2, url: 'https://exemplo.test/curso' } },
      ...coordenador,
    });
    expect(curso.ok(), `cadastrar o curso (HTTP ${curso.status()})`).toBeTruthy();
    const cursoId = (await curso.json()).data.documentId;

    try {
    await page.goto('/pt-br/painel');
    await abrirAbaDaTrilha(page, { aba: /Cursos e aulas/ });
    await page.mouse.move(900, 400);

    // Filtra pelo título para que o primeiro cartão seja o deste teste.
    await page.getByRole('searchbox').first().fill(titulo);

    const concluir = page.getByRole('button', { name: /^(Concluí|Desfazer)$/ }).first();
    await expect(concluir).toBeVisible();
    const jaConcluido = (await concluir.getAttribute('aria-pressed')) === 'true';

    const gravacao = page.waitForResponse(
      (resposta) => resposta.url().includes('/api/members/') && resposta.request().method() === 'PUT',
    );
    await concluir.click();
    const resposta = await gravacao;
    expect(resposta.ok(), `a conclusão deveria ser gravada (HTTP ${resposta.status()})`).toBeTruthy();
    await expect(concluir).toHaveAttribute('aria-pressed', String(!jaConcluido));

    // Recarrega: o que importa é ter ficado gravado, não ter mudado na tela.
    await page.reload();
    await abrirAbaDaTrilha(page, { aba: /Cursos e aulas/ });
    await page.mouse.move(900, 400);
    await page.getByRole('searchbox').first().fill(titulo);
    await expect(page.getByRole('button', { name: /^(Concluí|Desfazer)$/ }).first()).toHaveAttribute(
      'aria-pressed',
      String(!jaConcluido),
    );

    // Progresso é assunto da pessoa: o cadastro aprovado continua no site.
    const publicos = await (await request.get(`${API}/api/members?pagination[pageSize]=200`)).json();
    expect(publicos.data.every((m: { submissionStatus: string }) => m.submissionStatus === 'approved')).toBe(true);

    // Devolve ao estado original, para o teste não deixar rastro no banco.
    await page.getByRole('button', { name: /^(Concluí|Desfazer)$/ }).first().click();
    } finally {
      await request.delete(`${API}/api/trail-courses/${cursoId}`, coordenador);
    }
  });

  test('os cursos da trilha combinam pesquisa, filtros e paginação', async ({ page }) => {
    await page.goto('/pt-br/painel');
    await abrirAbaDaTrilha(page, { aba: /Cursos e aulas/ });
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

  /*
   * A ilustração do card de boas-vindas reage ao mouse: os risquinhos piscam e
   * somem, o reflexo cruza a tela e a logo fica até o mouse sair. As camadas são
   * lidas pelo valor que o navegador mostra de verdade (opacidade calculada).
   */
  test.describe('ilustração de boas-vindas', () => {
    const abrirTrilha = async (page: Page) => {
      await page.goto('/pt-br/painel');
      await page.getByRole('navigation', { name: 'Seções do painel' }).getByRole('button', { name: /Trilha/ }).click();
      await page.mouse.move(900, 400);
      const ilustracao = page.locator('[data-welcome-art]');
      await ilustracao.scrollIntoViewIfNeeded();
      await expect(ilustracao).toHaveAttribute('data-phase', 'rest');
      return {
        ilustracao,
        logo: ilustracao.locator('[data-art="logo"]'),
        risquinho: ilustracao.locator('[data-art="spark"]').first(),
      };
    };

    test('a logo aparece ao passar o mouse, fica enquanto ele estiver ali e some ao sair', async ({ page }) => {
      const { ilustracao, logo, risquinho } = await abrirTrilha(page);
      await expect(logo).toHaveCSS('opacity', '0');
      await expect(risquinho).toHaveCSS('opacity', '1');

      await ilustracao.hover();
      await expect(ilustracao).toHaveAttribute('data-phase', 'awake');
      // Os risquinhos piscam e somem primeiro; depois o reflexo passa e a logo surge.
      await expect(risquinho).toHaveCSS('opacity', '0', { timeout: 8_000 });
      await expect(logo).toHaveCSS('opacity', '1', { timeout: 8_000 });

      // Mexer o mouse dentro da ilustração não reinicia nada, e a logo continua.
      const caixa = (await ilustracao.boundingBox())!;
      await page.mouse.move(caixa.x + caixa.width * 0.3, caixa.y + caixa.height * 0.6, { steps: 4 });
      await expect(ilustracao).toHaveAttribute('data-phase', 'awake');
      await expect(logo).toHaveCSS('opacity', '1');

      // Ao sair, a logo some, os risquinhos voltam e tudo termina no estado original.
      await page.mouse.move(900, 400);
      await expect(logo).toHaveCSS('opacity', '0', { timeout: 3_000 });
      await expect(ilustracao).toHaveAttribute('data-phase', 'rest', { timeout: 5_000 });
      await expect(risquinho).toHaveCSS('opacity', '1');
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    });

    test('entrar e sair antes da sequência acabar devolve a ilustração ao estado original', async ({ page }) => {
      const { ilustracao, logo, risquinho } = await abrirTrilha(page);

      // Várias entradas e saídas em sequência, a última cortando a sequência no começo.
      for (let vez = 0; vez < 4; vez++) {
        await ilustracao.hover();
        await expect(ilustracao).toHaveAttribute('data-phase', 'awake');
        await page.waitForTimeout(80 + vez * 120);
        await page.mouse.move(900, 400);
        await page.waitForTimeout(60);
      }

      await expect(ilustracao).toHaveAttribute('data-phase', 'rest', { timeout: 5_000 });
      await expect(logo).toHaveCSS('opacity', '0');
      await expect(risquinho).toHaveCSS('opacity', '1');
      await expect(risquinho).toHaveCSS('scale', 'none');
      // Sem animação sobrando: nada acumulou nas idas e vindas.
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    });

    test.describe('com movimento reduzido', () => {
      test.use({ reducedMotion: 'reduce' });

      test('só troca o estado: a logo aparece, e a planta e o reflexo não se mexem', async ({ page }) => {
        const { ilustracao, logo, risquinho } = await abrirTrilha(page);

        await ilustracao.hover();
        await expect(logo).toHaveCSS('opacity', '1', { timeout: 3_000 });
        await expect(risquinho).toHaveCSS('opacity', '0');
        await expect(ilustracao.locator('[data-art="stem"]')).toHaveCSS('rotate', 'none');
        await expect(ilustracao.locator('[data-art="glare"]')).toHaveCSS('opacity', '0');

        await page.mouse.move(900, 400);
        await expect(ilustracao).toHaveAttribute('data-phase', 'rest', { timeout: 3_000 });
        await expect(risquinho).toHaveCSS('opacity', '1');
      });
    });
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

  test('nomear um coordenador pela tela, sem abrir o admin do Strapi', async ({ page, request }) => {
    // O seletor já teve os quatro papéis menos este: nomear coordenador exigia
    // o admin do Strapi, que ninguém da coordenação acessa.
    await page.goto('/pt-br/painel');
    await page.getByRole('navigation', { name: 'Seções do painel' }).getByRole('button', { name: /Contas/ }).click();

    const linha = page.locator('li', { has: page.getByText('demo.integrante', { exact: false }) }).first();
    const seletor = linha.getByRole('combobox', { name: 'Papel' });
    await expect(seletor).toBeVisible();

    const papeis = await seletor.locator('option').allInnerTexts();
    expect(papeis, 'os quatro papéis precisam estar na lista').toEqual([
      'Candidato',
      'Integrante',
      'Coordenador (própria equipe)',
      'Host (auditor)',
    ]);

    try {
      // Mudar o papel muda o que a pessoa alcança: a tela pergunta antes.
      page.once('dialog', (aviso) => void aviso.accept());
      await seletor.selectOption({ value: 'coordinator' });
      // A gravação é o que importa: a tela poderia mostrar a escolha sem salvar.
      await expect
        .poll(async () => {
          const contas = await (await request.get(`${API}/api/session/users`, comToken('host'))).json();
          return contas.find((c: { username: string }) => c.username === 'demo.integrante')?.roleType;
        }, { message: 'o papel precisa chegar ao servidor' })
        .toBe('coordinator');
    } finally {
      const contas = await (await request.get(`${API}/api/session/users`, comToken('host'))).json();
      const alvo = contas.find((c: { username: string }) => c.username === 'demo.integrante');
      if (alvo) {
        await request.put(`${API}/api/session/users/${alvo.id}`, {
          data: { roleType: 'authenticated' },
          ...comToken('host'),
        });
      }
    }
  });
});

test.describe('sessão vencida', () => {
  test.use({ storageState: SESSOES.integrante });

  test('credencial recusada devolve a pessoa para a entrada, em vez de falhar calada', async ({ page }) => {
    await page.goto('/pt-br/painel');
    await expect(page.getByRole('navigation', { name: 'Seções do painel' })).toBeVisible();

    // O token vive na memória da aba, então vencê-lo de fora não adianta: quem
    // decide é o servidor. Aqui ele responde como responderia a um token velho.
    await page.route('**/api/members/**', (rota) =>
      rota.fulfill({ status: 401, contentType: 'application/json', body: '{"error":{"message":"Invalid credentials"}}' }),
    );

    await abrirAbaDaTrilha(page, { aba: /Cursos e aulas/ });
    await page.mouse.move(900, 400);
    await page.getByRole('button', { name: /^(Concluí|Desfazer)$/ }).first().click();

    // Em vez de "não foi possível salvar", o portal pede a entrada de novo.
    await expect(page.getByRole('button', { name: 'Abrir login' })).toBeVisible({ timeout: 15000 });
  });
});

test('link de curso com esquema perigoso é recusado pelo servidor', async ({ request }) => {
  // Quem cadastra é confiável, mas uma conta de coordenação comprometida não é:
  // um "javascript:..." salvo aqui executaria no navegador de quem clicasse.
  const autenticado = comToken('coordenador');

  const recusado = await request.post(`${API}/api/trail-courses`, {
    data: { data: { title: 'Curso com link ruim', category: 'git', level: 'beginner', url: 'javascript:alert(1)' } },
    ...autenticado,
  });
  expect(recusado.status()).toBe(400);

  // Sem link, o cartão anunciaria um material que ninguém abre.
  const semLink = await request.post(`${API}/api/trail-courses`, {
    data: { data: { title: 'Curso sem link', category: 'git', level: 'beginner' } },
    ...autenticado,
  });
  expect(semLink.status(), 'curso sem link deveria ser recusado').toBe(400);

  const aceito = await request.post(`${API}/api/trail-courses`, {
    data: { data: { title: 'Curso com link bom', category: 'git', level: 'beginner', url: 'https://exemplo.br/curso' } },
    ...autenticado,
  });
  expect(aceito.ok()).toBeTruthy();
  await request.delete(`${API}/api/trail-courses/${(await aceito.json()).data.documentId}`, autenticado);
});

test('o item de competência leva ao material, e recusa link perigoso', async ({ request }) => {
  /*
   * O item dizia o que aprender e não onde: a parte teórica da trilha era uma
   * lista de assuntos sem material. O link entra com a mesma recusa do curso,
   * porque vai parar num href do mesmo jeito.
   */
  const autenticado = comToken('coordenador');
  const marca = Date.now();
  let moduloId = '';

  try {
    const modulo = await request.post(`${API}/api/trail-modules`, {
      data: { data: { title: `Módulo com material ${marca}`, icon: 'branch', displayOrder: 1 } },
      ...autenticado,
    });
    expect(modulo.ok(), `criar módulo (HTTP ${modulo.status()})`).toBeTruthy();
    moduloId = (await modulo.json()).data.documentId;

    const competencia = await request.post(`${API}/api/trail-competencies`, {
      data: { data: { title: `Competência com material ${marca}`, icon: 'branch', tag: 'beginner', module: moduloId } },
      ...autenticado,
    });
    expect(competencia.ok(), `criar competência (HTTP ${competencia.status()})`).toBeTruthy();
    const competenciaId = (await competencia.json()).data.documentId;

    const recusado = await request.post(`${API}/api/trail-competency-items`, {
      data: { data: { label: 'Item com link ruim', competency: competenciaId, url: 'javascript:alert(1)' } },
      ...autenticado,
    });
    expect(recusado.status(), 'link com esquema perigoso precisa ser recusado').toBe(400);

    const aceito = await request.post(`${API}/api/trail-competency-items`, {
      data: { data: { label: 'Item com material', competency: competenciaId, url: 'https://exemplo.br/material' } },
      ...autenticado,
    });
    expect(aceito.ok(), `item com link bom deveria ser aceito (HTTP ${aceito.status()})`).toBeTruthy();
    expect((await aceito.json()).data.url).toBe('https://exemplo.br/material');
  } finally {
    if (moduloId) await request.delete(`${API}/api/trail-modules/${moduloId}`, autenticado);
  }
});

test.describe('coordenação na trilha', () => {
  test.use({ storageState: SESSOES.coordenador });

  test('cadastra um curso pela tela e ele aparece na lista', async ({ page }) => {
    await page.goto('/pt-br/painel');
    await abrirAbaDaTrilha(page, { aba: /Cursos e aulas/ });
    await page.mouse.move(900, 400);

    // O cadastro fica recolhido: quem vem estudar não precisa vê-lo.
    const abrir = page.getByRole('button', { name: 'Adicionar curso' });
    await expect(abrir).toHaveAttribute('aria-expanded', 'false');
    await abrir.click();

    const cadastro = page.locator('#trail-courses-cadastro');
    await expect(cadastro).toBeVisible();
    await cadastro.getByRole('button', { name: /Novo curso/ }).click();

    const titulo = `Curso pela tela ${Date.now()}`;
    await cadastro.getByLabel('Título').first().fill(titulo);
    await cadastro.getByLabel('Horas').fill('6');
    // O link é obrigatório: é ele que o botão "Ver curso" abre.
    await cadastro.getByLabel('Link').first().fill('https://exemplo.test/curso-pela-tela');

    const gravacao = page.waitForResponse(
      (r) => r.url().includes('/api/trail-courses') && r.request().method() === 'POST',
    );
    await cadastro.getByRole('button', { name: /Salvar|Cadastrar/ }).first().click();
    const resposta = await gravacao;
    expect(resposta.ok(), `o curso deveria ser gravado (HTTP ${resposta.status()})`).toBeTruthy();

    // O catálogo de demonstração sai de cena assim que existe curso de verdade.
    await expect(page.getByRole('heading', { name: titulo })).toBeVisible({ timeout: 15000 });
  });
});

test('curso da trilha: integrante lê, coordenação cadastra, visitante não vê', async ({ request }) => {


  // A trilha é interna ao portal: sem sessão, nem a lista.
  expect([401, 403]).toContain((await request.get(`${API}/api/trail-courses`)).status());

  const integrante = comToken('integrante');
  expect((await request.get(`${API}/api/trail-courses`, integrante)).ok()).toBeTruthy();

  // Quem não coordena não define a trilha.
  const tentativa = await request.post(`${API}/api/trail-courses`, {
    data: { data: { title: 'Curso de quem não pode', category: 'git', level: 'beginner' } },
    ...integrante,
  });
  expect(tentativa.status()).toBe(403);

  const coordenador = comToken('coordenador');
  const criado = await request.post(`${API}/api/trail-courses`, {
    data: {
      data: { title: 'Curso de teste', category: 'python', level: 'intermediate', hours: 8, url: 'https://exemplo.test/curso-de-teste' },
    },
    ...coordenador,
  });
  expect(criado.ok(), `a coordenação deveria cadastrar (HTTP ${criado.status()})`).toBeTruthy();
  const { data } = await criado.json();
  // Quem cadastrou é carimbado depois da resposta (ver stampSubmitter), então a
  // conferência é na releitura, que é onde isso precisa estar de fato.
  const relido = await (await request.get(`${API}/api/trail-courses/${data.documentId}`, coordenador)).json();
  expect(relido.data.submittedByUsername, 'o curso guarda quem cadastrou').toBe('demo.coordenador');
  expect(relido.data.hours).toBe(8);

  // Limpa, para o teste não deixar curso de teste na trilha de ninguém.
  expect((await request.delete(`${API}/api/trail-courses/${data.documentId}`, coordenador)).ok()).toBeTruthy();
});

test.describe('coordenação define a trilha pela tela', () => {
  test.use({ storageState: SESSOES.coordenador });

  test('um módulo cadastrado substitui a trilha de demonstração', async ({ page, request }) => {
    const autenticado = comToken('coordenador');

    const titulo = `Módulo pela tela ${Date.now()}`;
    const criado = await request.post(`${API}/api/trail-modules`, {
      data: { data: { title: titulo, icon: 'brain', estimatedMinutes: 45, activities: 2 } },
      ...autenticado,
    });
    expect(criado.ok()).toBeTruthy();
    const moduloId = (await criado.json()).data.documentId;

    try {
      await page.goto('/pt-br/painel');
      // Os módulos cadastrados ficam na aba deles; a visão geral é a das áreas de estudo.
      await abrirAbaDaTrilha(page, { aba: /Módulos da coordenação/ });

      // Com trilha cadastrada, a de demonstração sai inteira de cena.
      // Aparece no destaque do próximo módulo e na lista; basta encontrar um.
      await expect(page.getByRole('heading', { name: titulo }).first()).toBeVisible({ timeout: 15000 });
      await expect(page.getByRole('heading', { name: 'Git e GitHub' }).first()).toBeHidden();

      // E a coordenação encontra os formulários dos três, na visão geral: é lá
      // que ela cria o primeiro módulo, quando a aba dos módulos ainda não existe.
      await page.getByRole('tab', { name: 'Visão geral' }).click();
      for (const secao of ['Módulos da trilha', 'Competências', 'Itens das competências']) {
        await expect(page.getByText(secao, { exact: true }).first()).toBeVisible();
      }

      // Os cursos de demonstração somem junto: a trilha do laboratório com doze
      // cursos inventados embaixo, de "Ver curso" morto, é pior que lista vazia.
      // Conferido pelo sumiço de um curso de demonstração, e não pela lista
      // vazia: outro teste pode cadastrar um curso de verdade enquanto este roda.
      const cursos = page.locator('section').filter({ hasText: 'Continue Aprendendo' }).last();
      await expect(cursos.getByText('Git e GitHub na Prática')).toBeHidden();
    } finally {
      await request.delete(`${API}/api/trail-modules/${moduloId}`, autenticado);
    }
  });

  test('a competência do primeiro módulo vem antes da do segundo', async ({ page, request }) => {
    // A posição cadastrada é local ao módulo: quem cria a primeira competência
    // de cada um escreve 1 nos dois. Ordenar só por ela embaralharia a trilha,
    // e numa trilha a ordem é o próprio conteúdo.
    const autenticado = comToken('coordenador');
    const marca = Date.now();
    const criados: string[] = [];
    const competencias: string[] = [];

    try {
      // A posição dentro do módulo contradiz a ordem dos módulos de propósito:
      // o primeiro módulo recebe a competência 2 e o segundo a competência 1.
      // Sem isso o teste passaria por acaso, no desempate por identificador.
      for (const [posicaoNoModulo, nome] of [[2, 'Primeiro'], [1, 'Segundo']] as const) {
        const modulo = await request.post(`${API}/api/trail-modules`, {
          data: { data: { title: `${nome} módulo ${marca}`, icon: 'brain', displayOrder: nome === 'Primeiro' ? 1 : 2 } },
          ...autenticado,
        });
        expect(modulo.ok(), `criar módulo (HTTP ${modulo.status()})`).toBeTruthy();
        const moduloId = (await modulo.json()).data.documentId;
        criados.push(moduloId);

        const competencia = await request.post(`${API}/api/trail-competencies`, {
          data: { data: { title: `Competência do ${nome.toLowerCase()} ${marca}`, icon: 'brain', tag: 'beginner', module: moduloId, displayOrder: posicaoNoModulo } },
          ...autenticado,
        });
        expect(competencia.ok(), `criar competência (HTTP ${competencia.status()})`).toBeTruthy();
        competencias.push(`Competência do ${nome.toLowerCase()} ${marca}`);
      }

      await page.goto('/pt-br/painel');
      await page.getByRole('navigation', { name: 'Seções do painel' }).getByRole('button', { name: /Trilha/ }).click();
      await expect(page.getByText(competencias[0], { exact: true }).first()).toBeVisible({ timeout: 15000 });

      const posicoes = await page.evaluate((titulos) => {
        const texto = document.body.innerText;
        return titulos.map((t) => texto.indexOf(t));
      }, competencias);

      expect(posicoes[0], 'as duas competências precisam aparecer').toBeGreaterThanOrEqual(0);
      expect(posicoes[1], 'as duas competências precisam aparecer').toBeGreaterThanOrEqual(0);
      expect(posicoes[0], 'a competência do primeiro módulo precisa vir antes').toBeLessThan(posicoes[1]);
    } finally {
      for (const id of criados) await request.delete(`${API}/api/trail-modules/${id}`, autenticado);
    }
  });
});

test('rebaixar alguém tira o acesso junto, e a subida não desfaz isso', async ({ request }) => {
  // A subida promove conta aprovada que ficou em Candidato. Se rebaixar não
  // retirasse o acesso, a decisão de quem audita seria desfeita no reinício.
  const host = comToken('host');
  const contas = await (await request.get(`${API}/api/session/users`, host)).json();
  const alvo = contas.find((conta: { username: string; roleType: string }) => conta.username === 'demo.integrante');
  expect(alvo, 'o integrante de demonstração precisa existir').toBeTruthy();

  const rebaixar = await request.put(`${API}/api/session/users/${alvo.id}`, {
    data: { roleType: 'candidate' },
    ...host,
  });
  expect(rebaixar.ok(), `o Host deveria poder rebaixar (HTTP ${rebaixar.status()})`).toBeTruthy();

  try {
    // O cadastro acompanha: sem acesso, a reconciliação da subida não o devolve.
    const perfis = await (await request.get(`${API}/api/members?pagination[pageSize]=200`, host)).json();
    const perfil = perfis.data.find((m: { submittedByUsername: string }) => m.submittedByUsername === 'demo.integrante');
    expect(perfil?.accessGranted, 'rebaixar precisa retirar o acesso').toBe(false);
  } finally {
    await request.put(`${API}/api/session/users/${alvo.id}`, { data: { roleType: 'authenticated' }, ...host });
  }

  // Promover de volta devolve o acesso, sem mexer no cadastro à mão.
  const perfis = await (await request.get(`${API}/api/members?pagination[pageSize]=200`, host)).json();
  const perfil = perfis.data.find((m: { submittedByUsername: string }) => m.submittedByUsername === 'demo.integrante');
  expect(perfil?.accessGranted, 'promover precisa devolver o acesso').toBe(true);
});

test('quem ainda é candidato não alcança a trilha pela API', async ({ request }) => {
  // O painel já esconde a trilha de quem espera análise, mas esconder na tela
  // não é impedir: sem a permissão separada, bastava chamar a API.
  const candidata = comToken('candidata');
  for (const colecao of ['trail-steps', 'trail-courses', 'trail-modules', 'trail-competencies', 'trail-competency-items']) {
    const resposta = await request.get(`${API}/api/${colecao}`, candidata);
    expect(resposta.status(), `${colecao} não devia responder a candidata`).toBe(403);
  }

  // E o painel dela continua de pé, que é o que ela usa para se cadastrar.
  const sessao = await request.get(`${API}/api/session/me`, candidata);
  expect(sessao.ok()).toBeTruthy();
  expect((await sessao.json()).roleType).toBe('candidate');
});

test('módulos, competências e itens: coordenação define, integrante só lê', async ({ request }) => {
  const integrante = comToken('integrante');
  const coordenador = comToken('coordenador');

  for (const colecao of ['trail-modules', 'trail-competencies', 'trail-competency-items']) {
    // Interno ao portal: visitante não vê a trilha.
    expect([401, 403]).toContain((await request.get(`${API}/api/${colecao}`)).status());
    expect((await request.get(`${API}/api/${colecao}`, integrante)).ok()).toBeTruthy();
    // Quem não coordena não define a trilha.
    const tentativa = await request.post(`${API}/api/${colecao}`, {
      data: { data: { title: 'x', label: 'x' } },
      ...integrante,
    });
    expect(tentativa.status(), `${colecao} deveria recusar quem não coordena`).toBe(403);
  }

  // O caminho inteiro: módulo → competência → item, cada um preso ao anterior.
  const modulo = await request.post(`${API}/api/trail-modules`, {
    data: { data: { title: 'Módulo de teste', icon: 'code', estimatedMinutes: 90, activities: 3 } },
    ...coordenador,
  });
  expect(modulo.ok(), `módulo deveria ser criado (HTTP ${modulo.status()})`).toBeTruthy();
  const moduloId = (await modulo.json()).data.documentId;

  const competencia = await request.post(`${API}/api/trail-competencies`, {
    data: { data: { title: 'Competência de teste', icon: 'python', tag: 'beginner', module: { set: [moduloId] } } },
    ...coordenador,
  });
  expect(competencia.ok(), `competência deveria ser criada (HTTP ${competencia.status()})`).toBeTruthy();
  const competenciaId = (await competencia.json()).data.documentId;

  const item = await request.post(`${API}/api/trail-competency-items`, {
    data: { data: { label: 'Item de teste', competency: { set: [competenciaId] } } },
    ...coordenador,
  });
  expect(item.ok(), `item deveria ser criado (HTTP ${item.status()})`).toBeTruthy();

  // A competência precisa voltar com seu módulo e seus itens, que é como a tela monta a trilha.
  const relida = await (
    await request.get(`${API}/api/trail-competencies/${competenciaId}?populate=*`, integrante)
  ).json();
  expect(relida.data.module?.documentId).toBe(moduloId);
  expect(relida.data.items).toHaveLength(1);

  // Limpa na ordem inversa, para não deixar competência órfã.
  await request.delete(`${API}/api/trail-competency-items/${(await item.json()).data.documentId}`, coordenador);
  await request.delete(`${API}/api/trail-competencies/${competenciaId}`, coordenador);
  await request.delete(`${API}/api/trail-modules/${moduloId}`, coordenador);
});

test.describe('trilha: navegar do módulo à competência', () => {
  test.use({ storageState: SESSOES.integrante });

  test('o botão do módulo leva às competências dele, em vez de dizer "em breve"', async ({ page }) => {
    await page.goto('/pt-br/painel');
    await abrirAbaDaTrilha(page, { aba: /Módulos da coordenação/ });

    // Só dentro da trilha: enquanto ela carrega, o primeiro "Abrir…" da página é
    // o "Abrir menu" do site, e num servidor lento o teste clicava nele.
    const abrir = page.locator('#dashboard-trail').getByRole('button', { name: /^Abrir / }).first();
    await expect(abrir).toBeVisible();
    // Um botão que não leva a lugar nenhum é pior que botão nenhum.
    await expect(abrir).not.toHaveAttribute('title', /breve|soon/i);

    await abrir.click();
    // A competência de destino fica visível depois da rolagem.
    const competencia = page.locator('[id^="trail-competency-"]').first();
    await expect(competencia).toBeInViewport({ timeout: 10000 });
  });
});

test.describe('trilha: nada vaza do cartão', () => {
  // A barra lateral do Host deixa a coluna dos botões estreita; foi lá que o
  // "Ver módulos" saiu por cima do cartão vizinho. O teste roda nessa sessão
  // de propósito, e não na do integrante, onde sobra espaço e o defeito some.
  test.use({ storageState: SESSOES.host });

  for (const largura of [1280, 1600]) {
    test(`nada na trilha ultrapassa a borda do cartão em ${largura}px`, async ({ page }) => {
      await page.setViewportSize({ width: largura, height: 900 });
      await page.goto('/pt-br/painel');
      await abrirAbaDaTrilha(page, { aba: /Módulos da coordenação/ });
      await expect(page.getByRole('button', { name: /Continuar aprendendo|Ver módulos/ }).first()).toBeVisible();

      const vazamentos = await page.evaluate(() => {
        const secao = document.querySelector('#dashboard-trail');
        if (!secao) return [{ quem: 'a trilha não abriu', excesso: 0 }];
        const fora: { quem: string; excesso: number }[] = [];
        const cartoes = [...secao.querySelectorAll('div[class*="rounded-"]')].filter(
          (c) => c.getBoundingClientRect().width > 200,
        );
        for (const cartao of cartoes) {
          const limite = cartao.getBoundingClientRect();
          for (const filho of cartao.querySelectorAll('button, a, span, li')) {
            const caixa = filho.getBoundingClientRect();
            // 2px de folga: arredondamento de subpixel não é vazamento.
            if (caixa.width > 0 && caixa.right > limite.right + 2) {
              fora.push({ quem: (filho.textContent || '').trim().slice(0, 40), excesso: Math.round(caixa.right - limite.right) });
            }
          }
        }
        return fora;
      });

      expect(vazamentos, `saindo do cartão: ${JSON.stringify(vazamentos)}`).toEqual([]);
    });
  }
});

test.describe('trilha em abas', () => {
  test.use({ storageState: SESSOES.coordenador });

  test('cada módulo mostra só o que é dele, e o vizinho fica fora', async ({ page, request }) => {
    // A trilha inteira numa rolagem só misturava terminal, Git, anotação e
    // LaTeX: quem vinha estudar Python passava por tudo antes de chegar lá.
    const coordenador = comToken('coordenador');
    const marca = Date.now();
    const criados: { modulo: string; competencia: string }[] = [];

    try {
      for (const nome of ['A', 'B']) {
        const modulo = await request.post(`${API}/api/trail-modules`, {
          data: { data: { title: `Módulo ${nome} ${marca}`, icon: 'brain', displayOrder: nome === 'A' ? 1 : 2 } },
          ...coordenador,
        });
        expect(modulo.ok(), `criar módulo ${nome} (HTTP ${modulo.status()})`).toBeTruthy();
        const moduloId = (await modulo.json()).data.documentId;

        const competencia = await request.post(`${API}/api/trail-competencies`, {
          data: { data: { title: `Assunto de ${nome} ${marca}`, icon: 'brain', tag: 'beginner', module: moduloId, displayOrder: 1 } },
          ...coordenador,
        });
        expect(competencia.ok(), `criar competência ${nome} (HTTP ${competencia.status()})`).toBeTruthy();
        const competenciaId = (await competencia.json()).data.documentId;
        criados.push({ modulo: moduloId, competencia: competenciaId });
        // Módulo sem item a estudar não entra no progresso.
        const item = await request.post(`${API}/api/trail-competency-items`, {
          data: { data: { label: `Item de ${nome} ${marca}`, competency: competenciaId } },
          ...coordenador,
        });
        expect(item.ok(), `criar item ${nome} (HTTP ${item.status()})`).toBeTruthy();
      }

      await page.goto('/pt-br/painel');
      await abrirAbaDaTrilha(page, { aba: new RegExp(`Módulo A ${marca}`) });

      await expect(page.getByRole('heading', { name: `Assunto de A ${marca}` })).toBeVisible();
      await expect(page.getByRole('heading', { name: `Assunto de B ${marca}` })).toHaveCount(0);

      // E a aba vizinha troca o conteúdo, em vez de empilhar mais rolagem.
      await abrirAbaDaTrilha(page, { aba: new RegExp(`Módulo B ${marca}`) });
      await expect(page.getByRole('heading', { name: `Assunto de B ${marca}` })).toBeVisible();
      await expect(page.getByRole('heading', { name: `Assunto de A ${marca}` })).toHaveCount(0);

      // O progresso dos módulos fica na lista deles.
      await page.getByRole('tab', { name: 'Módulos da coordenação' }).click();
      await expect(page.getByText(/módulos concluídos|modules completed/)).toBeVisible();
    } finally {
      for (const { modulo, competencia } of criados) {
        await request.delete(`${API}/api/trail-competencies/${competencia}`, coordenador);
        await request.delete(`${API}/api/trail-modules/${modulo}`, coordenador);
      }
    }
  });
});

test.describe('saída do portal', () => {
  test.use({ storageState: SESSOES.integrante });

  test('dá para voltar ao site e encerrar a sessão', async ({ page }) => {
    // A única porta para fora era o logo, sem rótulo visível, e não havia
    // "Sair" nenhum: quem entrava ficava preso na área interna, sem como
    // voltar ao site nem encerrar a sessão num computador compartilhado.
    await page.goto('/pt-br/painel');
    await expect(page.getByRole('navigation', { name: 'Seções do painel' })).toBeVisible();

    const voltar = page.getByRole('link', { name: 'Voltar ao site' });
    await expect(voltar).toHaveAttribute('href', '/pt-br');

    await page.getByRole('button', { name: 'Sair' }).click();
    // Encerrar leva de volta à porta de entrada, e não a uma tela em branco.
    await expect(page.getByRole('button', { name: 'Abrir login' })).toBeVisible({ timeout: 15000 });
  });
});

test.describe('trilha: o que a pessoa faz não se perde', () => {
  test.use({ storageState: SESSOES.integrante });

  /** Módulo com dois itens e um exercício, apagados no fim. */
  const comTrilha = async (
    request: import('@playwright/test').APIRequestContext,
    caso: (marca: number) => Promise<void>,
  ) => {
    const coordenador = comToken('coordenador');
    const marca = Date.now();
    const criados: Array<[string, string]> = [];
    const criar = async (colecao: string, data: Record<string, unknown>) => {
      const resposta = await request.post(`${API}/api/${colecao}`, { data: { data }, ...coordenador });
      expect(resposta.ok(), `criar ${colecao} (HTTP ${resposta.status()})`).toBeTruthy();
      const id = (await resposta.json()).data.documentId as string;
      criados.unshift([colecao, id]);
      return id;
    };
    try {
      const modulo = await criar('trail-modules', { title: `Módulo firme ${marca}`, icon: 'code', displayOrder: 0 });
      const competencia = await criar('trail-competencies', {
        title: `Competência firme ${marca}`, icon: 'python', tag: 'beginner', module: modulo, displayOrder: 1,
      });
      await criar('trail-competency-items', { label: `Primeiro ${marca}`, competency: competencia, displayOrder: 1 });
      await criar('trail-competency-items', { label: `Segundo ${marca}`, competency: competencia, displayOrder: 2 });
      await criar('trail-exercises', {
        title: `Rascunho ${marca}`, language: 'python', starterCode: 'print(0)', expectedOutput: '1', competency: competencia,
      });
      await caso(marca);
    } finally {
      for (const [colecao, id] of criados) await request.delete(`${API}/api/${colecao}/${id}`, coordenador);
    }
  };

  test('marcar dois itens em seguida grava os dois', async ({ page, request }) => {
    await comTrilha(request, async (marca) => {
      // Servidor lento é o caso comum em produção, e é ele que abre a janela
      // em que o segundo clique partia da lista velha e apagava o primeiro.
      await page.route('**/api/members/*', async (rota) => {
        await new Promise((resolver) => setTimeout(resolver, 600));
        await rota.continue();
      });
      await page.goto('/pt-br/painel');
      await abrirAbaDaTrilha(page, { aba: new RegExp(`Módulo firme ${marca}`) });

      const primeiro = page.getByRole('button', { name: new RegExp(`^Primeiro ${marca}`) });
      const segundo = page.getByRole('button', { name: new RegExp(`^Segundo ${marca}`) });
      const antes = (await (await request.get(`${API}/api/session/me`, comToken('integrante'))).json()).completedTrailItems.length;
      await primeiro.click();
      await segundo.click();
      await expect(primeiro).toHaveAttribute('aria-pressed', 'true');
      await expect(segundo).toHaveAttribute('aria-pressed', 'true');

      await expect
        .poll(async () => {
          const sessao = await (await request.get(`${API}/api/session/me`, comToken('integrante'))).json();
          return sessao.completedTrailItems.length - antes;
        })
        .toBe(2);
      await page.reload();
      await abrirAbaDaTrilha(page, { aba: new RegExp(`Módulo firme ${marca}`) });
      await expect(primeiro).toHaveAttribute('aria-pressed', 'true');
      await expect(segundo).toHaveAttribute('aria-pressed', 'true');
    });
  });

  test('quando não dá para gravar, a tela desfaz e avisa', async ({ page, request }) => {
    await comTrilha(request, async (marca) => {
      await page.goto('/pt-br/painel');
      await abrirAbaDaTrilha(page, { aba: new RegExp(`Módulo firme ${marca}`) });
      await page.route('**/api/members/*', (rota) =>
        rota.request().method() === 'PUT' ? rota.abort() : rota.continue(),
      );
      const item = page.getByRole('button', { name: new RegExp(`^Primeiro ${marca}`) });
      await item.click();
      await expect(page.getByRole('alert')).toContainText('não foi gravado');
      await expect(item).toHaveAttribute('aria-pressed', 'false');
    });
  });

  test('o código escrito continua lá ao trocar de aba e voltar', async ({ page, request }) => {
    await comTrilha(request, async (marca) => {
      await page.goto('/pt-br/painel');
      const aba = new RegExp(`Módulo firme ${marca}`);
      await abrirAbaDaTrilha(page, { aba });
      const editor = page.getByRole('textbox', { name: new RegExp(`Rascunho ${marca}`) });
      await editor.fill('print("meu raciocínio")');
      await page.getByRole('tab', { name: /Cursos e aulas/ }).click();
      await abrirAbaDaTrilha(page, { aba });
      await expect(editor).toHaveValue('print("meu raciocínio")');

      await page.getByRole('button', { name: 'Recomeçar' }).click();
      await expect(editor).toHaveValue('print(0)');
    });
  });

  test('no celular dá para ler a trilha inteira, sem cortes', async ({ page, request }) => {
    await comTrilha(request, async (marca) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto('/pt-br/painel');
      await abrirAbaDaTrilha(page, { aba: new RegExp(`Módulo firme ${marca}`) });
      await expect(page.getByRole('button', { name: new RegExp(`^Primeiro ${marca}`) })).toBeVisible();

      // O nome do item é o conteúdo: "Navegaç…" não diz a ninguém o que estudar.
      const cortados = await page.locator('#dashboard-trail li button span').evaluateAll((textos) =>
        textos.filter((texto) => texto.scrollWidth > texto.clientWidth && texto.textContent).map((texto) => texto.textContent),
      );
      expect(cortados).toEqual([]);

      // As abas ficam numa faixa só, com a escolhida à vista, e não em sete linhas.
      const faixa = await page.getByRole('tablist').boundingBox();
      expect(faixa!.height).toBeLessThan(80);
      await expect(page.getByRole('tab', { selected: true })).toBeInViewport({ ratio: 0.9 });

      // E o logo não encosta nos botões do cabeçalho.
      const logo = await page.locator('.nav-logotype:visible').first().boundingBox();
      const sair = await page.getByRole('button', { name: 'Sair' }).boundingBox();
      expect(sair!.x - (logo!.x + logo!.width)).toBeGreaterThanOrEqual(8);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    });
  });

  test('"Continuar aprendendo" abre o módulo a estudar', async ({ page, request }) => {
    await comTrilha(request, async (marca) => {
      await page.goto('/pt-br/painel');
      await abrirAbaDaTrilha(page, { aba: /Módulos da coordenação/ });
      await page.getByRole('button', { name: 'Continuar aprendendo' }).click();
      // O módulo aberto continua sob a aba dos módulos, com o assunto dele na tela.
      await expect(page.getByRole('tab', { selected: true })).toHaveText('Módulos da coordenação');
      // O título aparece no módulo e na lista de exercícios dele; basta o primeiro.
      await expect(page.getByRole('heading', { name: `Competência firme ${marca}` }).first()).toBeVisible();
    });
  });
});
