import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyWriteRules, canReview, promoteApprovedMember, restrictReads } from '../src/utils/submission';
import { attachTrailSummary } from '../src/utils/memberValidation';
import {
  applyRevision,
  createRevision,
  decideRevision,
  diffRevisionFields,
  hideRevision,
  readRevision,
  revisionVisibility,
  stashAuthorRevision,
} from '../src/utils/revision';

/*
 * Regras de submissão, alçada e revisão vistas pelo lado do servidor. O strapi
 * é substituído por objetos mínimos: cada teste declara só o que a regra
 * daquele caminho consulta.
 */

const user = (id: number, username: string, roleType: string) => ({ id, username, role: { type: roleType } });

const context = (data: Record<string, unknown>, session: ReturnType<typeof user> | null, id?: string) => {
  const forbidden: { called: boolean } = { called: false };
  return {
    ctx: {
      state: { user: session },
      params: { id },
      request: { body: { data } },
      query: {} as Record<string, unknown>,
      forbidden: () => {
        forbidden.called = true;
      },
      badRequest: () => {
        forbidden.called = true;
      },
    },
    forbidden,
  };
};

test('nobody reviews their own submission, not even a coordinator', async () => {
  const coordinator = user(7, 'coord', 'coordinator');
  const strapi = {
    documents: () => ({
      // O coordenador é o autor do projeto e também o responsável por ele.
      findMany: async () => [{ documentId: 'coordinator-profile' }],
      findOne: async () => ({ submittedBy: { id: 7 }, owner: { documentId: 'coordinator-profile' } }),
    }),
  };

  assert.equal(await canReview(strapi as never, coordinator, 'api::project.project', 'own-project'), false);
});

test('coordinator reviews a project of the team, not one from another team', async () => {
  const coordinator = user(7, 'coord', 'coordinator');
  const team = {
    documents: () => ({
      findMany: async () => [{ documentId: 'coordinator-profile' }],
      findOne: async () => ({ submittedBy: { id: 3 }, owner: { documentId: 'coordinator-profile' } }),
    }),
  };
  const outraEquipe = {
    documents: () => ({
      findMany: async () => [{ documentId: 'coordinator-profile' }],
      findOne: async () => ({ submittedBy: { id: 3 }, owner: { documentId: 'another-profile' } }),
    }),
  };

  assert.equal(await canReview(team as never, coordinator, 'api::project.project', 'team-project'), true);
  assert.equal(await canReview(outraEquipe as never, coordinator, 'api::project.project', 'outside-project'), false);
});

test('reviewer writes the decision only, never the content', async () => {
  const data: Record<string, unknown> = {
    title: 'Título que deveria ser descartado',
    summary: 'Resumo alheio',
    submissionStatus: 'approved',
    reviewNote: 'ok',
  };
  const { ctx } = context(data, user(7, 'coord', 'coordinator'), 'team-project');
  const strapi = {
    documents: () => ({
      findMany: async () => [{ documentId: 'coordinator-profile' }],
      findOne: async () => ({ submittedBy: { id: 3 }, owner: { documentId: 'coordinator-profile' } }),
    }),
  };

  assert.equal(await applyWriteRules(strapi as never, ctx as never, 'api::project.project', 'update'), true);
  assert.deepEqual(Object.keys(data).sort(), ['reviewNote', 'reviewedAt', 'reviewedByUsername', 'submissionStatus']);
  assert.equal(data.reviewedByUsername, 'coord');
  // accessGranted só existe no cadastro de integrante.
  assert.equal(data.accessGranted, undefined);
});

test('submission is born pending and the author never writes the decision', async () => {
  const data: Record<string, unknown> = { title: 'Projeto novo', submissionStatus: 'approved', reviewNote: 'eu aprovo' };
  const { ctx } = context(data, user(3, 'membro', 'authenticated'));
  const strapi = { documents: () => ({ findOne: async () => null, findMany: async () => [] }) };

  assert.equal(await applyWriteRules(strapi as never, ctx as never, 'api::project.project', 'create'), true);
  assert.equal(data.submissionStatus, 'pending');
  assert.equal(data.reviewNote, undefined);
});

test('reading scope: visitor sees approved only, member adds their own, coordinator adds the team', async () => {
  const approved = { submissionStatus: { $eq: 'approved' } };

  const visitor = context({}, null).ctx;
  await restrictReads({} as never, visitor as never, 'api::project.project');
  assert.deepEqual(visitor.query.filters, { $or: [approved] });

  const member = context({}, user(3, 'membro', 'authenticated')).ctx;
  const plain = { documents: () => ({ findMany: async () => [] }) };
  await restrictReads(plain as never, member as never, 'api::project.project');
  assert.deepEqual(member.query.filters, { $or: [approved, { submittedByUsername: { $eq: 'membro' } }] });

  const coordinator = context({}, user(7, 'coord', 'coordinator')).ctx;
  const team = { documents: () => ({ findMany: async () => [{ documentId: 'coordinator-profile' }] }) };
  await restrictReads(team as never, coordinator as never, 'api::project.project');
  assert.deepEqual(coordinator.query.filters, {
    $or: [approved, { submittedByUsername: { $eq: 'coord' } }, { owner: { documentId: { $eq: 'coordinator-profile' } } }],
  });

  // O Host lê tudo: nenhum filtro é imposto.
  const host = context({}, user(1, 'host', 'host')).ctx;
  await restrictReads({} as never, host as never, 'api::project.project');
  assert.equal(host.query.filters, undefined);
});

test('reading scope keeps the filter that came in the request', async () => {
  const incoming = { category: { $eq: 'extension' } };
  const visitor = context({}, null).ctx;
  visitor.query.filters = incoming;
  await restrictReads({} as never, visitor as never, 'api::project.project');
  assert.deepEqual(visitor.query.filters, { $and: [incoming, { $or: [{ submissionStatus: { $eq: 'approved' } }] }] });
});

test('a revision keeps only what changed, and private fields do not go into it', () => {
  const previous = { title: 'Antes', summary: 'Mesmo resumo', trailProgress: ['step-1'], submissionStatus: 'approved' };
  const fields = diffRevisionFields(previous, {
    title: 'Depois',
    summary: 'Mesmo resumo',
    trailProgress: ['step-1', 'step-2'],
    submissionStatus: 'pending',
  });

  assert.deepEqual(fields, { title: 'Depois' });
});

test('author editing a published record stores a revision instead of taking it off the air', async () => {
  const data: Record<string, unknown> = { summary: 'Resumo corrigido', cover: 12, submissionStatus: 'pending' };
  const { ctx } = context(data, user(3, 'membro', 'authenticated'), 'published');
  const previous = { summary: 'Resumo publicado', cover: { id: 9 }, submissionStatus: 'approved', pendingChanges: null };
  const strapi = { query: () => ({ findOne: async () => ({ id: 12, url: '/uploads/capa.png' }) }) };

  await stashAuthorRevision(strapi as never, ctx as never, previous, ['cover']);

  // O corpo da requisição deixa de alterar o registro: só a revisão é gravada.
  assert.deepEqual(Object.keys(data), ['pendingChanges']);
  const revision = readRevision(data.pendingChanges);
  assert.equal(revision?.status, 'pending');
  assert.deepEqual(revision?.fields, { summary: 'Resumo corrigido', cover: { id: 12, url: '/uploads/capa.png' } });
});

test('an edit that changes nothing leaves no revision behind', async () => {
  const data: Record<string, unknown> = { summary: 'Mesmo resumo', submissionStatus: 'pending' };
  const { ctx } = context(data, user(3, 'membro', 'authenticated'), 'published');
  await stashAuthorRevision({} as never, ctx as never, { summary: 'Mesmo resumo', submissionStatus: 'approved' });
  assert.deepEqual(data, {});
});

test('approving a revision publishes it; rejecting keeps what is on the air and records the note', () => {
  const revision = createRevision({ summary: 'Resumo proposto', cover: { id: 12, url: '/uploads/capa.png' } });

  const approve: Record<string, unknown> = {};
  const approved = context(approve, user(1, 'host', 'host'), 'published');
  assert.equal(decideRevision(approved.ctx as never, { pendingChanges: revision }, 'approved', ['cover']), true);
  assert.equal(approve.summary, 'Resumo proposto');
  assert.equal(approve.cover, 12, 'a mídia volta a ser o id que o Strapi espera');
  assert.equal(approve.pendingChanges, null);
  assert.equal(approve.reviewedByUsername, 'host');

  const reject: Record<string, unknown> = { reviewNote: 'detalhe o método' };
  const rejected = context(reject, user(1, 'host', 'host'), 'published');
  assert.equal(decideRevision(rejected.ctx as never, { pendingChanges: revision }, 'rejected', ['cover']), true);
  assert.equal(reject.summary, undefined, 'o que está no ar não muda');
  assert.equal(reject.reviewNote, undefined, 'o parecer vai para dentro da revisão');
  const stored = readRevision(reject.pendingChanges);
  assert.equal(stored?.status, 'rejected');
  assert.equal(stored?.reviewNote, 'detalhe o método');
});

test('a decision without a pending revision, or with an unknown verdict, is refused', () => {
  const missing = context({}, user(1, 'host', 'host'), 'published');
  assert.equal(decideRevision(missing.ctx as never, { pendingChanges: null }, 'approved'), false);
  assert.equal(missing.forbidden.called, true);

  const unknown = context({}, user(1, 'host', 'host'), 'published');
  assert.equal(decideRevision(unknown.ctx as never, { pendingChanges: createRevision({ a: 1 }) }, 'maybe'), false);
  assert.equal(unknown.forbidden.called, true);
});

test('a pending revision reaches only its author and whoever reviews it', async () => {
  const entry = { submittedByUsername: 'membro', pendingChanges: createRevision({ summary: 'x' }) };
  const roles = {
    host: user(1, 'host', 'host'),
    coordinator: user(7, 'coord', 'coordinator'),
    member: user(3, 'membro', 'authenticated'),
  };

  assert.equal(await revisionVisibility({} as never, null), 'none');
  assert.equal(await revisionVisibility({} as never, roles.host), 'all');
  assert.equal(await revisionVisibility({} as never, roles.coordinator), 'all');
  assert.equal(await revisionVisibility({} as never, roles.member), 'own');

  assert.equal(hideRevision(entry, 'all')?.pendingChanges, entry.pendingChanges, 'quem audita vê');
  assert.equal(hideRevision(entry, 'own', 'membro')?.pendingChanges, entry.pendingChanges, 'o autor vê');
  assert.equal(hideRevision(entry, 'own', 'outro')?.pendingChanges, null, 'outro integrante não vê');
  assert.equal(hideRevision(entry, 'none')?.pendingChanges, null, 'visitante não vê');
});

test('approving a profile turns the candidate account into a member account', async () => {
  const updates: Array<Record<string, unknown>> = [];
  const strapiFor = (submissionStatus: string, roleType: string) => ({
    documents: () => ({ findOne: async () => ({ submissionStatus, submittedBy: { id: 3 } }) }),
    query: (uid: string) => ({
      findOne: async () =>
        uid === 'plugin::users-permissions.user' ? { id: 3, role: { type: roleType } } : { id: 42, type: 'authenticated' },
      update: async (args: Record<string, unknown>) => updates.push(args),
    }),
  });

  await promoteApprovedMember(strapiFor('approved', 'candidate') as never, 'profile');
  assert.deepEqual(updates, [{ where: { id: 3 }, data: { role: 42 } }]);

  updates.length = 0;
  await promoteApprovedMember(strapiFor('pending', 'candidate') as never, 'profile');
  assert.deepEqual(updates, [], 'cadastro pendente não promove ninguém');

  await promoteApprovedMember(strapiFor('approved', 'coordinator') as never, 'profile');
  assert.deepEqual(updates, [], 'quem já tem papel maior não é rebaixado nem mexido');

  await promoteApprovedMember(strapiFor('approved', 'candidate') as never, undefined);
  assert.deepEqual(updates, [], 'sem registro, nada acontece');
});

test('finishing a course does not send the profile back to the review queue', async () => {
  // O progresso é da pessoa, não do site: quem concluiu um curso não pode
  // desaparecer da página de Integrantes até alguém reaprovar o cadastro.
  const data: Record<string, unknown> = {
    completedTrailItems: ['git-intro'],
    completedTrailCourses: ['curso-git'],
    trailProgress: ['etapa-1'],
  };
  const { ctx } = context(data, user(4, 'integrante', 'authenticated'), 'perfil');
  const strapi = {
    documents: () => ({
      findOne: async () => ({ documentId: 'perfil', submissionStatus: 'approved', submittedBy: { id: 4 } }),
      findMany: async () => [],
    }),
  };

  assert.equal(await applyWriteRules(strapi as never, ctx as never, 'api::member.member', 'update'), true);
  assert.equal(data.submissionStatus, undefined, 'o cadastro aprovado continua no ar');
});

test('a course finished together with an edited bio still goes through review', async () => {
  // Misturar progresso com conteúdo do site não serve de atalho para publicar.
  const data: Record<string, unknown> = { completedTrailCourses: ['curso-git'], bio: 'texto novo' };
  const { ctx } = context(data, user(4, 'integrante', 'authenticated'), 'perfil');
  const strapi = {
    documents: () => ({
      findOne: async () => ({ documentId: 'perfil', submissionStatus: 'approved', submittedBy: { id: 4 } }),
      findMany: async () => [],
    }),
  };

  assert.equal(await applyWriteRules(strapi as never, ctx as never, 'api::member.member', 'update'), true);
  assert.equal(data.submissionStatus, 'pending');
});

test('who studied what stays inside the portal', async () => {
  // Os campos são privados no cadastro, então o Strapi já os tira de toda
  // resposta. O que a auditoria ainda precisa é a contagem — e ela não pode
  // chegar a quem não está logado.
  const bruto = {
    documentId: 'perfil',
    trailProgress: ['etapa-1', 'etapa-2'],
    completedTrailItems: ['git-intro'],
    completedTrailCourses: ['curso-git'],
    completedTrailExercises: ['exercicio-1', 'exercicio-2', 'exercicio-3'],
  };
  const strapi = { documents: () => ({ findMany: async () => [bruto] }) };
  const resposta = () => [{ documentId: 'perfil', submittedByUsername: 'alguem' } as Record<string, unknown>];

  const doVisitante = resposta();
  await attachTrailSummary(strapi as never, doVisitante, 'none');
  assert.equal(doVisitante[0].trailSummary, undefined, 'visitante não recebe nem a contagem');

  const deOutroIntegrante = resposta();
  await attachTrailSummary(strapi as never, deOutroIntegrante, 'own', 'outra-pessoa');
  assert.equal(deOutroIntegrante[0].trailSummary, undefined);

  const daPropriaPessoa = resposta();
  await attachTrailSummary(strapi as never, daPropriaPessoa, 'own', 'alguem');
  assert.deepEqual(daPropriaPessoa[0].trailSummary, { steps: 2, items: 1, courses: 1, exercises: 3, studies: 0 });

  const deQuemAudita = resposta();
  await attachTrailSummary(strapi as never, deQuemAudita, 'all');
  assert.deepEqual(deQuemAudita[0].trailSummary, { steps: 2, items: 1, courses: 1, exercises: 3, studies: 0 });
});

test('trail progress never lands inside a pending revision', async () => {
  // Uma edição de bio feita junto com um curso concluído vira revisão: o
  // progresso não pode ir junto no pendingChanges, que quem audita lê.
  const anterior = { bio: 'antiga', completedTrailCourses: [] as string[] };
  const fields = diffRevisionFields(anterior, {
    bio: 'nova',
    completedTrailCourses: ['curso-git'],
    completedTrailItems: ['git-intro'],
    trailProgress: ['etapa-1'],
  });

  assert.deepEqual(Object.keys(fields), ['bio']);
});

/* ---- O que conta como mudança numa revisão ---- */

test('desfazer a edição retira o pedido que esperava na fila', async () => {
  const data: Record<string, unknown> = { summary: 'No ar', submissionStatus: 'pending' };
  const ctx = { params: {}, state: {}, request: { body: { data } }, badRequest: () => undefined };
  await stashAuthorRevision({} as never, ctx as never, {
    summary: 'No ar',
    submissionStatus: 'approved',
    pendingChanges: createRevision({ summary: 'Texto abandonado' }),
  });
  assert.deepEqual(data, { pendingChanges: null });
});

test('relação igual à publicada não vira mudança; relação trocada, sim', () => {
  const publicado = {
    owner: { id: 1, documentId: 'ana', name: 'Ana' },
    team: [{ id: 1, documentId: 'ana' }, { id: 2, documentId: 'bia' }],
    advisor: null,
  };
  assert.deepEqual(
    diffRevisionFields(publicado, { owner: { set: ['ana'] }, team: { set: ['bia', 'ana'] }, advisor: { set: [] } }),
    {},
  );
  assert.deepEqual(diffRevisionFields(publicado, { owner: { set: ['bia'] }, team: { set: ['ana'] } }), {
    owner: { set: ['bia'] },
    team: { set: ['ana'] },
  });
});

test('a ordem das chaves no JSON do Postgres e a lista vazia não contam como mudança', () => {
  const publicado = { links: [{ href: 'https://a.br', kind: 'lattes', label: 'Lattes' }], highlights: null };
  assert.deepEqual(
    diffRevisionFields(publicado, { links: [{ kind: 'lattes', label: 'Lattes', href: 'https://a.br' }], highlights: [] }),
    {},
  );
});

test('uma revisão não carrega campo de controle para o registro', () => {
  const revisao = createRevision({ summary: 'ok', accessGranted: true, submittedBy: 1, submissionStatus: 'approved' });
  assert.deepEqual(applyRevision(revisao), { summary: 'ok' });
});

test('ninguém escreve a revisão pela API', async () => {
  const data: Record<string, unknown> = { title: 'x', pendingChanges: createRevision({ accessGranted: true }) };
  const ctx = {
    params: {},
    query: {},
    state: { user: { id: 9, role: { type: 'authenticated' } } },
    request: { body: { data } },
    forbidden: () => undefined,
  };
  await applyWriteRules({} as never, ctx as never, 'api::project.project', 'create');
  assert.equal('pendingChanges' in data, false);
});

test('asking only for a decision one cannot take is refused, instead of a silent empty write', async () => {
  // O projeto é do próprio coordenador: quem decide é o Host.
  const data: Record<string, unknown> = { submissionStatus: 'approved', reviewNote: '' };
  const { ctx } = context(data, user(7, 'coord', 'coordinator'), 'own-project');
  let recusado = false;
  (ctx as { forbidden: unknown }).forbidden = () => {
    recusado = true;
  };
  const strapi = {
    documents: () => ({
      findMany: async () => [{ documentId: 'coordinator-profile' }],
      findOne: async () => ({ submittedBy: { id: 7 }, owner: { documentId: 'coordinator-profile' } }),
    }),
  };
  assert.equal(await applyWriteRules(strapi as never, ctx as never, 'api::project.project', 'update'), false);
  assert.equal(recusado, true);
});

test('sending an approved record back to the queue is a decision, not an author edit', async () => {
  const doHost = context({ submissionStatus: 'pending' }, user(1, 'host', 'host'), 'qualquer').ctx;
  await applyWriteRules({} as never, doHost as never, 'api::project.project', 'update');
  assert.equal((doHost.state as { edicaoDoAutor?: boolean }).edicaoDoAutor, undefined);

  const doAutor = context({ title: 'Novo' }, user(3, 'membro', 'authenticated'), 'meu').ctx;
  const strapi = { documents: () => ({ findOne: async () => ({ submittedBy: { id: 3 } }), findMany: async () => [] }) };
  await applyWriteRules(strapi as never, doAutor as never, 'api::project.project', 'update');
  assert.equal((doAutor.state as { edicaoDoAutor?: boolean }).edicaoDoAutor, true);
});

test('a coordinator reviews a project sent by an advisee, whoever is responsible for it', async () => {
  const strapi = (orientador: string) => ({
    documents: (uid: string) => ({
      findMany: async ({ filters }: { filters: { submittedBy: { id: number } } }) => [
        { documentId: filters.submittedBy.id === 7 ? 'coordinator-profile' : 'aluno' },
      ],
      findOne: async () =>
        uid === 'api::member.member'
          ? { advisor: { documentId: orientador } }
          : { submittedBy: { id: 3 }, owner: { documentId: 'aluno' } },
    }),
  });
  const coord = user(7, 'coord', 'coordinator');
  assert.equal(await canReview(strapi('coordinator-profile') as never, coord, 'api::project.project', 'p'), true);
  assert.equal(await canReview(strapi('outro') as never, coord, 'api::project.project', 'p'), false);
});
