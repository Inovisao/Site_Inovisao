import { motion, useReducedMotion } from 'motion/react';
import type { Locale } from '../../i18n/config';
import type { DashboardTranslations } from '../../i18n/translations';
import type { LabEvent } from '../../types/content';
import { DashboardGlyph } from './dashboardIcons';
import { Avatar, CountPill, FOCUS_RING, Panel, ProgressRing, ROW, Reveal } from './dashboardUi';

/*
 * Blocos da Visão Geral iguais para os três perfis (integrante, coordenador e
 * Host): quem é a pessoa, o que espera por ela e a agenda do laboratório. Só o
 * conteúdo muda; o lugar e a forma são os mesmos em todos os painéis.
 */

// tela: seção do painel aonde o passo leva.
export interface NextStep {
  id: string;
  label: string;
  view: string;
}

export function GreetingBar({
  greeting,
  name,
  image,
  roleLabel,
  details,
  trailPercent,
  trailLabel,
}: {
  greeting: string;
  name: string;
  image?: string;
  roleLabel: string;
  details: string[];
  // Nulo quando a trilha não se aplica à pessoa (sem cadastro, sem etapas).
  trailPercent: number | null;
  trailLabel: string;
}) {
  const shouldReduceMotion = useReducedMotion();
  const foto = <Avatar name={name} image={image} size={60} className="ring-2 ring-white" />;
  return (
    <motion.div
      className="mb-6 flex min-w-0 items-center gap-4"
      initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: shouldReduceMotion ? 0.12 : 0.5, ease: [0.22, 1, 0.36, 1] }}
    >
      {trailPercent === null ? (
        foto
      ) : (
        <ProgressRing percent={trailPercent} size={76} label={trailLabel}>
          {foto}
        </ProgressRing>
      )}
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="min-w-0 max-w-full break-words text-lg font-bold leading-snug text-[#101d70]">{greeting}</p>
          <span className="rounded-full bg-[#eaf0fb] px-2.5 py-0.5 text-[0.68rem] font-bold uppercase tracking-wide text-[#202863]">
            {roleLabel}
          </span>
        </div>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-sm text-[#5a6a92]">
          {details.map((detail) => (
            <span key={detail}>{detail}</span>
          ))}
          {trailPercent !== null && <span className="font-semibold text-[#2f6be6]">{trailLabel}</span>}
        </p>
      </div>
    </motion.div>
  );
}

export function NextStepsPanel({
  content,
  steps,
  onOpen,
  className,
}: {
  content: DashboardTranslations['nextSteps'];
  steps: NextStep[];
  onOpen: (view: string) => void;
  className: string;
}) {
  return (
    <Panel
      className={className}
      delay={0.12}
      icon={<DashboardGlyph icon="projects" />}
      id="dashboard-next-heading"
      title={content.heading}
      badge={<CountPill>{steps.length}</CountPill>}
    >
      {steps.length === 0 ? (
        <p className="text-sm text-[#5a6a92]">{content.allDone}</p>
      ) : (
        <ol>
          {steps.map((step, index) => (
            <li key={step.id}>
              <button
                type="button"
                onClick={() => onOpen(step.view)}
                className={`${ROW} w-[calc(100%+1.5rem)] flex-nowrap text-left ${FOCUS_RING}`}
              >
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#eaf0fb] text-[0.7rem] font-bold text-[#2f6be6]">
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1 text-sm font-semibold leading-snug text-[#101d70]">{step.label}</span>
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4 shrink-0 text-[#8894b4] transition-transform duration-300 motion-safe:group-hover/row:translate-x-1"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h13m0 0-5-5m5 5-5 5" />
                </svg>
              </button>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}

export function AgendaPanel({
  content,
  events,
  locale,
  className,
}: {
  content: DashboardTranslations['agenda'];
  events: LabEvent[];
  locale: Locale;
  className: string;
}) {
  return (
    <Panel
      className={className}
      delay={0.16}
      icon={<DashboardGlyph icon="events" />}
      id="dashboard-agenda-heading"
      title={content.heading}
      badge={<CountPill>{events.length}</CountPill>}
    >
      {events.length === 0 ? (
        <p className="text-sm text-[#5a6a92]">{content.emptyState}</p>
      ) : (
        <ul>
          {events.map((event, index) => {
            const date = new Date(event.startsAt);
            return (
              <Reveal as="li" key={event.id} delay={index * 0.06} className={`${ROW} flex-nowrap`}>
                <div className="flex w-12 shrink-0 flex-col items-center border-r border-[#202863]/10 pr-3 text-[#202863]">
                  <span className="text-xl font-bold leading-none tabular-nums">
                    {new Intl.DateTimeFormat(locale, { day: '2-digit' }).format(date)}
                  </span>
                  <span className="mt-1 text-[0.62rem] font-bold uppercase tracking-[0.14em] text-[#2f6be6]">
                    {new Intl.DateTimeFormat(locale, { month: 'short' }).format(date).replace('.', '')}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold leading-snug text-[#101d70]">{event.title}</p>
                  <p className="mt-1 text-xs font-medium text-[#8894b4]">
                    {new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(date)}
                    {event.place ? ` · ${event.place}` : ''}
                  </p>
                </div>
              </Reveal>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
