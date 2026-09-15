import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useMemo, useState } from 'react';
import type { DashboardTranslations } from '../../i18n/translations';
import type { SubmissionStatus } from '../../types/content';
import type { Collection } from '../../lib/adminApi';
import { updateEntry } from '../../lib/adminApi';
import { EntityGlyph } from './dashboardIcons';

/**
 * Auditoria das submissões (só para o papel Host): a fila de pessoas e projetos
 * cadastrados, com a decisão de mandar ou não para o site público. A regra é
 * garantida no backend — quem submete não consegue aprovar a si mesmo.
 */

export interface ReviewItem {
  documentId: string;
  collection: Extract<Collection, 'members' | 'projects'>;
  kind: 'member' | 'project';
  title: string;
  submittedBy?: string;
  status: SubmissionStatus;
  reviewNote: string;
}

interface DashboardReviewProps {
  content: DashboardTranslations;
  items: ReviewItem[];
  jwt: string;
  // Aviso de alçada, exibido a quem audita só a própria equipe.
  scopeHint?: string;
  onChanged: () => void;
}

const CARD_CLASSES = 'rounded-2xl border border-[#202863]/10 bg-white shadow-[0_6px_18px_rgba(32,40,99,0.05)]';

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202863] focus-visible:ring-offset-2';

const STATUS_TONES: Record<SubmissionStatus, string> = {
  pending: 'bg-[#fdf3e2] text-[#8a5a12]',
  approved: 'bg-[#e6f4ec] text-[#1c7a4b]',
  rejected: 'bg-[#fdeeed] text-[#a63b32]',
};

export function StatusBadge({ status, label }: { status: SubmissionStatus; label: string }) {
  return (
    <span className={`rounded-full px-2.5 py-1 text-[0.68rem] font-bold uppercase tracking-wide ${STATUS_TONES[status]}`}>
      {label}
    </span>
  );
}

export default function DashboardReview({ content, items, jwt, scopeHint, onChanged }: DashboardReviewProps) {
  const { review } = content;
  const [selectedStatus, setSelectedStatus] = useState<SubmissionStatus | 'all'>('pending');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const shouldReduceMotion = useReducedMotion();

  const visibleItems = useMemo(
    () => (selectedStatus === 'all' ? items : items.filter((item) => item.status === selectedStatus)),
    [items, selectedStatus],
  );

  const decide = async (item: ReviewItem, status: SubmissionStatus) => {
    const key = `${item.collection}-${item.documentId}`;
    setBusyId(key);
    setError(null);

    try {
      await updateEntry(
        item.collection,
        item.documentId,
        { submissionStatus: status, reviewNote: notes[key] ?? item.reviewNote },
        jwt,
      );
      onChanged();
    } catch (decisionError) {
      setError(decisionError instanceof Error ? decisionError.message : String(decisionError));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section id="dashboard-review" className="mt-10 scroll-mt-28" aria-labelledby="dashboard-review-heading">
      <h2 id="dashboard-review-heading" className="text-lg font-bold text-[#101d70]">
        {review.heading}
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#40527a]">{scopeHint ?? review.paragraph}</p>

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

      {error && (
        <p className="mt-4 rounded-lg bg-[#fdeeed] px-4 py-3 text-sm font-medium text-[#a63b32]" role="alert">
          {error}
        </p>
      )}

      <div className={`${CARD_CLASSES} mt-4 px-5 py-2`}>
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
                    className="border-b border-[#202863]/8 py-4 last:border-b-0"
                  >
                    <div className="flex flex-wrap items-start gap-4">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#dfe9ff] text-[#2f6be6]" aria-hidden="true">
                        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
                          <EntityGlyph kind={item.kind} />
                        </svg>
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-bold text-[#101d70]">{item.title}</p>
                          <StatusBadge status={item.status} label={review.statusLabels[item.status]} />
                        </div>
                        <p className="mt-1 text-xs font-medium text-[#8894b4]">
                          {review.kinds[item.kind]}
                          {item.submittedBy ? ` · ${review.submittedByLabel.replace('{name}', item.submittedBy)}` : ''}
                        </p>
                        <p className="mt-0.5 font-mono text-[0.68rem] text-[#8894b4]">
                          {content.manage.idLabel}: {item.documentId}
                        </p>

                        <label className="mt-3 block">
                          <span className="text-xs font-bold uppercase tracking-wide text-[#8894b4]">{review.noteLabel}</span>
                          <textarea
                            rows={2}
                            placeholder={review.notePlaceholder}
                            value={notes[key] ?? item.reviewNote}
                            onChange={(event) => setNotes((current) => ({ ...current, [key]: event.currentTarget.value }))}
                            className="mt-1 w-full rounded-lg border border-[#202863]/15 bg-white px-3 py-2 text-sm text-[#101d70] transition focus:border-[#2f6be6] focus:outline-none focus:ring-2 focus:ring-[#2f6be6]/25"
                          />
                        </label>
                      </div>

                      <div className="flex shrink-0 flex-wrap gap-2">
                        {item.status !== 'approved' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void decide(item, 'approved')}
                            className={`rounded-full bg-[#e6f4ec] px-4 py-2 text-xs font-bold text-[#1c7a4b] transition hover:bg-[#d6ecdf] disabled:opacity-60 ${FOCUS_RING}`}
                          >
                            {review.approveLabel}
                          </button>
                        )}
                        {item.status !== 'rejected' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void decide(item, 'rejected')}
                            className={`rounded-full bg-[#fdeeed] px-4 py-2 text-xs font-bold text-[#a63b32] transition hover:bg-[#fbdedb] disabled:opacity-60 ${FOCUS_RING}`}
                          >
                            {review.rejectLabel}
                          </button>
                        )}
                        {item.status !== 'pending' && (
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
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}
      </div>
    </section>
  );
}
