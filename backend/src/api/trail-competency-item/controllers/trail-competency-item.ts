/**
 * trail-competency-item controller
 *
 * Itens de competência: é o que cada pessoa marca como concluído.
 * Integrante autenticado lê; só Host e coordenadores escrevem (ver
 * ensureTrailEditor em src/utils/submission.ts). Não passa por auditoria: quem
 * pode definir a trilha já é quem aprovaria.
 */

import { factories } from '@strapi/strapi';
import { linkInvalido } from '../../../utils/link';
import { ensureTrailEditor, stampSubmitter } from '../../../utils/submission';

const UID = 'api::trail-competency-item.trail-competency-item';

export default factories.createCoreController(UID, ({ strapi }) => ({
  async create(ctx) {
    if (!(await ensureTrailEditor(strapi, ctx as never))) return;
    if (linkInvalido((ctx.request.body?.data ?? {}).url)) return ctx.badRequest('O link do material precisa começar com http:// ou https://');
    const response = await super.create(ctx);
    await stampSubmitter(strapi, UID, response?.data?.documentId, ctx.state.user);
    return response;
  },

  async update(ctx) {
    if (!(await ensureTrailEditor(strapi, ctx as never))) return;
    if (linkInvalido((ctx.request.body?.data ?? {}).url)) return ctx.badRequest('O link do material precisa começar com http:// ou https://');
    return super.update(ctx);
  },

  async delete(ctx) {
    if (!(await ensureTrailEditor(strapi, ctx as never))) return;
    return super.delete(ctx);
  },
}));
