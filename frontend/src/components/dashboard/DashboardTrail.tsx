import { motion, useReducedMotion } from 'motion/react';
import { useMemo, useState } from 'react';
import type { DashboardTranslations } from '../../i18n/translations';
import type { TrailStage, TrailStep } from '../../types/content';
import type { StrapiTrailStepEntity } from '../../lib/strapi';
import ManagePanel, { type FieldDef } from './DashboardManage';
import { CARD, FOCUS_RING, PANEL, SectionHeader } from './dashboardUi';

/**
 * Trilha de conhecimento. As etapas são definidas por quem coordena (Host e
 * coordenadores); cada integrante marca o próprio progresso, que fica só no
 * cadastro dele — não vai para o site e não devolve o cadastro para a fila.
 */

const STAGE_ORDER: TrailStage[] = ['onboarding', 'fundamentals', 'research', 'advanced'];


interface DashboardTrailProps {
  content: DashboardTranslations;
  steps: TrailStep[];
  // Ids das etapas concluídas pela pessoa logada.
  completed: string[];
  // Ausente para quem ainda não tem cadastro (o progresso vive no cadastro).
  onToggle?: (stepId: string, done: boolean) => Promise<void>;
  // Quem define as etapas (Host e coordenadores) ganha o formulário.
  canEdit: boolean;
  rawSteps: StrapiTrailStepEntity[];
  jwt: string;
  onChanged: () => void;
}

function StepGlyph({ kind }: { kind: TrailStep['kind'] }) {
  if (kind === 'video') {
    return (
      <>
        <rect x="3.5" y="6" width="17" height="12" rx="2.5" />
        <path strokeLinecap="round" strokeLinejoin="round" d="m10.5 9.5 4.5 2.5-4.5 2.5z" />
      </>
    );
  }
  if (kind === 'reading') {
    return (
      <>
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 5.5h5.2c1 0 1.8.8 1.8 1.8V19a2.2 2.2 0 0 0-2.2-1.6H5z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 5.5h-5.2c-1 0-1.8.8-1.8 1.8V19a2.2 2.2 0 0 1 2.2-1.6H19z" />
      </>
    );
  }
  if (kind === 'course') {
    return (
      <>
        <path strokeLinecap="round" strokeLinejoin="round" d="m3 9 9-5 9 5-9 5-9-5Z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M7 12v4.5c2.85 1.9 7.15 1.9 10 0V12" />
      </>
    );
  }
  if (kind === 'practice') {
    return (
      <>
        <path strokeLinecap="round" strokeLinejoin="round" d="m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14" />
      </>
    );
  }
  return <circle cx="12" cy="12" r="6.5" />;
}

export default function DashboardTrail({
  content,
  steps,
  completed,
  onToggle,
  canEdit,
  rawSteps,
  jwt,
  onChanged,
}: DashboardTrailProps) {
  const { trail } = content;
  const shouldReduceMotion = useReducedMotion();
  const [busyId, setBusyId] = useState<string | null>(null);

  const completedSet = useMemo(() => new Set(completed), [completed]);
  const done = steps.filter((step) => completedSet.has(step.id)).length;
  const percent = steps.length === 0 ? 0 : Math.round((done / steps.length) * 100);

  const byStage = useMemo(
    () =>
      STAGE_ORDER.map((stage) => ({
        stage,
        steps: steps.filter((step) => step.stage === stage).sort((a, b) => a.displayOrder - b.displayOrder),
      })).filter((group) => group.steps.length > 0),
    [steps],
  );

  const toggle = async (step: TrailStep) => {
    if (!onToggle) return;
    setBusyId(step.id);
    try {
      await onToggle(step.id, !completedSet.has(step.id));
    } finally {
      setBusyId(null);
    }
  };

  const stepFields: FieldDef[] = [
    { name: 'title', kind: 'text', required: true, translatable: true },
    {
      name: 'stage',
      kind: 'select',
      options: STAGE_ORDER.map((stage) => ({ value: stage, label: trail.stages[stage] })),
    },
    {
      name: 'kind',
      kind: 'select',
      options: (['video', 'reading', 'course', 'practice', 'other'] as const).map((kind) => ({
        value: kind,
        label: trail.kinds[kind],
      })),
    },
    { name: 'url', kind: 'text' },
    { name: 'description', kind: 'textarea', translatable: true },
    { name: 'displayOrder', kind: 'number' },
  ];

  return (
    <section id="dashboard-trail" className="scroll-mt-28" aria-labelledby="dashboard-trail-heading">
      <div className={`${CARD} grid gap-6 p-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center`}>
        <div>
          <SectionHeader id="dashboard-trail-heading" title={trail.heading} description={trail.paragraph} />

          {/* Barra de progresso geral, animada como a dos projetos. */}
          <div
            className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-[#202863]/10"
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={trail.heading}
          >
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-[#2f6be6] to-[#202863]"
              initial={false}
              animate={{ width: `${percent}%` }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.6, ease: 'easeOut' }}
            />
          </div>
        </div>

        {/* Três números da trilha: concluídas, restantes e percentual. */}
        <dl className="grid grid-cols-3 gap-6 border-t border-[#202863]/8 pt-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
          {[
            { value: done, label: trail.stats.done },
            { value: steps.length - done, label: trail.stats.remaining },
            { value: `${percent}%`, label: trail.stats.percent },
          ].map((stat) => (
            <div key={stat.label} className="text-center lg:min-w-[5.5rem] lg:text-left">
              <dd className="text-3xl font-bold tabular-nums leading-none text-[#101d70]">{stat.value}</dd>
              <dt className="mt-1.5 text-[0.66rem] font-bold uppercase tracking-[0.14em] text-[#8894b4]">{stat.label}</dt>
            </div>
          ))}
        </dl>
      </div>

      {steps.length === 0 ? (
        <p className={`${PANEL} mt-6 text-center text-sm text-slate-500`}>{trail.emptyState}</p>
      ) : (
        /* Uma linha do tempo por fase, apoiada no fundo: o trilho à esquerda se preenche conforme as etapas concluídas. */
        <div className="mt-5 grid gap-5 lg:grid-cols-2 2xl:grid-cols-4">
          {byStage.map((group, groupIndex) => {
            const groupDone = group.steps.filter((step) => completedSet.has(step.id)).length;
            const groupPercent = Math.round((groupDone / group.steps.length) * 100);
            return (
              <motion.section
                key={group.stage}
                className={`${CARD} p-6`}
                aria-label={trail.stages[group.stage]}
                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: shouldReduceMotion ? 0.12 : 0.5, ease: [0.22, 1, 0.36, 1], delay: shouldReduceMotion ? 0 : groupIndex * 0.08 }}
              >
                <div className="flex items-baseline justify-between gap-3 border-b border-[#202863]/10 pb-2">
                  <h3 className="text-[0.7rem] font-bold uppercase tracking-[0.18em] text-[#8894b4]">
                    <span className="mr-2 text-[#2f6be6]">{String(groupIndex + 1).padStart(2, '0')}</span>
                    {trail.stages[group.stage]}
                  </h3>
                  <span className="text-xs font-semibold tabular-nums text-[#5a6a92]">{groupDone}/{group.steps.length}</span>
                </div>

                <div className="relative mt-2 pl-9">
                  {/* Trilho: base clara e, por cima, o preenchimento que cresce até o percentual concluído. */}
                  <span aria-hidden="true" className="absolute bottom-4 left-[0.8rem] top-4 w-[3px] rounded-full bg-[#202863]/10" />
                  <motion.span
                    aria-hidden="true"
                    className="absolute left-[0.8rem] top-4 w-[3px] origin-top rounded-full bg-gradient-to-b from-[#2f6be6] to-[#202863]"
                    style={{ height: 'calc(100% - 2rem)' }}
                    initial={false}
                    animate={{ scaleY: groupPercent / 100 }}
                    transition={{ duration: shouldReduceMotion ? 0 : 0.8, ease: [0.22, 1, 0.36, 1] }}
                  />

                  <ol>
                    {group.steps.map((step) => {
                      const isDone = completedSet.has(step.id);
                      return (
                        <li key={step.id} className="relative flex items-start gap-3 py-3">
                          {/* Nó sobre o trilho: vira um botão de concluir/desfazer. */}
                          <button
                            type="button"
                            disabled={!onToggle || busyId === step.id}
                            onClick={() => void toggle(step)}
                            aria-pressed={isDone}
                            aria-label={isDone ? trail.undoLabel : trail.completeLabel}
                            title={isDone ? trail.undoLabel : trail.completeLabel}
                            className={`absolute -left-9 top-3 grid h-7 w-7 place-items-center rounded-full border-2 transition duration-300 ease-out disabled:opacity-50 motion-safe:hover:scale-110 ${FOCUS_RING} ${
                              isDone ? 'border-[#2f6be6] bg-[#2f6be6] text-white' : 'border-[#202863]/25 bg-[#f7f9fd] text-transparent hover:border-[#2f6be6]'
                            }`}
                          >
                            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
                              {/* O traço do "certo" se desenha quando a etapa é concluída. */}
                              <motion.path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="m5 12.5 4.5 4.5L19 7.5"
                                initial={false}
                                animate={{ pathLength: isDone ? 1 : 0, opacity: isDone ? 1 : 0 }}
                                transition={{ duration: shouldReduceMotion ? 0 : 0.35, ease: 'easeOut' }}
                              />
                            </svg>
                          </button>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className={`text-[0.95rem] font-bold leading-snug transition-colors duration-300 ${isDone ? 'text-[#5a6a92]' : 'text-[#101d70]'}`}>
                                {step.title}
                              </p>
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#eaf0fb] px-2 py-0.5 text-[0.62rem] font-bold uppercase tracking-wide text-[#202863]">
                                <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                                  <StepGlyph kind={step.kind} />
                                </svg>
                                {trail.kinds[step.kind]}
                              </span>
                            </div>
                            {step.description && <p className="mt-1 text-xs leading-relaxed text-[#40527a]">{step.description}</p>}
                            {step.url && (
                              <a
                                href={step.url}
                                target="_blank"
                                rel="noreferrer"
                                className={`group/link mt-1.5 inline-flex items-center gap-1 rounded-sm text-xs font-bold text-[#2f6be6] ${FOCUS_RING}`}
                              >
                                {trail.openLabel}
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
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              </motion.section>
            );
          })}
        </div>
      )}

      {canEdit ? (
        <div className={`${PANEL} mt-6`}>
          <ManagePanel
            collection="trail-steps"
            labels={content.manage}
            formLabels={content.manage.trailSteps}
            stateLabels={content.states}
            fields={stepFields}
            rows={rawSteps.map((step) => ({ documentId: step.documentId, label: step.title }))}
            entityById={new Map(rawSteps.map((step) => [step.documentId, step as unknown as Record<string, unknown>]))}
            jwt={jwt}
            onChanged={onChanged}
          />
        </div>
      ) : (
        <p className="mt-4 text-xs text-[#8894b4]">{trail.manageHint}</p>
      )}
    </section>
  );
}
