import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { PeopleFilterId, PeopleTranslations } from '../../i18n/translations';
import type { Locale } from '../../i18n/config';
import type { FormerPeopleMember, PeopleMember } from '../../types/content';
import { fetchMembers } from '../../lib/strapi';
import { useStrapiResource } from '../../lib/useStrapiResource';
import DataState from '../common/DataState';
import FormerMembersSection from './FormerMembersSection';
import type { PeopleCardMember } from './PeopleMemberCard';
import PeopleMemberCard, { peopleMemberCardLayoutId } from './PeopleMemberCard';
import PeopleMemberDetailsOverlay from './PeopleMemberDetailsOverlay';
import { getPeoplePublicDetails, peopleDetailsLabels } from './peopleDetailsData';
import { comMovimento } from '../motion/ComMovimento';

interface PeopleDirectoryProps {
  content: PeopleTranslations;
  locale: Locale;
}

function PeopleDirectory({ content, locale }: PeopleDirectoryProps) {
  const [selectedFilter, setSelectedFilter] = useState<PeopleFilterId>('all');
  // Id (documentId) do integrante aberto no painel de detalhes.
  const [openedId, setOpenedId] = useState<string | null>(null);
  const shouldReduceMotion = useReducedMotion();
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const detailsLabels = peopleDetailsLabels[locale];

  // Integrantes cadastrados no painel — nenhuma lista fica escrita no código.
  const { data, status, reload } = useStrapiResource(() => fetchMembers(locale), [locale]);

  /*
   * "/integrantes#nome" (links da equipe de um projeto e dos autores de uma
   * publicação). O navegador procura a âncora ao abrir a página, quando os
   * cartões ainda não chegaram do servidor, e desiste: quem rola é esta ilha,
   * uma vez, assim que eles existem.
   */
  const ancoraAtendida = useRef(false);
  useEffect(() => {
    if (!data || ancoraAtendida.current) return;
    ancoraAtendida.current = true;
    const cartao = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
    cartao?.scrollIntoView({ block: 'center' });
    cartao?.focus({ preventScroll: true });
  }, [data]);

  const currentMembers = useMemo(
    () => (data ?? []).filter((member): member is PeopleMember => member.status === 'current'),
    [data],
  );
  const formerMembers = useMemo(
    () => (data ?? []).filter((member): member is FormerPeopleMember => member.status === 'former'),
    [data],
  );

  // O filtro "membros anteriores" troca a lista do grid; os demais filtram por categoria.
  const members = useMemo<PeopleCardMember[]>(() => {
    if (selectedFilter === 'formerMembers') {
      return formerMembers;
    }

    return selectedFilter === 'all'
      ? currentMembers
      : currentMembers.filter((member) => member.category === selectedFilter);
  }, [currentMembers, formerMembers, selectedFilter]);

  const openedMember = openedId === null ? null : ((data ?? []).find((member) => member.id === openedId) ?? null);
  const openedDetails = openedMember === null ? null : getPeoplePublicDetails(openedMember);

  const openDetails = (member: PeopleCardMember) => {
    lastTriggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setOpenedId(member.id);
  };

  const closeDetails = () => {
    setOpenedId(null);
    window.requestAnimationFrame(() => lastTriggerRef.current?.focus());
  };

  return (
    <section className="bg-white px-5 pb-9 pt-7 sm:px-8 sm:pt-8 lg:pb-12" aria-labelledby="people-directory-heading">
      <div className="mx-auto max-w-[1432px]">
        <h2 id="people-directory-heading" className="sr-only">
          {content.directoryHeading}
        </h2>

        <div className="flex flex-wrap justify-center gap-3 sm:gap-5" role="toolbar" aria-label={content.filterLabel}>
          {content.filters.map((filter) => {
            const isSelected = selectedFilter === filter.id;
            return (
              <button
                type="button"
                key={filter.id}
                aria-pressed={isSelected}
                onClick={() => setSelectedFilter(filter.id)}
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

        {/* Só anuncia a contagem quando ela é verdade: em erro, quem usa leitor
            de tela ouvia "0 integrantes exibidos" antes de ouvir o que houve. */}
        <p className="sr-only" aria-live="polite">
          {status === 'ready' ? content.resultsLabel.replace('{count}', String(members.length)) : ''}
        </p>

        {status !== 'ready' && <DataState status={status} labels={content.states} onRetry={reload} />}

        <div className="mx-auto mt-10 grid max-w-[1480px] grid-cols-[minmax(0,335px)] justify-center gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <AnimatePresence mode="popLayout" initial={false}>
            {members.map((member) => (
              <m.div
                layout={!shouldReduceMotion}
                key={member.id}
                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.985 }}
                transition={{ duration: shouldReduceMotion ? 0.12 : 0.24, ease: 'easeOut' }}
              >
                <PeopleMemberCard
                  member={member}
                  portraitLabel={content.portraitLabel}
                  layoutId={shouldReduceMotion ? undefined : peopleMemberCardLayoutId(member)}
                  interactive
                  openLabel={detailsLabels.openDetails.replace('{name}', member.name)}
                  onOpen={() => openDetails(member)}
                />
              </m.div>
            ))}
          </AnimatePresence>
        </div>

        {status === 'ready' && members.length === 0 && (
          <p className="mt-10 text-center text-slate-500">{content.emptyState}</p>
        )}

        <div className="mx-auto mt-12 flex max-w-[850px] items-center gap-4 rounded-xl border border-[#202863]/10 bg-[#f8faff] px-5 py-3 shadow-[0_6px_18px_rgba(32,40,99,0.05)] sm:mt-14">
          <div className="relative grid h-14 w-14 shrink-0 place-items-center rounded-full bg-[#dfe9ff] text-[#2f6be6]" aria-hidden="true">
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

        {/* Sem antigos integrantes (ou sem dados), o título ficava sozinho na
            página, anunciando uma seção que não existe. */}
        {selectedFilter === 'all' && formerMembers.length > 0 && (
          <FormerMembersSection
            heading={content.formerMembersHeading}
            members={formerMembers}
            portraitLabel={content.portraitLabel}
            openLabel={detailsLabels.openDetails}
            shouldReduceMotion={shouldReduceMotion}
            onOpen={openDetails}
          />
        )}
      </div>

      <PeopleMemberDetailsOverlay
        member={openedMember}
        details={openedDetails}
        locale={locale}
        portraitLabel={content.portraitLabel}
        shouldReduceMotion={shouldReduceMotion}
        onClose={closeDetails}
      />
    </section>
  );
}

export default comMovimento(PeopleDirectory);
