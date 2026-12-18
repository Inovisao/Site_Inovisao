import type { Core } from '@strapi/strapi';
import { errors } from '@strapi/utils';

/**
 * Submissão, auditoria e propriedade dos registros.
 *
 * Fluxo desenhado para um laboratório grande: qualquer pessoa cria a própria
 * conta (papel Candidate), preenche o próprio cadastro — nome, foto, bio,
 * projetos — e tudo nasce "pending". O Host (auditor) decide o que vai para o
 * site público e quem ganha acesso ao restante do painel. Nada disso depende de
 * boa vontade do cliente: as regras valem no servidor.
 *
 * Regras:
 *  - campos de auditoria são do Host e, dentro da própria equipe, do
 *    Coordenador: ele decide sobre as pessoas que orienta, o que elas enviam e
 *    os projetos de que é responsável, e sobre mais nada;
 *  - a agenda não passa por auditoria (é interna), mas também tem dono: só quem
 *    criou o compromisso, ou o Host, edita e apaga;
 *  - quem não é Host só edita/apaga o que ele mesmo submeteu;
 *  - quem não é Host tem no máximo um cadastro de integrante (o seu);
 *  - visitante só lê o que foi aprovado.
 */

export const HOST_ROLE_NAME = 'Host';
export const HOST_ROLE_TYPE = 'host';
export const CANDIDATE_ROLE_NAME = 'Candidate';
export const CANDIDATE_ROLE_TYPE = 'candidate';
export const COORDINATOR_ROLE_NAME = 'Coordinator';
export const COORDINATOR_ROLE_TYPE = 'coordinator';

// Campos da decisão: quem audita escreve, e só esses.
// revisionDecision não é coluna: é o veredito sobre a edição de um cadastro já
// publicado (ver src/utils/memberRevision.ts), tratado no controller de integrante.
const DECISION_FIELDS = ['submissionStatus', 'reviewNote', 'reviewedAt', 'revisionDecision'];
// Preenchidos pelo servidor; ninguém escreve pela API. A revisão entra aqui porque
// aprová-la grava o que ela traz: vinda pronta do cliente, seria um pedido forjado.
const SERVER_FIELDS = ['submittedBy', 'submittedByUsername', 'accessGranted', 'reviewedByUsername', 'pendingChanges'];
// Campos pessoais que não vão para o site: o autor escreve sem devolver o
// registro para a fila (o progresso na trilha de conhecimento, por exemplo).
// Campos que são da pessoa, não do site: mexer neles não devolve o cadastro
// para a fila de auditoria. O progresso na trilha é o caso típico — concluir um
// curso não muda nada do que o público vê.
const PRIVATE_FIELDS = ['trailProgress', 'completedTrailItems', 'completedTrailCourses', 'completedTrailExercises', 'trailStudy'];

/**
 * Acompanha a decisão com o acesso ao portal.
 *
 * Publicação e acesso são coisas diferentes: a edição de um cadastro aprovado
 * devolve o registro para a fila (some do site até alguém reaprovar), mas quem
 * já foi aprovado uma vez não perde o painel por causa de um ajuste de texto —
 * senão ninguém conseguiria corrigir o próprio cadastro, e um coordenador
 * ficaria sem auditar a equipe por ter trocado a própria bio.
 */
function syncAccess(data: Record<string, unknown>, uid: SubmissionUid, reviewer?: AuthenticatedUser | null): void {
  // Só o cadastro de integrante carrega acesso ao portal.
  if (uid === 'api::member.member') {
    if (data.submissionStatus === 'approved') data.accessGranted = true;
    if (data.submissionStatus === 'rejected') data.accessGranted = false;
  }
  // Fica registrado quem decidiu, para a trilha de auditoria.
  if (reviewer?.username) data.reviewedByUsername = reviewer.username;
}

export type SubmissionUid =
  | 'api::member.member'
  | 'api::project.project'
  | 'api::event.event'
  | 'api::publication.publication'
  | 'api::trail-step.trail-step'
  | 'api::trail-course.trail-course'
  | 'api::trail-module.trail-module'
  | 'api::trail-competency.trail-competency'
  | 'api::trail-competency-item.trail-competency-item'
  | 'api::trail-exercise.trail-exercise';

interface AuthenticatedUser {
  id: number;
  username?: string;
  role?: { name?: string; type?: string } | null;
}

type RequestContext = {
  // edicaoDoAutor: deixado por applyWriteRules para o controller saber que não é decisão de quem audita.
  state: { user?: AuthenticatedUser | null; edicaoDoAutor?: boolean };
  params?: { id?: string };
  request: { body?: { data?: Record<string, unknown> } };
  query: Record<string, unknown>;
  forbidden: (message?: string) => unknown;
};

async function roleTypeOf(strapi: Core.Strapi, user?: AuthenticatedUser | null): Promise<string | null> {
  if (!user) return null;
  if (user.role?.type) return user.role.type;

  // O papel nem sempre vem populado no token; nesse caso busca uma vez.
  const stored = await strapi
    .query('plugin::users-permissions.user')
    .findOne({ where: { id: user.id }, populate: ['role'] });

  return stored?.role?.type ?? null;
}

export async function isHost(strapi: Core.Strapi, user?: AuthenticatedUser | null): Promise<boolean> {
  return (await roleTypeOf(strapi, user)) === HOST_ROLE_TYPE;
}

export async function isCoordinator(strapi: Core.Strapi, user?: AuthenticatedUser | null): Promise<boolean> {
  return (await roleTypeOf(strapi, user)) === COORDINATOR_ROLE_TYPE;
}

/**
 * Alçada do Coordenador: ele decide sobre o cadastro de quem declara ser
 * orientado por ele e sobre os projetos em que ele é o responsável. Qualquer
 * outro registro fica fora do alcance dele.
 *
 * Ninguém audita a própria submissão: um coordenador que se apontasse como
 * o próprio orientador, ou que fosse o responsável por um projeto que ele mesmo
 * enviou, se aprovaria sozinho. Quem decide sobre o coordenador é o Host.
 */
export async function canReview(
  strapi: Core.Strapi,
  user: AuthenticatedUser | null | undefined,
  uid: SubmissionUid,
  documentId?: string,
): Promise<boolean> {
  if (await isHost(strapi, user)) return true;
  if (!user || !documentId || !(await isCoordinator(strapi, user))) return false;

  // O coordenador é identificado pelo cadastro de integrante que ele submeteu.
  const profile = await findOwnMember(strapi, user.id);
  if (!profile) return false;

  if (uid === 'api::member.member') {
    const member = (await strapi
      .documents(uid)
      .findOne({ documentId, populate: ['advisor', 'submittedBy'] as never })) as {
      advisor?: { documentId?: string };
      submittedBy?: { id?: number };
    } | null;

    if (!member || member.submittedBy?.id === user.id) return false;
    return member.advisor?.documentId === profile.documentId;
  }

  if (uid === 'api::project.project') {
    const project = (await strapi
      .documents(uid)
      .findOne({ documentId, populate: ['owner', 'submittedBy'] as never })) as {
      owner?: { documentId?: string };
      submittedBy?: { id?: number };
    } | null;

    if (!project || project.submittedBy?.id === user.id) return false;
    // Dele como responsável, ou enviado por alguém que ele orienta.
    if (project.owner?.documentId === profile.documentId) return true;
    return orientadoPor(strapi, project.submittedBy?.id, profile.documentId);
  }

  if (uid === 'api::publication.publication') {
    // Publicação enviada por um orientando do coordenador.
    const publication = (await strapi
      .documents(uid)
      .findOne({ documentId, populate: ['submittedBy'] as never })) as { submittedBy?: { id?: number } } | null;

    if (!publication?.submittedBy?.id || publication.submittedBy.id === user.id) return false;
    return orientadoPor(strapi, publication.submittedBy.id, profile.documentId);
  }

  return false;
}

/** A conta é de alguém que declara este coordenador como orientador? */
async function orientadoPor(strapi: Core.Strapi, userId: number | undefined, coordinatorProfileId: string): Promise<boolean> {
  const author = userId ? await findOwnMember(strapi, userId) : null;
  if (!author) return false;
  const member = (await strapi
    .documents('api::member.member')
    .findOne({ documentId: author.documentId, populate: ['advisor'] as never })) as {
    advisor?: { documentId?: string };
  } | null;
  return member?.advisor?.documentId === coordinatorProfileId;
}

/**
 * Quem já tem o portal aberto.
 *
 * O acesso é concedido na primeira aprovação (accessGranted). Um cadastro
 * aprovado sem a marca também entra — há registros de antes de o campo existir
 * e aprovações feitas pelo admin do Strapi —, menos quando a conta é de
 * Candidato e a marca é um "não" explícito: aí foi o Host que tirou o acesso, e
 * a aprovação antiga não pode desfazer a decisão dele.
 */
export function temAcessoAoPortal(
  perfil: { accessGranted?: boolean | null; submissionStatus?: string | null } | null | undefined,
  roleType: string,
): boolean {
  if (!perfil) return false;
  if (perfil.accessGranted) return true;
  if (perfil.submissionStatus !== 'approved') return false;
  return roleType !== CANDIDATE_ROLE_TYPE || perfil.accessGranted !== false;
}

/** Cadastro de integrante ligado a um usuário (o "meu perfil" do candidato). */
export async function findOwnMember(strapi: Core.Strapi, userId: number) {
  const [member] = await strapi.documents('api::member.member').findMany({
    filters: { submittedBy: { id: userId } } as never,
    // Com mais de um, vale sempre o mesmo: o banco não promete ordem nenhuma.
    sort: 'id:asc' as never,
    limit: 1,
  });

  return member ?? null;
}

const RELACOES_INVERSAS = ['advisees', 'ownedProjects', 'projects', 'publications'];

/**
 * Decide se a escrita pode seguir e limpa o corpo da requisição conforme o
 * papel de quem pediu. É a única porta de escrita de integrantes e projetos:
 *
 *  - Host: escreve tudo;
 *  - quem audita a própria equipe (Coordenador): escreve APENAS a decisão —
 *    não reescreve o conteúdo de ninguém;
 *  - autor: escreve o conteúdo do que é dele, nunca a decisão;
 *  - criação: entra sempre como pendente.
 *
 * Devolve false quando a requisição já foi respondida com 403.
 */
export async function applyWriteRules(
  strapi: Core.Strapi,
  ctx: RequestContext,
  uid: SubmissionUid,
  operation: 'create' | 'update',
): Promise<boolean> {
  const data = ctx.request.body?.data;
  const user = ctx.state.user;

  // Campos de controle nunca vêm do cliente, seja quem for.
  if (data) for (const field of SERVER_FIELDS) delete data[field];

  if (await isHost(strapi, user)) {
    // Na criação também: "salvar e publicar" já é a decisão.
    if (data?.submissionStatus) {
      data.reviewedAt = new Date().toISOString();
      syncAccess(data, uid, user);
    }
    return true;
  }

  if (operation === 'update' && (await canReview(strapi, user, uid, ctx.params?.id))) {
    // Auditor da própria equipe: fica só com a decisão.
    if (data) {
      for (const field of Object.keys(data)) {
        if (!DECISION_FIELDS.includes(field)) delete data[field];
      }
      if (data.submissionStatus) {
        data.reviewedAt = new Date().toISOString();
        syncAccess(data, uid, user);
      }
    }
    return true;
  }

  /*
   * O outro lado das relações do cadastro: quem orienta, quem participa e quem é
   * dono se define no registro de cada um. Por aqui, uma conta nova se dizia
   * dona de projetos aprovados, ou orientadora de quem quisesse auditar.
   */
  if (data && uid === 'api::member.member') for (const field of RELACOES_INVERSAS) delete data[field];

  const pediuDecisao = data ? DECISION_FIELDS.some((field) => field in data) : false;
  if (data) for (const field of DECISION_FIELDS) delete data[field];

  /*
   * O pedido era só uma decisão, e quem pediu não pode tomá-la (o próprio
   * registro, ou fora da equipe). Responder 200 com uma gravação vazia fazia o
   * botão "Aprovar" parecer que funcionou.
   */
  if (operation === 'update' && pediuDecisao && data && Object.keys(data).length === 0) {
    ctx.forbidden('You cannot review this submission');
    return false;
  }

  if (operation === 'create') {
    if (data) data.submissionStatus = 'pending';
    return true;
  }

  if (!(await ensureOwnership(strapi, ctx, uid))) return false;

  /*
   * O autor editou o próprio registro: ele volta para a fila. Sem isso, um
   * cadastro aprovado uma vez poderia ser reescrito e ir ao ar sem passar por
   * ninguém. O parecer anterior é mantido, para a pessoa continuar vendo o que
   * lhe foi pedido até sair a nova decisão.
   *
   * Exceção: campos pessoais que não vão para o site (PRIVATE_FIELDS). Marcar
   * uma etapa da trilha como concluída não é motivo para tirar alguém do ar.
   */
  const touchesPublicContent = data ? Object.keys(data).some((field) => !PRIVATE_FIELDS.includes(field)) : false;
  if (data && touchesPublicContent) {
    data.submissionStatus = 'pending';
    ctx.state.edicaoDoAutor = true;
  }

  return true;
}

/**
 * Edição e exclusão: quem não é Host só mexe no que submeteu. Devolve false
 * quando a requisição já foi respondida com 403.
 */
export async function ensureOwnership(
  strapi: Core.Strapi,
  ctx: RequestContext,
  uid: SubmissionUid,
): Promise<boolean> {
  const user = ctx.state.user;
  if (await isHost(strapi, user)) return true;

  const documentId = ctx.params?.id;
  if (!documentId || !user) {
    ctx.forbidden('Not allowed');
    return false;
  }

  const document = await strapi.documents(uid).findOne({ documentId, populate: ['submittedBy'] as never });
  const owner = (document as { submittedBy?: { id?: number } } | null)?.submittedBy;

  if (!document || owner?.id !== user.id) {
    ctx.forbidden('You can only change your own submissions');
    return false;
  }

  return true;
}

/** Quem não é Host mantém um único cadastro de integrante: o próprio. */
export async function ensureSingleProfile(strapi: Core.Strapi, ctx: RequestContext): Promise<boolean> {
  const user = ctx.state.user;
  if (!user || (await isHost(strapi, user))) return true;

  const existing = await findOwnMember(strapi, user.id);
  if (existing) {
    ctx.forbidden('You already have a member profile');
    return false;
  }

  return true;
}

/** Nomes de usuário de quem declara o coordenador como orientador. */
async function adviseeUsernames(strapi: Core.Strapi, coordinatorProfileId: string): Promise<string[]> {
  const advisees = (await strapi.documents('api::member.member').findMany({
    filters: { advisor: { documentId: { $eq: coordinatorProfileId } } } as never,
    fields: ['submittedByUsername'] as never,
    limit: 500,
  })) as Array<{ submittedByUsername?: string | null }>;

  return advisees.map((member) => member.submittedByUsername).filter((name): name is string => Boolean(name));
}

// Revisão à espera de aprovação e campos da auditoria: internos ao portal.
export const REVISAO = 'pendingChanges';
export const CONTROLE = ['reviewNote', 'reviewedAt', 'reviewedByUsername', 'submittedByUsername', 'accessGranted'];
// Relações que apontam para conteúdo auditado (integrante, projeto, publicação).
export const AUDITADAS = new Set(['owner', 'team', 'advisor', 'advisees', 'members', 'projects', 'ownedProjects', 'publications']);

/**
 * Filtrar ou ordenar conta tanto quanto ler: com `filters[reviewNote][$contains]=a`,
 * letra por letra, o parecer sai inteiro sem nunca aparecer na resposta. O mesmo
 * vale para filtrar por dentro de uma relação (`filters[projects][title]`), que
 * alcança o registro ainda não aprovado, e para a busca livre (`_q`), que procura
 * em todo campo de texto, o parecer incluído.
 *
 * Procura em qualquer nível, porque `populate` aceita filtros próprios.
 */
export function consultaInterna(consulta: unknown, filtrando = false): boolean {
  if (Array.isArray(consulta)) return consulta.some((item) => consultaInterna(item, filtrando));
  if (!consulta || typeof consulta !== 'object') return false;

  return Object.entries(consulta).some(([chave, valor]) => {
    if (chave === '_q') return true;
    if (filtrando && proibido(chave)) return true;
    if (chave === 'sort') return JSON.stringify(valor ?? '').split(/[^A-Za-z]+/).some(proibido);
    return consultaInterna(valor, filtrando || chave === 'filters');
  });
}

const proibido = (campo: string) => campo === REVISAO || CONTROLE.includes(campo) || AUDITADAS.has(campo);

/**
 * Escopo de leitura. Submissão pendente é dado pessoal de quem enviou, então:
 *
 *  - visitante: só o que foi aprovado;
 *  - integrante: o aprovado mais as próprias submissões;
 *  - coordenador: o mesmo, mais as submissões da equipe dele;
 *  - Host: tudo.
 */
export async function restrictReads(strapi: Core.Strapi, ctx: RequestContext, uid: SubmissionUid): Promise<void> {
  const user = ctx.state.user;
  const query = ctx.query as { filters?: Record<string, unknown> };
  const incoming = query.filters;

  if (user && (await isHost(strapi, user))) return;
  if (consultaInterna(ctx.query)) throw new errors.ValidationError('Invalid query');

  const allowed: Array<Record<string, unknown>> = [{ submissionStatus: { $eq: 'approved' } }];

  if (user) {
    // Pelo nome de usuário, e não pela relação: a REST API do Strapi não aceita
    // filtrar por relação com o usuário (o mesmo motivo de submittedByUsername existir).
    if (user.username) allowed.push({ submittedByUsername: { $eq: user.username } });

    if (await isCoordinator(strapi, user)) {
      const profile = await findOwnMember(strapi, user.id);
      if (profile) {
        if (uid === 'api::member.member') allowed.push({ advisor: { documentId: { $eq: profile.documentId } } });
        if (uid === 'api::project.project') allowed.push({ owner: { documentId: { $eq: profile.documentId } } });
        // Projetos e publicações enviados por quem ele orienta.
        if (uid === 'api::project.project' || uid === 'api::publication.publication') {
          const names = await adviseeUsernames(strapi, profile.documentId);
          if (names.length > 0) allowed.push({ submittedByUsername: { $in: names } });
        }
      }
    }
  }

  // Preserva o filtro que veio na requisição e soma o escopo por cima.
  query.filters = incoming ? { $and: [incoming, { $or: allowed }] } : { $or: allowed };
}

/** Registra quem submeteu, logo após a criação. */
export async function stampSubmitter(
  strapi: Core.Strapi,
  uid: SubmissionUid,
  documentId: string | undefined,
  user?: AuthenticatedUser | null,
): Promise<void> {
  if (!documentId || !user) return;

  await strapi.documents(uid).update({
    documentId,
    data: { submittedBy: user.id, submittedByUsername: user.username } as never,
  });
}

/**
 * Trilha de conhecimento: as etapas são definidas por quem coordena (Host ou
 * Coordenador). Qualquer integrante lê; só eles escrevem.
 */
export async function ensureTrailEditor(strapi: Core.Strapi, ctx: RequestContext): Promise<boolean> {
  const user = ctx.state.user;
  if ((await isHost(strapi, user)) || (await isCoordinator(strapi, user))) return true;

  ctx.forbidden('Only coordinators define the trail');
  return false;
}

/**
 * Aprovar o cadastro de alguém o torna integrante de fato: a conta sai de
 * Candidate e passa a Authenticated. Sem isso, a pessoa fica aprovada no site
 * e, ao mesmo tempo, presa na tela de espera do portal — o papel da conta diz
 * uma coisa e o cadastro, outra.
 */
/**
 * Acerta quem ficou para trás: conta ainda em Candidato com cadastro já
 * aprovado.
 *
 * A promoção acontece quando a aprovação passa pelo portal, mas nem toda
 * aprovação passa por lá — aprovar pelo admin do Strapi, ou um cadastro criado
 * já aprovado (os dados de demonstração fazem isso), deixa a conta parada em
 * Candidato. Enquanto o papel era quase igual, ninguém notava; agora que a
 * trilha é só de integrante, esse resto de história tiraria o material de
 * alguém que o laboratório já aceitou.
 */
export async function promoteApprovedMembers(strapi: Core.Strapi): Promise<number> {
  const role = await strapi.query('plugin::users-permissions.role').findOne({ where: { type: 'authenticated' } });
  const candidato = await strapi.query('plugin::users-permissions.role').findOne({ where: { type: CANDIDATE_ROLE_TYPE } });
  if (!role || !candidato) return 0;

  /*
   * Só quem está aprovado E com acesso. Rebaixar alguém para Candidato é uma
   * decisão do Host, e retirar o acesso é o que a torna explícita: sem este
   * filtro, o próximo reinício desfaria a decisão em silêncio.
   */
  const aprovados = (await strapi.documents('api::member.member').findMany({
    // Nulo conta como "tem acesso": em SQL, `!= false` descarta linha nula, e é
    // exatamente assim que nasce um cadastro criado direto no admin do Strapi
    // ou vindo de antes deste campo existir — os que esta rotina veio consertar.
    filters: {
      submissionStatus: 'approved',
      $or: [{ accessGranted: true }, { accessGranted: { $null: true } }],
    },
    populate: ['submittedBy'] as never,
    limit: 1000,
  })) as Array<{ submittedBy?: { id?: number } | null }>;

  const ids = aprovados.map((membro) => membro.submittedBy?.id).filter((id): id is number => typeof id === 'number');
  if (ids.length === 0) return 0;

  // Uma a uma: updateMany não escreve relação, e o papel é uma — em lote o
  // Strapi recusa com "Update requires data". São poucas contas.
  const pendentes = (await strapi.query('plugin::users-permissions.user').findMany({
    where: { id: { $in: ids }, role: candidato.id },
  })) as Array<{ id: number }>;

  for (const conta of pendentes) {
    await strapi.query('plugin::users-permissions.user').update({ where: { id: conta.id }, data: { role: role.id } });
  }

  return pendentes.length;
}

export async function promoteApprovedMember(strapi: Core.Strapi, documentId?: string): Promise<void> {
  if (!documentId) return;

  const member = (await strapi
    .documents('api::member.member')
    .findOne({ documentId, populate: ['submittedBy'] as never })) as {
    submissionStatus?: string;
    submittedBy?: { id?: number } | null;
  } | null;

  const userId = member?.submittedBy?.id;
  if (!userId || member?.submissionStatus !== 'approved') return;

  const user = await strapi.query('plugin::users-permissions.user').findOne({ where: { id: userId }, populate: ['role'] });
  if (user?.role?.type !== CANDIDATE_ROLE_TYPE) return;

  const role = await strapi.query('plugin::users-permissions.role').findOne({ where: { type: 'authenticated' } });
  if (role) await strapi.query('plugin::users-permissions.user').update({ where: { id: userId }, data: { role: role.id } });
}

/** Conta de integrante que ficou sem cadastro. Host e Coordenador mantêm o papel. */
export async function devolverACandidato(strapi: Core.Strapi, userId?: number): Promise<void> {
  if (!userId) return;
  const contas = strapi.query('plugin::users-permissions.user');
  const conta = await contas.findOne({ where: { id: userId }, populate: ['role'] });
  if (conta?.role?.type !== 'authenticated') return;

  const role = await strapi.query('plugin::users-permissions.role').findOne({ where: { type: CANDIDATE_ROLE_TYPE } });
  if (role) await contas.update({ where: { id: userId }, data: { role: role.id } });
}
