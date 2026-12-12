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
import { linkInvalido } from '../../../utils/link';
import { ensureTrailEditor, stampSubmitter } from '../../../utils/submission';

const UID = 'api::trail-course.trail-course';

export default factories.createCoreController(UID, ({ strapi }) => ({
  async create(ctx) {
    if (!(await ensureTrailEditor(strapi, ctx as never))) return;
    /*
     * Curso sem link é um cartão que anuncia material e não leva a lugar
     * nenhum — era o último botão sem ação do portal. A exigência fica na
     * criação, e não na edição, para não travar quem for corrigir um registro
     * antigo que já nasceu sem link.
     */
    if (!String((ctx.request.body?.data ?? {}).url ?? '').trim()) return ctx.badRequest('O curso precisa do link de onde ele está');
    if (linkInvalido((ctx.request.body?.data ?? {}).url)) return ctx.badRequest('O link do curso precisa começar com http:// ou https://');
    const response = await super.create(ctx);
    await stampSubmitter(strapi, UID, response?.data?.documentId, ctx.state.user);
    return response;
  },

  async update(ctx) {
    if (!(await ensureTrailEditor(strapi, ctx as never))) return;
    if (linkInvalido((ctx.request.body?.data ?? {}).url)) return ctx.badRequest('O link do curso precisa começar com http:// ou https://');
    return super.update(ctx);
  },

  async delete(ctx) {
    if (!(await ensureTrailEditor(strapi, ctx as never))) return;
    return super.delete(ctx);
  },
}));
