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

/*
 * O link do curso só pode ser http(s). Um "javascript:..." salvo aqui
 * executaria no navegador de quem clicasse no cartão — e quem cadastra é
 * confiável, mas uma conta de coordenação comprometida não é.
 */
function linkInvalido(data: Record<string, unknown>): boolean {
  const url = typeof data.url === 'string' ? data.url.trim() : '';
  if (!url) return false;
  try {
    const { protocol } = new URL(url);
    return protocol !== 'https:' && protocol !== 'http:';
  } catch {
    return true;
  }
}

export default factories.createCoreController(UID, ({ strapi }) => ({
  async create(ctx) {
    if (!(await ensureTrailEditor(strapi, ctx as never))) return;
    if (linkInvalido(ctx.request.body?.data ?? {})) return ctx.badRequest('O link do curso precisa começar com http:// ou https://');
    const response = await super.create(ctx);
    await stampSubmitter(strapi, UID, response?.data?.documentId, ctx.state.user);
    return response;
  },

  async update(ctx) {
    if (!(await ensureTrailEditor(strapi, ctx as never))) return;
    if (linkInvalido(ctx.request.body?.data ?? {})) return ctx.badRequest('O link do curso precisa começar com http:// ou https://');
    return super.update(ctx);
  },

  async delete(ctx) {
    if (!(await ensureTrailEditor(strapi, ctx as never))) return;
    return super.delete(ctx);
  },
}));
