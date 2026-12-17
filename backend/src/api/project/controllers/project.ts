/**
 * project controller
 *
 * Mesmo fluxo de submissão e auditoria dos demais cadastros: nasce pendente,
 * quem audita decide, cada pessoa edita só o que enviou e o site público só
 * enxerga o aprovado (ver src/utils/submission.ts).
 *
 * Registro já publicado: a edição do autor não tira nada do ar — vira uma
 * revisão pendente (pendingChanges) que a auditoria aprova ou recusa, com o
 * antes e o depois lado a lado (ver src/utils/revision.ts).
 */

import { factories } from '@strapi/strapi';
import { applyWriteRules, ensureOwnership, restrictReads, stampSubmitter } from '../../../utils/submission';
import { decideRevision, hideRevisionInResponse, stashAuthorRevision } from '../../../utils/revision';

const UID = 'api::project.project';
// Campos de mídia que a revisão guarda com id + url, para a auditoria ver a imagem.
const MEDIA_FIELDS = ['cover'];
// Relações que o autor edita: a revisão só as guarda quando mudam.
const RELATION_FIELDS = ['owner', 'team'];

export default factories.createCoreController(UID, ({ strapi }) => ({
  async find(ctx) {
    await restrictReads(strapi, ctx as never, UID);
    const response = await super.find(ctx);
    await hideRevisionInResponse(strapi, ctx as never, response);
    return response;
  },

  async findOne(ctx) {
    await restrictReads(strapi, ctx as never, UID);
    const response = await super.findOne(ctx);
    await hideRevisionInResponse(strapi, ctx as never, response);
    return response;
  },

  async create(ctx) {
    if (!(await applyWriteRules(strapi, ctx as never, UID, 'create'))) return;
    const response = await super.create(ctx);
    await stampSubmitter(strapi, UID, response?.data?.documentId, ctx.state.user);
    return response;
  },

  async update(ctx) {
    if (!(await applyWriteRules(strapi, ctx as never, UID, 'update'))) return;

    const data = ctx.request.body?.data ?? {};
    const decision = data.revisionDecision;
    delete data.revisionDecision;
    // Sinal de applyWriteRules. Olhar só para "pendente" confundia a edição do
    // autor com quem audita devolvendo um registro publicado para a fila.
    const authorEdit = Boolean(ctx.state.edicaoDoAutor);

    const previous =
      decision || authorEdit
        ? await strapi.documents(UID).findOne({ documentId: ctx.params.id, populate: [...MEDIA_FIELDS, ...RELATION_FIELDS] as never })
        : null;

    if (decision) {
      if (!decideRevision(ctx as never, previous as never, decision, MEDIA_FIELDS)) return;
      return super.update(ctx);
    }

    if (authorEdit && previous?.submissionStatus === 'approved') {
      await stashAuthorRevision(strapi, ctx as never, previous as never, MEDIA_FIELDS);
    }

    return super.update(ctx);
  },

  async delete(ctx) {
    if (!(await ensureOwnership(strapi, ctx as never, UID))) return;
    return super.delete(ctx);
  },
}));
