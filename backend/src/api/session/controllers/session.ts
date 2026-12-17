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

import { canRefuseRegistration, refuseRegistration } from '../../../utils/registrationRefusal';
import {
  CANDIDATE_ROLE_TYPE,
  canReview,
  COORDINATOR_ROLE_TYPE,
  findOwnMember,
  HOST_ROLE_TYPE,
  isCoordinator,
  isHost,
  temAcessoAoPortal,
} from '../../../utils/submission';

const MANAGED_ROLE_TYPES = [CANDIDATE_ROLE_TYPE, 'authenticated', COORDINATOR_ROLE_TYPE, HOST_ROLE_TYPE];

const serializeUser = (user: {
  id: number;
  username: string;
  email: string;
  blocked?: boolean;
  confirmed?: boolean;
  role?: { name?: string; type?: string } | null;
}) => ({
  id: user.id,
  username: user.username,
  email: user.email,
  blocked: Boolean(user.blocked),
  confirmed: Boolean(user.confirmed),
  roleType: user.role?.type ?? CANDIDATE_ROLE_TYPE,
  roleName: user.role?.name ?? '',
});

const lista = (valor: unknown): string[] =>
  Array.isArray(valor) ? valor.filter((item): item is string => typeof item === 'string') : [];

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
    };
  },

  async users(ctx) {
    if (!(await isHost(strapi, ctx.state.user))) return ctx.forbidden();

    const users = await strapi
      .query('plugin::users-permissions.user')
      .findMany({ populate: ['role'], orderBy: { username: 'asc' }, limit: 500 });

    ctx.body = users.map(serializeUser);
  },

  async updateUser(ctx) {
    if (!(await isHost(strapi, ctx.state.user))) return ctx.forbidden();

    const userId = Number(ctx.params.id);
    if (!Number.isFinite(userId)) return ctx.badRequest('Invalid user id');
    // O Host não altera o próprio acesso: evita o portal ficar sem auditor.
    if (userId === ctx.state.user.id) return ctx.badRequest('You cannot change your own access');

    const { roleType, blocked } = (ctx.request.body ?? {}) as { roleType?: string; blocked?: boolean };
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

    ctx.body = serializeUser(updated);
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
