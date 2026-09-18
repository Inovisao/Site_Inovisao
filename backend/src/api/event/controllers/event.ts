/**
 * event controller
 *
 * A agenda é interna: não passa pela auditoria, mas cada compromisso tem dono —
 * só quem criou, ou o Host, edita e apaga (ver src/utils/submission.ts).
 */

import { factories } from '@strapi/strapi';
import { ensureOwnership, stampSubmitter } from '../../../utils/submission';

export default factories.createCoreController('api::event.event', ({ strapi }) => ({
  async create(ctx) {
    const response = await super.create(ctx);
    await stampSubmitter(strapi, 'api::event.event', response?.data?.documentId, ctx.state.user);
    return response;
  },

  async update(ctx) {
    if (!(await ensureOwnership(strapi, ctx as never, 'api::event.event'))) return;
    return super.update(ctx);
  },

  async delete(ctx) {
    if (!(await ensureOwnership(strapi, ctx as never, 'api::event.event'))) return;
    return super.delete(ctx);
  },
}));
