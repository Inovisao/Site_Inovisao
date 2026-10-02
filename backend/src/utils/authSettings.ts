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

export async function applyAuthSettings(strapi: Core.Strapi) {
  const store = strapi.store({ type: 'plugin', name: 'users-permissions' });
  const atual = ((await store.get({ key: 'advanced' })) ?? {}) as AdvancedSettings;

  const desejado = advancedSettings(atual, {
    confirmation: process.env[EMAIL_CONFIRMATION_ENV],
    siteUrl: process.env[SITE_URL_ENV],
  });

  if (JSON.stringify(atual) === JSON.stringify(desejado)) return;

  await store.set({ key: 'advanced', value: desejado });
  strapi.log.info(
    `users-permissions: confirmação de e-mail ${desejado.email_confirmation ? 'ligada' : 'desligada'} (${EMAIL_CONFIRMATION_ENV}).`,
  );
}
