import { motion, useReducedMotion } from 'motion/react';
import { useMemo } from 'react';
import type { HomeTranslations, PeopleTranslations, ProjectsTranslations } from '../../i18n/translations';
import type { Locale } from '../../i18n/config';
import type { ProjectCategory, ProjectItem } from '../../types/content';
import { fetchMembers, fetchProjects } from '../../lib/strapi';
import { useStrapiResource } from '../../lib/useStrapiResource';
import DataState from '../common/DataState';
import { memberAnchorId } from '../people/memberAnchor';
import { CategoryGlyph, ProjectCover } from '../projects/ProjectsDirectory';

interface HomeFeaturedProps {
  content: HomeTranslations;
  // Rótulos das páginas internas (categorias, textos de estado): o conteúdo em
  // si vem do Strapi.
  projects: ProjectsTranslations;
  people: PeopleTranslations;
  locale: Locale;
}

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202863] focus-visible:ring-offset-2';

// Iniciais do integrante, sem títulos acadêmicos (mesma regra de PeopleMemberCard).
const getInitials = (name: string) =>
  name
    .replace(/^(Prof\.|Dr\.|Dra\.)\s+/i, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

/**
 * Blocos da Home que entram conforme a rolagem: frentes de pesquisa, projetos
 * em destaque e a prévia da equipe. Tudo vem do Strapi — dos mesmos cadastros
 * que alimentam as páginas de Projetos e Integrantes.
 */
export default function HomeFeatured({ content, projects, people, locale }: HomeFeaturedProps) {
  const shouldReduceMotion = useReducedMotion();

  // Projetos e integrantes cadastrados no painel.
  const { data, status, reload } = useStrapiResource(
    async () => {
      const [projectList, memberList] = await Promise.all([fetchProjects(locale), fetchMembers(locale)]);
      return { projects: projectList, members: memberList };
    },
    [locale],
  );

  const reveal = (delay = 0) => ({
    initial: shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 18 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: '-80px' },
    transition: {
      duration: shouldReduceMotion ? 0.15 : 0.5,
      ease: 'easeOut' as const,
      delay: shouldReduceMotion ? 0 : delay,
    },
  });

  const allProjects = useMemo<ProjectItem[]>(() => data?.projects ?? [], [data]);

  // Frentes de pesquisa: as categorias que realmente têm projetos cadastrados.
  const researchAreas = useMemo(() => {
    const counts = new Map<ProjectCategory, number>();
    for (const project of allProjects) {
      counts.set(project.category, (counts.get(project.category) ?? 0) + 1);
    }

    return projects.filters
      .filter((filter): filter is { id: ProjectCategory; label: string } => filter.id !== 'all')
      .filter((filter) => (counts.get(filter.id) ?? 0) > 0)
      .map((filter) => ({ id: filter.id, label: filter.label, count: counts.get(filter.id) ?? 0 }));
  }, [allProjects, projects.filters]);

  // Destaques marcados no cadastro; sem nenhum marcado, mostra os primeiros.
  const featuredProjects = useMemo(() => {
    const marked = allProjects.filter((project) => project.featured);
    return (marked.length > 0 ? marked : allProjects).slice(0, 3);
  }, [allProjects]);

  const previewMembers = useMemo(
    () => (data?.members ?? []).filter((member) => member.status === 'current').slice(0, content.team.previewCount),
    [content.team.previewCount, data],
  );

  return (
    <>
      <section className="bg-white px-5 py-20 sm:px-8" aria-labelledby="home-research-heading">
        <div className="mx-auto max-w-[1432px]">
          <motion.div className="mx-auto max-w-2xl text-center" {...reveal()}>
            <h2 id="home-research-heading" className="text-3xl font-bold text-[#101d70] sm:text-4xl">
              {content.research.heading}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#40527a] sm:text-lg">{content.research.paragraph}</p>
          </motion.div>

          {status !== 'ready' && <DataState status={status} labels={projects.states} onRetry={reload} />}

          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {researchAreas.map((area, index) => (
              <motion.article
                key={area.id}
                // Luz que segue o ponteiro dentro do cartão (styles/motion.css).
                data-spotlight=""
                className="group/area rounded-2xl border border-[#202863]/10 bg-[#f8faff] p-6 shadow-[0_6px_18px_rgba(32,40,99,0.05)] motion-safe:transition motion-safe:duration-300 motion-safe:ease-out motion-safe:hover:-translate-y-1.5 motion-safe:hover:border-[#2f6be6]/30 motion-safe:hover:shadow-[0_16px_34px_rgba(32,40,99,0.10)]"
                {...reveal(index * 0.08)}
              >
                <span
                  className="grid h-12 w-12 place-items-center rounded-full bg-[#dfe9ff] text-[#2f6be6] motion-safe:transition motion-safe:duration-300 motion-safe:ease-out motion-safe:group-hover/area:scale-105"
                  aria-hidden="true"
                >
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.7">
                    <CategoryGlyph category={area.id} />
                  </svg>
                </span>
                <h3 className="mt-5 text-lg font-bold leading-snug text-[#101d70]">{area.label}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#40527a]">
                  {content.research.countLabel.replace('{count}', String(area.count))}
                </p>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-[#202863]/10 bg-[#f7f9fd] px-5 py-20 sm:px-8" aria-labelledby="home-projects-heading">
        <div className="mx-auto max-w-[1432px]">
          <motion.div className="flex flex-wrap items-end justify-between gap-4" {...reveal()}>
            <div className="max-w-2xl">
              <h2 id="home-projects-heading" className="text-3xl font-bold text-[#101d70] sm:text-4xl">
                {content.featuredProjects.heading}
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#40527a] sm:text-lg">{content.featuredProjects.paragraph}</p>
            </div>
            <a
              href={content.featuredProjects.viewAllHref}
              className={`group/link inline-flex items-center gap-1.5 rounded-sm text-sm font-bold text-[#202863] ${FOCUS_RING}`}
            >
              {content.featuredProjects.viewAllLabel}
              <svg viewBox="0 0 24 24" className="h-4 w-4 motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover/link:translate-x-1" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h13m0 0-5-5m5 5-5 5" />
              </svg>
            </a>
          </motion.div>

          {status === 'ready' && featuredProjects.length === 0 && (
            <p className="mt-10 text-center text-slate-500">{projects.emptyState}</p>
          )}

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {featuredProjects.map((project, index) => (
              <motion.article key={project.id} {...reveal(index * 0.08)}>
                {/* O cartão inteiro abre o painel de detalhes daquele projeto na página de Projetos (?project=<id>). */}
                <a
                  href={`${content.featuredProjects.viewAllHref}?project=${encodeURIComponent(project.id)}`}
                  aria-label={projects.details.openLabel.replace('{title}', project.title)}
                  className={`group/project flex h-full flex-col rounded-2xl border border-[#202863]/10 bg-white p-3 shadow-[0_6px_18px_rgba(32,40,99,0.05)] motion-safe:transition motion-safe:duration-300 motion-safe:ease-out motion-safe:hover:-translate-y-1.5 motion-safe:hover:shadow-[0_18px_36px_rgba(32,40,99,0.12)] ${FOCUS_RING}`}
                >
                  <ProjectCover project={project} coverLabel={projects.coverLabel} className="aspect-[16/10] w-full" />
                  <div className="flex flex-1 flex-col px-3 pb-3 pt-5">
                    <h3 className="text-lg font-bold leading-snug text-[#101d70]">{project.title}</h3>
                    <p className="mt-3 flex-1 text-sm leading-relaxed text-[#40527a]">{project.summary}</p>
                    <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[#2f6be6]" aria-hidden="true">
                      {/* Rótulo da categoria vindo dos filtros da página de Projetos, já traduzido. */}
                      {projects.filters.find((filter) => filter.id === project.category)?.label}
                      <svg viewBox="0 0 24 24" className="h-4 w-4 motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover/project:translate-x-1" fill="none" stroke="currentColor" strokeWidth="2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h13m0 0-5-5m5 5-5 5" />
                      </svg>
                    </span>
                  </div>
                </a>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white px-5 py-20 sm:px-8" aria-labelledby="home-team-heading">
        <div className="mx-auto max-w-[1432px]">
          <motion.div className="mx-auto max-w-2xl text-center" {...reveal()}>
            <h2 id="home-team-heading" className="text-3xl font-bold text-[#101d70] sm:text-4xl">
              {content.team.heading}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#40527a] sm:text-lg">{content.team.paragraph}</p>
          </motion.div>

          {status === 'ready' && previewMembers.length === 0 && (
            <p className="mt-10 text-center text-slate-500">{people.emptyState}</p>
          )}

          <ul className="mt-12 grid grid-cols-2 justify-center gap-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-8">
            {previewMembers.map((member, index) => (
              <motion.li key={member.id} className="flex flex-col items-center text-center" {...reveal(index * 0.05)}>
                {/* Leva ao card da pessoa na página de Integrantes, pela âncora derivada do nome. */}
                <a
                  href={`${content.team.viewAllHref}#${memberAnchorId(member.name)}`}
                  className="group/member flex flex-col items-center rounded-xl p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202863] focus-visible:ring-offset-2"
                >
                <div className="relative h-20 w-20 overflow-hidden rounded-full bg-[#eef3ff] shadow-[0_8px_20px_rgba(32,40,99,0.10)] motion-safe:transition motion-safe:duration-300 motion-safe:ease-out motion-safe:hover:-translate-y-1">
                  {member.image ? (
                    <img
                      src={member.image}
                      alt={people.portraitLabel.replace('{name}', member.name)}
                      className="h-full w-full object-cover"
                      style={{ objectPosition: member.imagePosition ?? 'center' }}
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <span
                      role="img"
                      aria-label={people.portraitLabel.replace('{name}', member.name)}
                      className="grid h-full w-full place-items-center text-lg font-bold text-[#2f6be6]"
                    >
                      {getInitials(member.name)}
                    </span>
                  )}
                </div>
                <p className="mt-3 text-sm font-bold leading-snug text-[#101d70]">{member.name}</p>
                <p className="mt-1 text-xs leading-snug text-[#5a6a92]">
                  {member.status === 'current' ? member.role : ''}
                </p>
                </a>
              </motion.li>
            ))}
          </ul>

          <motion.div className="mt-12 text-center" {...reveal()}>
            <a
              href={content.team.viewAllHref}
              className={`inline-flex items-center rounded-md border border-[#202863] px-7 py-3 text-sm font-bold text-[#202863] transition hover:bg-[#202863] hover:text-white ${FOCUS_RING}`}
            >
              {content.team.viewAllLabel}
            </a>
          </motion.div>
        </div>
      </section>
    </>
  );
}
