import { m, useReducedMotion } from 'motion/react';
import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import type { Locale } from '../../i18n/config';
import type { DashboardTranslations } from '../../i18n/translations';
import type { TrailStep } from '../../types/content';
import type { StrapiTrailStepEntity } from '../../lib/strapi';
import ManagePanel, { type FieldDef } from './DashboardManage';
import { FOCUS_RING } from './dashboardUi';
import { Dropdown, Pagination } from './trail/CourseControls';
import TrailWelcomeCard from './trail/TrailWelcome';
import {
  COURSE_CATEGORIES,
  COURSE_DURATIONS,
  COURSE_LEVELS,
  COURSE_SORTS,
  COURSES_PER_PAGE,
  DEMO_COURSES,
  EMPTY_COURSE_QUERY,
  TRAIL_COMPETENCIES,
  TRAIL_MODULES,
  TRILHA_DE_EXEMPLO,
  withRealCounts,
  competencyProgress,
  moduleProgress,
  queryCourses,
  summarizeTrail,
  type CourseQuery,
  type ModuleStatus,
  type TrailCompetency,
  type TrailCourse,
  type TrailModule,
  type TrailProgress,
  type ExercicioDaTrilha,
  type StrapiTrailCompetency,
  type StrapiTrailCourse,
  type StrapiTrailExercise,
  type StrapiTrailModule,
} from './trail/trailCatalog';
import { CourseArt, FeatureGlyph, Icon, STATUS_STYLES } from './trail/TrailVisuals';
import TrailExercise from './trail/TrailExercise';
import TrailLectures from './trail/TrailLectures';
import { AREAS } from './estudo/areas';
import { TelaDaArea, VisaoGeralDoEstudo } from './estudo/EstudoDaTrilha';
import { areasDaTrilha } from './estudo/regras';
import { Cadeado } from './estudo/ui';
import type { MaterialDaCoordenacao } from './estudo/EtapaContexto';
import type { EstudoDaArea, EstudoDaTrilha } from './estudo/tipos';

/**
 * Trilha de Conhecimento: uma página contínua com o resumo da trilha, os
 * módulos, o desenvolvimento por competência e os cursos recomendados.
 * Conteúdo em trail/trailCatalog.ts; visual de cada situação em
 * trail/TrailVisuals.tsx.
 *
 * As etapas definidas por Host e coordenadores (Strapi) continuam no fim da
 * página: são elas que, concluídas, liberam o restante do portal.
 */

const STAGE_ORDER: TrailStep['stage'][] = ['onboarding', 'fundamentals', 'research', 'advanced'];
const EASE = [0.22, 1, 0.36, 1] as const;

// Superfícies da página, no tom das referências: branco, filete fino e sombra baixa.
const CARD_BASE = 'rounded-[18px] border border-[#e2e6f0] bg-white shadow-[0_1px_2px_rgba(16,29,112,0.03),0_12px_32px_-22px_rgba(16,29,112,0.22)]';
const PANEL_BASE = 'rounded-[20px] border border-[#e4e8f1] bg-white/90 shadow-[0_1px_2px_rgba(16,29,112,0.03),0_16px_40px_-28px_rgba(16,29,112,0.25)]';
const ICON_TILE = 'grid shrink-0 place-items-center bg-[#ebeef9] text-[#101d70]';
const SMALL_BUTTON = `inline-grid shrink-0 place-items-center rounded-[10px] border border-[#dde2ee] bg-white text-[#101d70] shadow-[0_2px_6px_-3px_rgba(16,29,112,0.18)] transition duration-200 hover:border-[#c3cbe0] ${FOCUS_RING}`;

interface DashboardTrailProps {
  content: DashboardTranslations;
  locale: Locale;
  // Progresso por módulo e por competência (hoje vazio; demonstração no modo demo).
  progress: TrailProgress;
  // Host e coordenadores: botão "Adicionar curso" (o servidor valida o papel na sessão).
  canManageCourses: boolean;
  steps: TrailStep[];
  // Ids das etapas concluídas pela pessoa logada.
  completed: string[];
  // Ausente para quem ainda não tem cadastro (o progresso vive no cadastro).
  onToggle?: (stepId: string, done: boolean) => Promise<void>;
  // Cursos cadastrados pela coordenação; vazio cai no catálogo de demonstração.
  courses?: TrailCourse[];
  // Os mesmos cursos como vieram do Strapi, para o formulário de cadastro.
  rawCourses?: StrapiTrailCourse[];
  // Trilha cadastrada pela coordenação; vazia cai no catálogo de demonstração.
  trilhaCadastrada?: boolean;
  modules?: TrailModule[];
  competencies?: TrailCompetency[];
  rawModules?: StrapiTrailModule[];
  rawCompetencies?: StrapiTrailCompetency[];
  // Exercícios de programação, com terminal (ver trail/TrailExercise.tsx).
  exercises?: ExercicioDaTrilha[];
  rawExercises?: StrapiTrailExercise[];
  completedExercises?: string[];
  onFinishExercise?: (exercicioId: string) => Promise<void>;
  // Conclui (ou desfaz) um item de competência e um curso. Ausentes para quem
  // ainda não tem cadastro: o progresso mora nele.
  onToggleItem?: (itemId: string, done: boolean) => Promise<void>;
  onToggleCourse?: (courseId: string, done: boolean) => Promise<void>;
  // Quem define as etapas (Host e coordenadores) ganha o formulário.
  canEdit: boolean;
  // Portal ainda trancado para a pessoa: quantas etapas de entrada faltam.
  locked?: { remaining: number; total: number };
  rawSteps: StrapiTrailStepEntity[];
  jwt: string;
  onChanged: () => void;
  // Estudo por área (ver estudo/tipos.ts). Sem onSaveStudy, quem não tem
  // cadastro estuda do mesmo jeito, só sem gravar.
  study?: EstudoDaTrilha;
  onSaveStudy?: (areaId: string, mudar: (atual: EstudoDaArea) => EstudoDaArea) => void;
}

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''));

// Divide "≈ {hours}h de duração" para destacar só o valor, como na referência.
function emphasize(template: string, key: string, value: string | number, suffix = '') {
  const [before, after = ''] = template.split(`{${key}}`);
  const trimmedAfter = suffix && after.startsWith(suffix) ? after.slice(suffix.length) : after;
  return (
    <>
      {before}
      <strong className="font-bold">
        {value}
        {suffix}
      </strong>
      {trimmedAfter}
    </>
  );
}

function statusLabel(status: ModuleStatus, trail: DashboardTranslations['trail']) {
  const map: Record<ModuleStatus, string> = {
    'not-started': trail.statuses.notStarted,
    'in-progress': trail.statuses.inProgress,
    completed: trail.statuses.completed,
    locked: trail.statuses.locked,
    'awaiting-review': trail.statuses.awaitingReview,
  };
  return map[status];
}

// Recurso ainda inexistente: o botão mantém o visual, mas não navega e avisa "Em breve".
function soonProps(label: string) {
  return {
    'aria-disabled': true as const,
    title: label,
    onClick: (event: MouseEvent) => event.preventDefault(),
  };
}

function Ring({
  percent,
  size,
  stroke,
  color,
  children,
  label,
  className,
}: {
  percent: number;
  size: number;
  stroke: number;
  color: string;
  children: ReactNode;
  label: string;
  // Tamanho exibido por classes (o desenho escala junto); sem ela, usa size em px.
  className?: string;
}) {
  const shouldReduceMotion = useReducedMotion();
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, percent));
  return (
    <span
      className={`relative grid shrink-0 place-items-center ${className ?? ''}`}
      style={className ? undefined : { width: size, height: size }}
      role="img"
      aria-label={label}
    >
      <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#e6eaf4" strokeWidth={stroke} />
        {clamped > 0 && (
          <m.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={shouldReduceMotion ? false : { strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: circumference * (1 - clamped / 100) }}
            transition={{ duration: shouldReduceMotion ? 0 : 1, ease: EASE, delay: 0.2 }}
          />
        )}
      </svg>
      <span className="relative" aria-hidden="true">
        {children}
      </span>
    </span>
  );
}

function Bar({ percent, className }: { percent: number; className: string }) {
  const shouldReduceMotion = useReducedMotion();
  return (
    <span className="block h-2 w-full overflow-hidden rounded-full bg-[#e3e7f1]" aria-hidden="true">
      <m.span
        className={`block h-full rounded-full ${className}`}
        // Em style, e não em initial: a troca de telas ignora o initial, e a barra nascia cheia.
        style={{ width: shouldReduceMotion ? `${percent}%` : '0%' }}
        whileInView={{ width: `${percent}%` }}
        viewport={{ once: true }}
        transition={{ duration: shouldReduceMotion ? 0 : 0.8, ease: EASE, delay: 0.15 }}
      />
    </span>
  );
}

function SectionPanelHeader({ icon, id, title, description, action }: { icon: ReactNode; id: string; title: string; description: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start gap-4 sm:flex-nowrap sm:items-center sm:gap-5">
      <span className={`${ICON_TILE} h-11 w-11 rounded-[12px]`}>{icon}</span>
      <div className="min-w-0 flex-1 basis-44 sm:basis-0">
        {/*
          * scroll-mt-28: este título é alvo de link dentro da página. Sem a
          * margem, quem clica cai com o título escondido atrás do cabeçalho
          * fixo e aterrissa no meio da seção, sem saber onde chegou.
          */}
        <h3 id={id} className="scroll-mt-28 text-[1.2rem] font-bold leading-tight text-[#101d70] sm:text-[1.35rem]">
          {title}
        </h3>
        <p className="mt-1 text-[0.95rem] leading-snug text-[#3b4566] sm:text-[1rem]">{description}</p>
      </div>
      {action}
    </div>
  );
}

function ModuleCard({
  module,
  index,
  progress,
  locale,
  trail,
  onOpen,
}: {
  module: TrailModule;
  index: number;
  progress: TrailProgress;
  locale: Locale;
  trail: DashboardTranslations['trail'];
  // Leva às competências deste módulo. Ausente quando o módulo não tem
  // nenhuma: botão que não leva a lugar nenhum é pior que botão nenhum.
  onOpen?: () => void;
}) {
  const { status, percent } = moduleProgress(progress, module.id);
  const style = STATUS_STYLES[status];
  const title = module.title[locale];
  const badge = (
    <span className={`inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[0.9rem] font-semibold ${style.badge}`}>
      <style.icon className="h-3.5 w-3.5" />
      {statusLabel(status, trail)}
    </span>
  );

  return (
    <article
      className={`${CARD_BASE} ${style.card} relative flex items-center gap-5 px-5 py-5 sm:gap-7 sm:py-[22px] sm:pl-[30px] sm:pr-6`}
    >
      <span id={`trail-module-${module.id}`} aria-hidden="true" className="absolute inset-x-0 top-0 scroll-mt-28" />
      <span className={`${ICON_TILE} hidden h-14 w-14 rounded-[12px] sm:grid`}>
        <FeatureGlyph icon={module.icon} className="h-7 w-7" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-7 min-w-11 items-center justify-center rounded-full bg-[#e6eafa] px-3 text-[0.95rem] font-bold tabular-nums text-[#101d70]">
            {String(index + 1).padStart(2, '0')}
          </span>
          {style.badgeInline ? badge : <span className="ml-auto">{badge}</span>}
        </div>
        <h4 className="mt-2.5 text-[1.35rem] font-extrabold leading-tight text-[#101d70] sm:text-[1.55rem]">{title}</h4>
        <p className="mt-1.5 max-w-[26rem] text-[0.95rem] leading-[1.5] text-[#3b4566] sm:text-[1rem]">{module.description[locale]}</p>
        <div className="mt-3 flex items-center gap-4 sm:gap-6">
          <div className="flex min-w-0 flex-1 items-center gap-4 sm:gap-6">
            <span
              className="block min-w-0 flex-1"
              role="progressbar"
              aria-valuenow={percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={title}
            >
              <Bar percent={percent} className={style.bar} />
            </span>
            <span className="w-11 shrink-0 text-right text-[1rem] font-semibold tabular-nums text-[#1b2559]">{percent}%</span>
          </div>
          {onOpen && (
            <button
              type="button"
              className={`${SMALL_BUTTON} h-[42px] w-[46px] sm:-mt-6`}
              aria-label={fill(trail.modules.openLabel, { title })}
              onClick={onOpen}
            >
              <Icon.chevronRight className="h-5 w-5" strokeWidth={2.2} />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function CompetencyCard({
  competency,
  progress,
  locale,
  trail,
  onToggleItem,
}: {
  competency: TrailCompetency;
  progress: TrailProgress;
  locale: Locale;
  trail: DashboardTranslations['trail'];
  onToggleItem?: (itemId: string, done: boolean) => Promise<void>;
}) {
  const { status, percent } = competencyProgress(progress, competency);
  const started = status === 'in-progress' || status === 'completed' || status === 'awaiting-review';
  const style = STATUS_STYLES[status];
  const completedItems = new Set(progress.completedItems);
  const title = competency.title[locale];

  // Indicador: a situação, quando já começou; antes disso, o selo da competência.
  const indicator = started ? (
    <span className={`inline-flex h-[30px] items-center gap-2 whitespace-nowrap rounded-full px-4 text-[0.88rem] font-semibold ${style.badge}`}>
      <style.icon className="h-3.5 w-3.5" />
      {statusLabel(status, trail)}
    </span>
  ) : (
    <span className="inline-flex h-[30px] items-center gap-2 whitespace-nowrap rounded-full bg-[#e9edfa] px-4 text-[0.88rem] font-semibold text-[#101d70]">
      {competency.tag === 'beginner' ? <Icon.levelBars className="h-4 w-4" strokeWidth={2.2} /> : <Icon.doubleChevron className="h-4 w-4" strokeWidth={2.2} />}
      {competency.tag === 'beginner' ? trail.competencies.tags.beginner : trail.competencies.tags.nextStep}
    </span>
  );

  return (
    <article
      id={`trail-competency-${competency.id}`}
      className={`flex scroll-mt-28 flex-col rounded-[16px] border px-4 pb-2 pt-4 sm:px-[18px] sm:pt-[18px] ${
        started ? style.card : 'border-[#e2e6f0] bg-white'
      }`}
    >
      {/* No celular a descrição desce para a largura toda: entre o ícone e o
          anel ela ficava com uma palavra por linha. */}
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 sm:grid-rows-[auto_1fr] sm:items-start">
        <span className={`${ICON_TILE} h-[52px] w-[52px] rounded-[13px] sm:row-span-2 min-[1800px]:h-[72px] min-[1800px]:w-[72px]`}>
          <FeatureGlyph icon={competency.icon} className="h-7 w-7 min-[1800px]:h-9 min-[1800px]:w-9" />
        </span>
        <h4 className="text-[1.15rem] font-extrabold leading-[1.15] text-[#101d70] min-[1800px]:text-[1.3rem]">{title}</h4>
        <div className="sm:row-span-2">
          <Ring percent={percent} size={66} stroke={7} color="#f4b30c" label={`${title}: ${percent}%`}>
            <span className="text-[1rem] font-extrabold tabular-nums text-[#101d70]">{percent}%</span>
          </Ring>
        </div>
        <p className="col-span-3 mt-2.5 text-[0.85rem] leading-[1.45] text-[#3b4566] sm:col-span-1 sm:col-start-2 sm:mt-1.5 min-[1800px]:text-[0.9rem]">
          {competency.description[locale]}
        </p>
      </div>

      <div className="mt-3 flex pl-0 sm:pl-[66px] min-[1800px]:pl-[86px]">{indicator}</div>

      <ul className="mt-3">
        {competency.items.map((item) => {
          const done = completedItems.has(item.id);
          const label = item.label[locale];
          return (
            <li key={item.id} className="flex items-center gap-2 border-t border-[#eceff5]">
              <button
                type="button"
                // min-w-0: sem isso o botão não encolhe, e é o link do material
                // ao lado que sai cortado para fora do cartão.
                className={`flex min-h-10 min-w-0 flex-1 items-center gap-3 rounded-md py-2 text-left text-[0.95rem] text-[#1b2559] ${FOCUS_RING} ${
                  onToggleItem ? 'hover:bg-[#f6f8fe]' : ''
                }`}
                aria-label={`${label} (${done ? trail.competencies.itemDone : trail.competencies.itemPending})`}
                aria-pressed={onToggleItem ? done : undefined}
                // A marca aparece na hora; gravar, e desfazer se falhar, é do painel.
                onClick={onToggleItem ? () => void onToggleItem(item.id, !done) : undefined}
                {...(onToggleItem ? {} : soonProps(trail.comingSoon))}
              >
                {done ? (
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#39b06b] text-white">
                    <Icon.check className="h-3 w-3" strokeWidth={3.2} />
                  </span>
                ) : (
                  <span className="h-5 w-5 shrink-0 rounded-full border-[1.6px] border-[#2c3557]" />
                )}
                {/* Quebra em vez de cortar, e sem seta: o botão marca o item, e
                    quem leva a algum lugar é o "Estudar" ao lado. */}
                <span className="min-w-0 flex-1 leading-snug [overflow-wrap:anywhere]">{label}</span>
              </button>

              {/*
               * O material fica fora do botão, e não dentro: link dentro de
               * botão é um controle dentro do outro, e o teclado deixa de
               * saber qual dos dois está sendo acionado. São duas ações
               * distintas — marcar que estudei, e abrir o que estudar.
               */}
              {item.url && (
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-md px-2 py-1.5 text-[0.8rem] font-semibold text-[#2f4bd6] hover:bg-[#f0f4ff] ${FOCUS_RING}`}
                >
                  {trail.competencies.studyLabel}
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </article>
  );
}

function CourseCard({
  course,
  locale,
  trail,
  done,
  onToggleCourse,
}: {
  course: TrailCourse;
  locale: Locale;
  trail: DashboardTranslations['trail'];
  done: boolean;
  onToggleCourse?: (courseId: string, done: boolean) => Promise<void>;
}) {
  const viewClass = `${SMALL_BUTTON} h-[34px] shrink-0 grid-flow-col gap-1.5 px-2.5 text-[0.82rem] font-bold`;
  return (
    <article
      className={`flex gap-3 rounded-[14px] border p-3 min-[1800px]:gap-5 ${
        done ? 'border-[#39b06b]/40 bg-[#f3fbf6]' : 'border-[#e2e6f0] bg-white'
      }`}
    >
      <span className="h-[104px] w-[112px] shrink-0 overflow-hidden rounded-[12px] sm:h-[118px] sm:w-[112px] min-[1800px]:w-[148px]">
        <CourseArt kind={course.illustration} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col py-0.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-fit rounded-md bg-[#eceffa] px-2.5 py-0.5 text-[0.75rem] font-semibold text-[#101d70]">
            {trail.courses.categories[course.category]}
          </span>
          {done && (
            <span className="inline-flex items-center gap-1.5 rounded-md bg-[#e4f6ec] px-2.5 py-0.5 text-[0.75rem] font-semibold text-[#1d7a46]">
              <Icon.check className="h-3 w-3" strokeWidth={3.2} />
              {trail.courses.doneLabel}
            </span>
          )}
        </div>
        <h4 className="mt-1.5 text-[1.02rem] font-extrabold leading-tight text-[#101d70]">{course.title[locale]}</h4>
        <p className="mt-1 line-clamp-2 text-[0.82rem] leading-snug text-[#3b4566]">{course.description[locale]}</p>
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-2 pt-2.5 text-[0.78rem] text-[#2c3557]">
          <span className="inline-flex items-center gap-1.5">
            <Icon.levelBars className="h-4 w-4" />
            {trail.courses.levels[course.level]}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Icon.clock className="h-4 w-4" />
            {fill(trail.courses.hours, { count: course.hours })}
          </span>
          {/* Quem conclui é a própria pessoa: não há como o site saber que ela
              terminou um curso que mora em outro lugar. */}
          {onToggleCourse && (
            <button
              type="button"
              aria-pressed={done}
              onClick={() => void onToggleCourse(course.id, !done)}
              className={`${SMALL_BUTTON} ml-auto h-[34px] shrink-0 grid-flow-col gap-1.5 px-2.5 text-[0.82rem] font-bold ${done ? 'text-[#1d7a46]' : ''}`}
            >
              <Icon.check className="h-3.5 w-3.5" strokeWidth={2.6} />
              {done ? trail.courses.undoLabel : trail.courses.markLabel}
            </button>
          )}
          {course.url ? (
            <a href={course.url} target="_blank" rel="noreferrer" className={`${viewClass} ${onToggleCourse ? '' : 'ml-auto'}`}>
              {trail.courses.viewLabel}
              <Icon.arrowRight className="h-3.5 w-3.5" strokeWidth={2.4} />
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export default function DashboardTrail({
  content,
  locale,
  progress,
  canManageCourses,
  steps,
  completed,
  courses: cursosCadastrados,
  trilhaCadastrada = false,
  rawCourses = [],
  modules: modulosCadastrados,
  competencies: competenciasCadastradas,
  rawModules = [],
  rawCompetencies = [],
  exercises = [],
  rawExercises = [],
  completedExercises = [],
  onFinishExercise,
  onToggle,
  onToggleItem,
  onToggleCourse,
  canEdit,
  locked,
  rawSteps,
  jwt,
  onChanged,
  study,
  onSaveStudy,
}: DashboardTrailProps) {
  const { trail } = content;
  const shouldReduceMotion = useReducedMotion();
  const [courseQuery, setCourseQuery] = useState<CourseQuery>(EMPTY_COURSE_QUERY);
  // O cadastro de cursos fica recolhido: quem vem estudar não precisa vê-lo.
  const [cadastroAberto, setCadastroAberto] = useState(false);
  const [coursePage, setCoursePage] = useState(1);

  const competencias = competenciasCadastradas ?? TRAIL_COMPETENCIES;
  // O cartão conta o que existe, em vez de repetir um número digitado (ver withRealCounts).
  const modulos = useMemo(
    () => withRealCounts(modulosCadastrados ?? TRAIL_MODULES, competencias, exercises),
    [modulosCadastrados, competencias, exercises],
  );
  const summary = useMemo(() => summarizeTrail(modulos, progress, competencias), [competencias, modulos, progress]);

  // A lista já chega na ordem da trilha (sortExercisesByTrail), então basta
  // agrupar preservando essa ordem — sem reordenar nada aqui.
  const gruposDeExercicios = useMemo(() => {
    const porCompetencia = new Map<string, { id: string; titulo: string; exercicios: typeof exercises }>();
    for (const exercicio of exercises) {
      const competencia = competencias.find((c) => c.id === exercicio.competencyId);
      const id = competencia?.id ?? 'sem-competencia';
      const titulo = competencia ? competencia.title[locale] : trail.exercises.semCompetencia;
      const grupo = porCompetencia.get(id) ?? { id, titulo, exercicios: [] };
      grupo.exercicios.push(exercicio);
      porCompetencia.set(id, grupo);
    }
    // Quem não tem competência fica por último: é cadastro incompleto, não etapa.
    return [...porCompetencia.values()].sort((a, b) =>
      a.id === 'sem-competencia' ? 1 : b.id === 'sem-competencia' ? -1 : 0,
    );
  }, [exercises, competencias, locale, trail]);
  /*
   * Com a trilha cadastrada, o catálogo de demonstração some inteiro — como já
   * acontece com módulos e competências. Antes ele sobrevivia aqui: a pessoa
   * via a trilha do laboratório e, embaixo, doze cursos que não existem, com
   * "Ver curso" que não leva a lugar nenhum e um "Concluí" que gravava no
   * cadastro dela a conclusão de um curso inventado.
   */
  const catalogo =
    cursosCadastrados && cursosCadastrados.length > 0 ? cursosCadastrados : trilhaCadastrada || !TRILHA_DE_EXEMPLO ? [] : DEMO_COURSES;
  const semCursoNenhum = catalogo.length === 0;
  const courses = useMemo(
    () => queryCourses(catalogo, courseQuery, locale, (category) => trail.courses.categories[category]),
    [catalogo, courseQuery, locale, trail],
  );
  const pageCount = Math.max(1, Math.ceil(courses.length / COURSES_PER_PAGE));
  const currentPage = Math.min(coursePage, pageCount);
  const pageCourses = courses.slice((currentPage - 1) * COURSES_PER_PAGE, currentPage * COURSES_PER_PAGE);
  // Mudou a pesquisa, um filtro ou a ordem: volta para a primeira página.
  const updateCourseQuery = (patch: Partial<CourseQuery>) => {
    setCourseQuery((prev) => ({ ...prev, ...patch }));
    setCoursePage(1);
  };
  const goToCoursePage = (page: number) => {
    setCoursePage(page);
    scrollTo('trail-courses-results');
  };
  const completedSet = useMemo(() => new Set(completed), [completed]);
  const orderedSteps = useMemo(
    () => [...steps].sort((a, b) => STAGE_ORDER.indexOf(a.stage) - STAGE_ORDER.indexOf(b.stage) || a.displayOrder - b.displayOrder),
    [steps],
  );

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: shouldReduceMotion ? 'auto' : 'smooth', block: 'start' });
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

  const courseFields: FieldDef[] = [
    { name: 'title', kind: 'text', required: true, translatable: true },
    {
      name: 'category',
      kind: 'select',
      options: (['git', 'python', 'ai', 'vision', 'data'] as const).map((category) => ({
        value: category,
        label: trail.courses.categories[category],
      })),
    },
    {
      name: 'level',
      kind: 'select',
      options: (['beginner', 'intermediate', 'advanced'] as const).map((level) => ({
        value: level,
        label: trail.courses.levels[level],
      })),
    },
    { name: 'hours', kind: 'number' },
    // O link é o curso: sem ele o cartão anuncia um material que ninguém
    // consegue abrir, e o botão "Ver curso" não tem para onde levar.
    { name: 'url', kind: 'text', required: true },
    { name: 'description', kind: 'textarea', translatable: true },
    // A ilustração é escolhida entre as que a tela sabe desenhar; sem upload,
    // o cartão nunca fica com uma imagem fora do padrão do portal.
    {
      name: 'illustration',
      kind: 'select',
      options: (['git-laptop', 'python', 'image-data', 'ai-chip', 'git-flow', 'layers'] as const).map((valor) => ({
        value: valor,
        label: valor,
      })),
    },
    { name: 'displayOrder', kind: 'number' },
  ];

  // A trilha em si. O módulo de cada competência e a competência de cada item
  // vêm da lista do que já existe: digitar o id à mão quebraria o vínculo.
  const moduleFields: FieldDef[] = [
    { name: 'title', kind: 'text', required: true, translatable: true },
    { name: 'description', kind: 'textarea', translatable: true },
    {
      name: 'icon',
      kind: 'select',
      options: (['branch', 'code', 'image', 'brain', 'checklist', 'trophy'] as const).map((valor) => ({
        value: valor,
        label: valor,
      })),
    },
    { name: 'estimatedMinutes', kind: 'number' },
    { name: 'activities', kind: 'number' },
    { name: 'featureTitle', kind: 'text', translatable: true },
    { name: 'featureDescription', kind: 'textarea', translatable: true },
    {
      name: 'featureIcon',
      kind: 'select',
      options: (['github', 'branch', 'code', 'image', 'brain', 'checklist', 'trophy'] as const).map((valor) => ({
        value: valor,
        label: valor,
      })),
    },
    { name: 'displayOrder', kind: 'number' },
  ];

  const competencyFields: FieldDef[] = [
    { name: 'title', kind: 'text', required: true, translatable: true },
    { name: 'description', kind: 'textarea', translatable: true },
    {
      name: 'icon',
      kind: 'select',
      options: (['branch', 'python', 'image', 'brain'] as const).map((valor) => ({ value: valor, label: valor })),
    },
    {
      name: 'tag',
      kind: 'select',
      options: [
        { value: 'beginner', label: trail.competencies.tags.beginner },
        { value: 'next-step', label: trail.competencies.tags.nextStep },
      ],
    },
    {
      name: 'module',
      kind: 'relationOne',
      options: rawModules.map((modulo) => ({ value: modulo.documentId, label: modulo.title })),
    },
    { name: 'displayOrder', kind: 'number' },
  ];

  const competencyItemFields: FieldDef[] = [
    { name: 'label', kind: 'text', required: true, translatable: true },
    {
      name: 'competency',
      kind: 'relationOne',
      options: rawCompetencies.map((competencia) => ({ value: competencia.documentId, label: competencia.title })),
    },
    { name: 'displayOrder', kind: 'number' },
  ];

  const exerciseFields: FieldDef[] = [
    { name: 'title', kind: 'text', required: true, translatable: true },
    {
      name: 'language',
      kind: 'select',
      options: [
        { value: 'python', label: 'Python' },
        { value: 'cpp', label: 'C++' },
      ],
    },
    { name: 'statement', kind: 'textarea', translatable: true },
    { name: 'starterCode', kind: 'textarea' },
    { name: 'stdin', kind: 'textarea' },
    { name: 'expectedOutput', kind: 'textarea' },
    { name: 'hint', kind: 'textarea', translatable: true },
    {
      name: 'competency',
      kind: 'relationOne',
      options: rawCompetencies.map((competencia) => ({ value: competencia.documentId, label: competencia.title })),
    },
    { name: 'displayOrder', kind: 'number' },
  ];

  /*
   * A trilha deixou de ser uma rolagem única.
   *
   * Com o currículo inteiro na mesma página, quem vinha estudar Python passava
   * por terminal, Git, anotação e LaTeX antes de chegar ao que procurava — e o
   * exercício de média ficava a um palmo do de matriz de confusão. Agora cada
   * módulo é uma aba: dentro dela ficam só os assuntos daquele módulo, o
   * material de estudo e os exercícios que ele cobra.
   *
   * O progresso e o que abre a trilha continuam na visão geral, que é onde a
   * pessoa se situa antes de escolher o que estudar hoje.
   */
  const [abaEscolhida, setAbaEscolhida] = useState('visao');
  /*
   * Abas: a visão geral, uma por área de estudo ("area:linux"…), os módulos
   * cadastrados pela coordenação (a lista e cada módulo aberto) e os cursos.
   */
  const areaAtiva = AREAS.find((a) => `area:${a.id}` === abaEscolhida);
  // Um módulo pode ser removido pela coordenação enquanto alguém o tem aberto.
  const aba =
    abaEscolhida === 'cursos' || abaEscolhida === 'modulos' || areaAtiva || modulos.some((m) => m.id === abaEscolhida) ? abaEscolhida : 'visao';
  const moduloAtivo = modulos.find((m) => m.id === aba);

  const [estudoLocal, setEstudoLocal] = useState<EstudoDaTrilha>({});
  const estudo = onSaveStudy ? (study ?? {}) : estudoLocal;
  const trancasDasAreas = areasDaTrilha(estudo, canEdit);
  const salvarEstudo = (areaId: string, mudar: (atual: EstudoDaArea) => EstudoDaArea) => {
    if (onSaveStudy) onSaveStudy(areaId, mudar);
    else setEstudoLocal((atual) => ({ ...atual, [areaId]: mudar(atual[areaId] ?? {}) }));
  };
  /*
   * O material que a coordenação cadastrou nas competências aparece no
   * contexto da área de que ele trata, pelas palavras-chave da área.
   */
  const materiaisDaArea = useMemo(() => {
    const semAcento = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const resultado: Record<string, MaterialDaCoordenacao[]> = {};
    for (const area of AREAS) {
      const chaves = area.palavrasChave.map(semAcento);
      const vistos = new Set<string>();
      resultado[area.id] = competencias
        .filter((c) => {
          const modulo = modulos.find((m) => m.id === c.moduleId);
          const texto = semAcento(`${c.title['pt-BR']} ${c.title.en} ${modulo?.title['pt-BR'] ?? ''} ${modulo?.title.en ?? ''}`);
          return chaves.some((chave) => texto.includes(chave));
        })
        .flatMap((c) => c.items.map((item) => ({ titulo: item.label[locale], url: item.url })))
        .filter((m) => !vistos.has(m.titulo) && vistos.add(m.titulo))
        .slice(0, 10);
    }
    return resultado;
  }, [competencias, locale, modulos]);
  /*
   * Trocar de aba leva a pessoa até ela. Quem abre um módulo pelo cartão, no
   * pé da visão geral, caía no meio do conteúdo novo; e no celular a aba
   * escolhida podia ficar fora da faixa rolável.
   */
  const abaAtivaRef = useRef<HTMLButtonElement | null>(null);
  const abaAnterior = useRef(aba);
  useEffect(() => {
    if (abaAnterior.current === aba) return;
    abaAnterior.current = aba;
    abaAtivaRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [aba]);
  const competenciasDaAba = useMemo(
    () => (moduloAtivo ? competencias.filter((c) => c.moduleId === moduloAtivo.id) : competencias),
    [competencias, moduloAtivo],
  );
  /*
   * Exercício sem competência não pertence a módulo nenhum, então não tem aba
   * para chamar de sua — e sumiria do portal, que é pior que aparecer fora de
   * lugar. Ele fica na visão geral, onde a coordenação vê que falta vincular.
   */
  const gruposDaAba = useMemo(() => {
    if (moduloAtivo) return gruposDeExercicios.filter((g) => competenciasDaAba.some((c) => c.id === g.id));
    return gruposDeExercicios.filter((g) => !competencias.some((c) => c.id === g.id));
  }, [competencias, competenciasDaAba, gruposDeExercicios, moduloAtivo]);

  const next = summary.next;
  // Nenhum módulo com o que estudar: anéis em 0% e "tudo concluído" mentiriam.
  const trilhaVazia = summary.total === 0;
  const facts = [
    { icon: <Icon.layers className="h-6 w-6" />, text: <strong className="font-bold">{fill(trail.facts.modules, { count: summary.total })}</strong> },
    { icon: <Icon.shield className="h-6 w-6" />, text: trail.facts.mandatory },
    { icon: <Icon.clock className="h-6 w-6" />, text: emphasize(trail.facts.duration, 'hours', Math.round(summary.totalMinutes / 60), 'h') },
    { icon: <Icon.bars className="h-6 w-6" strokeWidth={2.2} />, text: <span className="font-semibold">{fill(trail.facts.progress, { percent: summary.percent })}</span> },
  ];

  return (
    <section id="dashboard-trail" className="scroll-mt-28 text-[#101d70]" aria-labelledby="dashboard-trail-heading">
      {/*
        1. Cabeçalho da trilha.
        Tamanhos fluidos: cada clamp() vale o tamanho da referência em 1600px
        (1vw = 16px) e encolhe junto com a tela, sem passar do mínimo legível
        nem crescer acima da referência em monitores maiores.
      */}
      <header className="sm:px-3">
        <p className="flex items-center gap-3 text-[clamp(1rem,1.2vw,1.2rem)] font-semibold text-[#1b2559]">
          <span aria-hidden="true" className="h-[clamp(20px,1.625vw,26px)] w-1 rounded-full bg-[#f5c21b]" />
          {trail.eyebrow}
        </p>
        <h2
          id="dashboard-trail-heading"
          className="mt-[clamp(0.5rem,0.75vw,0.75rem)] text-[clamp(1.5rem,2vw,2rem)] font-bold leading-[1.15] tracking-[-0.01em] text-[#101d70]"
        >
          {trail.heading}
        </h2>
        <p className="mt-[clamp(0.5rem,0.875vw,0.875rem)] text-[clamp(0.95rem,1.13vw,1.13rem)] leading-relaxed text-[#3b4566]">{trail.intro}</p>
      </header>

      {/* Por que o resto do portal está fechado, e o caminho mais curto para abrir. */}
      {locked && locked.remaining > 0 && (
        <div
          role="status"
          className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[16px] border border-[#FEB13F]/60 bg-[#fff7e8] px-5 py-4"
        >
          <div className="min-w-0 flex-1 basis-64">
            <p className="text-[1rem] font-bold text-[#101d70]">
              {fill(content.locked.title, { remaining: locked.remaining, total: locked.total })}
            </p>
            <p className="mt-1 text-[0.92rem] leading-snug text-[#3b4566]">{content.locked.paragraph}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setAbaEscolhida('visao');
              // A aba precisa estar na tela antes de rolar até as etapas.
              window.setTimeout(() => scrollTo('trail-steps-heading'), 0);
            }}
            className={`inline-flex min-h-11 items-center rounded-[10px] bg-[#13206f] px-5 text-[0.92rem] font-semibold text-white transition hover:bg-[#1c2c8a] ${FOCUS_RING}`}
          >
            {content.locked.label}
          </button>
        </div>
      )}

      {/*
        * As abas ficam logo abaixo do título: é a primeira decisão de quem
        * chega ("o que vou estudar hoje"), e não algo a procurar rolando.
        */}
      <div role="tablist" aria-label={trail.heading} className="mt-6 flex gap-2 overflow-x-auto border-b border-[#e4e8f1] p-1 pb-3 sm:flex-wrap sm:overflow-visible sm:px-3">
        {[
          { id: 'visao', rotulo: trail.tabs.overview },
          ...AREAS.map((a) => ({ id: `area:${a.id}`, rotulo: a.rotulo, bloqueada: !trancasDasAreas[a.id].liberada })),
          ...(modulos.length ? [{ id: 'modulos', rotulo: trail.tabs.modules }] : []),
          { id: 'cursos', rotulo: trail.tabs.courses },
        ].map((item) => {
          // Um módulo aberto pertence à aba dos módulos.
          const ativa = item.id === aba || (item.id === 'modulos' && Boolean(moduloAtivo));
          return (
            <button
              key={item.id}
              ref={ativa ? abaAtivaRef : undefined}
              type="button"
              role="tab"
              aria-selected={ativa}
              onClick={() => setAbaEscolhida(item.id)}
              // relative: o "(bloqueada)" do leitor de tela fica preso ao botão, e não alarga a página.
              className={`relative min-h-11 shrink-0 scroll-mx-4 scroll-mt-28 whitespace-nowrap rounded-[10px] px-4 text-[0.92rem] font-semibold transition ${FOCUS_RING} ${
                ativa ? 'bg-[#13206f] text-white' : 'bg-[#f1f4fb] text-[#2c3557] hover:bg-[#e4e9f7]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                {'bloqueada' in item && item.bloqueada && <Cadeado className="h-3.5 w-3.5 opacity-70" />}
                {item.rotulo}
                {'bloqueada' in item && item.bloqueada && <span className="sr-only">(bloqueada)</span>}
              </span>
            </button>
          );
        })}
      </div>

      {aba === 'modulos' && trilhaVazia && (
        <p role="status" className={`${CARD_BASE} mt-7 px-6 py-8 text-center text-[1rem] text-[#3b4566]`}>
          {canEdit ? trail.vaziaParaQuemMonta : trail.vazia}
        </p>
      )}

      {aba === 'modulos' && !trilhaVazia && (
        <>
      {/* Progresso geral e próximo módulo */}
      <div className="mt-[clamp(1.5rem,2.25vw,2.25rem)] grid gap-[clamp(16px,1.625vw,26px)] xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div
          className={`${CARD_BASE} flex flex-col items-center gap-6 px-6 py-8 sm:min-h-[clamp(200px,16.4vw,263px)] sm:flex-row sm:gap-0 sm:px-[clamp(1.5rem,2.5vw,2.5rem)] sm:py-[clamp(1.25rem,1.5vw,1.5rem)]`}
        >
          <Ring
            percent={summary.percent}
            size={120}
            stroke={13}
            color="#101d70"
            className="h-[clamp(120px,10.4vw,166px)] w-[clamp(120px,10.4vw,166px)]"
            label={fill(trail.facts.progress, { percent: summary.percent })}
          >
            <span className="text-[clamp(1.6rem,2.3vw,2.3rem)] font-extrabold tabular-nums text-[#101d70]">{summary.percent}%</span>
          </Ring>
          <span aria-hidden="true" className="mx-[clamp(1rem,1.75vw,1.75rem)] hidden h-[clamp(130px,10.6vw,170px)] w-px shrink-0 bg-[#e3e7f1] sm:block" />
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <h3 className="text-[clamp(1.3rem,1.78vw,1.78rem)] font-extrabold leading-tight text-[#101d70]">
              {fill(trail.overview.modulesDone, { done: summary.done, total: summary.total })}
            </h3>
            <p className="mt-[clamp(0.5rem,0.75vw,0.75rem)] max-w-[31rem] text-[clamp(0.9rem,1.06vw,1.06rem)] leading-[1.6] text-[#4a5578]">
              {trail.overview.paragraph}
            </p>
            {/*
              * Os dois botões ficam na mesma linha sempre que cabem, e quebram
              * quando não cabem — em qualquer largura, não só no celular.
              *
              * Havia aqui um sm:flex-nowrap. Com os dois botões em shrink-0,
              * ele proibia a quebra sem permitir o encolhimento: a única saída
              * era transbordar. E transbordava mesmo em tela grande, porque o
              * tamanho dos botões cresce com a largura da janela (clamp em vw)
              * enquanto a coluna que os contém depende do layout — a barra
              * lateral do Host deixa essa coluna estreita, e o "Ver módulos"
              * saía por cima do cartão vizinho.
              */}
            <div className="mt-[clamp(1rem,1.75vw,1.75rem)] flex flex-wrap justify-center gap-[clamp(0.6rem,1vw,1rem)] sm:justify-start">
              <button
                type="button"
                onClick={() => (next ? setAbaEscolhida(next.id) : scrollTo('trail-modules'))}
                className={`inline-flex min-h-[clamp(42px,3.125vw,50px)] max-w-full items-center justify-center gap-[clamp(0.6rem,1vw,1rem)] rounded-[8px] bg-[#13206f] px-[clamp(1.1rem,2.25vw,2.25rem)] py-2 text-[clamp(0.9rem,1.1vw,1.1rem)] font-semibold text-white shadow-[0_10px_22px_-12px_rgba(19,32,111,0.7)] transition duration-200 hover:bg-[#1c2c8a] ${FOCUS_RING}`}
              >
                {trail.overview.continueLabel}
                <Icon.arrowRight className="h-[clamp(16px,1.25vw,20px)] w-[clamp(16px,1.25vw,20px)]" strokeWidth={2.2} />
              </button>
              <button
                type="button"
                onClick={() => scrollTo('trail-modules')}
                className={`inline-flex min-h-[clamp(42px,3.125vw,50px)] max-w-full items-center justify-center rounded-[8px] border border-[#cfd6e6] bg-white px-[clamp(1rem,2vw,2rem)] py-2 text-[clamp(0.9rem,1.1vw,1.1rem)] font-semibold text-[#101d70] shadow-[0_2px_6px_-3px_rgba(16,29,112,0.25)] transition duration-200 hover:border-[#aab4cf] ${FOCUS_RING}`}
              >
                {trail.overview.viewModulesLabel}
              </button>
            </div>
          </div>
        </div>

        <div
          className={`${CARD_BASE} bg-[linear-gradient(140deg,#fafbff_0%,#f3f6fd_100%)] px-6 py-7 sm:px-[clamp(1.5rem,2vw,2rem)] sm:pb-[clamp(1.5rem,2.25vw,2.25rem)] sm:pt-[clamp(1.25rem,1.875vw,1.875rem)]`}
        >
          <p className="flex items-center gap-3 text-[clamp(0.75rem,0.85vw,0.85rem)] font-bold uppercase tracking-[0.2em] text-[#2c3557]">
            <span aria-hidden="true" className="h-[clamp(20px,1.625vw,26px)] w-1 rounded-full bg-[#f5c21b]" />
            {next ? trail.overview.nextModuleLabel : trail.overview.allDoneLabel}
          </p>
          {next && (
            <div className="mt-[clamp(1rem,1.5vw,1.5rem)] flex gap-[clamp(1rem,1.5vw,1.5rem)]">
              <span className={`${ICON_TILE} h-14 w-14 rounded-[12px]`}>
                <FeatureGlyph icon={next.feature.icon} className="h-7 w-7" />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="text-[clamp(1.15rem,1.55vw,1.55rem)] font-extrabold leading-tight text-[#101d70]">{next.feature.title[locale]}</h3>
                <p className="mt-1.5 text-[clamp(0.85rem,1vw,1rem)] leading-[1.6] text-[#4a5578]">{next.feature.description[locale]}</p>
                <div className="mt-[clamp(0.75rem,1vw,1rem)] flex flex-wrap gap-[clamp(0.6rem,1vw,1rem)]">
                  {[
                    { icon: <Icon.clock className="h-[clamp(16px,1.25vw,20px)] w-[clamp(16px,1.25vw,20px)]" />, text: fill(trail.overview.minutes, { count: next.estimatedMinutes }) },
                    { icon: <Icon.layers className="h-[clamp(16px,1.25vw,20px)] w-[clamp(16px,1.25vw,20px)]" />, text: fill(trail.overview.activities, { count: next.activities }) },
                  ].map((chip) => (
                    <span
                      key={chip.text}
                      className="inline-flex min-h-[clamp(34px,2.625vw,42px)] max-w-full items-center gap-2.5 rounded-[12px] border border-[#dde2ee] bg-white/60 py-1 px-[clamp(0.75rem,1vw,1rem)] text-[clamp(0.8rem,0.95vw,0.95rem)] font-semibold text-[#1b2559]"
                    >
                      {chip.icon}
                      {chip.text}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
        </>
      )}

      {aba === 'modulos' && !trilhaVazia && (
        <>
      {/* Indicadores da trilha: os quatro na mesma linha a partir de notebooks. */}
      <div
        className="mt-[clamp(1.25rem,2.25vw,2.25rem)] rounded-[16px] border border-[#e4e8f1] bg-white/80 px-4 py-4 shadow-[0_8px_24px_-20px_rgba(16,29,112,0.25)] lg:py-[clamp(10px,0.94vw,15px)]"
      >
        {/*
          * A coluna do texto mais longo é um pouco mais larga, para nenhum item
          * quebrar linha no desktop.
          *
          * Havia aqui um xl:whitespace-nowrap. Proibir a quebra só tem efeito
          * quando o texto não cabe — isto é, só no caso em que ele fazia o item
          * transbordar o cartão. Cabendo, o resultado é o mesmo sem ele.
          */}
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1.4fr_1.3fr_1fr] lg:gap-0">
          {facts.map((fact, index) => (
            <li
              key={index}
              className={`flex min-w-0 items-center gap-[clamp(0.6rem,1vw,1rem)] px-2 text-[clamp(0.85rem,1.06vw,1.06rem)] text-[#1b2559] lg:justify-center ${
                index > 0 ? 'lg:border-l lg:border-[#e1e5ef]' : ''
              }`}
            >
              <span className={`${ICON_TILE} h-[clamp(36px,2.75vw,44px)] w-[clamp(44px,3.375vw,54px)] rounded-[10px] bg-[#eef1f9]`} aria-hidden="true">
                {fact.icon}
              </span>
              <span className="min-w-0">{fact.text}</span>
            </li>
          ))}
        </ul>
      </div>
        </>
      )}

      {aba === 'visao' && <VisaoGeralDoEstudo estudo={estudo} livre={canEdit} onAbrir={(id) => setAbaEscolhida(`area:${id}`)} />}

      {areaAtiva && (
        <TelaDaArea
          key={areaAtiva.id}
          area={areaAtiva}
          estudo={estudo[areaAtiva.id]}
          estudoDaTrilha={estudo}
          livre={canEdit}
          onAbrirArea={(id) => setAbaEscolhida(`area:${id}`)}
          salvar={(mudar) => salvarEstudo(areaAtiva.id, mudar)}
          podeGravar={Boolean(onSaveStudy)}
          materiais={materiaisDaArea[areaAtiva.id] ?? []}
          onVoltar={() => setAbaEscolhida('visao')}
        />
      )}

      {aba === 'visao' && (
        <>
      {/* Boas-vindas ao Inovisão: leitura institucional que abre a trilha. */}
      <TrailWelcomeCard content={trail.welcome} onIrPara={(alvo) => setAbaEscolhida(alvo === 'area' ? `area:${AREAS[0].id}` : alvo)} />
        </>
      )}

      {aba === 'modulos' && modulos.length > 0 && (
        <>
      {/* 2. Módulos da trilha */}
      <section id="trail-modules" className="mt-[clamp(1.75rem,2.25vw,2.25rem)] scroll-mt-28" aria-labelledby="trail-modules-heading">
        <div className="sm:px-3">
          <h2
            id="trail-modules-heading"
            className="text-[clamp(1.3rem,1.6vw,1.6rem)] font-bold leading-tight tracking-[-0.01em] text-[#101d70]"
          >
            {trail.modules.heading}
          </h2>
          <p className="mt-2 text-[clamp(0.95rem,1.13vw,1.13rem)] leading-relaxed text-[#3b4566]">{trail.modules.paragraph}</p>
        </div>
        <div className="mt-8 grid grid-cols-1 gap-[23px] lg:grid-cols-2 [&>*]:min-w-0">
          {modulos.map((module, index) => {
            return (
              <ModuleCard
                key={module.id}
                module={module}
                index={index}
                progress={progress}
                locale={locale}
                trail={trail}
                onOpen={() => setAbaEscolhida(module.id)}
              />
            );
          })}
        </div>
      </section>
        </>
      )}

      {moduloAtivo && (
        <>
      {/* 3. Desenvolvimento por competência */}
      <div className={`${PANEL_BASE} mt-12 p-4 sm:p-[22px]`}>
        <section aria-labelledby="trail-competencies-heading">
          {/*
            * O cabeçalho é o do módulo aberto, e não um título genérico: a aba
            * já diz onde a pessoa está, e repetir "Desenvolvimento por
            * competência" em todas as abas não informa nada.
            */}
          <SectionPanelHeader
            id="trail-competencies-heading"
            icon={moduloAtivo ? <FeatureGlyph icon={moduloAtivo.icon} className="h-6 w-6" /> : <Icon.chart className="h-6 w-6" />}
            title={moduloAtivo ? moduloAtivo.feature.title[locale] : trail.competencies.heading}
            description={moduloAtivo ? moduloAtivo.description[locale] : trail.competencies.paragraph}
          />
          <div className="mt-6 grid grid-cols-1 gap-[14px] md:grid-cols-2 [&>*]:min-w-0">
            {competenciasDaAba.map((competency) => (
              <CompetencyCard
                key={competency.id}
                competency={competency}
                progress={progress}
                locale={locale}
                trail={trail}
                onToggleItem={onToggleItem}
              />
            ))}
          </div>
        </section>
      </div>
        </>
      )}

      {aba === 'cursos' && (
        <>
      {/* Continue aprendendo: cursos recomendados (demonstrativos por enquanto) */}
      <div className={`${PANEL_BASE} mt-7 p-4 sm:p-[22px]`}>
        <section aria-labelledby="trail-courses-heading">
          <SectionPanelHeader
            id="trail-courses-heading"
            icon={<Icon.book className="h-6 w-6" />}
            title={trail.courses.heading}
            description={trail.courses.paragraph}
            action={
              canManageCourses ? (
                <button
                  type="button"
                  aria-expanded={cadastroAberto}
                  aria-controls="trail-courses-cadastro"
                  onClick={() => setCadastroAberto((aberto) => !aberto)}
                  className={`inline-flex h-[46px] shrink-0 items-center gap-3 rounded-[10px] bg-[#1b2560] px-6 text-[1rem] font-semibold text-white shadow-[0_10px_22px_-14px_rgba(19,32,111,0.8)] ${FOCUS_RING}`}
                >
                  <Icon.plus className="h-5 w-5" strokeWidth={2.2} />
                  {trail.courses.addLabel}
                </button>
              ) : undefined
            }
          />

          {canManageCourses && cadastroAberto && (
            <div id="trail-courses-cadastro" className="mt-5 rounded-[14px] border border-[#e2e6f0] bg-[#fbfcff] p-4">
              <ManagePanel
                locale={locale}
                collection="trail-courses"
                labels={content.manage}
                formLabels={content.manage.trailCourses}
                stateLabels={content.states}
                fields={courseFields}
                rows={rawCourses.map((curso) => ({ documentId: curso.documentId, label: curso.title }))}
                entityById={new Map(rawCourses.map((curso) => [curso.documentId, curso as unknown as Record<string, unknown>]))}
                jwt={jwt}
                onChanged={onChanged}
              />
            </div>
          )}

          {/* Pesquisa e filtros: tudo combinado, resultado na hora.
              Sem curso nenhum eles não aparecem: filtrar o vazio não é tarefa. */}
          {!semCursoNenhum && (
          <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center" role="search" aria-label={trail.courses.filterLabel}>
            <label className="relative block w-full lg:max-w-[32rem] lg:flex-[1_1_32rem]">
              <span className="sr-only">{trail.courses.searchLabel}</span>
              <Icon.search className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#2c3557]" strokeWidth={2} />
              <input
                type="search"
                value={courseQuery.search}
                onChange={(event) => updateCourseQuery({ search: event.target.value })}
                placeholder={trail.courses.searchPlaceholder}
                className={`h-[42px] w-full rounded-[10px] border border-[#dde2ee] bg-white pl-11 pr-3.5 text-[0.9rem] text-[#1b2559] shadow-[0_1px_2px_rgba(16,29,112,0.04)] outline-none transition duration-200 placeholder:text-[#6b7592] hover:border-[#c3cbe0] focus:border-[#2f6be6] focus:ring-2 focus:ring-[#2f6be6]/25`}
              />
            </label>

            <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-center lg:flex-nowrap lg:pl-3">
              <Dropdown
                className="sm:w-[10.75rem]"
                label={trail.courses.categoryLabel}
                icon={<Icon.stack className="h-[18px] w-[18px]" />}
                placeholder={trail.courses.categoryLabel}
                neutral="all"
                value={courseQuery.category}
                onChange={(category) => updateCourseQuery({ category })}
                options={[
                  { value: 'all', label: trail.courses.allCategories },
                  ...COURSE_CATEGORIES.map((id) => ({ value: id, label: trail.courses.categories[id] })),
                ]}
              />
              <Dropdown
                className="sm:w-[9.1rem]"
                label={trail.courses.levelLabel}
                icon={<Icon.bars className="h-[18px] w-[18px]" strokeWidth={2.2} />}
                placeholder={trail.courses.levelLabel}
                neutral="all"
                value={courseQuery.level}
                onChange={(level) => updateCourseQuery({ level })}
                options={[
                  { value: 'all', label: trail.courses.allLevels },
                  ...COURSE_LEVELS.map((id) => ({ value: id, label: trail.courses.levels[id] })),
                ]}
              />
              <Dropdown
                className="sm:w-[9.75rem]"
                label={trail.courses.durationLabel}
                icon={<Icon.clock className="h-[18px] w-[18px]" />}
                placeholder={trail.courses.durationLabel}
                neutral="all"
                value={courseQuery.duration}
                onChange={(duration) => updateCourseQuery({ duration })}
                options={[
                  { value: 'all', label: trail.courses.allDurations },
                  ...COURSE_DURATIONS.map((id) => ({ value: id, label: trail.courses.durations[id] })),
                ]}
              />
              <span className="mx-1 hidden h-8 w-px bg-[#dfe3ee] lg:block" aria-hidden="true" />
              <button
                type="button"
                onClick={() => updateCourseQuery({ ...EMPTY_COURSE_QUERY, sort: courseQuery.sort })}
                className={`inline-flex h-[42px] items-center justify-center gap-2 whitespace-nowrap rounded-[10px] px-2 text-[0.9rem] font-medium text-[#1b2559] transition duration-200 hover:text-[#101d70] ${FOCUS_RING}`}
              >
                <Icon.refresh className="h-[18px] w-[18px]" strokeWidth={2} />
                {trail.courses.clearFilters}
              </button>
            </div>
          </div>
          )}

          {/* Contador e ordenação; também é o alvo da rolagem ao trocar de página.
              Sem curso nenhum, contar e ordenar o vazio não ajuda ninguém. */}
          {!semCursoNenhum && (
          <div id="trail-courses-results" className="mt-4 flex scroll-mt-32 flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <p className="text-[0.88rem] text-[#1b2559]" aria-live="polite">
              {emphasize(courses.length === 1 ? trail.courses.foundOne : trail.courses.foundMany, 'count', courses.length)}
            </p>
            <div className="flex items-center gap-3">
              <span className="whitespace-nowrap text-[0.86rem] text-[#3b4566]">{trail.courses.sortLabel}</span>
              <Dropdown
                variant="sort"
                align="right"
                label={trail.courses.sortLabel.replace(/:$/, '')}
                value={courseQuery.sort}
                onChange={(sort) => updateCourseQuery({ sort })}
                options={COURSE_SORTS.map((id) => ({ value: id, label: trail.courses.sorts[id] }))}
              />
            </div>
          </div>
          )}

          {courses.length === 0 ? (
            <p className="mt-5 rounded-[14px] border border-dashed border-[#d9deea] px-4 py-8 text-center text-sm text-[#5a6a92]">
              {/* Culpar o filtro que a pessoa não usou manda procurar o erro no lugar errado. */}
              {semCursoNenhum ? trail.courses.semCursos : trail.courses.emptyState}
            </p>
          ) : (
            <>
              <div className="mt-4 grid grid-cols-1 gap-[18px] md:grid-cols-2 xl:grid-cols-3 [&>*]:min-w-0">
                {pageCourses.map((course) => (
                  <CourseCard
                    key={course.id}
                    course={course}
                    locale={locale}
                    trail={trail}
                    done={progress.completedCourses.includes(course.id)}
                    onToggleCourse={onToggleCourse}
                  />
                ))}
              </div>
              <div className="mt-5">
                <Pagination
                  page={currentPage}
                  total={pageCount}
                  onChange={goToCoursePage}
                  labels={{
                    navigation: trail.courses.paginationLabel,
                    previous: trail.courses.previous,
                    next: trail.courses.next,
                    page: (page) => fill(trail.courses.pageLabel, { page }),
                    pageOf: fill(trail.courses.pageOf, { page: currentPage, total: pageCount }),
                  }}
                />
              </div>
            </>
          )}
        </section>
      </div>
        </>
      )}

      {(moduloAtivo || (aba === 'modulos' && gruposDaAba.length > 0)) && (
        <>
      {/* Exercícios: o código roda aqui mesmo, e a saída decide o acerto. */}
      <div className={`${PANEL_BASE} mt-7 p-4 sm:p-[22px]`}>
        <section aria-labelledby="trail-exercises-heading">
          <SectionPanelHeader
            id="trail-exercises-heading"
            icon={<Icon.code className="h-6 w-6" />}
            title={trail.exercises.heading}
            description={trail.exercises.paragraph}
          />

          {gruposDaAba.length === 0 ? (
            <p className="mt-5 text-[0.95rem] text-[#5a6a92]">{trail.exercises.emptyState}</p>
          ) : (
            <>
              {/* Dito uma vez, no topo: o primeiro "Executar" em Python demora. */}
              <p className="mt-4 rounded-[10px] bg-[#f4f7ff] px-3.5 py-2.5 text-[0.85rem] text-[#3b4566]">
                {trail.exercises.primeiraVez}
              </p>
              {/*
                * Agrupados pela competência que treinam, na ordem da trilha.
                * Numa lista corrida, com a trilha cheia, a pessoa não sabe o
                * que está praticando nem onde parar: o exercício de média fica
                * a um palmo do de matriz de confusão, sem nada dizendo que são
                * assuntos diferentes.
                */}
              <div className="mt-4 grid gap-7">
                {gruposDaAba.map((grupo) => {
                  const concluidosNoGrupo = grupo.exercicios.filter((e) => completedExercises.includes(e.id)).length;
                  return (
                    <div key={grupo.id}>
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-[#eceff5] pb-2">
                        <h4 className="text-[1rem] font-extrabold leading-tight text-[#101d70]">{grupo.titulo}</h4>
                        <span className="text-[0.78rem] font-semibold text-[#5a6a92]">
                          {fill(trail.exercises.grupoProgresso, {
                            done: concluidosNoGrupo,
                            total: grupo.exercicios.length,
                          })}
                        </span>
                      </div>

                      <div className="mt-3 grid gap-4">
                        {grupo.exercicios.map((exercicio) => (
                          <TrailExercise
                            key={exercicio.id}
                            locale={locale}
                            textos={trail.exercises}
                            concluido={completedExercises.includes(exercicio.id)}
                            onConcluir={onFinishExercise}
                            exercicio={{
                              id: exercicio.id,
                              titulo: exercicio.titulo[locale],
                              enunciado: exercicio.enunciado[locale],
                              linguagem: exercicio.linguagem,
                              codigoInicial: exercicio.codigoInicial,
                              saidaEsperada: exercicio.saidaEsperada,
                              entrada: exercicio.entrada,
                              dica: exercicio.dica[locale],
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {canEdit && (
            <div className="mt-5 border-t border-[#eceff5] pt-5">
              <ManagePanel
                locale={locale}
                collection="trail-exercises"
                labels={content.manage}
                formLabels={content.manage.trailExercises}
                stateLabels={content.states}
                fields={exerciseFields}
                rows={rawExercises.map((item) => ({ documentId: item.documentId, label: item.title }))}
                entityById={new Map(rawExercises.map((item) => [item.documentId, item as unknown as Record<string, unknown>]))}
                jwt={jwt}
                onChanged={onChanged}
              />
            </div>
          )}
        </section>
      </div>
        </>
      )}

      {aba === 'cursos' && (
        <>
      {/* Aulas do professor: vêm do memorial, já conferidas na fonte. */}
      <div className={`${PANEL_BASE} mt-7 p-4 sm:p-[22px]`}>
        <TrailLectures
          locale={locale}
          heading={trail.lectures.heading}
          paragraph={trail.lectures.paragraph}
          playLabel={trail.lectures.playLabel}
          channelLabel={trail.lectures.channelLabel}
          externalChannelLabel={trail.lectures.externalChannelLabel}
        />
      </div>
        </>
      )}

      {/* Etapas definidas pela coordenação: concluí-las libera o restante do portal. */}
      {aba === 'visao' && (orderedSteps.length > 0 || canEdit) && (
        <div className={`${PANEL_BASE} mt-7 p-4 sm:p-[22px]`}>
          <section aria-labelledby="trail-steps-heading">
            <SectionPanelHeader
              id="trail-steps-heading"
              icon={<Icon.steps className="h-6 w-6" />}
              title={trail.steps.heading}
              description={trail.steps.paragraph}
              action={
                orderedSteps.length > 0 ? (
                  <span className="shrink-0 rounded-full bg-[#e9edfa] px-3.5 py-1 text-[0.9rem] font-bold tabular-nums text-[#101d70]">
                    {fill(trail.progressLabel, { done: orderedSteps.filter((step) => completedSet.has(step.id)).length, total: orderedSteps.length })}
                  </span>
                ) : undefined
              }
            />

            {orderedSteps.length === 0 ? (
              <p className="mt-5 text-sm text-[#5a6a92]">{trail.emptyState}</p>
            ) : (
              <ul className="mt-5 grid gap-x-6 md:grid-cols-2">
                {orderedSteps.map((step) => {
                  const isDone = completedSet.has(step.id);
                  return (
                    <li key={step.id} className="flex items-start gap-3 border-t border-[#eceff5] py-3">
                      <button
                        type="button"
                        disabled={!onToggle}
                        onClick={() => void onToggle?.(step.id, !isDone)}
                        aria-pressed={isDone}
                        aria-label={isDone ? trail.undoLabel : trail.completeLabel}
                        title={isDone ? trail.undoLabel : trail.completeLabel}
                        className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border-[1.6px] transition duration-200 disabled:opacity-50 ${FOCUS_RING} ${
                          isDone ? 'border-[#39b06b] bg-[#39b06b] text-white' : 'border-[#2c3557] bg-white text-transparent hover:border-[#2f6be6]'
                        }`}
                      >
                        <Icon.check className="h-3.5 w-3.5" strokeWidth={3.2} />
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[0.98rem] font-bold leading-snug text-[#101d70]">{step.title}</p>
                          <span className="rounded-md bg-[#eceffa] px-2 py-0.5 text-[0.72rem] font-semibold text-[#101d70]">
                            {trail.stages[step.stage]} · {trail.kinds[step.kind]}
                          </span>
                        </div>
                        {step.description && <p className="mt-1 text-[0.85rem] leading-relaxed text-[#3b4566]">{step.description}</p>}
                        {step.url && (
                          <a
                            href={step.url}
                            target="_blank"
                            rel="noreferrer"
                            className={`mt-1.5 inline-flex items-center gap-1 rounded-sm text-[0.85rem] font-bold text-[#2f6be6] ${FOCUS_RING}`}
                          >
                            {trail.openLabel}
                            <Icon.externalLink className="h-3.5 w-3.5" strokeWidth={2} />
                          </a>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            {canEdit ? (
              <div className="mt-5 space-y-5 border-t border-[#eceff5] pt-5">
                {/* A trilha em si: o que cada módulo é, o que ele cobra e o que
                    a pessoa marca como feito. Os três ficam juntos porque um
                    depende do outro para fazer sentido. */}
                <ManagePanel
                  locale={locale}
                  collection="trail-modules"
                  labels={content.manage}
                  formLabels={content.manage.trailModules}
                  stateLabels={content.states}
                  fields={moduleFields}
                  rows={rawModules.map((modulo) => ({ documentId: modulo.documentId, label: modulo.title }))}
                  entityById={new Map(rawModules.map((m) => [m.documentId, m as unknown as Record<string, unknown>]))}
                  jwt={jwt}
                  onChanged={onChanged}
                />
                <ManagePanel
                  locale={locale}
                  collection="trail-competencies"
                  labels={content.manage}
                  formLabels={content.manage.trailCompetencies}
                  stateLabels={content.states}
                  fields={competencyFields}
                  rows={rawCompetencies.map((c) => ({ documentId: c.documentId, label: c.title }))}
                  entityById={new Map(rawCompetencies.map((c) => [c.documentId, c as unknown as Record<string, unknown>]))}
                  jwt={jwt}
                  onChanged={onChanged}
                />
                <ManagePanel
                  locale={locale}
                  collection="trail-competency-items"
                  labels={content.manage}
                  formLabels={content.manage.trailCompetencyItems}
                  stateLabels={content.states}
                  fields={competencyItemFields}
                  rows={rawCompetencies.flatMap((c) =>
                    (c.items ?? []).map((item) => ({ documentId: item.documentId, label: `${c.title} — ${item.label}` })),
                  )}
                  entityById={
                    new Map(
                      rawCompetencies.flatMap((c) =>
                        (c.items ?? []).map((item) => [
                          item.documentId,
                          { ...item, competency: { documentId: c.documentId } } as unknown as Record<string, unknown>,
                        ]),
                      ),
                    )
                  }
                  jwt={jwt}
                  onChanged={onChanged}
                />
                <ManagePanel
                  locale={locale}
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
              <p className="mt-3 text-xs text-[#8894b4]">{trail.manageHint}</p>
            )}
          </section>
        </div>
      )}
    </section>
  );
}
