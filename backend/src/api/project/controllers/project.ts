/**
 * project controller
 *
 * Aplica o fluxo de submissão e auditoria: cadastro nasce pendente, campos de
 * auditoria são exclusivos do Host, cada pessoa só edita o que submeteu e o
 * site público só enxerga o aprovado (ver src/utils/submission.ts).
 */

import { factories } from '@strapi/strapi';
import {
  applySubmissionRules,
  ensureOwnership,
  restrictPublicReads,
  stampSubmitter,
} from '../../../utils/submission';

export default factories.createCoreController('api::project.project', ({ strapi }) => ({
  async find(ctx) {
    restrictPublicReads(ctx as never);
    return super.find(ctx);
  },

  async findOne(ctx) {
    restrictPublicReads(ctx as never);
    return super.findOne(ctx);
  },

  async create(ctx) {
    await applySubmissionRules(strapi, ctx as never, 'create');
    const response = await super.create(ctx);
    await stampSubmitter(strapi, 'api::project.project', response?.data?.documentId, ctx.state.user);
    return response;
  },

  async update(ctx) {
    if (!(await ensureOwnership(strapi, ctx as never, 'api::project.project'))) return;
    await applySubmissionRules(strapi, ctx as never, 'update');
    return super.update(ctx);
  },

  async delete(ctx) {
    if (!(await ensureOwnership(strapi, ctx as never, 'api::project.project'))) return;
    return super.delete(ctx);
  },
}));
