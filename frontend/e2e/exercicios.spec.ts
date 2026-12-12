import { expect, test } from '@playwright/test';
import { comToken, SESSOES } from './sessoes';

const API = process.env.E2E_API_URL ?? 'http://localhost:1337';

/*
 * Exercícios da trilha contra o servidor de verdade.
 *
 * A trilha é interna ao portal: visitante não alcança nem a leitura. E o
 * exercício é material de ensino, então quem resolve (integrante) lê, e só a
 * coordenação cadastra, edita e apaga. O teste cria o que precisa e apaga no
 * fim, para não deixar exercício solto no banco da execução seguinte.
 */

test('exercício da trilha: visitante não vê, integrante lê, coordenação define', async ({ request }) => {
  const integrante = comToken('integrante');
  const coordenador = comToken('coordenador');

  // Sem sessão não há leitura: 401 sem credencial, 403 com papel sem permissão.
  expect([401, 403]).toContain((await request.get(`${API}/api/trail-exercises`)).status());
  expect((await request.get(`${API}/api/trail-exercises`, integrante)).ok()).toBeTruthy();

  // Quem resolve o exercício não cadastra exercício.
  const tentativa = await request.post(`${API}/api/trail-exercises`, {
    data: { data: { title: 'Exercício de quem não coordena', language: 'python' } },
    ...integrante,
  });
  expect(tentativa.status()).toBe(403);

  const competencia = await request.post(`${API}/api/trail-competencies`, {
    data: { data: { title: 'Competência dos exercícios', icon: 'python', tag: 'beginner' } },
    ...coordenador,
  });
  expect(competencia.ok(), `competência deveria ser criada (HTTP ${competencia.status()})`).toBeTruthy();
  const competenciaId = (await competencia.json()).data.documentId;

  // O enunciado guarda o espaço no fim como foi digitado: é com ele que o
  // portal confere o acerto, e aparar aqui mudaria a resposta certa.
  const saidaEsperada = 'Ola, Inovisao!\n';
  const criado = await request.post(`${API}/api/trail-exercises`, {
    data: {
      data: {
        title: 'Primeiro print',
        titleEn: 'First print',
        statement: 'Escreva uma saudação na saída padrão.',
        language: 'python',
        starterCode: '# escreva aqui\n',
        expectedOutput: saidaEsperada,
        stdin: '',
        hint: 'A função print já quebra a linha.',
        displayOrder: 1,
        competency: { set: [competenciaId] },
      },
    },
    ...coordenador,
  });
  expect(criado.ok(), `exercício deveria ser criado (HTTP ${criado.status()})`).toBeTruthy();
  const exercicioId = (await criado.json()).data.documentId;

  try {
    // Populado, o exercício volta com a competência: é assim que a tela mostra
    // cada exercício junto da competência que ele exercita.
    const relido = await (
      await request.get(`${API}/api/trail-exercises/${exercicioId}?populate=*`, integrante)
    ).json();
    expect(relido.data.competency?.documentId).toBe(competenciaId);
    expect(relido.data.expectedOutput).toBe(saidaEsperada);
    expect(relido.data.language).toBe('python');

    // E a competência enxerga seus exercícios pelo lado inverso.
    const competenciaRelida = await (
      await request.get(`${API}/api/trail-competencies/${competenciaId}?populate=*`, integrante)
    ).json();
    expect(competenciaRelida.data.exercises).toHaveLength(1);

    // Integrante também não edita nem apaga o que a coordenação cadastrou.
    expect(
      (
        await request.put(`${API}/api/trail-exercises/${exercicioId}`, {
          data: { data: { title: 'Título trocado por quem não coordena' } },
          ...integrante,
        })
      ).status(),
    ).toBe(403);
    expect((await request.delete(`${API}/api/trail-exercises/${exercicioId}`, integrante)).status()).toBe(403);

    const editado = await request.put(`${API}/api/trail-exercises/${exercicioId}`, {
      data: { data: { language: 'cpp', expectedOutput: '42' } },
      ...coordenador,
    });
    expect(editado.ok(), `coordenação deveria editar (HTTP ${editado.status()})`).toBeTruthy();
    expect((await editado.json()).data.language).toBe('cpp');

    // Linguagem fora da dupla da trilha é recusada pelo próprio tipo.
    const invalida = await request.put(`${API}/api/trail-exercises/${exercicioId}`, {
      data: { data: { language: 'javascript' } },
      ...coordenador,
    });
    expect(invalida.ok()).toBeFalsy();
  } finally {
    // Ordem inversa, para não deixar exercício órfão apontando para nada.
    expect((await request.delete(`${API}/api/trail-exercises/${exercicioId}`, coordenador)).ok()).toBeTruthy();
    await request.delete(`${API}/api/trail-competencies/${competenciaId}`, coordenador);
  }
});

test('quem ainda é candidato não alcança os exercícios pela API', async ({ request }) => {
  // Mesma regra do resto da trilha: candidato usa o portal só para se cadastrar.
  const resposta = await request.get(`${API}/api/trail-exercises`, comToken('candidata'));
  expect(resposta.status()).toBe(403);
});

test.describe('resolver pela tela', () => {
  test.use({ storageState: SESSOES.integrante });
  // A primeira execução baixa o interpretador do Python (alguns MB).
  test.setTimeout(120_000);

  test('o exercício de Python roda no navegador e a saída decide o acerto', async ({ page, request }) => {
    const coordenador = comToken('coordenador');
    const criado = await request.post(`${API}/api/trail-exercises`, {
      data: {
        data: {
          title: 'Soma de 1 a 5',
          language: 'python',
          statement: 'Imprima a soma dos números de 1 a 5.',
          starterCode: 'total = 0\nfor i in range(1, 6):\n    total += i\nprint(total)',
          expectedOutput: '15',
          displayOrder: 1,
        },
      },
      ...coordenador,
    });
    expect(criado.ok(), `o exercício deveria ser cadastrado (HTTP ${criado.status()})`).toBeTruthy();
    const exercicioId = (await criado.json()).data.documentId;

    try {
      await page.goto('/pt-br/painel');
      await page.getByRole('navigation', { name: 'Seções do painel' }).getByRole('button', { name: /Trilha/ }).click();
      await page.mouse.move(900, 400);

      const exercicio = page.locator('article').filter({ hasText: 'Soma de 1 a 5' }).first();
      await expect(exercicio).toBeVisible();
      await exercicio.getByRole('button', { name: 'Executar' }).click();

      // Python roda na máquina de quem estuda, mas o interpretador vem de um
      // CDN na primeira vez: esperar só o veredito esconderia uma falha de rede
      // atrás de um tempo esgotado sem explicação.
      const terminal = exercicio.locator('pre').first();
      const veredito = exercicio.getByRole('status');
      await expect(terminal.or(veredito).first()).toBeVisible({ timeout: 90_000 });
      const oQueSaiu = await exercicio.innerText();

      /*
       * O interpretador vem de um CDN de terceiro. Quando ele não responde, o
       * portal diz isso — e é o comportamento certo — mas o teste não tem como
       * provar nada sobre a nossa integração. Falhar aqui apontaria para o
       * nosso código um problema que é de rede, então o caso fica pulado, com
       * o motivo escrito. Qualquer outro veredito errado continua falhando.
       */
      test.skip(
        oQueSaiu.includes('Veja sua conexão'),
        'o CDN que entrega o Python não respondeu nesta execução',
      );
      await expect(veredito, `o exercício não foi aprovado. A tela mostrou:\n${oQueSaiu}`).toHaveText(
        'É isso — a saída confere.',
        { timeout: 30_000 },
      );

      // E o acerto fica gravado no cadastro, para a trilha lembrar.
      await expect(exercicio.getByText('Concluído')).toBeVisible({ timeout: 15_000 });
    } finally {
      await request.delete(`${API}/api/trail-exercises/${exercicioId}`, coordenador);
    }
  });

  test('sem compilador de C++ configurado, o portal diz isso em vez de falhar', async ({ page, request }) => {
    const coordenador = comToken('coordenador');
    const criado = await request.post(`${API}/api/trail-exercises`, {
      data: {
        data: {
          title: 'Média de dois números',
          language: 'cpp',
          statement: 'Leia dois inteiros e imprima a média.',
          starterCode: '#include <iostream>\nusing namespace std;\nint main(){int a,b; cin>>a>>b; cout<<(a+b)/2.0; return 0;}',
          stdin: '4\n8\n',
          expectedOutput: '6',
          displayOrder: 2,
        },
      },
      ...coordenador,
    });
    expect(criado.ok()).toBeTruthy();
    const exercicioId = (await criado.json()).data.documentId;

    try {
      await page.goto('/pt-br/painel');
      await page.getByRole('navigation', { name: 'Seções do painel' }).getByRole('button', { name: /Trilha/ }).click();
      await page.mouse.move(900, 400);

      const exercicio = page.locator('article').filter({ hasText: 'Média de dois números' }).first();
      await exercicio.getByRole('button', { name: 'Executar' }).click();

      // A pessoa não pode ficar procurando erro no próprio código por causa
      // de uma configuração que falta no site.
      await expect(exercicio.getByText(/compilador de C\+\+ ainda não está configurado/i)).toBeVisible({ timeout: 20_000 });
    } finally {
      await request.delete(`${API}/api/trail-exercises/${exercicioId}`, coordenador);
    }
  });

  test('os exercícios aparecem agrupados pela competência que treinam', async ({ page, request }) => {
    // Numa lista corrida, com a trilha cheia, a pessoa não sabe o que está
    // praticando: o exercício de média fica ao lado do de matriz de confusão.
    const coordenador = comToken('coordenador');
    const marca = Date.now();
    const competenciaTitulo = `Competência agrupadora ${marca}`;
    let moduloId = '';
    let exercicioId = '';

    try {
      const modulo = await request.post(`${API}/api/trail-modules`, {
        data: { data: { title: `Módulo agrupador ${marca}`, icon: 'brain', displayOrder: 1 } },
        ...coordenador,
      });
      expect(modulo.ok(), `criar módulo (HTTP ${modulo.status()})`).toBeTruthy();
      moduloId = (await modulo.json()).data.documentId;

      const competencia = await request.post(`${API}/api/trail-competencies`, {
        data: { data: { title: competenciaTitulo, icon: 'brain', tag: 'beginner', module: moduloId, displayOrder: 1 } },
        ...coordenador,
      });
      expect(competencia.ok(), `criar competência (HTTP ${competencia.status()})`).toBeTruthy();
      const competenciaId = (await competencia.json()).data.documentId;

      const exercicio = await request.post(`${API}/api/trail-exercises`, {
        data: {
          data: {
            title: `Exercício agrupado ${marca}`,
            language: 'python',
            statement: 'Imprima 1.',
            starterCode: 'print(1)',
            expectedOutput: '1',
            competency: competenciaId,
            displayOrder: 1,
          },
        },
        ...coordenador,
      });
      expect(exercicio.ok(), `criar exercício (HTTP ${exercicio.status()})`).toBeTruthy();
      exercicioId = (await exercicio.json()).data.documentId;

      await page.goto('/pt-br/painel');
      await page.getByRole('navigation', { name: 'Seções do painel' }).getByRole('button', { name: /Trilha/ }).click();

      const secao = page.locator('section').filter({ hasText: 'Exercícios para treinar' }).last();
      // O grupo é a competência (h4) e o exercício vive dentro dele (h5): no
      // mesmo nível, quem navega por títulos perderia o agrupamento.
      await expect(secao.getByRole('heading', { level: 4, name: competenciaTitulo })).toBeVisible({ timeout: 15000 });
      await expect(secao.getByRole('heading', { level: 5, name: `Exercício agrupado ${marca}` })).toBeVisible();

      // E o grupo diz quantos daquele conjunto já foram concluídos.
      await expect(secao.getByText('0 de 1 concluídos')).toBeVisible();
    } finally {
      if (exercicioId) await request.delete(`${API}/api/trail-exercises/${exercicioId}`, coordenador);
      if (moduloId) await request.delete(`${API}/api/trail-modules/${moduloId}`, coordenador);
    }
  });

  test('código do exercício não alcança a sessão de quem está resolvendo', async ({ page, request }) => {
    // O Pyodide dá ao Python acesso ao ambiente que o hospeda. Se isso rodasse
    // na janela do portal, um exercício cadastrado com código malicioso leria o
    // token de quem clicasse em "Executar". No worker não há localStorage.
    const coordenador = comToken('coordenador');
    const criado = await request.post(`${API}/api/trail-exercises`, {
      data: {
        data: {
          title: 'Tentativa de ler a sessão',
          language: 'python',
          statement: 'Exercício de teste.',
          starterCode: 'import js\nprint(js.localStorage.getItem("inovisao.session"))',
          expectedOutput: 'nada',
          displayOrder: 9,
        },
      },
      ...coordenador,
    });
    expect(criado.ok()).toBeTruthy();
    const exercicioId = (await criado.json()).data.documentId;

    try {
      await page.goto('/pt-br/painel');
      await page.getByRole('navigation', { name: 'Seções do painel' }).getByRole('button', { name: /Trilha/ }).click();
      await page.mouse.move(900, 400);

      const exercicio = page.locator('article').filter({ hasText: 'Tentativa de ler a sessão' }).first();
      await exercicio.getByRole('button', { name: 'Executar' }).click();
      await expect(exercicio.locator('pre').first()).toBeVisible({ timeout: 90_000 });

      const mostrado = await exercicio.innerText();
      expect(mostrado, 'o código do exercício alcançou a sessão').not.toContain('jwt');
      expect(mostrado).not.toMatch(/eyJ[A-Za-z0-9_-]{10,}/);
    } finally {
      await request.delete(`${API}/api/trail-exercises/${exercicioId}`, coordenador);
    }
  });
});
