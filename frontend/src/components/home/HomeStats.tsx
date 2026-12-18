import { m, useReducedMotion } from 'motion/react';
import { useMemo } from 'react';
import type { HomeTranslations } from '../../i18n/translations';
import type { Locale } from '../../i18n/config';
import { fetchMembers, fetchProjects } from '../../lib/strapi';
import { useStrapiResource } from '../../lib/useStrapiResource';
import AnimatedCount from '../common/AnimatedCount';
import { comMovimento } from '../motion/ComMovimento';

interface HomeStatsProps {
  content: HomeTranslations['stats'];
  locale: Locale;
}

/**
 * Faixa de números do laboratório. É a única parte azul-marinho fora do hero,
 * e serve de respiro entre os blocos brancos. Os contadores sobem quando a
 * faixa entra na tela (ver AnimatedCount).
 */
function HomeStats({ content, locale }: HomeStatsProps) {
  const shouldReduceMotion = useReducedMotion();

  // Números contados a partir do que está cadastrado — nada é digitado à mão.
  const { data } = useStrapiResource(
    async () => {
      const [projects, members] = await Promise.all([fetchProjects(locale), fetchMembers(locale)]);
      return { projects, members };
    },
    [locale],
  );

  const items = useMemo(() => {
    const members = data?.members ?? [];
    return [
      { id: 'projects', label: content.projectsLabel, value: data?.projects.length ?? 0 },
      { id: 'members', label: content.membersLabel, value: members.filter((member) => member.status === 'current').length },
      {
        id: 'formerMembers',
        label: content.formerMembersLabel,
        value: members.filter((member) => member.status === 'former').length,
      },
    ];
  }, [content.formerMembersLabel, content.membersLabel, content.projectsLabel, data]);

  return (
    <section className="relative overflow-hidden bg-inovisao-navy px-5 py-16 sm:px-8" aria-labelledby="home-stats-heading">
      {/* Malha de pontos: mesma textura das faixas de Integrantes e Projetos, aqui em branco. */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full text-white opacity-[0.07]" aria-hidden="true">
        <defs>
          <pattern id="home-stats-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="2" fill="currentColor" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#home-stats-dots)" />
      </svg>

      <div className="relative mx-auto max-w-[1432px]">
        <h2 id="home-stats-heading" className="text-center text-sm font-bold uppercase tracking-[0.2em] text-blue-200/80">
          {content.heading}
        </h2>

        <dl className="mt-10 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-3">
          {items.map((stat, index) => (
            <m.div
              key={stat.id}
              className="text-center"
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{
                duration: shouldReduceMotion ? 0.15 : 0.5,
                ease: 'easeOut',
                delay: shouldReduceMotion ? 0 : index * 0.08,
              }}
            >
              <dd className="text-5xl font-bold tabular-nums leading-none text-white sm:text-6xl">
                {/* Sem os dados ainda (ou sem servidor), zero seria mentira. */}
                {data ? <AnimatedCount value={stat.value} /> : <span aria-hidden="true">–</span>}
              </dd>
              <dt className="mt-3 text-sm font-medium text-blue-100/80">{stat.label}</dt>
            </m.div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export default comMovimento(HomeStats);
