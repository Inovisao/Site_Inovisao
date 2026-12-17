import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useMemo, useState } from 'react';
import type { Locale } from '../../i18n/config';
import { memberFormTranslations } from '../../i18n/memberForm';
import type { DashboardTranslations } from '../../i18n/translations';
import { comRevisao } from '../../lib/revisao';
import { mapMember, type StrapiMemberEntity } from '../../lib/strapi';
import { DashboardGlyph } from './dashboardIcons';
import type { FieldDef } from './DashboardManage';
import MemberProfileForm from './MemberProfileForm';
import MemberProfileView from './MemberProfileView';
import { CARD, FOCUS_RING, SectionHeader } from './dashboardUi';

/**
 * Aba Perfil do integrante completo: o cadastro aprovado exatamente como o
 * site público mostra, com o lápis que abre a edição. A edição não muda o que
 * está no ar — vira uma revisão pendente que o coordenador aprova ou recusa
 * (ver backend/src/utils/memberRevision.ts).
 */

const RELATIVE_UNITS: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ['year', 31536000],
  ['month', 2592000],
  ['week', 604800],
  ['day', 86400],
  ['hour', 3600],
  ['minute', 60],
];

function formatRelativeTime(iso: string, locale: Locale): string {
  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const seconds = (new Date(iso).getTime() - Date.now()) / 1000;
  for (const [unit, unitSeconds] of RELATIVE_UNITS) {
    if (Math.abs(seconds) >= unitSeconds) return formatter.format(Math.round(seconds / unitSeconds), unit);
  }
  return formatter.format(Math.round(seconds), 'second');
}

// Nome de cada campo alterado, como aparece no formulário (En cai no mesmo rótulo).
export function changedFieldLabels(fields: string[], locale: Locale): string[] {
  const t = memberFormTranslations[locale] as unknown as Record<string, string>;
  const labels = fields.map((field) => {
    const base = field.replace(/En$/, '').replace(/Hidden$|OptOut$/, '');
    return t[base] ?? field;
  });
  return [...new Set(labels)];
}

interface MemberProfileTabProps {
  content: DashboardTranslations;
  locale: Locale;
  portraitLabel: string;
  member: StrapiMemberEntity | null;
  fields: FieldDef[];
  jwt: string;
  canEdit: boolean;
  // Quem ainda não tem cadastro e já usa o portal (coordenador convidado) preenche aqui.
  canCreate?: boolean;
  // O Host publica direto; para os demais a edição passa pela auditoria.
  directEdit?: boolean;
  onChanged: () => void;
}

export default function MemberProfileTab({ content, locale, portraitLabel, member, fields, jwt, canEdit, canCreate = false, directEdit = false, onChanged }: MemberProfileTabProps) {
  const t = content.memberProfile;
  const shouldReduceMotion = useReducedMotion();
  const [editing, setEditing] = useState(false);
  const revision = member?.pendingChanges ?? null;
  const mapped = useMemo(() => (member ? mapMember(member, locale) : null), [locale, member]);
  // A edição parte do último pedido, para a pessoa continuar de onde parou.
  const editingEntity = useMemo(
    () => (member ? (comRevisao(member) as unknown as Record<string, unknown>) : undefined),
    [member],
  );
  const changed = revision ? changedFieldLabels(Object.keys(revision.fields), locale) : [];

  return (
    <section id="dashboard-profile" className={`${CARD} scroll-mt-28`} aria-labelledby="dashboard-profile-heading">
      <div className="border-b border-[#202863]/8 px-6 py-4">
        <SectionHeader
          compact
          id="dashboard-profile-heading"
          title={editing ? t.editHeading : t.heading}
          description={editing ? undefined : t.paragraph}
          icon={<DashboardGlyph icon="members" />}
        />
      </div>

      <div className="px-6 pb-6 pt-5">
        {!mapped || !member ? (
          canCreate ? (
            <>
              <p role="status" className="rounded-xl border border-[#FEB13F]/60 bg-[#fff7e8] px-4 py-3 text-sm text-[#40527a]">
                {t.createNotice}
              </p>
              <MemberProfileForm
                locale={locale}
                fields={fields}
                jwt={jwt}
                labels={content.manage}
                savingLabel={content.states.saving}
                submitLabel={content.profile.submitLabel}
                onSaved={onChanged}
              />
            </>
          ) : (
            <p className="py-8 text-center text-sm text-slate-500">{t.emptyState}</p>
          )
        ) : (
          <>
            <AnimatePresence initial={false}>
              {revision && !editing && (
                <motion.div
                  key={`revision-${revision.status}-${revision.submittedAt}`}
                  initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: shouldReduceMotion ? 0.1 : 0.24 }}
                  role="status"
                  className={`mb-5 rounded-xl border px-4 py-3 ${
                    revision.status === 'pending' ? 'border-[#FEB13F]/60 bg-[#fff7e8]' : 'border-[#a63b32]/25 bg-[#fdeeed]'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <p className={`text-sm font-bold ${revision.status === 'pending' ? 'text-[#8a5a12]' : 'text-[#a63b32]'}`}>
                      {revision.status === 'pending' ? t.revisionPending.heading : t.revisionRejected.heading}
                    </p>
                    {revision.submittedAt && (
                      <span className="text-xs text-[#8894b4]">{t.sentAtLabel.replace('{time}', formatRelativeTime(revision.submittedAt, locale))}</span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-[#40527a]">
                    {revision.status === 'pending' ? t.revisionPending.paragraph : t.revisionRejected.paragraph}
                  </p>
                  {changed.length > 0 && (
                    <p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-[#5a6a92]">
                      <span className="font-bold uppercase tracking-wide text-[#8894b4]">{t.changedFieldsLabel}:</span>
                      {changed.map((label) => (
                        <span key={label} className="rounded-full border border-[#FEB13F] bg-white px-2 py-0.5 font-semibold text-[#8a5a12]">
                          {label}
                        </span>
                      ))}
                    </p>
                  )}
                  {revision.status === 'rejected' && revision.reviewNote && (
                    <p className="mt-2 text-sm text-[#40527a]">
                      <span className="font-bold uppercase tracking-wide text-[#8894b4]">{content.profile.reviewNoteLabel}: </span>
                      {revision.reviewNote}
                    </p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence mode="wait" initial={false}>
              {editing ? (
                <motion.div
                  key="edit"
                  initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: shouldReduceMotion ? 0.1 : 0.22 }}
                >
                  <MemberProfileForm
                    locale={locale}
                    entity={editingEntity}
                    fields={fields}
                    jwt={jwt}
                    labels={content.manage}
                    savingLabel={content.states.saving}
                    submitLabel={directEdit ? content.manage.saveLabel : t.submitEditLabel}
                    onSaved={() => {
                      setEditing(false);
                      onChanged();
                    }}
                    onCancel={() => setEditing(false)}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="view"
                  initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: shouldReduceMotion ? 0.1 : 0.22 }}
                >
                  <MemberProfileView
                    member={mapped}
                    locale={locale}
                    portraitLabel={portraitLabel}
                    shouldReduceMotion={shouldReduceMotion}
                    action={
                      canEdit ? (
                        <button
                          type="button"
                          onClick={() => setEditing(true)}
                          aria-label={t.editLabel}
                          title={t.editLabel}
                          className={`grid h-9 w-9 place-items-center rounded-full border border-[#202863]/10 bg-white text-[#5a6a92] shadow-[0_4px_12px_rgba(32,40,99,0.08)] transition hover:border-[#2f6be6]/40 hover:bg-[#f8faff] hover:text-[#2f6be6] ${FOCUS_RING}`}
                        >
                          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3Z" />
                            <path strokeLinecap="round" d="m13.5 6.5 3 3" />
                          </svg>
                        </button>
                      ) : undefined
                    }
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
      </div>
    </section>
  );
}
