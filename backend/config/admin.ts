import type { Core } from '@strapi/strapi';

const config = ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Admin => ({
  auth: {
    secret: env('ADMIN_JWT_SECRET'),
  },
  apiToken: {
    salt: env('API_TOKEN_SALT'),
  },
  transfer: {
    token: {
      salt: env('TRANSFER_TOKEN_SALT'),
    },
  },
  secrets: {
    encryptionKey: env('ENCRYPTION_KEY'),
  },
  /*
   * Abrir o painel no navegador ao subir o servidor. Os testes de ponta a ponta
   * desligam (STRAPI_ADMIN_AUTO_OPEN=false): eles sobem um Strapi com banco novo,
   * sem conta de administrador, e o navegador abria na tela de criar conta.
   */
  autoOpen: env.bool('STRAPI_ADMIN_AUTO_OPEN', true),
  flags: {
    nps: env.bool('FLAG_NPS', true),
    promoteEE: env.bool('FLAG_PROMOTE_EE', true),
    docLinks: env.bool('FLAG_DOC_LINKS', true),
  },
});

export default config;
