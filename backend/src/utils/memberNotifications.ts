import type { Core } from '@strapi/strapi';
import { MAIL_FROM_ENV, SITE_URL_ENV } from './authSettings';

/*
 * Aviso por e-mail quando o cadastro de integrante é aprovado.
 *
 * É a etapa 4 do cadastro ("Aguarde a análise") chegando ao fim: a pessoa não
 * precisa ficar entrando no portal para descobrir se foi aceita. Só a primeira
 * aprovação avisa — aprovar a edição de um cadastro que já estava no ar não é
 * novidade para ninguém.
 *
 * O envio nunca derruba a decisão: sem provedor de e-mail (desenvolvimento) ou
 * com o provedor fora do ar, a aprovação vale do mesmo jeito e o erro vai para o
 * log.
 */

export interface ApprovalEmail {
  subject: string;
  html: string;
  text: string;
}

/** Monta a mensagem. Separada do envio para ser verificada sem subir o Strapi. */
export const approvalEmail = (name: string, siteUrl?: string): ApprovalEmail => {
  const site = (siteUrl ?? '').replace(/\/$/, '');
  const portal = site ? `${site}/pt-br/painel` : '';
  const greeting = name.trim() ? `Olá, ${name.trim()}!` : 'Olá!';

  const paragraphs = [
    greeting,
    'Seu cadastro no portal do Inovisão foi aprovado. Você já pode entrar e continuar pela trilha de conhecimento.',
    ...(portal ? [`Acesse o portal: ${portal}`] : []),
    'Seja bem-vindo(a) ao laboratório!',
  ];

  return {
    subject: 'Seu cadastro foi aprovado — Inovisão',
    html: paragraphs.map((paragraph) => `<p>${paragraph}</p>`).join('\n'),
    text: paragraphs.join('\n\n'),
  };
};

/** Só a passagem de "não aprovado" para "aprovado" gera aviso. */
export const isFirstApproval = (previousStatus: unknown, nextStatus: unknown): boolean =>
  nextStatus === 'approved' && previousStatus !== 'approved';

export async function notifyMemberApproved(strapi: Core.Strapi, documentId: string | undefined): Promise<void> {
  if (!documentId) return;

  try {
    const member = (await strapi
      .documents('api::member.member')
      .findOne({ documentId, populate: ['submittedBy'] as never })) as {
      name?: string | null;
      submittedBy?: { id?: number } | null;
    } | null;

    const userId = member?.submittedBy?.id;
    if (!userId) return;

    const user = (await strapi.query('plugin::users-permissions.user').findOne({ where: { id: userId } })) as {
      email?: string | null;
    } | null;
    if (!user?.email) return;

    const message = approvalEmail(member?.name ?? '', process.env[SITE_URL_ENV]);
    const from = process.env[MAIL_FROM_ENV];

    await strapi
      .plugin('email')
      .service('email')
      .send({ to: user.email, ...(from ? { from: `Inovisão <${from}>` } : {}), ...message });
  } catch (error) {
    strapi.log.warn(`Aviso de aprovação não enviado (${documentId}): ${error instanceof Error ? error.message : String(error)}`);
  }
}
