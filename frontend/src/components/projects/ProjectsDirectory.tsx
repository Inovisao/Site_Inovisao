import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ProjectsTranslations } from '../../i18n/translations';
import type { Locale } from '../../i18n/config';
import type { Member, ProjectCategory, ProjectItem } from '../../types/content';
import { fetchMembers, fetchProjects } from '../../lib/strapi';
import { useImagem } from '../../lib/useImagem';
import { useStrapiResource } from '../../lib/useStrapiResource';
import DataState from '../common/DataState';
import { memberAnchorId } from '../people/memberAnchor';

interface ProjectsDirectoryProps {
  content: ProjectsTranslations;
  locale: Locale;
}

// Traço de cada categoria, usado no selo do cartão e na capa provisória:
// alvo (visão computacional), documento (artigos PIBIC), gráfico (pesquisa
// aplicada) e rede (extensão).
export function CategoryGlyph({ category }: { category: ProjectCategory }) {
  if (category === 'pibicArticles') {
    return (
      <>
        <path strokeLinecap="round" strokeLinejoin="round" d="M13 3H7.5A1.5 1.5 0 0 0 6 4.5v15A1.5 1.5 0 0 0 7.5 21h9a1.5 1.5 0 0 0 1.5-1.5V8z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M13 3v5h5" />
        <path strokeLinecap="round" d="M9 13h6M9 16.5h4" />
      </>
    );
  }

  if (category === 'appliedResearch') {
    return (
      <>
        <path strokeLinecap="round" d="M4 19h16" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M7 15.5v1.5M11 11v6M15 13.5v3.5M19 8v9" />
      </>
    );
  }

  if (category === 'extension') {
    return (
      <>
        <circle cx="17.5" cy="6" r="2.5" />
        <circle cx="17.5" cy="18" r="2.5" />
        <circle cx="6.5" cy="12" r="2.5" />
        <path strokeLinecap="round" d="m8.8 10.9 6.4-3.4M8.8 13.1l6.4 3.4" />
      </>
    );
  }

  return (
    <>
      <circle cx="12" cy="12" r="3.25" />
      <path strokeLinecap="round" d="M12 3v3M12 18v3M3 12h3M18 12h3" />
      <circle cx="12" cy="12" r="8" opacity="0.55" />
    </>
  );
}

function ProjectBadge({ category }: { category: ProjectCategory }) {
  return (
    <span
      className="absolute right-4 top-4 grid h-7 w-7 place-items-center rounded-full bg-[#2f6be6] text-white shadow-[0_6px_14px_rgba(47,107,230,0.24)] sm:h-8 sm:w-8"
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
        <CategoryGlyph category={category} />
      </svg>
    </span>
  );
}

interface ProjectCoverProps {
  project: ProjectItem;
  coverLabel: string;
  // Tamanho da capa: muda entre o cartão e o painel, e é justamente essa
  // diferença que a animação percorre.
  className: string;
  // Liga a capa do cartão à do painel: com o mesmo id, o motion transporta uma
  // até a outra. Fica indefinido quando o sistema pede menos movimento.
  layoutId?: string;
}

/**
 * Capa do projeto, compartilhada pelo cartão e pelo painel de detalhes. Os dois
 * precisam renderizar exatamente o mesmo conteúdo para o transporte parecer
 * contínuo — por isso este componente, e não duas marcações separadas.
 */
export function ProjectCover({ project, coverLabel, className, layoutId }: ProjectCoverProps) {
  const capa = useImagem(project.image);
  return (
    <motion.div
      layoutId={layoutId}
      className={`relative shrink-0 overflow-hidden rounded-xl bg-[#eef3ff] ${className}`}
    >
      {capa.src ? (
        <img
          {...capa}
          alt={coverLabel.replace('{title}', project.title)}
          className="h-full w-full object-cover"
          style={{ objectPosition: project.imagePosition ?? 'center' }}
          loading="lazy"
          decoding="async"
        />
      ) : (
        // Capa provisória, no mesmo padrão do retrato sem foto em PeopleDirectory:
        // fundo azul do laboratório com o traço da categoria ao centro.
        <div
          role="img"
          aria-label={coverLabel.replace('{title}', project.title)}
          className="grid h-full w-full place-items-center bg-[linear-gradient(145deg,rgba(32,40,99,0.10),rgba(47,107,230,0.20))]"
        >
          <span className="logo-icon absolute inset-x-5 top-5 h-12 text-[#202863] opacity-[0.12] sm:inset-x-8 sm:top-6" aria-hidden="true" />
          <span className="relative grid h-16 w-16 place-items-center rounded-full border border-white/80 bg-white/70 text-[#202863] shadow-sm">
            <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <CategoryGlyph category={project.category} />
            </svg>
          </span>
        </div>
      )}
    </motion.div>
  );
}

export default function ProjectsDirectory({ content, locale }: ProjectsDirectoryProps) {
  const [selectedCategory, setSelectedCategory] = useState<ProjectCategory | 'all'>('all');
  // Título do projeto aberto no painel de detalhes (null = painel fechado).
  const [openedProjectId, setOpenedProjectId] = useState<string | null>(null);
  const shouldReduceMotion = useReducedMotion();
  // Guarda o cartão que abriu o painel, para devolver o foco ao fechá-lo.
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  // Botões dos filtros: a barra é uma parada única no Tab e as setas andam entre
  // as opções, como manda o papel "toolbar".
  const filterRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // Projetos e integrantes cadastrados no painel. A equipe de cada projeto sai
  // do vínculo entre os dois, então cargo e área nunca ficam desatualizados.
  const { data, status, reload } = useStrapiResource(
    async () => {
      const [projects, members] = await Promise.all([fetchProjects(locale), fetchMembers(locale)]);
      return { projects, members };
    },
    [locale],
  );
  const allProjects = useMemo<ProjectItem[]>(() => data?.projects ?? [], [data]);
  const allMembers = useMemo<Member[]>(() => data?.members ?? [], [data]);

  const projects = useMemo(
    () =>
      selectedCategory === 'all'
        ? allProjects
        : allProjects.filter((project) => project.category === selectedCategory),
    [allProjects, selectedCategory],
  );

  // Rótulo exibido sob o título do cartão: vem dos próprios filtros, para que
  // categoria e filtro nunca fiquem com textos diferentes.
  const categoryLabels = useMemo(
    () => new Map(content.filters.map((filter) => [filter.id, filter.label])),
    [content.filters],
  );

  // Índice dos integrantes pelo id do cadastro, para achar cargo em O(1).
  const membersById = useMemo(() => new Map(allMembers.map((member) => [member.id, member])), [allMembers]);

  const openedProject = openedProjectId
    ? (allProjects.find((project) => project.id === openedProjectId) ?? null)
    : null;

  // "?project=<id>" abre um projeto específico: o id é o documentId do cadastro.
  useEffect(() => {
    const projectId = new URLSearchParams(window.location.search).get('project');
    if (projectId && allProjects.some((project) => project.id === projectId)) {
      setOpenedProjectId(projectId);
    }
  }, [allProjects]);

  // Enquanto o painel está aberto: Esc fecha, o foco fica preso dentro dele
  // (Tab não escapa para a página atrás) e a página atrás não rola junto.
  useEffect(() => {
    if (!openedProject) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenedProjectId(null);
        return;
      }

      if (event.key !== 'Tab') return;

      const focusables = dialogRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusables?.length) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (event.shiftKey && (active === first || !dialogRef.current?.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);
    closeButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openedProject]);

  const closeDetails = () => {
    setOpenedProjectId(null);
    lastTriggerRef.current?.focus();
  };

  // Com "reduzir movimento" ativo o painel apenas aparece: sem transporte da capa.
  const coverLayoutId = (project: ProjectItem) =>
    shouldReduceMotion ? undefined : `project-cover-${project.title}`;

  return (
    <section className="bg-white px-5 pb-9 pt-7 sm:px-8 sm:pt-8 lg:pb-12" aria-labelledby="projects-directory-heading">
      <div className="mx-auto max-w-[1432px]">
        <h2 id="projects-directory-heading" className="sr-only">
          {content.directoryHeading}
        </h2>

        <div className="flex flex-wrap justify-center gap-3 sm:gap-5" role="toolbar" aria-label={content.filterLabel}>
          {content.filters.map((filter, index) => {
            const isSelected = selectedCategory === filter.id;
            return (
              <button
                type="button"
                key={filter.id}
                ref={(node) => {
                  filterRefs.current[index] = node;
                }}
                aria-pressed={isSelected}
                // Roving tabindex: só a opção ativa recebe o Tab; as setas movem entre elas.
                tabIndex={isSelected ? 0 : -1}
                onKeyDown={(event) => {
                  const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
                  if (!step) return;
                  event.preventDefault();
                  const next = (index + step + content.filters.length) % content.filters.length;
                  setSelectedCategory(content.filters[next].id);
                  filterRefs.current[next]?.focus();
                }}
                onClick={() => setSelectedCategory(filter.id)}
                className={`relative isolate min-h-11 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202863] focus-visible:ring-offset-2 sm:min-w-[126px] sm:px-7 ${
                  isSelected
                    ? 'text-white'
                    : 'bg-[#f4f6fb] text-[#202863] shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] hover:bg-[#eaf0fb]'
                }`}
              >
                {/* fundo da opção ativa: um só elemento que desliza de um filtro ao outro */}
                {isSelected && (
                  <motion.span
                    layoutId={shouldReduceMotion ? undefined : 'projects-filter-pill'}
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 rounded-full bg-[#202863] shadow-[0_8px_20px_rgba(32,40,99,0.20)]"
                    transition={{ type: 'spring', stiffness: 420, damping: 38 }}
                  />
                )}
                {filter.label}
              </button>
            );
          })}
        </div>

        <p className="sr-only" aria-live="polite">
          {status === 'ready' ? content.resultsLabel.replace('{count}', String(projects.length)) : ''}
        </p>

        {status !== 'ready' && <DataState status={status} labels={content.states} onRetry={reload} />}

        <div className="mx-auto mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3 xl:gap-x-8 xl:gap-y-6">
          <AnimatePresence mode="popLayout" initial={false}>
            {projects.map((project) => (
              <motion.article
                layout={!shouldReduceMotion}
                key={project.id}
                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.985 }}
                transition={{ duration: shouldReduceMotion ? 0.12 : 0.24, ease: 'easeOut' }}
                // O leve subir do hover é do motion, não do CSS: as duas coisas
                // escrevem em transform, e a classe do Tailwind era descartada
                // sempre que a animação de layout estava rodando.
                whileHover={shouldReduceMotion ? undefined : { y: -3 }}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.99 }}
                className="group relative min-h-[164px] overflow-hidden rounded-xl border border-[#202863]/[0.09] bg-white shadow-[0_6px_20px_rgba(32,40,99,0.09)] transition-shadow duration-200 ease-out hover:shadow-[0_13px_30px_rgba(32,40,99,0.13)] sm:min-h-[182px]"
              >
                {/* O cartão inteiro é o gatilho do painel: um botão só, para o teclado ter uma parada por projeto. */}
                <button
                  type="button"
                  onClick={(event) => {
                    lastTriggerRef.current = event.currentTarget;
                    setOpenedProjectId(project.id);
                  }}
                  /* Sem aria-label: ele apagava o título visível do nome
                     acessível, e quem usa comando de voz falava o nome do
                     projeto sem efeito. A ação vai como texto só para leitores. */
                  className="flex h-full w-full items-stretch p-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#202863]"
                >
                  <span className="sr-only">{content.details.openLabel.replace('{title}', project.title)}</span>
                  <ProjectCover
                    project={project}
                    coverLabel={content.coverLabel}
                    layoutId={coverLayoutId(project)}
                    className="h-[138px] w-[130px] sm:h-[158px] sm:w-[158px]"
                  />

                  <div className="flex min-w-0 flex-1 flex-col justify-center px-4 py-2 pr-7 sm:px-6">
                    <h3 className="text-[1.06rem] font-bold leading-snug text-[#101d70] sm:text-[1.18rem]">
                      {project.title}
                    </h3>
                    <p className="mt-1 text-[0.95rem] font-semibold leading-snug text-[#1256d8]">
                      {categoryLabels.get(project.category)}
                    </p>
                    <p className="mt-2 max-w-[240px] text-[0.92rem] leading-relaxed text-[#53617c]">{project.summary}</p>
                  </div>
                </button>

                <ProjectBadge category={project.category} />
              </motion.article>
            ))}
          </AnimatePresence>
        </div>

        {status === 'ready' && projects.length === 0 && (
          <p className="mt-10 text-center text-slate-500">{content.emptyState}</p>
        )}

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

      {/* Painel de detalhes: a capa do cartão é transportada para cá pela animação. */}
      <AnimatePresence>
        {openedProject && (
          <motion.div
            key="project-details"
            className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {/* Fundo escurecido: clicar fora fecha o painel. */}
            <div className="absolute inset-0 bg-[#0b1233]/55 backdrop-blur-sm" onClick={closeDetails} aria-hidden="true" />

            <motion.div
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="project-details-title"
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.985 }}
              transition={{ duration: shouldReduceMotion ? 0.12 : 0.26, ease: 'easeOut' }}
              // Rolagem própria: a lista de destaques deixa o conteúdo mais alto que o do cartão.
              className="relative z-10 max-h-[90vh] w-full max-w-[680px] overflow-y-auto rounded-2xl bg-white p-6 shadow-[0_24px_60px_rgba(11,18,51,0.32)] sm:p-8"
            >
              <button
                ref={closeButtonRef}
                type="button"
                onClick={closeDetails}
                aria-label={content.details.close}
                className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full text-[#53617c] transition hover:bg-[#f4f6fb] hover:text-[#202863] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202863] focus-visible:ring-offset-2"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                  <path strokeLinecap="round" d="m6 6 12 12M18 6 6 18" />
                </svg>
              </button>

              <div className="flex flex-col gap-6 sm:flex-row">
                <ProjectCover
                  project={openedProject}
                  coverLabel={content.coverLabel}
                  layoutId={coverLayoutId(openedProject)}
                  className="h-[190px] w-full sm:h-[190px] sm:w-[186px]"
                />

                <div className="min-w-0 flex-1">
                  <h3 id="project-details-title" className="pr-8 text-2xl font-bold leading-snug text-[#101d70]">
                    {openedProject.title}
                  </h3>
                  <p className="mt-1 font-semibold leading-snug text-[#1256d8]">
                    {categoryLabels.get(openedProject.category)}
                  </p>

                  <dl className="mt-5 space-y-4 text-[0.94rem]">
                    <div>
                      <dt className="text-xs font-bold uppercase tracking-wide text-[#8390ab]">{content.details.aboutLabel}</dt>
                      <dd className="mt-1.5 leading-relaxed text-[#40527a]">{openedProject.description}</dd>
                    </div>
                    <div hidden={openedProject.highlights.length === 0}>
                      <dt className="text-xs font-bold uppercase tracking-wide text-[#8390ab]">{content.details.highlightsLabel}</dt>
                      <dd className="mt-2">
                        <ul className="space-y-1.5 text-[#40527a]">
                          {openedProject.highlights.map((highlight) => (
                            <li key={highlight} className="flex gap-2.5">
                              <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2f6be6]" />
                              {highlight}
                            </li>
                          ))}
                        </ul>
                      </dd>
                    </div>

                    {/*
                      Equipe: os nomes vêm da mesma lista da página de Integrantes,
                      então cargo e área nunca ficam desatualizados aqui — e cada
                      um leva para lá.
                    */}
                    <div hidden={openedProject.team.length === 0}>
                      <dt className="text-xs font-bold uppercase tracking-wide text-[#8390ab]">{content.details.teamLabel}</dt>
                      <dd className="mt-2">
                        <ul className="flex flex-wrap gap-2">
                          {openedProject.team.map((teamMember) => {
                            const member = membersById.get(teamMember.id);
                            const label = member?.name ?? teamMember.name;
                            // Com o integrante na lista, o link cai direto no cartão
                            // dele; sem, leva ao topo da página de Integrantes.
                            const href = member
                              ? `${content.details.teamHref}#${memberAnchorId(member.name)}`
                              : content.details.teamHref;
                            return (
                              <li key={teamMember.id}>
                                <a
                                  href={href}
                                  aria-label={content.details.teamLinkLabel.replace('{name}', label)}
                                  className="flex items-center gap-2 rounded-full border border-[#202863]/10 bg-[#f8faff] py-1.5 pl-1.5 pr-3.5 transition hover:border-[#2f6be6]/40 hover:bg-[#eef3ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202863] focus-visible:ring-offset-2"
                                >
                                  <span
                                    aria-hidden="true"
                                    className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#dfe9ff] text-[11px] font-bold text-[#202863]"
                                  >
                                    {label
                                      .replace(/^(?:(?:Prof|Dr|Dra|Profa)\.\s*)+/i, '')
                                      .split(' ')
                                      .slice(0, 2)
                                      .map((part) => part[0])
                                      .join('')
                                      .toUpperCase()}
                                  </span>
                                  <span className="min-w-0">
                                    <span className="block text-[0.84rem] font-semibold leading-tight text-[#101d70]">{label}</span>
                                    {member && (
                                      <span className="block text-[0.74rem] leading-tight text-[#53617c]">
                                        {member.status === 'current' ? member.role : ''}
                                      </span>
                                    )}
                                  </span>
                                </a>
                              </li>
                            );
                          })}
                        </ul>
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
