import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useMemo, useState } from 'react';
import type { DashboardTranslations } from '../../i18n/translations';
import type { Locale } from '../../i18n/config';
import type { Member, SubmissionStatus } from '../../types/content';
import type { Collection } from '../../lib/adminApi';
import { mensagemDeErro, refuseRegistration, updateEntry } from '../../lib/adminApi';
import { StrapiError } from '../../lib/strapi';
import { EntityGlyph } from './dashboardIcons';
import { changedFieldLabels } from './MemberProfileTab';
import MemberProfileView, { profileHighlights } from './MemberProfileView';
import { Avatar, BreathingDot, CARD, CountPill, FOCUS_RING, INPUT_CLASSES, ROW, Reveal, SectionHeader, SURFACE } from './dashboardUi';

const RELATIVE_UNITS: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ['year', 31536000],
  ['month', 2592000],
  ['week', 604800],
  ['day', 86400],
  ['hour', 3600],
  ['minute', 60],
];

function formatRelativeTime(iso: string, locale: string): string {
  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const seconds = (new Date(iso).getTime() - Date.now()) / 1000;
  for (const [unit, unitSeconds] of RELATIVE_UNITS) {
    if (Math.abs(seconds) >= unitSeconds) return formatter.format(Math.round(seconds / unitSeconds), unit);
  }
  return formatter.format(Math.round(seconds), 'second');
}

/**
 * Auditoria das submissões (só para o papel Host): a fila de pessoas e projetos
 * cadastrados, com a decisão de mandar ou não para o site público. A regra é
 * garantida no backend — quem submete não consegue aprovar a si mesmo.
 */

// Um bloco do dossiê (perfil, trilha, publicações...), com o que o auditor lê antes de decidir.
export interface DossierSection {
  heading: string;
  entries: Array<{ label: string; meta?: string; href?: string }>;
}

export interface ReviewItem {
  documentId: string;
  collection: Extract<Collection, 'members' | 'projects' | 'publications'>;
  kind: 'member' | 'project' | 'publication';
  title: string;
  submittedBy?: string;
  status: SubmissionStatus;
  reviewNote: string;
  reviewedBy?: string;
  reviewedAt?: string;
  // Foto da pessoa (itens de integrante), para o auditor reconhecer quem é.
  image?: string;
  // Cadastro de pessoa feito pelo Host pode não ter conta: aí não há o que excluir ao recusar.
  hasAccount?: boolean;
  dossier: DossierSection[];
  /*
   * Edição de um registro já publicado. No cadastro de pessoa, o antes e o
   * depois são dois perfis lado a lado; em projeto e publicação, a lista dos
   * campos que mudaram com o valor anterior e o proposto.
   */
  revision?: {
    before?: Member;
    after?: Member;
    fieldChanges?: Array<{ label: string; before: string; after: string }>;
    changedFields: string[];
    submittedAt: string;
  };
}

interface DashboardReviewProps {
  content: DashboardTranslations;
  items: ReviewItem[];
  jwt: string;
  locale: Locale;
  // Rótulo do retrato, para os cards da comparação antes/depois.
  portraitLabel?: string;
  // Aviso de alçada, exibido a quem audita só a própria equipe.
  scopeHint?: string;
  onChanged: () => void | Promise<void>;
}



const STATUS_TONES: Record<SubmissionStatus, string> = {
  pending: 'bg-[#fdf3e2] text-[#8a5a12]',
  approved: 'bg-[#e6f4ec] text-[#1c7a4b]',
  rejected: 'bg-[#fdeeed] text-[#a63b32]',
};

export function StatusBadge({ status, label }: { status: SubmissionStatus; label: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.68rem] font-bold uppercase tracking-wide ${STATUS_TONES[status]}`}>
      {status === 'pending' && <BreathingDot />}
      {label}
    </span>
  );
}

/**
 * Antes/depois de uma edição de perfil: dois perfis lado a lado, como o site
 * mostra, com contorno laranja em cada parte que mudou — o auditor não precisa
 * caçar a diferença.
 */
/** Antes/depois de projeto ou publicação: o que mudou, campo a campo. */
function FieldComparison({
  changes,
  labels,
}: {
  changes: NonNullable<NonNullable<ReviewItem['revision']>['fieldChanges']>;
  labels: DashboardTranslations['review']['revision'];
}) {
  return (
    <div className="mt-4 w-full min-w-0 overflow-x-auto">
      <table className="w-full min-w-[32rem] border-collapse text-left text-sm">
        <thead>
          <tr className="text-[0.68rem] font-bold uppercase tracking-wide text-[#8894b4]">
            <th scope="col" className="w-1/5 py-2 pr-3 font-bold">{labels.changedLabel}</th>
            <th scope="col" className="w-2/5 py-2 pr-3 font-bold">{labels.beforeLabel}</th>
            <th scope="col" className="w-2/5 py-2 font-bold">{labels.afterLabel}</th>
          </tr>
        </thead>
        <tbody>
          {changes.map((change) => (
            <tr key={change.label} className="border-t border-[#202863]/8 align-top">
              <th scope="row" className="py-2.5 pr-3 text-xs font-bold text-[#101d70]">{change.label}</th>
              <td className="py-2.5 pr-3 text-[#5a6a92]">{change.before || '—'}</td>
              <td className="py-2.5">
                <span className="rounded-lg bg-[#fff7e8] px-2 py-1 font-medium text-[#8a5a12] ring-1 ring-[#FEB13F]/50">
                  {change.after || '—'}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RevisionComparison({
  revision,
  labels,
  locale,
  portraitLabel,
  shouldReduceMotion,
}: {
  revision: NonNullable<ReviewItem['revision']>;
  labels: DashboardTranslations['review']['revision'];
  locale: Locale;
  portraitLabel: string;
  shouldReduceMotion: boolean | null;
}) {
  const highlights = profileHighlights(revision.changedFields);
  const changed = changedFieldLabels(revision.changedFields, locale);
  // Comparação de perfil: só existe quando a revisão é de um cadastro de pessoa.
  const { before, after } = revision;
  if (!before || !after) return null;
  return (
    <div className="mt-4 w-full min-w-0">
      <p className="flex flex-wrap items-center gap-1.5 text-xs text-[#5a6a92]">
        <span className="font-bold uppercase tracking-wide text-[#8894b4]">{labels.changedLabel}:</span>
        {changed.map((label) => (
          <span key={label} className="rounded-full border border-[#FEB13F] bg-[#fff7e8] px-2 py-0.5 font-semibold text-[#8a5a12]">
            {label}
          </span>
        ))}
      </p>
      <div className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {(['before', 'after'] as const).map((side) => (
          <div key={side} className={`rounded-2xl p-4 ${side === 'after' ? 'bg-[#fff7e8] ring-1 ring-[#FEB13F]/50' : 'bg-[#f4f6fb]'}`}>
            <p className={`mb-3 text-[0.68rem] font-bold uppercase tracking-wide ${side === 'after' ? 'text-[#8a5a12]' : 'text-[#8894b4]'}`}>
              {side === 'before' ? labels.beforeLabel : labels.afterLabel}
            </p>
            <MemberProfileView
              member={side === 'before' ? before : after}
              locale={locale}
              portraitLabel={portraitLabel}
              shouldReduceMotion={shouldReduceMotion}
              highlights={side === 'after' ? highlights : undefined}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DashboardReview({ content, items, jwt, locale, portraitLabel = '{name}', scopeHint, onChanged }: DashboardReviewProps) {
  const { review } = content;
  const [selectedStatus, setSelectedStatus] = useState<SubmissionStatus | 'all'>('pending');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [openDossier, setOpenDossier] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Cadastro aguardando a confirmação de "Recusar" (exclui a conta: pede um segundo clique).
  const [confirmingRefusal, setConfirmingRefusal] = useState<string | null>(null);
  // Pessoa aprovada para quem se pediu ajustes: sai do site e perde o acesso até corrigir.
  const [confirmingChanges, setConfirmingChanges] = useState<string | null>(null);
  // Item devolvido sem parecer: a pessoa não saberia o que corrigir.
  const [noteMissing, setNoteMissing] = useState<string | null>(null);
  const [kind, setKind] = useState<ReviewItem['kind'] | 'all'>('all');
  const [search, setSearch] = useState('');
  const shouldReduceMotion = useReducedMotion();

  /*
   * Cadastro de pessoa (sem ser a edição de um perfil já publicado): o
   * "rejected" quer dizer ajustes solicitados, e existe o "Recusar" de vez.
   */
  const isRegistration = (item: ReviewItem) => item.kind === 'member' && !item.revision;
  const statusLabel = (item: ReviewItem) =>
    isRegistration(item) && item.status === 'rejected' ? review.member.changesRequestedStatus : review.statusLabels[item.status];

  // Histórico: o que já foi decidido, do mais recente para o mais antigo.
  const history = useMemo(
    () =>
      items
        .filter((item) => item.reviewedAt && item.status !== 'pending')
        .sort((a, b) => new Date(b.reviewedAt ?? 0).getTime() - new Date(a.reviewedAt ?? 0).getTime())
        .slice(0, 12),
    [items],
  );

  const visibleItems = useMemo(() => {
    const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
    const term = plain(search.trim());
    return items.filter(
      (item) =>
        (selectedStatus === 'all' || item.status === selectedStatus) &&
        (kind === 'all' || item.kind === kind) &&
        (!term || plain(`${item.title} ${item.submittedBy ?? ''}`).includes(term)),
    );
  }, [items, kind, search, selectedStatus]);

  const decide = async (item: ReviewItem, status: SubmissionStatus) => {
    const key = `${item.collection}-${item.documentId}`;
    setBusyId(key);
    setError(null);

    try {
      // Revisão de cadastro publicado: o veredito é sobre a edição, não sobre a pessoa.
      const decision = item.revision
        ? { revisionDecision: status, reviewNote: notes[key] ?? item.reviewNote }
        : { submissionStatus: status, reviewNote: notes[key] ?? item.reviewNote };
      await updateEntry(item.collection, item.documentId, decision, jwt);
      // Espera a lista nova: liberar os botões antes deixava decidir duas vezes
      // sobre um item que já tinha saído da fila.
      setConfirmingChanges(null);
      await onChanged();
    } catch (decisionError) {
      setError(mensagemDeErro(content.states.saveError, decisionError));
    } finally {
      setBusyId(null);
    }
  };

  // Devolver pede um parecer; e, se a pessoa já está no ar, uma confirmação.
  const sendBack = (item: ReviewItem) => {
    const key = `${item.collection}-${item.documentId}`;
    if (!(notes[key] ?? item.reviewNote).trim()) {
      setNoteMissing(key);
      document.getElementById(`parecer-${key}`)?.focus();
      return;
    }
    if (isRegistration(item) && item.status === 'approved') {
      setConfirmingChanges((current) => (current === key ? null : key));
      return;
    }
    void decide(item, 'rejected');
  };

  const refuse = async (item: ReviewItem) => {
    const key = `${item.collection}-${item.documentId}`;
    setBusyId(key);
    setError(null);
    try {
      await refuseRegistration(item.documentId, notes[key] ?? item.reviewNote, jwt);
      setConfirmingRefusal(null);
      await onChanged();
    } catch (refusalError) {
      // 400: a pessoa já foi aceita um dia, e o servidor não exclui a conta dela.
      setError(
        refusalError instanceof StrapiError && refusalError.status === 400
          ? review.member.refuseBlocked
          : mensagemDeErro(content.states.saveError, refusalError),
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section id="dashboard-review" className="grid scroll-mt-28 grid-cols-12 gap-5" aria-labelledby="dashboard-review-heading">
      <div className={`${CARD} col-span-12 xl:col-span-8`}>
      <div className="border-b border-[#202863]/8 px-6 py-4">
        <SectionHeader
          compact
          id="dashboard-review-heading"
          title={review.heading}
          description={scopeHint ?? review.paragraph}
          icon={
            <>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3.5 5 6.5v5c0 4.2 3 7.5 7 9 4-1.5 7-4.8 7-9v-5z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="m9 12 2 2 4-4" />
            </>
          }
          badge={<CountPill>{items.filter((item) => item.status === 'pending').length}</CountPill>}
        />
      </div>
      <div className="px-6 pb-6">

      <div className="mt-4 flex flex-wrap gap-2 sm:gap-3" role="toolbar" aria-label={review.filterLabel}>
        {review.filters.map((filter) => {
          const isSelected = selectedStatus === filter.id;
          const count = filter.id === 'all' ? items.length : items.filter((item) => item.status === filter.id).length;
          return (
            <button
              type="button"
              key={filter.id}
              aria-pressed={isSelected}
              onClick={() => setSelectedStatus(filter.id)}
              className={`min-h-10 rounded-full px-4 py-2 text-sm font-semibold transition duration-200 ease-out ${FOCUS_RING} ${
                isSelected
                  ? 'bg-[#202863] text-white shadow-[0_8px_20px_rgba(32,40,99,0.20)]'
                  : 'bg-[#f4f6fb] text-[#202863] shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] hover:bg-[#eaf0fb]'
              }`}
            >
              {filter.label} ({count})
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.currentTarget.value)}
          aria-label={review.searchLabel}
          placeholder={review.searchLabel}
          className={`${INPUT_CLASSES} sm:max-w-sm`}
        />
        <select
          value={kind}
          onChange={(event) => setKind(event.currentTarget.value as ReviewItem['kind'] | 'all')}
          aria-label={review.kindFilterLabel}
          className={`${INPUT_CLASSES} sm:max-w-52`}
        >
          <option value="all">{review.allKindsLabel}</option>
          {(['member', 'project', 'publication'] as const).map((option) => (
            <option key={option} value={option}>
              {review.kinds[option]}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <p className="mt-4 rounded-lg bg-[#fdeeed] px-4 py-3 text-sm font-medium text-[#a63b32]" role="alert">
          {error}
        </p>
      )}

      <div className="mt-5">
        {visibleItems.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">{review.emptyState}</p>
        ) : (
          <ul>
            <AnimatePresence mode="popLayout" initial={false}>
              {visibleItems.map((item) => {
                const key = `${item.collection}-${item.documentId}`;
                const busy = busyId === key;
                return (
                  <motion.li
                    key={key}
                    layout={!shouldReduceMotion}
                    initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                    transition={{ duration: shouldReduceMotion ? 0.12 : 0.24, ease: 'easeOut' }}
                    className={ROW}
                  >
                    <div className="flex w-full min-w-0 flex-wrap items-start gap-4">
                      {item.kind === 'member' ? (
                        <Avatar name={item.title} image={item.image} size={40} />
                      ) : (
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#dfe9ff] text-[#2f6be6]" aria-hidden="true">
                          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
                            <EntityGlyph kind={item.kind} />
                          </svg>
                        </span>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-bold text-[#101d70]">{item.title}</p>
                          <StatusBadge status={item.status} label={statusLabel(item)} />
                        </div>
                        <p className="mt-1 text-xs font-medium text-[#8894b4]">
                          {item.revision
                            ? review.revision.kindLabel.replace('{kind}', review.kinds[item.kind].toLowerCase())
                            : review.kinds[item.kind]}
                          {item.submittedBy ? ` · ${review.submittedByLabel.replace('{name}', item.submittedBy)}` : ''}
                        </p>
                        <p className="mt-0.5 font-mono text-[0.68rem] text-[#8894b4]">
                          {content.manage.idLabel}: {item.documentId}
                        </p>

                        {item.revision?.fieldChanges ? (
                          <FieldComparison changes={item.revision.fieldChanges} labels={review.revision} />
                        ) : (
                          item.revision && (
                            <RevisionComparison
                              revision={item.revision}
                              labels={review.revision}
                              locale={locale}
                              portraitLabel={portraitLabel}
                              shouldReduceMotion={shouldReduceMotion}
                            />
                          )
                        )}

                        {item.dossier.length > 0 && (
                          <button
                            type="button"
                            aria-expanded={openDossier === key}
                            onClick={() => setOpenDossier((current) => (current === key ? null : key))}
                            className={`mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#f4f6fb] px-3 py-1.5 text-xs font-bold text-[#202863] transition hover:bg-[#eaf0fb] ${FOCUS_RING}`}
                          >
                            {openDossier === key ? review.dossier.closeLabel : review.dossier.openLabel}
                            <svg
                              viewBox="0 0 24 24"
                              className={`h-3.5 w-3.5 transition-transform duration-200 ${openDossier === key ? 'rotate-180' : ''}`}
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              aria-hidden="true"
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
                            </svg>
                          </button>
                        )}

                        <AnimatePresence initial={false}>
                          {openDossier === key && (
                            <motion.div
                              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                              animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, height: 'auto' }}
                              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                              transition={{ duration: shouldReduceMotion ? 0.12 : 0.26, ease: 'easeOut' }}
                              className="overflow-hidden"
                            >
                              <dl className={`${SURFACE} mt-3 grid gap-3 p-4 sm:grid-cols-2`}>
                                {item.dossier.map((section) => (
                                  <div key={section.heading} className="min-w-0">
                                    <dt className="text-[0.68rem] font-bold uppercase tracking-wide text-[#8894b4]">{section.heading}</dt>
                                    <dd className="mt-1.5">
                                      {section.entries.length === 0 ? (
                                        <p className="text-xs text-slate-500">{review.dossier.emptyState}</p>
                                      ) : (
                                        <ul className="space-y-1">
                                          {section.entries.map((entry, index) => (
                                            <li key={`${entry.label}-${index}`} className="text-xs leading-snug text-[#40527a]">
                                              {entry.href ? (
                                                <a
                                                  href={entry.href}
                                                  target="_blank"
                                                  rel="noreferrer"
                                                  className={`font-semibold text-[#2f6be6] hover:underline ${FOCUS_RING} rounded-sm`}
                                                >
                                                  {entry.label}
                                                </a>
                                              ) : (
                                                <span className="font-semibold text-[#101d70]">{entry.label}</span>
                                              )}
                                              {entry.meta && <span className="text-[#8894b4]"> · {entry.meta}</span>}
                                            </li>
                                          ))}
                                        </ul>
                                      )}
                                    </dd>
                                  </div>
                                ))}
                              </dl>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        <label className="mt-3 block">
                          <span className="text-xs font-bold uppercase tracking-wide text-[#8894b4]">{review.noteLabel}</span>
                          <textarea
                            id={`parecer-${key}`}
                            rows={2}
                            aria-invalid={noteMissing === key}
                            aria-describedby={noteMissing === key ? `parecer-${key}-erro` : undefined}
                            placeholder={review.notePlaceholder}
                            value={notes[key] ?? item.reviewNote}
                            onChange={(event) => {
                              // Lido agora: quando o React executa a função abaixo, o evento já
                              // soltou o campo, e a leitura derrubava o painel inteiro.
                              const texto = event.currentTarget.value;
                              setNotes((current) => ({ ...current, [key]: texto }));
                              if (texto.trim()) setNoteMissing((current) => (current === key ? null : current));
                            }}
                            className="mt-1 w-full rounded-lg border border-[#202863]/15 bg-white px-3 py-2 text-sm text-[#101d70] transition focus:border-[#2f6be6] focus:outline-none focus:ring-2 focus:ring-[#2f6be6]/25"
                          />
                        </label>
                        {noteMissing === key && (
                          <p id={`parecer-${key}-erro`} role="alert" className="mt-1.5 text-xs font-medium text-[#a63b32]">
                            {review.noteRequired}
                          </p>
                        )}
                      </div>

                      {/* Na linha de baixo: ao lado, os botões espremiam o perfil comparado. */}
                      <div className="flex w-full flex-wrap gap-2 pl-14">
                        {item.status !== 'approved' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void decide(item, 'approved')}
                            className={`rounded-full bg-[#e6f4ec] px-4 py-2 text-xs font-bold text-[#1c7a4b] transition hover:bg-[#d6ecdf] disabled:opacity-60 ${FOCUS_RING}`}
                          >
                            {item.revision ? review.revision.approveLabel : review.approveLabel}
                          </button>
                        )}
                        {item.status !== 'rejected' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => sendBack(item)}
                            className={`rounded-full bg-[#fdeeed] px-4 py-2 text-xs font-bold text-[#a63b32] transition hover:bg-[#fbdedb] disabled:opacity-60 ${FOCUS_RING}`}
                          >
                            {item.revision
                              ? review.revision.rejectLabel
                              : isRegistration(item)
                                ? review.member.requestChangesLabel
                                : review.rejectLabel}
                          </button>
                        )}
                        {isRegistration(item) && item.status !== 'approved' && item.hasAccount && (
                          <button
                            type="button"
                            disabled={busy}
                            aria-expanded={confirmingRefusal === key}
                            onClick={() => setConfirmingRefusal((current) => (current === key ? null : key))}
                            className={`rounded-full border border-[#a63b32]/30 bg-white px-4 py-2 text-xs font-bold text-[#a63b32] transition hover:bg-[#fdeeed] disabled:opacity-60 ${FOCUS_RING}`}
                          >
                            {review.member.refuseLabel}
                          </button>
                        )}
                        {item.status !== 'pending' && !item.revision && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void decide(item, 'pending')}
                            className={`rounded-full bg-[#f4f6fb] px-4 py-2 text-xs font-bold text-[#202863] transition hover:bg-[#eaf0fb] disabled:opacity-60 ${FOCUS_RING}`}
                          >
                            {review.revertLabel}
                          </button>
                        )}
                      </div>
                    </div>

                    {confirmingChanges === key && (
                      <div
                        role="alertdialog"
                        aria-label={review.member.requestChangesLabel}
                        className="mt-3 flex w-full flex-wrap items-center gap-3 rounded-xl border border-[#FEB13F]/60 bg-[#fff7e8] px-4 py-3"
                      >
                        <p className="min-w-0 flex-1 basis-56 text-sm text-[#40527a]">{review.member.requestChangesConfirm}</p>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void decide(item, 'rejected')}
                            className={`rounded-full bg-[#202863] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#2f6be6] disabled:opacity-60 ${FOCUS_RING}`}
                          >
                            {review.member.requestChangesLabel}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setConfirmingChanges(null)}
                            className={`rounded-full bg-white px-4 py-2 text-xs font-bold text-[#202863] transition hover:bg-[#f4f6fb] disabled:opacity-60 ${FOCUS_RING}`}
                          >
                            {review.member.refuseCancelLabel}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Recusar exclui a conta: confirmação explícita antes. */}
                    <AnimatePresence initial={false}>
                      {confirmingRefusal === key && (
                        <motion.div
                          role="alertdialog"
                          aria-label={review.member.refuseLabel}
                          initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                          animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, height: 'auto' }}
                          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                          transition={{ duration: shouldReduceMotion ? 0.12 : 0.22, ease: 'easeOut' }}
                          className="overflow-hidden"
                        >
                          <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-[#a63b32]/25 bg-[#fdeeed] px-4 py-3">
                            <p className="min-w-0 flex-1 text-sm text-[#7d2a23]">{review.member.refuseConfirm}</p>
                            <div className="flex shrink-0 gap-2">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void refuse(item)}
                                className={`rounded-full bg-[#a63b32] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#8e3029] disabled:opacity-60 ${FOCUS_RING}`}
                              >
                                {review.member.refuseConfirmLabel}
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => setConfirmingRefusal(null)}
                                className={`rounded-full bg-white px-4 py-2 text-xs font-bold text-[#202863] transition hover:bg-[#f4f6fb] disabled:opacity-60 ${FOCUS_RING}`}
                              >
                                {review.member.refuseCancelLabel}
                              </button>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}
      </div>

      </div>
      </div>

      <div className={`${CARD} col-span-12 xl:col-span-4`}>
      <div className="border-b border-[#202863]/8 px-6 py-4">
        <h3 className="text-[0.95rem] font-bold leading-tight text-[#101d70]">{review.history.heading}</h3>
      </div>
      <div className="relative px-6 py-3 pl-8">
        {history.length > 0 && (
          <motion.span
            aria-hidden="true"
            className="absolute bottom-3 left-[1.35rem] top-3 w-px origin-top bg-gradient-to-b from-[#2f6be6]/60 via-[#202863]/20 to-transparent"
            initial={shouldReduceMotion ? false : { scaleY: 0 }}
            whileInView={{ scaleY: 1 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          />
        )}
        {history.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">{review.history.emptyState}</p>
        ) : (
          <ol>
            {history.map((item, index) => (
              <Reveal
                as="li"
                key={`${item.collection}-${item.documentId}-history`}
                delay={index * 0.04}
                className="relative flex flex-wrap items-center gap-3 py-3"
              >
                <span
                  className="relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#202863]/10 bg-white text-[#5a6a92] shadow-[0_2px_8px_rgba(32,40,99,0.08)]"
                  aria-hidden="true"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7">
                    <EntityGlyph kind={item.kind} />
                  </svg>
                </span>
                <div className="min-w-0 flex-1 basis-40">
                  <p className="text-sm font-bold leading-snug text-[#101d70]">
                    {item.title} <span className="font-medium text-[#8894b4]">· {review.kinds[item.kind]}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-[#5a6a92]">
                    {review.history.decidedLabel
                      .replace('{name}', item.reviewedBy ?? '—')
                      .replace('{time}', item.reviewedAt ? formatRelativeTime(item.reviewedAt, locale) : '')}
                    {item.reviewNote ? ` — “${item.reviewNote}”` : ''}
                  </p>
                </div>
                <StatusBadge status={item.status} label={statusLabel(item)} />
              </Reveal>
            ))}
          </ol>
        )}
      </div>
      </div>
    </section>
  );
}
