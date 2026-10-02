/**
 * Sessão e administração de acesso, feitas de dentro do portal.
 *
 * /session/me    — quem está logado, se é Host e em que pé está o cadastro dele.
 * /session/users — lista de contas (só Host), para o auditor liberar acesso.
 *
 * A administração de usuários passa por aqui, e não pela API de usuários do
 * Strapi, para expor só o necessário: nome, e-mail, papel e bloqueio.
 */

import {
  CANDIDATE_ROLE_TYPE,
  COORDINATOR_ROLE_TYPE,
  findOwnMember,
  HOST_ROLE_TYPE,
  isCoordinator,
  isHost,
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

    ctx.body = {
      id: user.id,
      username: user.username,
      /*
       * Papel da conta no portal. O painel decide por ele o que mostrar — sem
       * este campo, toda sessão caía em "candidato" e via a tela de espera.
       */
      roleType: stored?.role?.type ?? user.role?.type ?? CANDIDATE_ROLE_TYPE,
      isHost: host,
      // Audita só a própria equipe (orientandos e projetos sob sua responsabilidade).
      isCoordinator: coordinator,
      // Situação do cadastro: define o que aparece no site público.
      profileStatus: profile?.submissionStatus ?? 'none',
      /*
       * Acesso ao painel: concedido na primeira aprovação e mantido enquanto o
       * cadastro não for recusado. O fallback cobre os registros aprovados antes
       * deste campo existir.
       */
      accessGranted: Boolean(profile?.accessGranted || profile?.submissionStatus === 'approved'),
      profileId: profile?.documentId ?? null,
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
    const updated = await strapi
      .query('plugin::users-permissions.user')
      .findOne({ where: { id: userId }, populate: ['role'] });

    ctx.body = serializeUser(updated);
  },
};
