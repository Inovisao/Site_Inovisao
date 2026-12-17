import type { Core } from '@strapi/strapi';
import { refusedEmail, sendMemberEmail } from './memberNotifications';
import { readRevision } from './revision';
import { CANDIDATE_ROLE_TYPE } from './submission';

/*
 * Cadastro recusado: o desfecho final, para quem não é do Inovisão e criou
 * conta mesmo assim. Diferente de "ajustes solicitados" (a pessoa corrige e
 * reenvia), aqui nada fica: a pessoa recebe o aviso por e-mail e a conta, o
 * cadastro, a foto e o que ela enviou são excluídos.
 *
 * Como é irreversível, só vale para candidatos que nunca entraram no portal.
 * Integrante aprovado, Coordenador e Host nunca são excluídos por aqui — para
 * isso existe o bloqueio de conta, que pode ser desfeito.
 */

export type RefusalCheck =
  | { ok: true }
  | { ok: false; reason: 'approved' | 'no-account' | 'self' | 'protected-role' };

/** Decide se o cadastro pode ser recusado. Separada da escrita para ser verificada sem subir o Strapi. */
export const canRefuseRegistration = (input: {
  submissionStatus?: string | null;
  accessGranted?: boolean | null;
  ownerId?: number | null;
  ownerRoleType?: string | null;
  requesterId?: number | null;
}): RefusalCheck => {
  if (input.submissionStatus === 'approved' || input.accessGranted) return { ok: false, reason: 'approved' };
  if (!input.ownerId) return { ok: false, reason: 'no-account' };
  if (input.ownerId === input.requesterId) return { ok: false, reason: 'self' };
  // Pedir ajustes a um integrante tira o acesso dele; o papel da conta é o que
  // ainda diz que ele já foi aceito um dia. Só candidato pode ser excluído.
  if (input.ownerRoleType && input.ownerRoleType !== CANDIDATE_ROLE_TYPE) {
    return { ok: false, reason: 'protected-role' };
  }
  return { ok: true };
};

// O que a pessoa pode ter enviado além do próprio cadastro.
const OWNED_COLLECTIONS = ['api::project.project', 'api::publication.publication', 'api::event.event'] as const;

type MediaRef = { id?: number } | null | undefined;

/** O id da foto vem de quem envia: pode ser o da foto de outra pessoa. */
async function emUso(strapi: Core.Strapi, id: number): Promise<boolean> {
  for (const [uid, campo] of [['api::member.member', 'photo'], ['api::project.project', 'cover']] as const) {
    if (await strapi.db.query(uid).findOne({ where: { [campo]: { id } } as never })) return true;
    const comRevisao = (await strapi.db
      .query(uid)
      .findMany({ where: { pendingChanges: { $notNull: true } } as never })) as Array<{ pendingChanges?: unknown }>;
    for (const { pendingChanges } of comRevisao) {
      const proposta = readRevision(pendingChanges)?.fields[campo] as MediaRef;
      if (proposta?.id === id) return true;
    }
  }
  return false;
}

/** Exclui um arquivo que deixou de ser usado; se outro registro o usa, fica. */
export async function removeMedia(strapi: Core.Strapi, media: MediaRef) {
  if (!media?.id) return;
  try {
    if (await emUso(strapi, media.id)) return;
    const file = await strapi.query('plugin::upload.file').findOne({ where: { id: media.id } });
    if (file) await strapi.plugin('upload').service('upload').remove(file);
  } catch (error) {
    strapi.log.warn(`Arquivo ${media.id} não removido: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Recusa o cadastro: avisa por e-mail e exclui conta, cadastro, foto e envios.
 * Quem chama já conferiu a alçada (canReview) e canRefuseRegistration.
 */
export async function refuseRegistration(
  strapi: Core.Strapi,
  member: { documentId: string; name?: string | null; photo?: MediaRef },
  owner: { id: number; email?: string | null },
  note: string,
): Promise<void> {
  // O aviso sai antes: depois da exclusão não há mais e-mail a quem escrever.
  await sendMemberEmail(strapi, owner.email, refusedEmail(member.name ?? '', note));

  for (const uid of OWNED_COLLECTIONS) {
    const entries = (await strapi.documents(uid).findMany({
      filters: { submittedBy: { id: owner.id } } as never,
      populate: (uid === 'api::project.project' ? ['cover'] : []) as never,
      limit: 500,
    })) as Array<{ documentId: string; submissionStatus?: string; cover?: MediaRef }>;
    for (const entry of entries) {
      // Algo já publicado não some do site por causa desta recusa.
      if (entry.submissionStatus === 'approved') continue;
      await strapi.documents(uid).delete({ documentId: entry.documentId });
      await removeMedia(strapi, entry.cover);
    }
  }

  await strapi.documents('api::member.member').delete({ documentId: member.documentId });
  await removeMedia(strapi, member.photo);
  // Sem a conta, o login e a sessão aberta deixam de valer.
  await strapi.query('plugin::users-permissions.user').delete({ where: { id: owner.id } });
}
