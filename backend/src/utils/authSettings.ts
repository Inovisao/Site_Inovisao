import type { Core } from '@strapi/strapi';

/*
 * Confirmação de e-mail no cadastro.
 *
 * Essas opções do users-permissions moram no banco (Settings → Advanced
 * settings), não em arquivo: num servidor novo elas nascem desligadas, e ligar
 * no clique é o tipo de passo que alguém esquece. Então quem manda é o ambiente
 * — INOVISAO_EMAIL_CONFIRMATION=true — e a subida aplica.
 *
 * Fica desligada por padrão de propósito: em desenvolvimento e nos testes de
 * ponta a ponta não há provedor de e-mail, e exigir confirmação deixaria
 * qualquer conta recém-criada sem conseguir entrar.
 */

export const EMAIL_CONFIRMATION_ENV = 'INOVISAO_EMAIL_CONFIRMATION';
export const SITE_URL_ENV = 'INOVISAO_SITE_URL';
export const MAIL_FROM_ENV = 'SMTP_FROM';
const MAIL_FROM_NAME = 'Inovisão';

interface EmailTemplate {
  display?: string;
  icon?: string;
  options?: {
    from?: { name: string; email: string };
    response_email?: string;
    object?: string;
    message?: string;
    [key: string]: unknown;
  };
}

export interface EmailTemplates {
  email_confirmation?: EmailTemplate;
  reset_password?: EmailTemplate;
  [key: string]: EmailTemplate | undefined;
}

export interface AdvancedSettings {
  email_confirmation?: boolean;
  email_confirmation_redirection?: string;
  // Página do site que o link de "esqueci a senha" abre. O Strapi monta o link
  // com este endereço mais ?code=… (ver controllers/auth.js do plugin).
  email_reset_password?: string;
  unique_email?: boolean;
  [key: string]: unknown;
}

/**
 * Decide o estado final das opções preservando o que já está lá — o papel padrão
 * das novas contas, por exemplo, é escrito nesta mesma chave (ver src/index.ts).
 * Separada da escrita para poder ser verificada sem subir o Strapi.
 */
export const advancedSettings = (
  atual: AdvancedSettings,
  env: { confirmation?: string; siteUrl?: string },
): AdvancedSettings => {
  const confirmar = env.confirmation === 'true';
  const site = (env.siteUrl ?? '').replace(/\/$/, '');

  return {
    ...atual,
    email_confirmation: confirmar,
    // Para onde a pessoa volta depois de clicar no link do e-mail. Sem o
    // endereço do site, deixamos o padrão do Strapi em vez de uma URL quebrada.
    ...(confirmar && site ? { email_confirmation_redirection: `${site}/pt-br/painel` } : {}),
    // Mesma ideia para "esqueci a senha": sem o endereço do site não há link
    // possível, e o padrão do Strapi aponta para o admin, não para o site.
    ...(site ? { email_reset_password: `${site}/pt-br/redefinir-senha` } : {}),
    // Dois cadastros com o mesmo e-mail viram duas pessoas na auditoria.
    unique_email: true,
  };
};

/*
 * Modelos dos e-mails automáticos.
 *
 * Os textos padrão do Strapi saem em inglês e, pior, assinados por
 * "Administration Panel <no-reply@strapi.io>" — endereço que provedor nenhum
 * autoriza, então a mensagem é recusada no envio e o cadastro falha com "Error
 * sending confirmation email". O remetente passa a ser o mesmo SMTP_FROM que
 * envia, e o texto, o da casa.
 *
 * As marcas <%= ... %> são preenchidas no envio; mexer nelas quebra o e-mail.
 * A confirmação leva um código de 6 dígitos (CODE) com prazo (MINUTES), ver
 * src/extensions/users-permissions; a troca de senha leva o link do Strapi.
 */
export const emailTemplates = (atual: EmailTemplates, remetente: string): EmailTemplates => {
  const from = { name: MAIL_FROM_NAME, email: remetente };

  return {
    ...atual,
    email_confirmation: {
      ...atual.email_confirmation,
      display: atual.email_confirmation?.display ?? 'Email.template.email_confirmation',
      icon: atual.email_confirmation?.icon ?? 'check-square',
      options: {
        ...atual.email_confirmation?.options,
        from,
        response_email: remetente,
        object: 'Seu código de confirmação — Inovisão',
        message: [
          '<p>Olá!</p>',
          '<p>Falta um passo para sua conta no portal do Inovisão ficar pronta. Digite este código na página de cadastro:</p>',
          '<p style="font-size:28px;font-weight:700;letter-spacing:6px;"><%= CODE %></p>',
          '<p>O código vale por <%= MINUTES %> minutos. Se não foi você quem pediu, pode ignorar esta mensagem.</p>',
        ].join('\n\n'),
      },
    },
    reset_password: {
      ...atual.reset_password,
      display: atual.reset_password?.display ?? 'Email.template.reset_password',
      icon: atual.reset_password?.icon ?? 'sync',
      options: {
        ...atual.reset_password?.options,
        from,
        response_email: remetente,
        object: 'Nova senha — Inovisão',
        message: [
          '<p>Olá!</p>',
          '<p>Use o link abaixo para escolher uma nova senha do portal do Inovisão:</p>',
          '<p><%= URL %>?code=<%= TOKEN %></p>',
          '<p>O link vale uma vez só. Se não foi você quem pediu, pode ignorar esta mensagem: sua senha continua a mesma.</p>',
        ].join('\n\n'),
      },
    },
  };
};

async function applyEmailTemplates(strapi: Core.Strapi) {
  const remetente = process.env[MAIL_FROM_ENV];
  // Sem remetente configurado, deixamos como está: em desenvolvimento nada é
  // enviado mesmo, e inventar um endereço só criaria outro problema.
  if (!remetente) return;

  const store = strapi.store({ type: 'plugin', name: 'users-permissions' });
  const atual = ((await store.get({ key: 'email' })) ?? {}) as EmailTemplates;
  const desejado = emailTemplates(atual, remetente);

  if (JSON.stringify(atual) === JSON.stringify(desejado)) return;

  await store.set({ key: 'email', value: desejado });
  strapi.log.info(`users-permissions: e-mails automáticos passam a sair de ${remetente}.`);
}

export async function applyAuthSettings(strapi: Core.Strapi) {
  const store = strapi.store({ type: 'plugin', name: 'users-permissions' });
  const atual = ((await store.get({ key: 'advanced' })) ?? {}) as AdvancedSettings;

  const desejado = advancedSettings(atual, {
    confirmation: process.env[EMAIL_CONFIRMATION_ENV],
    siteUrl: process.env[SITE_URL_ENV],
  });

  await applyEmailTemplates(strapi);

  if (JSON.stringify(atual) === JSON.stringify(desejado)) return;

  await store.set({ key: 'advanced', value: desejado });
  strapi.log.info(
    `users-permissions: confirmação de e-mail ${desejado.email_confirmation ? 'ligada' : 'desligada'} (${EMAIL_CONFIRMATION_ENV}).`,
  );
}
