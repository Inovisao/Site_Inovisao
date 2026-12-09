/**
 * trail-competency controller
 *
 * Competências da trilha, cada uma ligada a um módulo.
 * Integrante autenticado lê; só Host e coordenadores escrevem (ver
 * ensureTrailEditor em src/utils/submission.ts). Não passa por auditoria: quem
 * pode definir a trilha já é quem aprovaria.
 */

import { factories } from '@strapi/strapi';
import { ensureTrailEditor, stampSubmitter } from '../../../utils/submission';

const UID = 'api::trail-competency.trail-competency';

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
