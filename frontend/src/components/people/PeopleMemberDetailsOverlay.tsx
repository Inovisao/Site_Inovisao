import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ROUTES } from '../../i18n/routes';
import PeopleMemberCard, { type PeopleCardMember, peopleMemberCardLayoutId } from './PeopleMemberCard';
import type { PeopleDetailsLocale, PeopleLinkKind, PeoplePublicDetails, PeoplePublicLink } from './peopleDetailsData';
import { calculateAge, isBirthdayToday, peopleDetailsLabels } from './peopleDetailsData';

interface PeopleMemberDetailsOverlayProps {
  member: PeopleCardMember | null;
  details: PeoplePublicDetails | null;
  locale: PeopleDetailsLocale;
  portraitLabel: string;
  shouldReduceMotion: boolean | null;
  onClose: () => void;
}

type ResolvedLinkKind = PeopleLinkKind | 'youtube';

function hostnameMatches(hostname: string, domain: string): boolean {
  return hostname === domain || hostname.endsWith(`.${domain}`);
}

function getLinkType(link: Pick<PeoplePublicLink, 'href' | 'kind'>): ResolvedLinkKind {
  if (!link.href) return link.kind;

  try {
    const url = new URL(link.href.startsWith('http') ? link.href : `https://${link.href}`);
    const hostname = url.hostname.replace(/^www\./i, '').toLowerCase();

    if (hostnameMatches(hostname, 'github.com')) return 'github';
    if (hostnameMatches(hostname, 'linkedin.com')) return 'linkedin';
    if (hostnameMatches(hostname, 'instagram.com')) return 'instagram';
    if (hostnameMatches(hostname, 'lattes.cnpq.br')) return 'lattes';
    if (hostnameMatches(hostname, 'youtube.com') || hostnameMatches(hostname, 'youtu.be')) return 'youtube';
  } catch {
    return 'other';
  }

  return 'other';
}

function LinkIcon({ link }: { link: Pick<PeoplePublicLink, 'href' | 'kind'> }) {
  const kind = getLinkType(link);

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

  if (kind === 'youtube') {
    return (
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <rect x="3" y="6" width="18" height="12" rx="3.2" />
        <path strokeLinecap="round" strokeLinejoin="round" d="m10.4 9.4 4.6 2.6-4.6 2.6z" />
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

function firstNameFor(name: string): string {
  return name.replace(/^(?:(?:prof|dr|dra|profa)\.\s*)+/i, '').trim().split(/\s+/)[0] ?? name;
}

function formatPublicHref(href: string): string {
  try {
    const url = new URL(href.startsWith('http') ? href : `https://${href}`);
    const host = url.hostname.replace(/^www\./i, '');
    const path = url.pathname.replace(/\/$/, '');

    return `${host}${path}${url.search}`.replace(/\/$/, '');
  } catch {
    return href.replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/$/, '');
  }
}

function AnimatedLinkText({
  label,
  href,
  isActive,
  shouldReduceMotion,
}: {
  label: string;
  href: string;
  isActive: boolean;
  shouldReduceMotion: boolean | null;
}) {
  const cleanHref = formatPublicHref(href);
  const canAnimate = cleanHref.trim() && cleanHref !== label;
  const currentText = isActive ? cleanHref : label;
  const labelCharacters = Array.from(label);
  const hrefCharacters = Array.from(cleanHref);
  const textTransition = shouldReduceMotion ? { duration: 0 } : { type: 'spring' as const, stiffness: 620, damping: 34, mass: 0.38 };

  const characterDelay = (index: number, entering: boolean) => {
    if (shouldReduceMotion) return 0;
    return Math.min((entering ? 0.018 : 0.006) + index * 0.011, 0.18);
  };

  if (!canAnimate) {
    return <span className="min-w-0 flex-1 truncate">{label}</span>;
  }

  return (
    <span className="relative grid min-w-0 flex-1 overflow-hidden whitespace-nowrap">
      <motion.span
        aria-hidden="true"
        className="col-start-1 row-start-1 block min-w-0 overflow-hidden text-ellipsis whitespace-nowrap"
      >
        {labelCharacters.map((character, index) => (
          <motion.span
            key={`label-${index}-${character}`}
            className="inline-block will-change-transform"
            animate={
              shouldReduceMotion
                ? { opacity: isActive ? 0 : 1 }
                : {
                    opacity: isActive ? 0 : 1,
                    y: isActive ? -7 : 0,
                    x: isActive ? -2 : 0,
                    filter: isActive ? 'blur(2px)' : 'blur(0px)',
                  }
            }
            transition={{ ...textTransition, delay: characterDelay(index, !isActive) }}
          >
            {character === ' ' ? '\u00a0' : character}
          </motion.span>
        ))}
      </motion.span>
      <motion.span
        aria-hidden="true"
        className="col-start-1 row-start-1 block min-w-0 overflow-hidden text-ellipsis whitespace-nowrap"
      >
        {hrefCharacters.map((character, index) => (
          <motion.span
            key={`href-${index}-${character}`}
            className="inline-block will-change-transform"
            animate={
              shouldReduceMotion
                ? { opacity: isActive ? 1 : 0 }
                : {
                    opacity: isActive ? 1 : 0,
                    y: isActive ? 0 : 7,
                    x: isActive ? 0 : 2,
                    filter: isActive ? 'blur(0px)' : 'blur(2px)',
                  }
            }
            transition={{ ...textTransition, delay: characterDelay(index, isActive) }}
          >
            {character === ' ' ? '\u00a0' : character}
          </motion.span>
        ))}
      </motion.span>
      <span className="sr-only">{currentText}</span>
    </span>
  );
}

function AnimatedPublicLink({
  link,
  shouldReduceMotion,
}: {
  link: PeoplePublicDetails['links'][number];
  shouldReduceMotion: boolean | null;
}) {
  const [isActive, setIsActive] = useState(false);
  const cleanHref = link.href ? formatPublicHref(link.href) : link.label;

  if (!link.href) {
    return (
      <span className="flex min-h-10 items-center gap-2 rounded-lg border border-[#202863]/10 bg-[#f8faff] px-3 text-sm font-semibold text-[#101d70]">
        <LinkIcon link={link} />
        <span className="min-w-0 flex-1 truncate">{link.label}</span>
      </span>
    );
  }

  return (
    <a
      href={link.href}
      target="_blank"
      rel="noreferrer"
      title={isActive ? cleanHref : link.label}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') {
          setIsActive(true);
        }
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') {
          setIsActive(false);
        }
      }}
      className="flex min-h-10 items-center gap-2 rounded-lg border border-[#202863]/10 bg-[#f8faff] px-3 text-sm font-semibold text-[#101d70] transition hover:border-[#2f6be6]/40 hover:bg-[#eef3ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202863] focus-visible:ring-offset-2"
    >
      <LinkIcon link={link} />
      <AnimatedLinkText label={link.label} href={link.href} isActive={isActive} shouldReduceMotion={shouldReduceMotion} />
    </a>
  );
}

interface TooltipPosition {
  left: number;
  top: number;
}

function BirthdayTooltip({
  label,
  shouldReduceMotion,
  children,
}: {
  label: string;
  shouldReduceMotion: boolean | null;
  children: React.ReactNode;
}) {
  const tooltipId = useId();
  const triggerRef = useRef<HTMLSpanElement | null>(null);
  const tooltipRef = useRef<HTMLSpanElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState<TooltipPosition | null>(null);

  const openTooltip = () => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
    }

    setIsMounted(true);
    setIsOpen(true);
  };

  const closeTooltip = () => {
    setIsOpen(false);
    closeTimerRef.current = window.setTimeout(() => {
      setIsMounted(false);
      setPosition(null);
    }, shouldReduceMotion ? 0 : 160);
  };

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  useLayoutEffect(() => {
    if (!isMounted) return;

    const updatePosition = () => {
      const trigger = triggerRef.current;
      const tooltip = tooltipRef.current;

      if (!trigger || !tooltip) return;

      const viewportPadding = 12;
      const gap = 8;
      const triggerRect = trigger.getBoundingClientRect();
      const tooltipRect = tooltip.getBoundingClientRect();
      const maxLeft = window.innerWidth - tooltipRect.width - viewportPadding;
      const preferredLeft = triggerRect.left + triggerRect.width / 2 - tooltipRect.width / 2;
      const left = Math.min(Math.max(preferredLeft, viewportPadding), Math.max(maxLeft, viewportPadding));
      const shouldShowAbove =
        triggerRect.bottom + gap + tooltipRect.height > window.innerHeight - viewportPadding &&
        triggerRect.top - gap - tooltipRect.height >= viewportPadding;
      const top = shouldShowAbove ? triggerRect.top - gap - tooltipRect.height : triggerRect.bottom + gap;

      setPosition({ left, top });
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);

    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isMounted]);

  return (
    <span
      ref={triggerRef}
      tabIndex={0}
      aria-describedby={isMounted ? tooltipId : undefined}
      aria-label={label}
      onMouseEnter={openTooltip}
      onMouseLeave={closeTooltip}
      onFocus={openTooltip}
      onBlur={closeTooltip}
      className="inline-flex items-center gap-1.5 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[#202863] focus-visible:ring-offset-2"
    >
      {children}
      {isMounted && typeof document !== 'undefined'
        ? createPortal(
            <span
              ref={tooltipRef}
              id={tooltipId}
              role="tooltip"
              style={{
                left: position?.left ?? 0,
                top: position?.top ?? 0,
                visibility: position ? 'visible' : 'hidden',
              }}
              className={`fixed z-[100] w-max max-w-[min(220px,calc(100vw-24px))] rounded-lg border border-[#202863]/10 bg-white px-3 py-2 text-center text-xs font-semibold leading-snug text-[#40527a] shadow-[0_12px_30px_rgba(11,18,51,0.18)] transition-opacity ${
                isOpen ? 'opacity-100' : 'opacity-0'
              }`}
            >
              {label}
            </span>,
            document.body,
          )
        : null}
    </span>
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

  const hasBio =
    Boolean(details?.bio?.trim()) &&
    !/temporary profile summary|resumo tempor[aá]rio/i.test(details?.bio ?? '');
  const visibleLinks = details?.links.filter((link) => link.label.trim()) ?? [];
  const visibleProjects = details?.projects.filter((project) => project.title.trim() && project.projectId.trim()) ?? [];
  const memberAge = calculateAge(details?.birthDate);
  const hasAge = typeof memberAge === 'number';
  const birthdayToday = hasAge && isBirthdayToday(details?.birthDate);
  const birthdayTooltip = member ? labels.birthdayTooltip(firstNameFor(member.name)) : '';
  const hasLinks = visibleLinks.length > 0;
  const hasProjects = visibleProjects.length > 0;
  const hasExtraDetails = hasAge || hasBio || hasLinks || hasProjects;
  const isFormerMember = member?.status === 'former';
  // X do card sem detalhes: aumente o deslocamento horizontal para mover mais para a direita.
  const standaloneCloseButtonPositionClasses = 'right-0 top-14 translate-x-6 sm:-right-16 sm:-top-5 sm:translate-x-0';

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
            aria-labelledby={hasExtraDetails ? 'people-member-details-title' : undefined}
            className={`relative z-10 grid w-full grid-cols-1 items-start ${
              hasExtraDetails ? 'max-w-[820px] gap-5 md:grid-cols-[minmax(260px,335px)_minmax(0,430px)]' : 'max-w-[335px]'
            }`}
          >
            <motion.div
              className={`relative w-full max-w-[335px] justify-self-center ${hasExtraDetails ? 'md:justify-self-end' : ''}`}
              initial={primaryCardMotion.initial}
              animate={primaryCardMotion.animate}
              exit={primaryCardMotion.exit}
              transition={cardTransition}
            >
              {!hasExtraDetails && (
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={onClose}
                  aria-label={labels.close}
                  className={`absolute z-20 grid h-9 w-9 place-items-center rounded-full border border-[#202863]/10 bg-white/95 text-[#53617c] shadow-[0_12px_28px_rgba(11,18,51,0.20)] transition hover:bg-[#f4f6fb] hover:text-[#202863] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202863] focus-visible:ring-offset-2 ${standaloneCloseButtonPositionClasses}`}
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                    <path strokeLinecap="round" d="m6 6 12 12M18 6 6 18" />
                  </svg>
                </button>
              )}

              <PeopleMemberCard
                member={member}
                portraitLabel={portraitLabel}
                layoutId={shouldReduceMotion ? undefined : peopleMemberCardLayoutId(member)}
                includeAnchorId={false}
              />
            </motion.div>

            {hasExtraDetails && (
              <motion.article
                className="relative flex max-h-[530px] w-full flex-col overflow-hidden rounded-xl border border-[#202863]/[0.08] bg-white p-5 shadow-[0_24px_60px_rgba(11,18,51,0.24)] sm:p-6"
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

              <div className="shrink-0 pr-10">
                {!isFormerMember && (
                  <p className="text-[0.84rem] font-semibold leading-snug text-[#6f7d98]">{member.role}</p>
                )}
                <h3
                  id="people-member-details-title"
                  className={`${isFormerMember ? '' : 'mt-1'} text-2xl font-bold leading-snug text-[#101d70]`}
                >
                  {member.name}
                </h3>
                {hasAge && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-[0.82rem] font-medium leading-snug text-[#8b96ad]">
                    {birthdayToday ? (
                      <BirthdayTooltip label={birthdayTooltip} shouldReduceMotion={shouldReduceMotion}>
                        <span>{labels.age(memberAge)}</span>
                        <span aria-hidden="true">🎂</span>
                      </BirthdayTooltip>
                    ) : (
                      <span>{labels.age(memberAge)}</span>
                    )}
                  </p>
                )}
              </div>

                <dl className="member-details-scroll mt-6 min-h-0 space-y-5 overflow-y-auto text-[0.94rem]">
                  {hasBio && (
                    <div>
                      <dt className="text-[0.84rem] font-semibold leading-snug text-[#6f7d98]">{labels.about}</dt>
                      <dd className="mt-2 leading-relaxed text-[#40527a]">{details.bio}</dd>
                    </div>
                  )}

                  {hasLinks && (
                    <div>
                      <dd className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {visibleLinks.slice(0, 6).map((link) => (
                          <AnimatedPublicLink
                            key={`${link.kind}-${link.label}`}
                            link={link}
                            shouldReduceMotion={shouldReduceMotion}
                          />
                        ))}
                      </dd>
                    </div>
                  )}

                  {hasProjects && (
                    <div>
                      <dt className="text-[0.84rem] font-semibold leading-snug text-[#6f7d98]">{labels.projects}</dt>
                      <dd className="mt-3">
                        <ul className="space-y-2">
                          {visibleProjects.map((project) => (
                            <li key={`${project.projectId}-${project.relation}`}>
                              <a
                                href={`${ROUTES.projects[locale]}?project=${encodeURIComponent(project.projectId)}`}
                                className="flex items-center justify-between gap-3 rounded-lg border border-[#202863]/10 bg-white px-3 py-2.5 shadow-[0_4px_14px_rgba(32,40,99,0.04)] transition hover:border-[#2f6be6]/40 hover:bg-[#f8faff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202863] focus-visible:ring-offset-2"
                              >
                                <span className="text-sm font-semibold leading-snug text-[#101d70]">{project.title}</span>
                                <span className="shrink-0 rounded-full bg-[#eef3ff] px-2.5 py-1 text-[0.72rem] font-semibold leading-none text-[#2f6be6]">
                                  {project.relation === 'owner' ? labels.owner : labels.participant}
                                </span>
                              </a>
                            </li>
                          ))}
                        </ul>
                      </dd>
                    </div>
                  )}
                </dl>
              </motion.article>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
