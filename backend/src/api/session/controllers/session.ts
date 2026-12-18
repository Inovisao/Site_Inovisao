/**
 * Sessão e administração de acesso, feitas de dentro do portal.
 *
 * /session/me    — quem está logado, se é Host e em que pé está o cadastro dele.
 * /session/users — lista de contas (só Host), para o auditor liberar acesso.
 * /session/registrations/:id/refuse — cadastro recusado: exclui a conta (ver
 *   utils/registrationRefusal.ts). Host ou o coordenador da pessoa.
 *
 * A administração de usuários passa por aqui, e não pela API de usuários do
 * Strapi, para expor só o necessário: nome, e-mail, papel e bloqueio.
 */

import { cadastroDisponivel, criarConta, gerarCodigoDeAcesso, ligarCadastro, reabrirConta } from '../../../utils/acessoDeConta';
import { canRefuseRegistration, refuseRegistration } from '../../../utils/registrationRefusal';
import {
  CANDIDATE_ROLE_TYPE,
  canReview,
  COORDINATOR_ROLE_TYPE,
  devolverACandidato,
  findOwnMember,
  HOST_ROLE_TYPE,
  isCoordinator,
  isHost,
  temAcessoAoPortal,
} from '../../../utils/submission';

const MANAGED_ROLE_TYPES = [CANDIDATE_ROLE_TYPE, 'authenticated', COORDINATOR_ROLE_TYPE, HOST_ROLE_TYPE];

type CadastroDaConta = { documentId: string; name: string; submissionStatus?: string | null };

/** Cadastro de cada conta, por id. O primeiro vale, como em findOwnMember. */
async function cadastrosPorConta(ids?: number[]): Promise<Map<number, CadastroDaConta>> {
  const cadastros = (await strapi.documents('api::member.member').findMany({
    filters: { submittedBy: ids ? { id: { $in: ids } } : { id: { $notNull: true } } } as never,
    populate: ['submittedBy'] as never,
    sort: 'id:asc' as never,
    limit: 1000,
  })) as Array<CadastroDaConta & { submittedBy?: { id: number } | null }>;

  const mapa = new Map<number, CadastroDaConta>();
  for (const cadastro of cadastros) {
    const dono = cadastro.submittedBy?.id;
    if (dono && !mapa.has(dono)) mapa.set(dono, cadastro);
  }
  return mapa;
}

const serializeUser = (user: {
  id: number;
  username: string;
  email: string;
  blocked?: boolean;
  confirmed?: boolean;
  role?: { name?: string; type?: string } | null;
}, cadastro?: CadastroDaConta) => ({
  id: user.id,
  username: user.username,
  email: user.email,
  blocked: Boolean(user.blocked),
  confirmed: Boolean(user.confirmed),
  roleType: user.role?.type ?? CANDIDATE_ROLE_TYPE,
  roleName: user.role?.name ?? '',
  // Cadastro de integrante ligado à conta: sem ele a pessoa entra e não é ninguém.
  profileId: cadastro?.documentId ?? null,
  profileName: cadastro?.name ?? null,
  profileStatus: cadastro?.submissionStatus ?? 'none',
});

const lista = (valor: unknown): string[] =>
  Array.isArray(valor) ? valor.filter((item): item is string => typeof item === 'string') : [];

/** Liga uma conta ao cadastro da pessoa; candidato ligado pelo Host vira integrante. */
async function ligar(ctx, userId: number, profileId: string | null) {
  const query = strapi.query('plugin::users-permissions.user');
  const conta = await query.findOne({ where: { id: userId }, populate: ['role'] });
  if (!conta) return ctx.notFound();

  if (profileId !== null) {
    const cadastro = typeof profileId === 'string' ? await cadastroDisponivel(strapi, profileId, userId) : null;
    if (!cadastro) return ctx.badRequest('This profile already has an account');
    if (conta.role?.type === CANDIDATE_ROLE_TYPE) {
      const integrante = await strapi
        .query('plugin::users-permissions.role')
        .findOne({ where: { type: 'authenticated' } });
      if (integrante) await query.update({ where: { id: userId }, data: { role: integrante.id } });
    }
  }
  await ligarCadastro(strapi, conta, profileId, 'authenticated');
  // Sem cadastro não é integrante; Coordenador e Host mantêm o papel.
  if (profileId === null) await devolverACandidato(strapi, userId);

  const atual = await query.findOne({ where: { id: userId }, populate: ['role'] });
  ctx.body = serializeUser(atual, (await cadastrosPorConta([userId])).get(userId));
}

export default {
  async me(ctx) {
    const user = ctx.state.user;
    if (!user) return ctx.unauthorized();

    const host = await isHost(strapi, user);
    const coordinator = await isCoordinator(strapi, user);
    const profile = await findOwnMember(strapi, user.id);
    // O papel vem do banco: o token nem sempre traz a relação populada.
    const stored = await strapi
      .query('plugin::users-permissions.user')
      .findOne({ where: { id: user.id }, populate: ['role'] });

    const roleType = stored?.role?.type ?? user.role?.type ?? CANDIDATE_ROLE_TYPE;

    ctx.body = {
      id: user.id,
      username: user.username,
      /*
       * Papel da conta no portal. O painel decide por ele o que mostrar — sem
       * este campo, toda sessão caía em "candidato" e via a tela de espera.
       */
      roleType,
      isHost: host,
      // Audita só a própria equipe (orientandos e projetos sob sua responsabilidade).
      isCoordinator: coordinator,
      // Situação do cadastro: define o que aparece no site público.
      profileStatus: profile?.submissionStatus ?? 'none',
      /*
       * Acesso ao painel: concedido na primeira aprovação e mantido enquanto o
       * cadastro não for recusado nem o Host rebaixar a conta.
       */
      accessGranted: temAcessoAoPortal(profile, roleType),
      profileId: profile?.documentId ?? null,
      /*
       * Progresso na trilha de quem entrou.
       *
       * Os campos são privados no cadastro (member/schema.json): o sanitizador
       * do Strapi os tira de toda resposta — inclusive das relações populadas,
       * onde a limpeza feita no controller de integrantes não alcançava, e de
       * filtros, que deixavam adivinhar o conteúdo sem lê-lo. Por aqui sai só o
       * progresso de quem está perguntando.
       */
      trailProgress: lista(profile?.trailProgress),
      completedTrailItems: lista(profile?.completedTrailItems),
      completedTrailCourses: lista(profile?.completedTrailCourses),
      completedTrailExercises: lista(profile?.completedTrailExercises),
      trailStudy:
        profile?.trailStudy && typeof profile.trailStudy === 'object' && !Array.isArray(profile.trailStudy)
          ? profile.trailStudy
          : {},
    };
  },

  async users(ctx) {
    if (!(await isHost(strapi, ctx.state.user))) return ctx.forbidden();

    const users = await strapi
      .query('plugin::users-permissions.user')
      .findMany({ populate: ['role'], orderBy: { username: 'asc' }, limit: 500 });

    const cadastros = await cadastrosPorConta();
    ctx.body = users.map((user) => serializeUser(user, cadastros.get(user.id)));
  },

  async updateUser(ctx) {
    if (!(await isHost(strapi, ctx.state.user))) return ctx.forbidden();

    const userId = Number(ctx.params.id);
    if (!Number.isFinite(userId)) return ctx.badRequest('Invalid user id');
    // O Host não altera o próprio acesso: evita o portal ficar sem auditor.
    const { roleType, blocked, profileId } = (ctx.request.body ?? {}) as {
      roleType?: string;
      blocked?: boolean;
      profileId?: string | null;
    };
    // Dizer qual é o próprio cadastro não mexe em acesso, e só ele sabe qual é.
    if (userId === ctx.state.user.id && (roleType || typeof blocked === 'boolean')) {
      return ctx.badRequest('You cannot change your own access');
    }
    if (profileId !== undefined) return ligar(ctx, userId, profileId);

    const data: Record<string, unknown> = {};

    if (typeof blocked === 'boolean') data.blocked = blocked;

    if (roleType) {
      if (!MANAGED_ROLE_TYPES.includes(roleType)) return ctx.badRequest('Unknown role');
      const role = await strapi.query('plugin::users-permissions.role').findOne({ where: { type: roleType } });
      if (!role) return ctx.badRequest('Unknown role');
      data.role = role.id;
    }

    if (Object.keys(data).length === 0) return ctx.badRequest('Nothing to update');

    await strapi.query('plugin::users-permissions.user').update({ where: { id: userId }, data });

    /*
     * Rebaixar para Candidato é tirar alguém do portal; o cadastro precisa
     * acompanhar. Sem isso ficariam duas verdades — conta de candidato, perfil
     * com acesso — e a reconciliação da subida devolveria o papel no próximo
     * reinício, desfazendo a decisão de quem audita. Promover é o caminho de
     * volta, e devolve o acesso do mesmo jeito.
     */
    if (roleType) {
      const perfil = (await strapi.documents('api::member.member').findMany({
        filters: { submittedBy: { id: userId } },
        limit: 1,
      })) as Array<{ documentId: string }>;
      if (perfil[0]) {
        await strapi
          .documents('api::member.member')
          .update({ documentId: perfil[0].documentId, data: { accessGranted: roleType !== CANDIDATE_ROLE_TYPE } as never });
      }
    }

    const updated = await strapi
      .query('plugin::users-permissions.user')
      .findOne({ where: { id: userId }, populate: ['role'] });

    ctx.body = serializeUser(updated, (await cadastrosPorConta([userId])).get(userId));
  },

  async invite(ctx) {
    if (!(await isHost(strapi, ctx.state.user))) return ctx.forbidden();

    const corpo = (ctx.request.body ?? {}) as { email?: unknown; name?: unknown; memberId?: unknown; roleType?: unknown };
    const email = typeof corpo.email === 'string' ? corpo.email.trim().toLowerCase() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return ctx.badRequest('Invalid email');

    const roleType = typeof corpo.roleType === 'string' ? corpo.roleType : 'authenticated';
    if (!MANAGED_ROLE_TYPES.includes(roleType) || roleType === CANDIDATE_ROLE_TYPE) return ctx.badRequest('Unknown role');

    const memberId = typeof corpo.memberId === 'string' && corpo.memberId ? corpo.memberId : null;
    const cadastro = memberId ? await cadastroDisponivel(strapi, memberId) : null;
    if (memberId && !cadastro) return ctx.badRequest('This profile already has an account');

    const nome = cadastro?.name ?? (typeof corpo.name === 'string' ? corpo.name.trim() : '');
    if (nome.length < 3) return ctx.badRequest('Name is required');

    if (await strapi.query('plugin::users-permissions.user').findOne({ where: { email } })) {
      return ctx.badRequest('Email already taken');
    }
    const role = await strapi.query('plugin::users-permissions.role').findOne({ where: { type: roleType } });
    if (!role) return ctx.badRequest('Unknown role');

    const conta = await criarConta(strapi, { nome, email, roleId: role.id });
    if (cadastro) await ligarCadastro(strapi, conta, cadastro.documentId, roleType);
    const code = await gerarCodigoDeAcesso(strapi, conta.id);

    const criada = await strapi
      .query('plugin::users-permissions.user')
      .findOne({ where: { id: conta.id }, populate: ['role'] });
    ctx.body = { user: serializeUser(criada, (await cadastrosPorConta([conta.id])).get(conta.id)), code };
  },

  async accessLink(ctx) {
    if (!(await isHost(strapi, ctx.state.user))) return ctx.forbidden();

    const userId = Number(ctx.params.id);
    const conta = Number.isFinite(userId)
      ? await strapi.query('plugin::users-permissions.user').findOne({ where: { id: userId } })
      : null;
    if (!conta) return ctx.notFound();
    if (conta.blocked) return ctx.badRequest('This account is blocked');

    // Derrubaria a própria sessão no meio do caminho.
    if (userId === ctx.state.user.id) return ctx.badRequest('You cannot change your own access');
    ctx.body = { code: await reabrirConta(strapi, userId) };
  },

  async options(ctx) {
    const grant = ((await strapi.store({ type: 'plugin', name: 'users-permissions', key: 'grant' }).get({})) ?? {}) as {
      google?: { enabled?: boolean; key?: string };
    };
    const avancadas = ((await strapi
      .store({ type: 'plugin', name: 'users-permissions', key: 'advanced' })
      .get({})) ?? {}) as { email_confirmation?: boolean };
    ctx.body = {
      confirmation: Boolean(avancadas.email_confirmation),
      google: Boolean(grant.google?.enabled && grant.google.key),
      // Sem provedor, "esqueci a senha" não chega a ninguém: a tela manda procurar o Host.
      email: Boolean(process.env.SMTP_HOST),
    };
  },

  async refuseRegistration(ctx) {
    const requester = ctx.state.user;
    const documentId = String(ctx.params.id ?? '');
    // Mesma alçada da auditoria: o Host, ou o coordenador que orienta a pessoa.
    if (!documentId || !(await canReview(strapi, requester, 'api::member.member', documentId))) return ctx.forbidden();

    const member = (await strapi
      .documents('api::member.member')
      .findOne({ documentId, populate: ['submittedBy', 'photo'] as never })) as {
      documentId: string;
      name?: string | null;
      submissionStatus?: string | null;
      accessGranted?: boolean | null;
      photo?: { id?: number } | null;
      submittedBy?: { id?: number } | null;
    } | null;
    if (!member) return ctx.notFound();

    const ownerId = member.submittedBy?.id ?? null;
    const owner = ownerId
      ? await strapi.query('plugin::users-permissions.user').findOne({ where: { id: ownerId }, populate: ['role'] })
      : null;

    const check = canRefuseRegistration({
      submissionStatus: member.submissionStatus,
      accessGranted: member.accessGranted,
      ownerId: owner?.id ?? null,
      ownerRoleType: owner?.role?.type ?? null,
      requesterId: requester?.id ?? null,
    });
    if (!check.ok || !owner) {
      return ctx.badRequest('This registration cannot be refused', { reason: 'reason' in check ? check.reason : 'no-account' });
    }

    const { reviewNote } = (ctx.request.body ?? {}) as { reviewNote?: unknown };
    const note = typeof reviewNote === 'string' ? reviewNote.trim().slice(0, 1000) : '';

    await refuseRegistration(strapi, member, { id: owner.id, email: owner.email }, note);
    ctx.body = { refused: true };
  },
};
