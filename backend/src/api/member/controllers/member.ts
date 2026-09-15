/**
 * member controller
 *
 * Aplica o fluxo de submissão e auditoria: cadastro nasce pendente, campos de
 * auditoria são exclusivos do Host, cada pessoa só edita o que submeteu e o
 * site público só enxerga o aprovado (ver src/utils/submission.ts).
 */

import { factories } from '@strapi/strapi';
import {
  applyWriteRules,
  ensureOwnership,
  ensureSingleProfile,
  restrictReads,
  stampSubmitter,
} from '../../../utils/submission';

export default factories.createCoreController('api::member.member', ({ strapi }) => ({
  async find(ctx) {
    await restrictReads(strapi, ctx as never, 'api::member.member');
    return super.find(ctx);
  },

  async findOne(ctx) {
    await restrictReads(strapi, ctx as never, 'api::member.member');
    return super.findOne(ctx);
  },

  async create(ctx) {
    if (!(await ensureSingleProfile(strapi, ctx as never))) return;
    if (!(await applyWriteRules(strapi, ctx as never, 'api::member.member', 'create'))) return;
    const response = await super.create(ctx);
    await stampSubmitter(strapi, 'api::member.member', response?.data?.documentId, ctx.state.user);
    return response;
  },

  async update(ctx) {
    if (!(await applyWriteRules(strapi, ctx as never, 'api::member.member', 'update'))) return;
    return super.update(ctx);
  },

  async delete(ctx) {
    if (!(await ensureOwnership(strapi, ctx as never, 'api::member.member'))) return;
    return super.delete(ctx);
  },
}));
