import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  birthDateISO,
  createMemberDraft,
  maskDate,
  memberPayload,
  normalizeLink,
  normalizeResearchArea,
  validateMemberDraft,
} from '../../frontend/src/lib/memberProfile';
import { getLinkType } from '../../frontend/src/lib/memberLinks';
import { mapMember } from '../../frontend/src/lib/strapi';
import { calculateAge, isBirthdayToday } from '../../frontend/src/components/people/peopleDetailsData';
import { applyMemberPrivacy, validateMemberProfile } from '../src/utils/memberValidation';
import { applyWriteRules } from '../src/utils/submission';
import { applyMemberRevision, createMemberRevision, diffMemberFields, readMemberRevision } from '../src/utils/memberRevision';

const current = () =>
  createMemberDraft({
    name: 'Perfil de teste',
    sex: 'female',
    status: 'current',
    category: 'researchers',
    researcherStage: 'postdoc',
    researchArea: 'Visão 3D e IA',
  });

test('required fields and researcher stages follow active/former status', () => {
  assert.deepEqual(Object.keys(validateMemberDraft(createMemberDraft(), [])), ['name', 'sex', 'status']);
  const draft = current();
  assert.deepEqual(validateMemberDraft(draft, ['']), {});
  assert.equal(validateMemberDraft({ ...draft, researcherStage: '' }, []).researcherStage, 'invalid');
  assert.equal(
    validateMemberDraft({ ...draft, category: 'collaborators', researcherStage: '' }, []).researcherStage,
    undefined,
  );
  const former = { ...draft, status: 'former', category: '', researchArea: '', researcherStage: '' };
  assert.deepEqual(Object.keys(validateMemberDraft(former, [])), ['startDate', 'endDate']);
  assert.deepEqual(validateMemberDraft({ ...former, startDate: '2024-01', endDate: '2025-12' }, []), {});
  assert.equal(
    validateMemberDraft({ ...former, startDate: '2025-12', endDate: '2024-01' }, []).endDate,
    'invalidPeriod',
  );
});

test('date mask, real calendar dates, future dates and opt-outs', () => {
  assert.equal(maskDate('29022024'), '29/02/2024');
  assert.equal(birthDateISO('29/02/2024'), '2024-02-29');
  assert.equal(birthDateISO('29/02/2025'), null);
  assert.equal(birthDateISO('31/04/2000'), null);
  assert.equal(birthDateISO('01/01/20'), null);
  const draft = { ...current(), birthDate: '18/09/2026' };
  assert.equal(validateMemberDraft(draft, [], '2026-09-17').birthDate, 'invalidDate');
  assert.equal(validateMemberDraft(draft, [], '2026-09-18').birthDate, undefined);
  assert.deepEqual(validateMemberDraft({ ...draft, birthDateHidden: true }, [], '2026-09-17'), {});
  const data = memberPayload(
    { ...draft, birthDateHidden: true, bioOptOut: true, bio: 'Privado', bioEn: 'Private' },
    [],
  );
  assert.equal(data.birthDate, null);
  assert.equal(data.bio, null);
  assert.equal(data.bioEn, null);
});

test('research areas preserve acronyms, numbers and small words', () => {
  assert.equal(normalizeResearchArea('  visão 3D e aprendizado DE máquina  '), 'Visão 3D e Aprendizado de Máquina');
  assert.equal(normalizeResearchArea('IA e redes neurais'), 'IA e Redes Neurais');
  assert.equal(normalizeResearchArea('computer vision and AI'), 'Computer Vision and AI');
  assert.equal(validateMemberDraft({ ...current(), researchArea: 'x'.repeat(71) }, []).researchArea, 'invalid');
  assert.equal(validateMemberDraft({ ...current(), bio: 'x'.repeat(701) }, []).bio, 'invalid');
  assert.equal(validateMemberDraft({ ...current(), bio: 'x'.repeat(701), bioOptOut: true }, []).bio, undefined);
});

test('links detect trusted domains, allow six, reject invalid or unsafe addresses', () => {
  assert.equal(normalizeLink('github.com/example'), 'https://github.com/example');
  assert.equal(normalizeLink('javascript:alert(1)'), null);
  assert.equal(normalizeLink('https://user:password@example.com'), null);
  assert.equal(normalizeLink('not a link'), null);
  assert.equal(getLinkType({ href: 'https://orcid.org/0000', kind: 'other' }), 'orcid');
  assert.equal(getLinkType({ href: 'https://github.com.evil.test', kind: 'other' }), 'other');
  assert.deepEqual(validateMemberDraft(current(), Array(6).fill('https://example.com')), {});
  assert.equal(validateMemberDraft(current(), Array(7).fill('https://example.com')).links, 'invalid');
  assert.equal(validateMemberDraft(current(), ['broken'])['link-0'], 'invalidLink');
});

test('public cards receive gendered postdoc prefix, age and birthday, without projects in the payload', () => {
  const draft = { ...current(), birthDate: '17/09/2000' };
  const data = memberPayload(draft, []);
  assert.equal(data.role, 'Pesquisadora de Pós-Doutorado');
  assert.equal(data.roleEn, 'Postdoctoral Researcher');
  assert.equal('projects' in data, false);
  assert.equal('ownedProjects' in data, false);
  assert.equal('advisor' in data, false);
  assert.equal(validateMemberDraft(draft, [], '2026-09-17', false).photo, 'invalid');
  const entity = { ...data, documentId: 'test', name: String(data.name) };
  assert.equal(mapMember(entity, 'pt-BR').name, 'Dra. Perfil de teste');
  assert.equal(mapMember({ ...entity, sex: 'undisclosed' }, 'en').name, 'Dr. Perfil de teste');
  assert.equal(calculateAge('2000-09-17', new Date(2026, 8, 17)), 26);
  assert.equal(isBirthdayToday('2000-09-17', new Date(2026, 8, 17)), true);
  assert.equal(mapMember({ ...entity, birthDateHidden: true, bioOptOut: true, bio: 'Private' }, 'en').birthDate, null);
  assert.equal(mapMember({ ...entity, bioOptOut: true, bio: 'Private' }, 'en').bio, '');
});

test('server validates both statuses and clears opted-out data', () => {
  const data = memberPayload(current(), []);
  assert.deepEqual(validateMemberProfile(data, '2026-09-17'), []);
  assert.ok(validateMemberProfile({ ...data, sex: null }).includes('sex'));
  assert.ok(validateMemberProfile({ ...data, birthDate: '2099-01-01' }, '2026-09-17').includes('birthDate'));
  assert.deepEqual(
    validateMemberProfile({
      ...data,
      status: 'former',
      category: null,
      startDate: '2024-01-01',
      endDate: '2025-12-01',
    }),
    [],
  );
  assert.ok(validateMemberProfile({ ...data, links: [{ href: 'javascript:alert(1)' }] }).includes('links'));
  const privateData = {
    birthDateHidden: true,
    birthDate: '2000-01-01',
    bioOptOut: true,
    bio: 'private',
    bioEn: 'private',
  };
  applyMemberPrivacy(privateData);
  assert.equal(privateData.birthDate, null);
  assert.equal(privateData.bio, null);
  assert.equal(privateData.bioEn, null);
});

test('profile content never grants permissions; owner edits return to pending', async () => {
  const data: Record<string, unknown> = { name: 'Changed', submissionStatus: 'approved', accessGranted: true };
  const ctx = {
    state: { user: { id: 1, role: { type: 'authenticated' } } },
    params: { id: 'own' },
    request: { body: { data } },
    query: {},
    forbidden: () => assert.fail('Owner should be allowed'),
  };
  const strapi = { documents: () => ({ findOne: async () => ({ submittedBy: { id: 1 } }) }) };
  assert.equal(await applyWriteRules(strapi as never, ctx, 'api::member.member', 'update'), true);
  assert.equal(data.submissionStatus, 'pending');
  assert.equal(data.accessGranted, undefined);
});

test('coordinator can review own team but cannot overwrite profile content', async () => {
  const data: Record<string, unknown> = { name: 'Must be stripped', sex: 'female', submissionStatus: 'approved' };
  const ctx = {
    state: { user: { id: 2, username: 'reviewer', role: { type: 'coordinator' } } },
    params: { id: 'advisee' },
    request: { body: { data } },
    query: {},
    forbidden: () => assert.fail('Team review should be allowed'),
  };
  const strapi = {
    documents: () => ({
      findMany: async () => [{ documentId: 'coordinator-profile' }],
      findOne: async () => ({ submittedBy: { id: 1 }, advisor: { documentId: 'coordinator-profile' } }),
    }),
  };
  assert.equal(await applyWriteRules(strapi as never, ctx, 'api::member.member', 'update'), true);
  assert.equal(data.name, undefined);
  assert.equal(data.sex, undefined);
  assert.equal(data.submissionStatus, 'approved');
});

test('approved profile edits become a revision with only the changed fields', () => {
  const previous = { name: 'Ana', bio: 'Antiga', links: [{ href: 'https://a.test' }], photo: { id: 1, url: '/a.png' }, researchAreaEn: null };
  const fields = diffMemberFields(previous, {
    name: 'Ana',
    bio: 'Nova',
    links: [{ href: 'https://a.test' }],
    photo: 1,
    researchAreaEn: '',
    submissionStatus: 'pending',
    trailProgress: ['x'],
  });
  assert.deepEqual(fields, { bio: 'Nova' });
  const revision = createMemberRevision({ bio: 'Nova', photo: { id: 2, url: '/b.png' } }, new Date('2026-09-17T12:00:00Z'));
  assert.equal(revision.status, 'pending');
  assert.equal(revision.submittedAt, '2026-09-17T12:00:00.000Z');
  assert.deepEqual(applyMemberRevision(revision), { bio: 'Nova', photo: 2 });
  assert.equal(readMemberRevision(null), null);
  assert.equal(readMemberRevision({ status: 'rejected', fields: {} })?.status, 'rejected');
});
