import { mkdirSync, writeFileSync } from 'node:fs';
import { expect, request, test as setup } from '@playwright/test';
import { SESSOES } from './sessoes';

/*
 * Conteúdo mínimo para os testes de ponta a ponta.
 *
 * O seed de desenvolvimento cria contas, integrantes e projetos, mas não
 * publicações nem etapas de trilha — e um teste contra lista vazia não prova
 * nada. Aqui o próprio Host cria o que falta, o que de quebra exercita os
 * caminhos de cadastro e de aprovação.
 *
 * Também guarda a sessão de cada persona em e2e/.auth: o Strapi limita
 * tentativas de login (429 depois de algumas seguidas), então os testes entram
 * uma vez só e reaproveitam a sessão, em vez de logar a cada caso.
 *
 * É idempotente: se o conteúdo já existe, não duplica.
 */

const API = process.env.E2E_API_URL ?? 'http://localhost:1337';
const SENHA = process.env.INOVISAO_DEV_ADMIN_PASSWORD ?? 'Inovisao@2026';
const HOST = 'AdministradorProgramador';
const SITE = process.env.E2E_BASE_URL ?? 'http://localhost:4330';

setup('conteúdo de apoio para os testes', async () => {
  const api = await request.newContext({ baseURL: API });

  const login = await api.post('/api/auth/local', { data: { identifier: HOST, password: SENHA } });
  expect(login.ok(), 'a conta local de desenvolvimento precisa existir (INOVISAO_DEV_ADMIN_ENABLED=true)').toBeTruthy();
  const { jwt } = await login.json();
  const comToken = { headers: { Authorization: `Bearer ${jwt}` } };

  const integrantes = await (await api.get('/api/members?pagination[pageSize]=200', comToken)).json();
  const aprovado = integrantes.data.find((m: { submissionStatus: string }) => m.submissionStatus === 'approved');
  expect(aprovado, 'o seed precisa ter deixado ao menos um integrante aprovado').toBeTruthy();

  const publicacoes = await (await api.get('/api/publications?pagination[pageSize]=200', comToken)).json();
  if (publicacoes.data.length === 0) {
    for (const publicacao of [
      {
        title: 'Detecção de plantas daninhas em tempo real',
        kind: 'conference',
        authors: `${aprovado.name}`,
        venue: 'SIBGRAPI',
        year: 2025,
        doi: '10.0000/e2e.2025',
        url: 'https://doi.org/10.0000/e2e.2025',
        members: { set: [aprovado.documentId] },
        submissionStatus: 'approved',
      },
      {
        title: 'Segmentação de imagens aéreas com redes convolucionais',
        kind: 'journal',
        authors: `${aprovado.name}`,
        venue: 'Computers and Electronics in Agriculture',
        year: 2024,
        members: { set: [aprovado.documentId] },
        submissionStatus: 'approved',
      },
    ]) {
      const criada = await api.post('/api/publications', { data: { data: publicacao }, ...comToken });
      expect(criada.ok(), `publicação "${publicacao.title}" deveria ser criada`).toBeTruthy();
    }
  }

  const etapas = await (await api.get('/api/trail-steps?pagination[pageSize]=200', comToken)).json();
  if (etapas.data.length === 0) {
    for (const etapa of [
      { title: 'Boas-vindas ao Inovisão', kind: 'video', stage: 'onboarding', url: 'https://www.youtube.com/@inovisao', displayOrder: 1 },
      { title: 'Fundamentos de visão computacional', kind: 'reading', stage: 'fundamentals', displayOrder: 2 },
    ]) {
      const criada = await api.post('/api/trail-steps', { data: { data: etapa }, ...comToken });
      expect(criada.ok(), `etapa "${etapa.title}" deveria ser criada`).toBeTruthy();
    }
  }

  // Sessões gravadas no formato que o Playwright carrega e o site lê (localStorage).
  mkdirSync('e2e/.auth', { recursive: true });
  for (const [persona, usuario] of [
    ['candidata', 'demo.candidata'],
    ['integrante', 'demo.integrante'],
    ['coordenador', 'demo.coordenador'],
    ['host', HOST],
  ] as const) {
    const entrada = await api.post('/api/auth/local', { data: { identifier: usuario, password: SENHA } });
    expect(entrada.ok(), `login de ${usuario} deveria funcionar`).toBeTruthy();
    const { jwt: token, user } = await entrada.json();
    writeFileSync(
      SESSOES[persona],
      JSON.stringify({
        cookies: [],
        origins: [
          { origin: SITE, localStorage: [{ name: 'inovisao.session', value: JSON.stringify({ jwt: token, user }) }] },
        ],
      }),
    );
  }

  await api.dispose();
});
