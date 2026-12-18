/**
 * member controller
 *
 * Aplica o fluxo de submissão e auditoria: cadastro nasce pendente, campos de
 * auditoria são exclusivos do Host, cada pessoa só edita o que submeteu e o
 * site público só enxerga o aprovado (ver src/utils/submission.ts).
 *
 * Cadastro já publicado: a edição do próprio autor não altera o que está no
 * ar — vira uma revisão pendente (pendingChanges) que quem audita aprova ou
 * recusa (ver src/utils/memberRevision.ts).
 */

import { factories, type Core } from '@strapi/strapi';
import { applyMemberPrivacy, attachTrailSummary, estudoValido, MEMBER_PROFILE_FIELDS, validateMemberProfile } from '../../../utils/memberValidation';
import {
  applyMemberRevision,
  readMemberRevision,
} from '../../../utils/memberRevision';
import { notifyMemberDecision } from '../../../utils/memberNotifications';
import { removeMedia } from '../../../utils/registrationRefusal';
import { hideRevision, revisionVisibility, stashAuthorRevision } from '../../../utils/revision';
import {
  applyWriteRules,
  devolverACandidato,
  promoteApprovedMember,
  ensureOwnership,
  ensureSingleProfile,
  isHost,
  restrictReads,
  stampSubmitter,
} from '../../../utils/submission';

type Entry = Record<string, unknown> & { submittedByUsername?: string | null };

/** A foto substituída não serve a mais ninguém. */
async function descartarFotoTrocada(
  strapi: Core.Strapi,
  previous: { photo?: { id?: number } | null } | null,
  data: Record<string, unknown>,
) {
  const antiga = previous?.photo;
  if (!antiga?.id || !('photo' in data) || String(data.photo) === String(antiga.id)) return;
  await removeMedia(strapi, antiga);
}

export default factories.createCoreController('api::member.member', ({ strapi }) => ({
  async find(ctx) {
    await restrictReads(strapi, ctx as never, 'api::member.member');
    const response = await super.find(ctx);
    if (Array.isArray(response?.data)) {
      const visibility = await revisionVisibility(strapi, ctx.state.user);
      response.data = response.data.map((entry) => hideRevision(entry, visibility, ctx.state.user?.username));
      await attachTrailSummary(strapi as never, response.data, visibility, ctx.state.user?.username);
    }
    return response;
  },

  async findOne(ctx) {
    await restrictReads(strapi, ctx as never, 'api::member.member');
    const response = await super.findOne(ctx);
    if (response?.data) {
      const visibility = await revisionVisibility(strapi, ctx.state.user);
      response.data = hideRevision(response.data, visibility, ctx.state.user?.username);
      await attachTrailSummary(strapi as never, [response.data], visibility, ctx.state.user?.username);
    }
    return response;
  },

  async create(ctx) {
    if (!(await ensureSingleProfile(strapi, ctx as never))) return;
    if (!(await applyWriteRules(strapi, ctx as never, 'api::member.member', 'create'))) return;
    const data = ctx.request.body?.data ?? {};
    const invalid = validateMemberProfile(data);
    if (invalid.length) return ctx.badRequest('Invalid member profile', { fields: invalid });
    if ('trailStudy' in data && !estudoValido(data.trailStudy)) return ctx.badRequest('Invalid trail study', { fields: ['trailStudy'] });
    applyMemberPrivacy(data);
    const response = await super.create(ctx);
    /*
     * O Host cadastra outras pessoas: assinar como dono faria o cadastro delas
     * virar "o perfil" dele. Quem é dono se define em Contas, no convite ou
     * ligando a conta ao cadastro.
     */
    if (!(await isHost(strapi, ctx.state.user))) {
      await stampSubmitter(strapi, 'api::member.member', response?.data?.documentId, ctx.state.user);
    }
    return response;
  },

  async update(ctx) {
    if (!(await applyWriteRules(strapi, ctx as never, 'api::member.member', 'update'))) return;
    const data = ctx.request.body?.data ?? {};
    if ('trailStudy' in data && !estudoValido(data.trailStudy)) return ctx.badRequest('Invalid trail study', { fields: ['trailStudy'] });
    const decision = data.revisionDecision;
    delete data.revisionDecision;
    const touchesProfile = MEMBER_PROFILE_FIELDS.some((field) => Object.prototype.hasOwnProperty.call(data, field));
    // Sinal de applyWriteRules. Olhar só para "pendente" confundia a edição do
    // autor com quem audita devolvendo um registro publicado para a fila.
    const authorEdit = Boolean(ctx.state.edicaoDoAutor);

    const previous =
      decision || touchesProfile || authorEdit
        ? await strapi.documents('api::member.member').findOne({ documentId: ctx.params.id, populate: ['photo', 'advisor'] as never })
        : null;
    // Situação antes da decisão: aprovação e pedido de ajustes avisam a pessoa por e-mail.
    const statusBefore =
      data.submissionStatus === 'approved' || data.submissionStatus === 'rejected'
        ? (previous ?? (await strapi.documents('api::member.member').findOne({ documentId: ctx.params.id })))?.submissionStatus
        : undefined;

    // Veredito de quem audita sobre uma revisão pendente.
    if (decision) {
      const revision = previous ? readMemberRevision(previous.pendingChanges) : null;
      if (!revision) return ctx.badRequest('No pending revision');
      const reviewedAt = new Date().toISOString();
      const reviewedByUsername = ctx.state.user?.username ?? null;
      if (decision === 'approved') {
        Object.assign(data, applyMemberRevision(revision), { pendingChanges: null, reviewedAt, reviewedByUsername });
      } else if (decision === 'rejected') {
        // O parecer fica dentro da revisão; o cadastro publicado não muda.
        data.pendingChanges = {
          ...revision,
          status: 'rejected',
          reviewNote: data.reviewNote ?? revision.reviewNote ?? null,
          reviewedAt,
          reviewedByUsername,
        };
        delete data.reviewNote;
      } else {
        return ctx.badRequest('Unknown revision decision');
      }
      const decided = await super.update(ctx);
      await descartarFotoTrocada(strapi, previous as never, data);
      return decided;
    }

    if (touchesProfile && previous) {
      const merged = { ...previous, ...data };
      const invalid = validateMemberProfile(merged);
      if (invalid.length) return ctx.badRequest('Invalid member profile', { fields: invalid });
      // As preferências também valem em atualizações parciais pela API.
      if (merged.birthDateHidden) data.birthDate = null;
      if (merged.bioOptOut) {
        data.bio = null;
        data.bioEn = null;
      }
    }

    /*
     * Autor editando um cadastro publicado: em vez de tirar a pessoa do ar,
     * guarda só o que mudou para a auditoria comparar antes e depois. Sem
     * diferença, não há o que revisar e nada é gravado.
     */
    if (authorEdit && previous?.submissionStatus === 'approved') {
      await stashAuthorRevision(strapi, ctx as never, previous as never, ['photo']);
    }

    /*
     * Só a aprovação promove. Qualquer gravação promovia, e quem o Host tinha
     * tirado do portal voltava sozinho ao salvar o perfil. Regravar um cadastro
     * que já estava aprovado também não devolve o acesso.
     */
    const aprovouAgora = data.submissionStatus === 'approved' && statusBefore !== 'approved';
    if (data.submissionStatus === 'approved' && !aprovouAgora) delete data.accessGranted;

    const response = await super.update(ctx);
    if (aprovouAgora) await promoteApprovedMember(strapi, ctx.params.id);
    await descartarFotoTrocada(strapi, previous as never, data);
    await notifyMemberDecision(strapi, ctx.params.id, statusBefore, data.submissionStatus);
    return response;
  },

  async delete(ctx) {
    if (!(await ensureOwnership(strapi, ctx as never, 'api::member.member'))) return;
    const cadastro = (await strapi
      .documents('api::member.member')
      .findOne({ documentId: ctx.params.id, populate: ['photo', 'submittedBy'] as never })) as {
      photo?: { id?: number } | null;
      submittedBy?: { id?: number } | null;
    } | null;

    const response = await super.delete(ctx);

    // A foto não serve a mais ninguém, e a conta volta a ser de quem ainda não
    // tem cadastro: pode preencher outro, mas não usa o portal até ser aprovada.
    await removeMedia(strapi, cadastro?.photo);
    await devolverACandidato(strapi, cadastro?.submittedBy?.id);
    return response;
  },
}));
