import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef } from 'react';
import type { PeopleTranslations } from '../../i18n/translations';
import PeopleMemberCard, { peopleMemberCardLayoutId } from './PeopleMemberCard';
import type { PeopleDetailsLocale, PeopleLinkKind, PeoplePublicDetails } from './peopleDetailsData';
import { peopleDetailsLabels } from './peopleDetailsData';

interface PeopleMemberDetailsOverlayProps {
  member: PeopleTranslations['members'][number] | null;
  details: PeoplePublicDetails | null;
  locale: PeopleDetailsLocale;
  portraitLabel: string;
  shouldReduceMotion: boolean | null;
  onClose: () => void;
}

function LinkIcon({ kind }: { kind: PeopleLinkKind }) {
  if (kind === 'github') {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 19c-4 1.2-4-2-5.5-2.4M15 22v-3.4c0-1 .2-1.7-.5-2.4 2.7-.3 5.5-1.4 5.5-6A4.7 4.7 0 0 0 18.7 7c.1-.4.5-1.9-.2-3.2 0 0-1.1-.4-3.5 1.3a12 12 0 0 0-6 0C6.6 3.4 5.5 3.8 5.5 3.8 4.8 5.1 5.2 6.6 5.3 7A4.7 4.7 0 0 0 4 10.2c0 4.6 2.8 5.7 5.5 6-.7.7-.7 1.5-.5 2.4V22" />
      </svg>
    );
  }

  if (kind === 'linkedin') {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M7 10v8M7 6.5v.1M11 18v-4.4c0-2.1 1.2-3.6 3.2-3.6 1.9 0 2.8 1.2 2.8 3.6V18" />
        <rect x="4" y="4" width="16" height="16" rx="3" />
      </svg>
    );
  }

  if (kind === 'instagram') {
    return (
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <rect x="4" y="4" width="16" height="16" rx="5" />
        <circle cx="12" cy="12" r="3.2" />
        <path strokeLinecap="round" d="M16.8 7.3h.1" />
      </svg>
    );
  }

  if (kind === 'lattes') {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 4.5h8.5L18 8v11.5H6z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M14.5 4.5V8H18M9 12h6M9 15.5h4.5" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M10 13a5 5 0 0 0 7.1 0l1.4-1.4a5 5 0 0 0-7.1-7.1l-.8.8" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M14 11a5 5 0 0 0-7.1 0l-1.4 1.4a5 5 0 0 0 7.1 7.1l.8-.8" />
    </svg>
  );
}

export default function PeopleMemberDetailsOverlay({
  member,
  details,
  locale,
  portraitLabel,
  shouldReduceMotion,
  onClose,
}: PeopleMemberDetailsOverlayProps) {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const labels = peopleDetailsLabels[locale];
  const cardTransition = shouldReduceMotion
    ? { duration: 0.12 }
    : { type: 'spring' as const, stiffness: 260, damping: 28, mass: 0.9 };
  const primaryCardMotion = shouldReduceMotion
    ? {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
      }
    : {
        initial: { opacity: 0, x: -30, scale: 0.975 },
        animate: { opacity: 1, x: 0, scale: 1 },
        exit: { opacity: 0, x: -24, scale: 0.975 },
      };
  const detailsCardMotion = shouldReduceMotion
    ? {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
      }
    : {
        initial: { opacity: 0, x: 30, scale: 0.975 },
        animate: { opacity: 1, x: 0, scale: 1 },
        exit: { opacity: 0, x: 24, scale: 0.975 },
      };

  useEffect(() => {
    if (!member) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [member, onClose]);

  return (
    <AnimatePresence>
      {member && details && (
        <motion.div
          key="people-member-details"
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto px-5 py-7 sm:px-8 sm:py-10 md:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: shouldReduceMotion ? 0.12 : 0.22 }}
        >
          <motion.div
            className="absolute inset-0 bg-[#0b1233]/50 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="people-member-details-title"
            className="relative z-10 grid w-full max-w-[820px] grid-cols-1 items-start gap-5 md:grid-cols-[minmax(260px,335px)_minmax(0,430px)]"
          >
            <motion.div
              className="w-full max-w-[335px] justify-self-center md:justify-self-end"
              initial={primaryCardMotion.initial}
              animate={primaryCardMotion.animate}
              exit={primaryCardMotion.exit}
              transition={cardTransition}
            >
              <PeopleMemberCard
                member={member}
                portraitLabel={portraitLabel}
                layoutId={shouldReduceMotion ? undefined : peopleMemberCardLayoutId(member)}
                includeAnchorId={false}
              />
            </motion.div>

            <motion.article
              className="relative w-full overflow-hidden rounded-xl border border-[#202863]/[0.08] bg-white p-5 shadow-[0_24px_60px_rgba(11,18,51,0.24)] sm:p-6"
              initial={detailsCardMotion.initial}
              animate={detailsCardMotion.animate}
              exit={detailsCardMotion.exit}
              transition={cardTransition}
            >
              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                aria-label={labels.close}
                className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full text-[#53617c] transition hover:bg-[#f4f6fb] hover:text-[#202863] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202863] focus-visible:ring-offset-2"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                  <path strokeLinecap="round" d="m6 6 12 12M18 6 6 18" />
                </svg>
              </button>

              <div className="pr-10">
                <p className="text-xs font-bold uppercase tracking-wide text-[#8390ab]">{member.role}</p>
                <h3 id="people-member-details-title" className="mt-1 text-2xl font-bold leading-snug text-[#101d70]">
                  {member.name}
                </h3>
              </div>

              <dl className="mt-6 space-y-5 text-[0.94rem]">
                <div>
                  <dt className="text-xs font-bold uppercase tracking-wide text-[#8390ab]">{labels.about}</dt>
                  <dd className="mt-2 leading-relaxed text-[#40527a]">{details.bio}</dd>
                </div>

                <div>
                  <dt className="text-xs font-bold uppercase tracking-wide text-[#8390ab]">{labels.links}</dt>
                  <dd className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {details.links.slice(0, 6).map((link) =>
                      link.href ? (
                        <a
                          key={`${link.kind}-${link.label}`}
                          href={link.href}
                          target="_blank"
                          rel="noreferrer"
                          className="flex min-h-10 items-center gap-2 rounded-lg border border-[#202863]/10 bg-[#f8faff] px-3 text-sm font-semibold text-[#101d70] transition hover:border-[#2f6be6]/40 hover:bg-[#eef3ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202863] focus-visible:ring-offset-2"
                        >
                          <LinkIcon kind={link.kind} />
                          {link.label}
                        </a>
                      ) : (
                        <span
                          key={`${link.kind}-${link.label}`}
                          className="flex min-h-10 items-center gap-2 rounded-lg border border-[#202863]/10 bg-[#f8faff] px-3 text-sm font-semibold text-[#101d70]"
                        >
                          <LinkIcon kind={link.kind} />
                          {link.label}
                        </span>
                      ),
                    )}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs font-bold uppercase tracking-wide text-[#8390ab]">{labels.projects}</dt>
                  <dd className="mt-3">
                    {details.projects.length > 0 ? (
                      <ul className="space-y-2">
                        {details.projects.map((project) => (
                          <li
                            key={`${project.title}-${project.relation}`}
                            className="flex items-center justify-between gap-3 rounded-lg border border-[#202863]/10 bg-white px-3 py-2.5 shadow-[0_4px_14px_rgba(32,40,99,0.04)]"
                          >
                            <span className="text-sm font-semibold leading-snug text-[#101d70]">{project.title}</span>
                            <span className="shrink-0 rounded-full bg-[#eef3ff] px-2.5 py-1 text-[0.7rem] font-bold uppercase tracking-wide text-[#2f6be6]">
                              {project.relation === 'owner' ? labels.owner : labels.participant}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="rounded-lg border border-[#202863]/10 bg-[#f8faff] px-3 py-3 text-sm text-[#53617c]">
                        {labels.noProjects}
                      </p>
                    )}
                  </dd>
                </div>
              </dl>
            </motion.article>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
