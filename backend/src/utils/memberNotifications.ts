import type { Core } from '@strapi/strapi';
import { MAIL_FROM_ENV, SITE_URL_ENV } from './authSettings';

/*
 * E-mails da decisão sobre o cadastro de integrante (etapa 4 do cadastro).
 *
 * Três desfechos, cada um com o seu aviso:
 *  - aprovado: a área de integrantes está liberada (só na primeira aprovação —
 *    aprovar a edição de um cadastro que já estava no ar não é novidade);
 *  - ajustes solicitados (status "rejected" do cadastro): a pessoa entra, corrige
 *    e envia de novo para análise;
 *  - recusado: o cadastro não é aceito e a conta é excluída (ver
 *    api/session refuseRegistration). O aviso sai antes da exclusão.
 *
 * O envio nunca derruba a decisão: sem provedor de e-mail (desenvolvimento) ou
 * com o provedor fora do ar, a decisão vale do mesmo jeito e o erro vai para o
 * log.
 */

export interface MemberEmail {
  subject: string;
  html: string;
  text: string;
}

const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const greeting = (name: string) => (name.trim() ? `Olá, ${name.trim()}!` : 'Olá!');

const portalUrl = (siteUrl?: string) => {
  const site = (siteUrl ?? '').replace(/\/$/, '');
  return site ? `${site}/pt-br/painel` : '';
};

const build = (subject: string, paragraphs: string[]): MemberEmail => ({
  subject,
  html: paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('\n'),
  text: paragraphs.join('\n\n'),
});

/** Cadastro aprovado: a área de integrantes está liberada. */
export const approvalEmail = (name: string, siteUrl?: string): MemberEmail => {
  const portal = portalUrl(siteUrl);
  return build('Seu cadastro foi aprovado — Inovisão', [
    greeting(name),
    'Seu cadastro no portal do Inovisão foi aprovado. Você já pode acessar a área de integrantes e continuar pela trilha de conhecimento.',
    ...(portal ? [`Acesse o portal: ${portal}`] : []),
    'Seja bem-vindo(a) ao laboratório!',
  ]);
};

/** Ajustes solicitados: a pessoa corrige o cadastro e envia de novo. */
export const changesRequestedEmail = (name: string, note: string, siteUrl?: string): MemberEmail => {
  const portal = portalUrl(siteUrl);
  return build('Seu cadastro precisa de ajustes — Inovisão', [
    greeting(name),
    'A equipe de análise revisou seu cadastro no portal do Inovisão e pediu alguns ajustes antes de aprová-lo.',
    ...(note.trim() ? [`O que precisa ser alterado: ${note.trim()}`] : []),
    `Entre no portal com seu e-mail e senha, edite o cadastro e envie de novo para análise.${portal ? ` ${portal}` : ''}`,
  ]);
};

/** Recusado: o cadastro não foi aceito e a conta foi excluída. */
export const refusedEmail = (name: string, note: string): MemberEmail =>
  build('Sobre o seu cadastro — Inovisão', [
    greeting(name),
    'Seu cadastro no portal do Inovisão não foi aceito. O portal é destinado apenas a quem faz ou fez parte do laboratório.',
    ...(note.trim() ? [`Observação da equipe: ${note.trim()}`] : []),
    'Por isso, sua conta e os dados enviados foram excluídos. Se você tem interesse em fazer parte do Inovisão, deixe seu e-mail na área de candidatos do site para saber quando novas vagas forem abertas.',
  ]);

/** Só a passagem de "não aprovado" para "aprovado" gera aviso. */
export const isFirstApproval = (previousStatus: unknown, nextStatus: unknown): boolean =>
  nextStatus === 'approved' && previousStatus !== 'approved';

/** Pedido de ajustes novo (não repete o aviso a cada edição do parecer). */
export const isChangesRequest = (previousStatus: unknown, nextStatus: unknown): boolean =>
  nextStatus === 'rejected' && previousStatus !== 'rejected';

/** Envia um aviso ao e-mail informado, sem nunca lançar erro. */
export async function sendMemberEmail(strapi: Core.Strapi, to: string | null | undefined, message: MemberEmail): Promise<void> {
  if (!to) return;
  try {
    const from = process.env[MAIL_FROM_ENV];
    await strapi
      .plugin('email')
      .service('email')
      .send({ to, ...(from ? { from: `Inovisão <${from}>` } : {}), ...message });
  } catch (error) {
    strapi.log.warn(`Aviso "${message.subject}" não enviado: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/** Dono do cadastro (nome no cadastro e e-mail da conta). */
async function memberOwner(strapi: Core.Strapi, documentId: string) {
  const member = (await strapi
    .documents('api::member.member')
    .findOne({ documentId, populate: ['submittedBy'] as never })) as {
    name?: string | null;
    reviewNote?: string | null;
    submittedBy?: { id?: number } | null;
  } | null;
  const userId = member?.submittedBy?.id;
  if (!userId) return null;
  const user = (await strapi.query('plugin::users-permissions.user').findOne({ where: { id: userId } })) as {
    email?: string | null;
  } | null;
  return { name: member?.name ?? '', note: member?.reviewNote ?? '', email: user?.email ?? null };
}

/** Avisa a pessoa sobre a decisão gravada (aprovado ou ajustes solicitados). */
export async function notifyMemberDecision(
  strapi: Core.Strapi,
  documentId: string | undefined,
  previousStatus: unknown,
  nextStatus: unknown,
): Promise<void> {
  if (!documentId) return;
  const approved = isFirstApproval(previousStatus, nextStatus);
  const changes = isChangesRequest(previousStatus, nextStatus);
  if (!approved && !changes) return;

  try {
    const owner = await memberOwner(strapi, documentId);
    if (!owner) return;
    const siteUrl = process.env[SITE_URL_ENV];
    await sendMemberEmail(
      strapi,
      owner.email,
      approved ? approvalEmail(owner.name, siteUrl) : changesRequestedEmail(owner.name, owner.note ?? '', siteUrl),
    );
  } catch (error) {
    strapi.log.warn(`Aviso de decisão não enviado (${documentId}): ${error instanceof Error ? error.message : String(error)}`);
  }
}
