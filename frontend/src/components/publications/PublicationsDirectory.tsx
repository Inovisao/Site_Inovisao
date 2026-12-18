import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import { useMemo, useState } from 'react';
import type { PublicationsTranslations } from '../../i18n/translations';
import type { Locale } from '../../i18n/config';
import type { Publication, PublicationKind } from '../../types/content';
import { fetchPublications } from '../../lib/strapi';
import { useStrapiResource } from '../../lib/useStrapiResource';
import DataState from '../common/DataState';
import { memberAnchorId } from '../people/memberAnchor';
import { comMovimento } from '../motion/ComMovimento';

interface PublicationsDirectoryProps {
  content: PublicationsTranslations;
  locale: Locale;
}

// Traço de cada tipo de publicação, no mesmo desenho dos ícones do site
// (viewBox 24, fill none, stroke currentColor).
function KindGlyph({ kind }: { kind: PublicationKind }) {
  if (kind === 'journal') {
    return (
      <>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 6.5A1.5 1.5 0 0 1 5.5 5h9A1.5 1.5 0 0 1 16 6.5v11H5.5A1.5 1.5 0 0 1 4 16z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M16 8.5h2.5A1.5 1.5 0 0 1 20 10v6a1.5 1.5 0 0 1-1.5 1.5H16" />
        <path strokeLinecap="round" d="M7 9h6M7 12h6M7 15h4" />
      </>
    );
  }

  if (kind === 'conference') {
    return (
      <>
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 5.5h14v8H5z" />
        <path strokeLinecap="round" d="M12 13.5v3M8.5 19.5 12 16.5l3.5 3" />
      </>
    );
  }

  if (kind === 'thesis') {
    return (
      <>
        <path strokeLinecap="round" strokeLinejoin="round" d="m3 8.5 9-4.5 9 4.5-9 4.5z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M7 10.8v4.4c2.9 1.8 7.1 1.8 10 0v-4.4" />
        <path strokeLinecap="round" d="M20.5 9v5" />
      </>
    );
  }

  if (kind === 'chapter') {
    return (
      <>
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 5.5h5.2c1 0 1.8.8 1.8 1.8V19a2.2 2.2 0 0 0-2.2-1.6H5z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 5.5h-5.2c-1 0-1.8.8-1.8 1.8V19a2.2 2.2 0 0 1 2.2-1.6H19z" />
      </>
    );
  }

  return (
    <>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M13.5 4.5H7.2A1.7 1.7 0 0 0 5.5 6.2v11.6a1.7 1.7 0 0 0 1.7 1.7h9.6a1.7 1.7 0 0 0 1.7-1.7V9.5z"
      />
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5v5h5" />
    </>
  );
}

const getInitials = (name: string) =>
  name
    .replace(/^(?:(?:Prof|Dr|Dra|Profa)\.\s*)+/i, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

/**
 * Lista pública de publicações. Mesma estrutura do diretório de Projetos: os
 * dados vêm do Strapi (só o que a auditoria aprovou), o filtro por tipo vive no
 * estado da ilha e a lista é agrupada por ano, do mais recente para o mais
 * antigo — a leitura natural de uma produção acadêmica.
 */
function PublicationsDirectory({ content, locale }: PublicationsDirectoryProps) {
  const [selectedKind, setSelectedKind] = useState<PublicationKind | 'all'>('all');
  const shouldReduceMotion = useReducedMotion();

  const { data, status, reload } = useStrapiResource(() => fetchPublications(locale), [locale]);
  const publications = useMemo<Publication[]>(() => data ?? [], [data]);

  const visible = useMemo(
    () => (selectedKind === 'all' ? publications : publications.filter((item) => item.kind === selectedKind)),
    [publications, selectedKind],
  );

  // Agrupamento por ano; publicações sem ano ficam no fim, sob um grupo próprio.
  const groups = useMemo(() => {
    const byYear = new Map<number | null, Publication[]>();
    for (const publication of visible) {
      const list = byYear.get(publication.year) ?? [];
      list.push(publication);
      byYear.set(publication.year, list);
    }

    return [...byYear.entries()].sort(([a], [b]) => {
      if (a === null) return 1;
      if (b === null) return -1;
      return b - a;
    });
  }, [visible]);

  const kindLabel = (kind: PublicationKind) => content.filters.find((filter) => filter.id === kind)?.label ?? '';

  return (
    <section className="bg-white px-5 pb-12 pt-7 sm:px-8 sm:pt-8" aria-labelledby="publications-directory-heading">
      <div className="mx-auto max-w-[1100px]">
        <h2 id="publications-directory-heading" className="sr-only">
          {content.directoryHeading}
        </h2>

        <div className="flex flex-wrap justify-center gap-3 sm:gap-5" role="toolbar" aria-label={content.filterLabel}>
          {content.filters.map((filter) => {
            const isSelected = selectedKind === filter.id;
            return (
              <button
                type="button"
                key={filter.id}
                aria-pressed={isSelected}
                onClick={() => setSelectedKind(filter.id)}
                className={`min-h-11 rounded-full px-5 py-2.5 text-sm font-semibold transition duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202863] focus-visible:ring-offset-2 sm:px-7 ${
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
          {status === 'ready' ? content.resultsLabel.replace('{count}', String(visible.length)) : ''}
        </p>

        {status !== 'ready' && <DataState status={status} labels={content.states} onRetry={reload} />}

        <div className="mt-10">
          <AnimatePresence mode="popLayout" initial={false}>
            {groups.map(([year, items]) => (
              <m.section
                key={year ?? 'sem-ano'}
                layout={!shouldReduceMotion}
                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                transition={{ duration: shouldReduceMotion ? 0.12 : 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="mb-10 last:mb-0"
                aria-label={year === null ? content.filters[0].label : String(year)}
              >
                {/* O ano é o eixo da lista: fica fixo à esquerda enquanto o grupo rola. */}
                <div className="border-b border-[#202863]/10 pb-2">
                  <h3 className="text-2xl font-bold tabular-nums text-[#101d70]">{year ?? '—'}</h3>
                </div>

                <ul>
                  {items.map((publication, index) => (
                    <m.li
                      key={publication.id}
                      layout={!shouldReduceMotion}
                      initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: shouldReduceMotion ? 0.12 : 0.3,
                        ease: [0.22, 1, 0.36, 1],
                        delay: shouldReduceMotion ? 0 : Math.min(index * 0.04, 0.2),
                      }}
                      className="group/publication flex gap-4 border-b border-[#202863]/8 py-5 last:border-b-0"
                    >
                      <span
                        className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#dfe9ff] text-[#2f6be6] transition-transform duration-300 ease-out motion-safe:group-hover/publication:scale-105"
                        aria-hidden="true"
                      >
                        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
                          <KindGlyph kind={publication.kind} />
                        </svg>
                      </span>

                      <div className="min-w-0 flex-1">
                        <span className="inline-flex rounded-full bg-[#f4f6fb] px-2.5 py-0.5 text-[0.68rem] font-bold uppercase tracking-wide text-[#202863]">
                          {kindLabel(publication.kind)}
                        </span>

                        <h4 className="mt-2 text-[1.05rem] font-bold leading-snug text-[#101d70]">
                          {publication.url ? (
                            <a
                              href={publication.url}
                              target="_blank"
                              rel="noreferrer"
                              className="rounded-sm transition-colors duration-200 hover:text-[#2f6be6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202863] focus-visible:ring-offset-2"
                            >
                              {publication.title}
                            </a>
                          ) : (
                            publication.title
                          )}
                        </h4>

                        {publication.authors && (
                          <p className="mt-1.5 text-sm leading-relaxed text-[#40527a]">{publication.authors}</p>
                        )}

                        {publication.venue && (
                          <p className="mt-1 text-sm italic leading-relaxed text-[#5a6a92]">{publication.venue}</p>
                        )}

                        {publication.abstract && (
                          <p className="mt-2.5 max-w-[70ch] text-sm leading-relaxed text-[#40527a]">{publication.abstract}</p>
                        )}

                        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
                          {publication.url && (
                            <a
                              href={publication.url}
                              target="_blank"
                              rel="noreferrer"
                              className="group/link inline-flex items-center gap-1.5 rounded-sm text-sm font-bold text-[#2f6be6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202863] focus-visible:ring-offset-2"
                            >
                              {content.labels.openLabel}
                              <svg
                                viewBox="0 0 24 24"
                                className="h-3.5 w-3.5 transition-transform duration-300 motion-safe:group-hover/link:-translate-y-0.5 motion-safe:group-hover/link:translate-x-0.5"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                aria-hidden="true"
                              >
                                <path strokeLinecap="round" strokeLinejoin="round" d="M7 17 17 7M9 7h8v8" />
                              </svg>
                            </a>
                          )}

                          {publication.doi && (
                            <a
                              href={`https://doi.org/${publication.doi.replace(/^https?:\/\/doi\.org\//i, '')}`}
                              target="_blank"
                              rel="noreferrer"
                              className="rounded-sm font-mono text-xs text-[#5a6a92] hover:text-[#202863] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202863] focus-visible:ring-offset-2"
                            >
                              {content.labels.doiLabel} {publication.doi}
                            </a>
                          )}
                        </div>

                        {publication.members.length > 0 && (
                          <ul className="mt-3 flex flex-wrap gap-2" aria-label={content.labels.membersLabel}>
                            {publication.members.map((member) => (
                              <li key={member.id}>
                                {/* Cada integrante leva ao cartão dele na página de Integrantes. */}
                                <a
                                  href={`${content.labels.membersHref}#${memberAnchorId(member.name)}`}
                                  // O nome visível precisa fazer parte do nome
                                  // acessível; a ação entra depois, só para leitores.
                                  className="flex items-center gap-2 rounded-full border border-[#202863]/10 bg-[#f8faff] py-1 pl-1 pr-3 transition hover:border-[#2f6be6]/40 hover:bg-[#eef3ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202863] focus-visible:ring-offset-2"
                                >
                                  <span
                                    aria-hidden="true"
                                    className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#dfe9ff] text-[10px] font-bold text-[#202863]"
                                  >
                                    {getInitials(member.name)}
                                  </span>
                                  <span className="text-xs font-semibold text-[#101d70]">{member.name}</span>
                                  <span className="sr-only">{content.labels.memberLinkLabel.replace('{name}', '')}</span>
                                </a>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </m.li>
                  ))}
                </ul>
              </m.section>
            ))}
          </AnimatePresence>
        </div>

        {status === 'ready' && visible.length === 0 && (
          <p className="mt-10 text-center text-slate-500">{content.emptyState}</p>
        )}
      </div>
    </section>
  );
}

export default comMovimento(PublicationsDirectory);
