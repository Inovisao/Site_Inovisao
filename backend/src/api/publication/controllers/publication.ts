/**
 * publication controller
 *
 * Mesmo fluxo dos projetos: nasce pendente, quem audita decide (o coordenador
 * sobre o que os orientandos enviaram), cada pessoa edita só o que enviou e o
 * site público só enxerga o aprovado (ver src/utils/submission.ts).
 */

import { factories } from '@strapi/strapi';
import { applyWriteRules, ensureOwnership, restrictReads, stampSubmitter } from '../../../utils/submission';

const UID = 'api::publication.publication';

export default factories.createCoreController(UID, ({ strapi }) => ({
  async find(ctx) {
    await restrictReads(strapi, ctx as never, UID);
    return super.find(ctx);
  },

  async findOne(ctx) {
    await restrictReads(strapi, ctx as never, UID);
    return super.findOne(ctx);
  },

  async create(ctx) {
    if (!(await applyWriteRules(strapi, ctx as never, UID, 'create'))) return;
    const response = await super.create(ctx);
    await stampSubmitter(strapi, UID, response?.data?.documentId, ctx.state.user);
    return response;
  },

  async update(ctx) {
    if (!(await applyWriteRules(strapi, ctx as never, UID, 'update'))) return;
    return super.update(ctx);
  },

  async delete(ctx) {
    if (!(await ensureOwnership(strapi, ctx as never, UID))) return;
    return super.delete(ctx);
  },
}));
