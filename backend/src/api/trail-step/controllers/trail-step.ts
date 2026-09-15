/**
 * trail-step controller
 *
 * Etapas da trilha de conhecimento: qualquer integrante autenticado lê; só
 * Host e coordenadores criam, editam e apagam (ver src/utils/submission.ts).
 */

import { factories } from '@strapi/strapi';
import { ensureTrailEditor, stampSubmitter } from '../../../utils/submission';

const UID = 'api::trail-step.trail-step';

export default factories.createCoreController(UID, ({ strapi }) => ({
  async create(ctx) {
    if (!(await ensureTrailEditor(strapi, ctx as never))) return;
    const response = await super.create(ctx);
    await stampSubmitter(strapi, UID, response?.data?.documentId, ctx.state.user);
    return response;
  },

  async update(ctx) {
    if (!(await ensureTrailEditor(strapi, ctx as never))) return;
    return super.update(ctx);
  },

  async delete(ctx) {
    if (!(await ensureTrailEditor(strapi, ctx as never))) return;
    return super.delete(ctx);
  },
}));
