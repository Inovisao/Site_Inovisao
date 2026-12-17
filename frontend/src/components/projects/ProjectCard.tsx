import { motion } from 'motion/react';
import type { ProjectItem } from '../../types/content';
import { CategoryGlyph, ProjectCover } from './ProjectsDirectory';

interface ProjectCardProps {
  project: ProjectItem;
  categoryLabel?: string;
  coverLabel: string;
  // Liga o cartão da lista ao do painel de detalhes: o motion leva um até o outro.
  layoutId?: string;
  openLabel?: string;
  // Com onOpen o cartão inteiro vira botão; sem, é só a apresentação do projeto.
  onOpen?: (trigger: HTMLButtonElement) => void;
}

/** Cartão de projeto, no mesmo desenho do cartão de integrante (PeopleMemberCard). */
export default function ProjectCard({ project, categoryLabel, coverLabel, layoutId, openLabel, onOpen }: ProjectCardProps) {
  const conteudo = (
    <>
      <ProjectCover
        project={project}
        coverLabel={coverLabel}
        className="aspect-[1.04/1] w-full ring-1 ring-inset ring-[#202863]/[0.06]"
        imageClassName="motion-safe:transition motion-safe:duration-500 motion-safe:ease-out motion-safe:group-hover/project:scale-[1.04]"
      />
      <span className="flex min-w-0 flex-1 flex-col px-3 pt-5 sm:px-4">
        {/* Título dentro de botão não chega ao leitor de tela como título: o nome do botão já o diz. */}
        <span className="text-[1.08rem] font-bold leading-snug text-[#101d70] [overflow-wrap:anywhere] sm:text-[1.16rem]">{project.title}</span>
        <span className="mt-1.5 text-[0.95rem] font-semibold leading-snug text-[#1256d8]">{categoryLabel}</span>
        {project.summary && (
          <span className="mt-2.5 line-clamp-4 text-[0.9rem] leading-relaxed text-[#53617c]">{project.summary}</span>
        )}
      </span>
    </>
  );
  const interior = 'flex h-full w-full flex-col rounded-xl p-3 pb-5 text-left';

  return (
    <motion.article
      layoutId={layoutId}
      className={`relative h-full rounded-xl border border-[#202863]/[0.08] bg-white shadow-[0_8px_22px_rgba(32,40,99,0.08)] ${
        onOpen
          ? 'group/project transition duration-300 ease-out hover:border-[#2f6be6]/30 hover:bg-[#fbfcff] hover:shadow-[0_22px_48px_rgba(32,40,99,0.16),0_0_0_4px_rgba(47,107,230,0.045)] motion-safe:hover:-translate-y-2 motion-safe:hover:scale-[1.015]'
          : ''
      }`}
    >
      {onOpen ? (
        <button
          type="button"
          onClick={(event) => onOpen(event.currentTarget)}
          className={`${interior} cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202863] focus-visible:ring-offset-2`}
        >
          {conteudo}
          {/* Sem aria-label: ele apagaria o título visível do nome acessível,
              e comando de voz deixaria de achar o projeto. */}
          <span className="sr-only">{openLabel}</span>
        </button>
      ) : (
        <div className={interior}>{conteudo}</div>
      )}

      <span
        className="pointer-events-none absolute -right-3 -top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-[#2f6be6] text-white shadow-[0_8px_18px_rgba(47,107,230,0.28)] motion-safe:transition motion-safe:duration-300 motion-safe:ease-out motion-safe:group-hover/project:-translate-y-1 motion-safe:group-hover/project:scale-105 sm:-right-4 sm:-top-4 sm:h-10 sm:w-10"
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
          <CategoryGlyph category={project.category} />
        </svg>
      </span>
    </motion.article>
  );
}
