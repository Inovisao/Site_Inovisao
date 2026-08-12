import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useMemo, useState } from 'react';
import type { PeopleCategory, PeopleTranslations } from '../../i18n/translations';
import { memberAnchorId } from './memberAnchor';

interface PeopleDirectoryProps {
  content: PeopleTranslations;
}

function MemberBadge({ category }: { category: PeopleCategory }) {
  const isScholarshipHolder = category === 'scholarshipHolders';

  return (
    <span
      className="absolute right-4 top-4 grid h-7 w-7 place-items-center rounded-full bg-[#2f6be6] text-white shadow-[0_6px_14px_rgba(47,107,230,0.24)] sm:h-8 sm:w-8"
      aria-hidden="true"
    >
      {isScholarshipHolder ? (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path strokeLinecap="round" strokeLinejoin="round" d="m3 9 9-5 9 5-9 5-9-5Z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M7 12v4.5c2.85 1.9 7.15 1.9 10 0V12" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="8" r="3.25" />
          <path strokeLinecap="round" d="M5.5 20v-1.25a6.5 6.5 0 0 1 13 0V20" />
        </svg>
      )}
    </span>
  );
}

function MemberPhoto({ member, portraitLabel }: { member: PeopleTranslations['members'][number]; portraitLabel: string }) {
  const initials = member.name
    .replace(/^(Prof\.|Dr\.|Dra\.)\s+/i, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  return (
    <div className="relative h-[138px] w-[130px] shrink-0 overflow-hidden rounded-xl bg-[#eef3ff] sm:h-[158px] sm:w-[158px]">
      {member.image ? (
        <img
          src={member.image}
          alt={portraitLabel.replace('{name}', member.name)}
          className="h-full w-full object-cover"
          style={{ objectPosition: member.imagePosition ?? 'center' }}
          loading="lazy"
          decoding="async"
        />
      ) : (
        <div
          role="img"
          aria-label={portraitLabel.replace('{name}', member.name)}
          className="grid h-full w-full place-items-center bg-[linear-gradient(145deg,rgba(32,40,99,0.06),rgba(47,107,230,0.16))]"
        >
          <span className="logo-icon absolute inset-x-5 top-5 h-12 text-[#202863] opacity-[0.12] sm:inset-x-8 sm:top-6" aria-hidden="true" />
          <span className="relative grid h-16 w-16 place-items-center rounded-full border border-white/80 bg-white/70 text-lg font-bold text-[#202863] shadow-sm">
            {initials}
          </span>
        </div>
      )}
    </div>
  );
}

export default function PeopleDirectory({ content }: PeopleDirectoryProps) {
  const [selectedCategory, setSelectedCategory] = useState<PeopleCategory | 'all'>('all');
  const shouldReduceMotion = useReducedMotion();

  const members = useMemo(
    () =>
      selectedCategory === 'all'
        ? content.members
        : content.members.filter((member) => member.category === selectedCategory),
    [content.members, selectedCategory],
  );

  return (
    <section className="bg-white px-5 pb-9 pt-7 sm:px-8 sm:pt-8 lg:pb-12" aria-labelledby="people-directory-heading">
      <div className="mx-auto max-w-[1432px]">
        <h2 id="people-directory-heading" className="sr-only">
          {content.directoryHeading}
        </h2>

        <div className="flex flex-wrap justify-center gap-3 sm:gap-5" role="toolbar" aria-label={content.filterLabel}>
          {content.filters.map((filter) => {
            const isSelected = selectedCategory === filter.id;
            return (
              <button
                type="button"
                key={filter.id}
                aria-pressed={isSelected}
                onClick={() => setSelectedCategory(filter.id)}
                className={`min-h-11 rounded-full px-5 py-2.5 text-sm font-semibold transition duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202863] focus-visible:ring-offset-2 sm:min-w-[126px] sm:px-7 ${
                  isSelected
                    ? 'bg-[#202863] text-white shadow-[0_8px_20px_rgba(32,40,99,0.20)]'
                    : 'bg-[#f4f6fb] text-[#202863] shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] hover:bg-[#eaf0fb]'
                }`}
              >
                {filter.label}
              </button>
            );
          })}
        </div>

        <p className="sr-only" aria-live="polite">
          {content.resultsLabel.replace('{count}', String(members.length))}
        </p>

        <div className="mx-auto mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3 xl:gap-x-8 xl:gap-y-6">
          <AnimatePresence mode="popLayout" initial={false}>
            {members.map((member) => (
              <motion.article
                layout={!shouldReduceMotion}
                key={member.name}
                // Âncora do integrante: permite que outras páginas (ex.: a equipe
                // de um projeto) apontem direto para ele. scroll-mt afasta do
                // header fixo, e tabIndex -1 deixa o navegador levar o foco até
                // aqui ao abrir o link, não só a rolagem.
                id={memberAnchorId(member.name)}
                tabIndex={-1}
                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.985 }}
                transition={{ duration: shouldReduceMotion ? 0.12 : 0.24, ease: 'easeOut' }}
                className="group relative flex min-h-[164px] scroll-mt-28 overflow-hidden rounded-xl border border-[#202863]/[0.09] bg-white p-3 shadow-[0_6px_20px_rgba(32,40,99,0.09)] transition duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_13px_30px_rgba(32,40,99,0.13)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202863] focus-visible:ring-offset-2 sm:min-h-[182px]"
              >
                <MemberPhoto member={member} portraitLabel={content.portraitLabel} />

                <div className="flex min-w-0 flex-1 flex-col justify-center px-4 py-2 pr-7 sm:px-6">
                  <h3 className="text-[1.06rem] font-bold leading-snug text-[#101d70] sm:text-[1.18rem]">
                    {member.name}
                  </h3>
                  <p className="mt-1 text-[0.95rem] font-semibold leading-snug text-[#1256d8]">{member.role}</p>
                  <p className="mt-2 max-w-[240px] text-[0.92rem] leading-relaxed text-[#53617c]">{member.researchArea}</p>
                </div>

                <MemberBadge category={member.category} />
              </motion.article>
            ))}
          </AnimatePresence>
        </div>

        {members.length === 0 && <p className="mt-10 text-center text-slate-500">{content.emptyState}</p>}

        <div className="mx-auto mt-8 flex max-w-[850px] items-center gap-4 rounded-xl border border-[#202863]/10 bg-[#f8faff] px-5 py-3 shadow-[0_6px_18px_rgba(32,40,99,0.05)]">
          <div className="relative grid h-14 w-14 shrink-0 place-items-center rounded-full bg-[#dfe9ff] text-[#2f6be6]" aria-hidden="true">
            <span className="absolute -left-2 h-10 w-10 rounded-full bg-[#2f6be6]/10"></span>
            <svg viewBox="0 0 24 24" className="relative h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="8" cy="9" r="3" />
              <circle cx="16" cy="9" r="3" />
              <path strokeLinecap="round" d="M3.5 19a4.5 4.5 0 0 1 9 0" />
              <path strokeLinecap="round" d="M11.5 19a4.5 4.5 0 0 1 9 0" />
            </svg>
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-bold leading-snug text-[#101d70]">{content.joinCallout.heading}</p>
            <p className="mt-1 text-sm leading-snug text-[#40527a]">{content.joinCallout.paragraph}</p>
          </div>
          <a
            href={content.joinCallout.href}
            className="hidden min-w-[136px] rounded-md border border-[#202863] px-6 py-2.5 text-center text-sm font-bold text-[#202863] transition hover:bg-[#202863] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202863] focus-visible:ring-offset-2 sm:inline-block"
          >
            {content.joinCallout.linkLabel}
          </a>
        </div>
      </div>
    </section>
  );
}
