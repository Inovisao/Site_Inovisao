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

import { factories } from '@strapi/strapi';
import { applyMemberPrivacy, MEMBER_PROFILE_FIELDS, validateMemberProfile } from '../../../utils/memberValidation';
import {
  applyMemberRevision,
  createMemberRevision,
  diffMemberFields,
  readMemberRevision,
} from '../../../utils/memberRevision';
import {
  applySubmissionRules,
  ensureOwnership,
  ensureSingleProfile,
<<<<<<< Updated upstream
  restrictPublicReads,
=======
  isCoordinator,
  isHost,
  restrictReads,
>>>>>>> Stashed changes
  stampSubmitter,
} from '../../../utils/submission';

type Entry = Record<string, unknown> & { submittedByUsername?: string | null };

/*
 * A revisão pendente é dado pessoal: só o autor e quem audita a leem. O site
 * público e os demais integrantes recebem apenas o cadastro aprovado.
 */
async function revisionVisibility(strapi, user): Promise<'all' | 'own' | 'none'> {
  if (!user) return 'none';
  if ((await isHost(strapi, user)) || (await isCoordinator(strapi, user))) return 'all';
  return 'own';
}

function hideRevision(entry: Entry | null, visibility: 'all' | 'own' | 'none', username?: string | null): Entry | null {
  if (!entry || visibility === 'all') return entry;
  const own = visibility === 'own' && !!username && entry.submittedByUsername === username;
  return own ? entry : { ...entry, pendingChanges: null };
}

export default factories.createCoreController('api::member.member', ({ strapi }) => ({
  async find(ctx) {
<<<<<<< Updated upstream
    restrictPublicReads(ctx as never);
    return super.find(ctx);
  },

  async findOne(ctx) {
    restrictPublicReads(ctx as never);
    return super.findOne(ctx);
=======
    await restrictReads(strapi, ctx as never, 'api::member.member');
    const response = await super.find(ctx);
    if (Array.isArray(response?.data)) {
      const visibility = await revisionVisibility(strapi, ctx.state.user);
      response.data = response.data.map((entry) => hideRevision(entry, visibility, ctx.state.user?.username));
    }
    return response;
  },

  async findOne(ctx) {
    await restrictReads(strapi, ctx as never, 'api::member.member');
    const response = await super.findOne(ctx);
    if (response?.data) {
      response.data = hideRevision(response.data, await revisionVisibility(strapi, ctx.state.user), ctx.state.user?.username);
    }
    return response;
>>>>>>> Stashed changes
  },

  async create(ctx) {
    if (!(await ensureSingleProfile(strapi, ctx as never))) return;
<<<<<<< Updated upstream
    await applySubmissionRules(strapi, ctx as never, 'create');
=======
    if (!(await applyWriteRules(strapi, ctx as never, 'api::member.member', 'create'))) return;
    const data = ctx.request.body?.data ?? {};
    const invalid = validateMemberProfile(data);
    if (invalid.length) return ctx.badRequest('Invalid member profile', { fields: invalid });
    applyMemberPrivacy(data);
>>>>>>> Stashed changes
    const response = await super.create(ctx);
    await stampSubmitter(strapi, 'api::member.member', response?.data?.documentId, ctx.state.user);
    return response;
  },

  async update(ctx) {
<<<<<<< Updated upstream
    if (!(await ensureOwnership(strapi, ctx as never, 'api::member.member'))) return;
    await applySubmissionRules(strapi, ctx as never, 'update');
=======
    if (!(await applyWriteRules(strapi, ctx as never, 'api::member.member', 'update'))) return;
    const data = ctx.request.body?.data ?? {};
    const decision = data.revisionDecision;
    delete data.revisionDecision;
    const touchesProfile = MEMBER_PROFILE_FIELDS.some((field) => Object.prototype.hasOwnProperty.call(data, field));
    // applyWriteRules marca como pendente toda edição de conteúdo feita pelo autor.
    const authorEdit = data.submissionStatus === 'pending';

    const previous =
      decision || touchesProfile || authorEdit
        ? await strapi.documents('api::member.member').findOne({ documentId: ctx.params.id, populate: ['photo'] as never })
        : null;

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
      return super.update(ctx);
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
      const fields = diffMemberFields(previous as Record<string, unknown>, data);
      if (typeof fields.photo === 'number' || typeof fields.photo === 'string') {
        const file = await strapi.query('plugin::upload.file').findOne({ where: { id: fields.photo } });
        fields.photo = file ? { id: file.id, url: file.url } : null;
      }
      // O formulário parte do pedido anterior e só reenvia a foto se ela for trocada.
      const earlier = readMemberRevision(previous.pendingChanges);
      if (earlier?.fields.photo !== undefined && !('photo' in data)) fields.photo = earlier.fields.photo;
      for (const key of Object.keys(data)) delete data[key];
      if (Object.keys(fields).length > 0) data.pendingChanges = createMemberRevision(fields);
    }

>>>>>>> Stashed changes
    return super.update(ctx);
  },

  async delete(ctx) {
    if (!(await ensureOwnership(strapi, ctx as never, 'api::member.member'))) return;
    return super.delete(ctx);
  },
}));
