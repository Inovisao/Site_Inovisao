import { errors } from '@strapi/utils';
import { CAMPOS_DE_SESSAO, codigoNoPrazo, sessaoValeu } from '../../utils/sessoes';
import { checkCode, CODE_TTL_MINUTES, encodeCode, newStoredCode } from '../../utils/emailCode';

/*
 * Ajustes no users-permissions para a confirmação de e-mail por código.
 *
 * - sendConfirmationEmail passa a gerar um código de 6 dígitos (com prazo e
 *   limite de tentativas, ver utils/emailCode.ts) em vez do token do link. Vale
 *   para o cadastro e para "reenviar" (/auth/send-email-confirmation).
 * - POST /auth/email-confirmation-code confere o código e já devolve a sessão,
 *   para a página de cadastro seguir direto para o passo 3.
 * - O link antigo (/auth/email-confirmation) deixa de confirmar: com o código
 *   guardado no mesmo campo, ele viraria um atalho sem limite de tentativas.
 */

const { ApplicationError, ValidationError } = errors;
const USER_UID = 'plugin::users-permissions.user';

type Factory = (deps: { strapi: any }) => Record<string, any>;

export default (plugin: any) => {
  Object.assign(plugin.contentTypes.user.schema.attributes, CAMPOS_DE_SESSAO);

  // Sessão aberta antes da última troca de senha não vale mais (ver utils/sessoes.ts).
  const jwtFactory: Factory = plugin.services.jwt;
  plugin.services.jwt = (deps: { strapi: any }) => {
    const service = jwtFactory(deps);
    return {
      ...service,
      async verify(token: string) {
        const payload = await service.verify(token);
        if (payload?.id === undefined) return payload;
        const conta = await deps.strapi.db
          .query(USER_UID)
          .findOne({ where: { id: payload.id }, select: ['id', 'sessoesDesde'] });
        if (conta && !sessaoValeu(payload.iat, conta.sessoesDesde)) throw new Error('Invalid token.');
        return payload;
      },
    };
  };

  const userFactory: Factory = plugin.services.user;
  plugin.services.user = (deps: { strapi: any }) => {
    const service = userFactory(deps);
    const { strapi } = deps;

    return {
      ...service,
      async sendConfirmationEmail(user: { id: number; email: string; username?: string }) {
        const stored = newStoredCode();
        await strapi.db.query(USER_UID).update({ where: { id: user.id }, data: { confirmationToken: encodeCode(stored) } });

        // Sem provedor de e-mail em desenvolvimento, o código aparece no terminal.
        if (process.env.NODE_ENV !== 'production') {
          strapi.log.info(`Código de confirmação de ${user.email}: ${stored.code}`);
        }

        const store = strapi.store({ type: 'plugin', name: 'users-permissions' });
        const settings = ((await store.get({ key: 'email' })) ?? {}).email_confirmation?.options ?? {};
        const template = strapi.plugin('users-permissions').service('users-permissions').template;
        const vars = { USER: { username: user.username, email: user.email }, CODE: stored.code, MINUTES: CODE_TTL_MINUTES };

        const message = settings.message ? await template(settings.message, vars) : `<p>${stored.code}</p>`;
        const subject = settings.object ? await template(settings.object, vars) : 'Inovisão';

        await strapi
          .plugin('email')
          .service('email')
          .send({
            to: user.email,
            from: settings.from?.email && settings.from?.name ? `${settings.from.name} <${settings.from.email}>` : undefined,
            replyTo: settings.response_email,
            subject,
            text: message.replace(/<[^>]+>/g, ''),
            html: message,
          });
      },
    };
  };

  const authFactory: Factory = plugin.controllers.auth;
  plugin.controllers.auth = (deps: { strapi: any }) => {
    const controller = authFactory(deps);
    const { strapi } = deps;

    return {
      ...controller,

      async resetPassword(ctx: any) {
        const { code } = (ctx.request.body ?? {}) as { code?: unknown };
        const conta =
          typeof code === 'string' && code
            ? await strapi.db.query(USER_UID).findOne({ where: { resetPasswordToken: code } })
            : null;
        // Mesma resposta do código desconhecido.
        if (conta && !codigoNoPrazo(conta.codigoValidoAte)) throw new ValidationError('Incorrect code provided');
        return controller.resetPassword(ctx);
      },

      async emailConfirmation() {
        throw new ValidationError('Invalid token');
      },

      async confirmEmailCode(ctx: any) {
        const { email, code } = (ctx.request.body ?? {}) as { email?: unknown; code?: unknown };
        if (typeof email !== 'string' || typeof code !== 'string') throw new ValidationError('email and code are required');

        const user = await strapi.db.query(USER_UID).findOne({ where: { email: email.trim().toLowerCase() } });
        // Mesma resposta para e-mail desconhecido e código errado: não entrega quem tem conta.
        if (!user || user.confirmed) throw new ApplicationError('Invalid code');
        if (user.blocked) throw new ApplicationError('User blocked');

        const check = checkCode(user.confirmationToken, code.trim());
        if (check.result === 'expired') throw new ApplicationError('Code expired');
        if (check.result === 'locked') {
          await strapi.db.query(USER_UID).update({ where: { id: user.id }, data: { confirmationToken: null } });
          throw new ApplicationError('Too many attempts');
        }
        if (check.result === 'wrong') {
          await strapi.db.query(USER_UID).update({ where: { id: user.id }, data: { confirmationToken: check.token } });
          throw new ApplicationError('Invalid code');
        }

        await strapi.db.query(USER_UID).update({ where: { id: user.id }, data: { confirmed: true, confirmationToken: null } });

        const schema = strapi.getModel(USER_UID);
        ctx.send({
          jwt: strapi.plugin('users-permissions').service('jwt').issue({ id: user.id }),
          user: await strapi.contentAPI.sanitize.output({ ...user, confirmed: true }, schema, { auth: ctx.state.auth }),
        });
      },
    };
  };

  plugin.routes['content-api'].routes.push({
    method: 'POST',
    path: '/auth/email-confirmation-code',
    handler: 'auth.confirmEmailCode',
    config: {
      auth: false,
      middlewares: ['plugin::users-permissions.rateLimit'],
      prefix: '',
    },
  });

  return plugin;
};
