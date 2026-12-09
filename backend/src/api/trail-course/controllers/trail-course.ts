/**
 * trail-course controller
 *
 * Cursos da trilha de conhecimento. Mesma regra das etapas: qualquer
 * integrante autenticado lê, só Host e coordenadores escrevem (ver
 * ensureTrailEditor em src/utils/submission.ts).
 *
 * Diferente de projetos e publicações, curso não passa por auditoria: quem
 * pode cadastrar já é quem aprovaria, e a lista é interna ao portal — não
 * aparece no site público.
 */

import { factories } from '@strapi/strapi';
import { ensureTrailEditor, stampSubmitter } from '../../../utils/submission';

const UID = 'api::trail-course.trail-course';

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
