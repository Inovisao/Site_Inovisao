/**
 * trail-exercise controller
 *
 * Exercícios de programação da trilha (Python e C++), ligados à competência
 * que eles exercitam. Integrante autenticado lê; só Host e coordenadores
 * escrevem (ver ensureTrailEditor em src/utils/submission.ts). Não passa por
 * auditoria: quem pode definir a trilha já é quem aprovaria.
 *
 * Nada aqui mexe em expectedOutput, starterCode ou stdin. São comparados e
 * executados caractere por caractere: aparar espaço ou normalizar fim de linha
 * no servidor faria o portal conferir o acerto contra um texto diferente do que
 * a coordenação digitou. Quem decide como tratar espaço no fim é o frontend.
 */

import { factories } from '@strapi/strapi';
import { ensureTrailEditor, stampSubmitter } from '../../../utils/submission';

const UID = 'api::trail-exercise.trail-exercise';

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
