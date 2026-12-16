import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ComponentProps } from 'react';
import type { DashboardTranslations, PeopleTranslations, ProjectsTranslations } from '../../i18n/translations';
import type { Locale } from '../../i18n/config';
import { registerFlowTranslations } from '../../i18n/registerFlow';
import { ROUTES } from '../../i18n/routes';
import { clearSession, completeGoogleLogin, getSession, GOOGLE_TOKEN_PARAM, SESSION_EXPIRED_EVENT, type Session } from '../../lib/auth';
import { fetchSessionInfo, listEntries, updateEntry, type Collection, type SessionInfo } from '../../lib/adminApi';
import { DEMO_PARAM, demoRegisterUrl, LOCAL_DEV_ADMIN_USERNAME } from '../../lib/demoFlow';
import { mapEvent, mapMember, mapProject, mapTrailStep, StrapiError } from '../../lib/strapi';
import type {
  StrapiEventEntity,
  StrapiMemberEntity,
  StrapiProjectEntity,
  StrapiPublicationEntity,
  StrapiTrailStepEntity,
} from '../../lib/strapi';
import { OPEN_LOGIN_EVENT, OPEN_REGISTER_EVENT } from '../../lib/loginEvent';
import AnimatedCount from '../common/AnimatedCount';
import DataState from '../common/DataState';
import ManagePanel, { type FieldDef } from './DashboardManage';
import DashboardReview, { StatusBadge, type DossierSection, type ReviewItem } from './DashboardReview';
import DashboardTrail from './DashboardTrail';
import {
  buildTrailProgress,
  competencyFromEntity,
  courseFromEntity,
  exerciseFromEntity,
  DEMO_TRAIL_PROGRESS,
  moduleFromEntity,
  sortByOrder,
  sortCompetenciesByTrail,
  sortExercisesByTrail,
  TRAIL_COMPETENCIES,
  TRAIL_MODULES,
  trilhaDeEntradaConcluida,
  type StrapiTrailCompetency,
  type StrapiTrailCourse,
  type StrapiTrailExercise,
  type StrapiTrailModule,
} from './trail/trailCatalog';
import { ProjectCover } from '../projects/ProjectsDirectory';
import type { DemoPersona, DevMemberStage } from './DemoDock';
import DashboardUsers from './DashboardUsers';
import MemberProfileTab from './MemberProfileTab';
import { MemberPortalHeader, MemberPortalRail, useMemberPortalFlag } from './MemberPortalChrome';
import { DashboardGlyph, EntityGlyph, type DashboardEntityKind, type DashboardIcon } from './dashboardIcons';
import { Avatar, BUTTON_PRIMARY, BUTTON_SECONDARY, CARD, CountPill, FOCUS_RING, Panel, ProgressRing, ROW, Reveal, SectionHeader, SURFACE } from './dashboardUi';

interface DashboardAppProps {
  content: DashboardTranslations;
  // Rótulos de categoria reaproveitados das páginas públicas, para o cadastro
  // usar exatamente os mesmos nomes que o site exibe.
  peopleContent: PeopleTranslations;
  projectsContent: ProjectsTranslations;
  locale: Locale;
}



const getInitials = (name: string) =>
  name
    .replace(/^(Prof\.|Dr\.|Dra\.)\s+/i, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

const RELATIVE_UNITS: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ['year', 31536000],
  ['month', 2592000],
  ['week', 604800],
  ['day', 86400],
  ['hour', 3600],
  ['minute', 60],
];

function formatRelativeTime(iso: string, locale: Locale): string {
  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const seconds = (new Date(iso).getTime() - Date.now()) / 1000;

  for (const [unit, unitSeconds] of RELATIVE_UNITS) {
    if (Math.abs(seconds) >= unitSeconds) {
      return formatter.format(Math.round(seconds / unitSeconds), unit);
    }
  }

  return formatter.format(Math.round(seconds), 'second');
}

interface DerivedActivity {
  id: string;
  kind: DashboardEntityKind;
  title: string;
  action: string;
  time: string;
}

/*
 * Ferramentas de demonstração (troca de persona e navegação entre etapas) só
 * existem no servidor de desenvolvimento, mas, importadas no topo, viajavam no
 * pacote do painel: todo mundo baixava um código que nunca ia rodar. Agora
 * entram por import dinâmico atrás de import.meta.env.DEV, que o build troca
 * por false e descarta — em produção o navegador nem pede o arquivo.
 */
const DemoDockLazy = lazy(() => import('./DemoDock'));
const DemoStageNavLazy = lazy(() => import('./DemoStageNav'));

function DemoDock(props: ComponentProps<typeof DemoDockLazy>) {
  if (!import.meta.env.DEV) return null;
  return (
    <Suspense fallback={null}>
      <DemoDockLazy {...props} />
    </Suspense>
  );
}

function DemoStageNav(props: ComponentProps<typeof DemoStageNavLazy>) {
  if (!import.meta.env.DEV) return null;
  return (
    <Suspense fallback={null}>
      <DemoStageNavLazy {...props} />
    </Suspense>
  );
}

const DEFAULT_VIEW_BY_PERSONA: Record<DemoPersona, string> = {
  member: 'dashboard-manage',
  coordinator: 'dashboard-review',
  host: 'dashboard-users',
};

type DashboardSection = DashboardTranslations['sections'][number] & { locked?: boolean };

/**
 * Seletor de telas do painel: vertical à esquerda no desktop, faixa horizontal
 * rolável no celular. O realce desliza entre os itens com layoutId.
 */
function SectionRail({
  sections,
  label,
  active,
  badges,
  unlocking,
  onSelect,
}: {
  sections: DashboardSection[];
  label: string;
  active: string;
  badges: Record<string, number>;
  unlocking: boolean;
  onSelect: (id: string) => void;
}) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <nav aria-label={label} className="min-w-0 lg:sticky lg:top-28 lg:self-start">
      <ul className="-mx-5 flex gap-1 overflow-x-auto px-5 pb-2 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0 [&::-webkit-scrollbar]:hidden">
        {sections.map((section) => {
          const isActive = section.id === active;
          const isLocked = Boolean(section.locked);
          const isUnlocking = unlocking && !isLocked && ['dashboard-profile', 'dashboard-overview', 'dashboard-projects'].includes(section.id);
          return (
            <li key={section.id} className="shrink-0">
              <button
                type="button"
                aria-current={isActive ? 'page' : undefined}
                disabled={isLocked}
                title={isLocked ? section.label : undefined}
                onClick={() => {
                  if (!isLocked) onSelect(section.id);
                }}
                className={`relative block w-full whitespace-nowrap rounded-xl px-4 py-2.5 text-left text-sm font-semibold transition-colors duration-200 ease-out ${FOCUS_RING} ${
                  isLocked ? 'cursor-not-allowed text-[#9aa3b8] opacity-70' : isActive ? 'text-[#101d70]' : 'text-[#5a6a92] hover:text-[#202863]'
                }`}
              >
                {isActive && (
                  <motion.span
                    aria-hidden="true"
                    layoutId={shouldReduceMotion ? undefined : 'dashboard-rail-indicator'}
                    className="absolute inset-0 rounded-xl bg-white shadow-[0_6px_18px_rgba(32,40,99,0.08)] ring-1 ring-[#202863]/8"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="relative flex items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rounded-full transition-colors duration-300 ${isActive ? 'bg-[#2f6be6]' : 'bg-[#202863]/20'}`}
                  />
                  {section.label}
                  {badges[section.id] ? (
                    <span className="ml-auto rounded-full bg-[#2f6be6] px-1.5 py-0.5 text-[0.62rem] font-bold tabular-nums leading-none text-white">
                      {badges[section.id]}
                    </span>
                  ) : null}
                  <AnimatePresence initial={false}>
                    {(isLocked || isUnlocking) && (
                      <motion.svg
                        key={`lock-${section.id}`}
                        viewBox="0 0 24 24"
                        className="ml-auto h-3.5 w-3.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        aria-hidden="true"
                        initial={false}
                        animate={
                          isUnlocking && !shouldReduceMotion
                            ? { y: [0, -2, 16], rotate: [0, -10, 22], opacity: [1, 1, 0] }
                            : { y: 0, rotate: 0, opacity: 1 }
                        }
                        exit={{ opacity: 0 }}
                        transition={{ duration: shouldReduceMotion ? 0 : 0.85, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <rect x="5.5" y="10" width="13" height="9" rx="2" />
                        <motion.path
                          strokeLinecap="round"
                          d="M8 10V7a4 4 0 0 1 8 0v3"
                          animate={isUnlocking && !shouldReduceMotion ? { y: [0, -2, -2], rotate: [0, -18, -18] } : { y: 0, rotate: 0 }}
                          style={{ transformOrigin: '16px 10px' }}
                          transition={{ duration: shouldReduceMotion ? 0 : 0.42, ease: 'easeOut' }}
                        />
                      </motion.svg>
                    )}
                  </AnimatePresence>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function CandidateArea({
  content,
  email,
  message,
  onEmailChange,
  onSubmit,
}: {
  content: DashboardTranslations['candidate'];
  email: string;
  message: 'success' | 'invalid' | '';
  onEmailChange: (value: string) => void;
  onSubmit: () => void;
}) {
  return (
    <section id="dashboard-candidate" className="mt-10 scroll-mt-28">
      <div className={`${SURFACE} mx-auto max-w-2xl p-7`}>
        <SectionHeader id="dashboard-candidate-heading" title={content.heading} description={content.paragraph} />
        <div className="mt-6 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <label className="sr-only" htmlFor="candidate-email">
            {content.emailLabel}
          </label>
          <input
            id="candidate-email"
            type="email"
            value={email}
            onChange={(event) => onEmailChange(event.currentTarget.value)}
            placeholder={content.emailPlaceholder}
            className="w-full rounded-xl border border-[#202863]/15 bg-white px-3.5 py-2.5 text-sm text-[#101d70] shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] transition duration-200 placeholder:text-[#8894b4] hover:border-[#202863]/30 focus:border-[#2f6be6] focus:outline-none focus:ring-2 focus:ring-[#2f6be6]/25"
            aria-invalid={message === 'invalid'}
          />
          <button type="button" onClick={onSubmit} className={BUTTON_PRIMARY}>
            {content.submitLabel}
          </button>
        </div>
        {message && (
          <p className={`mt-3 text-sm font-semibold ${message === 'success' ? 'text-[#23653a]' : 'text-[#a63b32]'}`} role="status">
            {message === 'success' ? content.success : content.invalid}
          </p>
        )}
      </div>
    </section>
  );
}

function MetricCard({ icon, label, value, index }: { icon: DashboardIcon; label: string; value: number; index: number }) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.article
      className={`${CARD} col-span-6 p-5 xl:col-span-3`}
      initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: shouldReduceMotion ? 0.12 : 0.45, ease: [0.22, 1, 0.36, 1], delay: shouldReduceMotion ? 0 : index * 0.06 }}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-[0.7rem] font-bold uppercase tracking-[0.14em] text-[#5a6a92]">{label}</p>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#eaf0fb] text-[#2f6be6]" aria-hidden="true">
          <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8">
            <DashboardGlyph icon={icon} />
          </svg>
        </span>
      </div>
      <p className="mt-4 text-[2.4rem] font-bold tabular-nums leading-none text-[#101d70]">
        <AnimatedCount value={value} />
      </p>
      <motion.span
        aria-hidden="true"
        className="mt-4 block h-[3px] w-10 origin-left rounded-full bg-gradient-to-r from-[#2f6be6] to-[#202863]"
        initial={shouldReduceMotion ? false : { scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: shouldReduceMotion ? 0 : 0.35 + index * 0.06 }}
      />
    </motion.article>
  );
}

type CampoDeProgresso = 'trailProgress' | 'completedTrailItems' | 'completedTrailCourses' | 'completedTrailExercises';

const comMarca = (lista: string[], id: string, feito: boolean): string[] =>
  feito ? [...new Set([...lista, id])] : lista.filter((valor) => valor !== id);

export default function DashboardApp({ content, peopleContent, projectsContent, locale }: DashboardAppProps) {
  const [session, setSession] = useState<Session | null>(null);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [members, setMembers] = useState<StrapiMemberEntity[]>([]);
  const [projects, setProjects] = useState<StrapiProjectEntity[]>([]);
  const [events, setEvents] = useState<StrapiEventEntity[]>([]);
  const [publications, setPublications] = useState<StrapiPublicationEntity[]>([]);
  const [trailSteps, setTrailSteps] = useState<StrapiTrailStepEntity[]>([]);
  const [trailCourses, setTrailCourses] = useState<StrapiTrailCourse[]>([]);
  const [trailModules, setTrailModules] = useState<StrapiTrailModule[]>([]);
  const [trailCompetencies, setTrailCompetencies] = useState<StrapiTrailCompetency[]>([]);
  const [trailExercises, setTrailExercises] = useState<StrapiTrailExercise[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  /*
   * Tela aberta no painel (uma por vez) — atividades e agenda moram na visão
   * geral. Começa vazia de propósito: qual tela cabe a cada pessoa só se sabe
   * depois que a sessão e a trilha chegam. Abrir na visão geral mostrava, por
   * alguns segundos, justamente a tela que fica trancada para quem ainda não
   * cumpriu a trilha de entrada — e depois pulava sozinha para outra.
   */
  const [activeView, setActiveView] = useState('');
  const [devPersona, setDevPersona] = useState<DemoPersona>('host');
  const [devMemberStage, setDevMemberStage] = useState<DevMemberStage>('trail');
  const [unlockingSections, setUnlockingSections] = useState(false);
  const previousMemberNeedsTrail = useRef(false);
  const [publicCandidateView, setPublicCandidateView] = useState(false);
  const [candidateEmail, setCandidateEmail] = useState('');
  const [candidateMessage, setCandidateMessage] = useState<'success' | 'invalid' | ''>('');
  // Aba aberta nos cadastros (uma superfície, em vez de quatro caixas empilhadas).
  const [manageTab, setManageTab] = useState<'projects' | 'publications' | 'members' | 'events'>('projects');
  // Quem entrou e se tem o papel Host (auditor).
  const [sessionInfo, setSessionInfo] = useState<SessionInfo | null>(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    // Volta do Google: o Strapi devolve o navegador para cá com um token na URL,
    // que vale uma vez só. Ele é trocado por uma sessão igual à do login por
    // senha, e o parâmetro sai do endereço — nada de token em histórico ou em
    // link copiado.
    if (!getSession() && params.has(GOOGLE_TOKEN_PARAM)) {
      completeGoogleLogin(window.location.search)
        .catch(() => null)
        .finally(() => {
          params.delete(GOOGLE_TOKEN_PARAM);
          const busca = params.toString();
          window.history.replaceState({}, '', `${window.location.pathname}${busca ? `?${busca}` : ''}`);
          setSession(getSession());
          setPublicCandidateView(params.get('candidate') === '1');
          setSessionChecked(true);
        });
      return;
    }

    const stored = getSession();
    setSession(stored);
    setPublicCandidateView(params.get('candidate') === '1');
    setSessionChecked(true);

    // Card Demo: o cadastro em visualização devolve para cá numa fase do integrante.
    const demoStage = params.get(DEMO_PARAM);
    if (import.meta.env.DEV && (demoStage === 'trail' || demoStage === 'complete')) {
      setDevPersona('member');
      setDevMemberStage(demoStage);
      setActiveView(demoStage === 'trail' ? 'dashboard-trail' : 'dashboard-profile');
      params.delete(DEMO_PARAM);
      const busca = params.toString();
      window.history.replaceState({}, '', `${window.location.pathname}${busca ? `?${busca}` : ''}`);
    }

    // Mantém compatibilidade com links antigos; os CTAs públicos usam a área de Candidato.
    if (!stored && params.get('register') === '1') {
      window.setTimeout(() => window.dispatchEvent(new CustomEvent(OPEN_REGISTER_EVENT)), 150);
    }
  }, []);

/*
 * A trilha é de quem já é integrante: a conta de candidato recebe 403 nessas
 * listas, e isso é o esperado, não uma falha. Devolver vazio mantém o painel
 * dela inteiro — é lá que ela preenche o próprio cadastro — em vez de derrubar
 * a tela por um conteúdo que ela nem veria.
 */
async function daTrilha<T>(colecao: Collection, jwt: string): Promise<T[]> {
  try {
    return await listEntries<T>(colecao, jwt);
  } catch (erro) {
    // 404 cobre o servidor que ainda não tem este conteúdo publicado — o
    // painel continua inteiro em vez de cair por uma seção que falta.
    if (erro instanceof StrapiError && (erro.status === 403 || erro.status === 404)) return [];
    throw erro;
  }
}

  const load = useCallback(async () => {
    if (!session) return;
    /*
     * Só a primeira carga apaga a tela.
     *
     * Recarregar depois de cadastrar algo trocava o painel inteiro pelo aviso
     * de "carregando" e o remontava em seguida: a aba aberta da trilha, o que
     * estava digitado na busca e a posição da rolagem iam junto, e a pessoa
     * voltava ao começo a cada item cadastrado.
     */
    setStatus((atual) => (atual === 'ready' ? atual : 'loading'));

    try {
      const [memberList, projectList, eventList, publicationList, stepList, courseList, moduleList, competencyList, exerciseList, info] =
        await Promise.all([
        listEntries<StrapiMemberEntity>('members', session.jwt),
        listEntries<StrapiProjectEntity>('projects', session.jwt),
        listEntries<StrapiEventEntity>('events', session.jwt),
        listEntries<StrapiPublicationEntity>('publications', session.jwt),
        daTrilha<StrapiTrailStepEntity>('trail-steps', session.jwt),
        daTrilha<StrapiTrailCourse>('trail-courses', session.jwt),
        daTrilha<StrapiTrailModule>('trail-modules', session.jwt),
        daTrilha<StrapiTrailCompetency>('trail-competencies', session.jwt),
        daTrilha<StrapiTrailExercise>('trail-exercises', session.jwt),
        fetchSessionInfo(session.jwt),
      ]);
      setMembers(memberList);
      setProjects(projectList);
      setEvents(eventList);
      setPublications(publicationList);
      setTrailCourses(courseList);
      setTrailModules(moduleList);
      setTrailCompetencies(competencyList);
      setTrailExercises(exerciseList);
      setTrailSteps(stepList);
      setSessionInfo(info);
      setStatus('ready');
    } catch (error) {
      // Sessão expirada ou revogada: volta para a tela de entrada.
      if (error instanceof StrapiError && (error.status === 401 || error.status === 403)) {
        clearSession();
        setSession(null);
        return;
      }
      setStatus('error');
    }
  }, [session]);

  useEffect(() => {
    void load();
  }, [load]);

  const signOut = () => {
    clearSession();
    setSession(null);
  };

  const mappedMembers = useMemo(() => members.map((entity) => mapMember(entity, locale)), [members, locale]);
  const mappedProjects = useMemo(() => projects.map((entity) => mapProject(entity, locale)), [projects, locale]);
  const mappedEvents = useMemo(() => events.map((entity) => mapEvent(entity, locale)), [events, locale]);

  const activeMembers = mappedMembers.filter((member) => member.status === 'current');
  const formerMembers = mappedMembers.filter((member) => member.status === 'former');
  const upcomingEvents = useMemo(
    () =>
      mappedEvents
        .filter((event) => new Date(event.startsAt).getTime() >= Date.now())
        .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()),
    [mappedEvents],
  );

  // Atividades reais: as datas de criação e atualização de cada registro.
  const activity = useMemo<DerivedActivity[]>(() => {
    const entries: Array<DerivedActivity & { timestamp: number }> = [
      ...projects.map((entity) => ({ entity, kind: 'project' as const, title: entity.title })),
      ...members.map((entity) => ({ entity, kind: 'member' as const, title: entity.name })),
      ...events.map((entity) => ({ entity, kind: 'event' as const, title: entity.title })),
      ...publications.map((entity) => ({ entity, kind: 'publication' as const, title: entity.title })),
    ].map(({ entity, kind, title }) => {
      const updatedAt = entity.updatedAt ?? entity.createdAt ?? new Date().toISOString();
      const wasCreated = !entity.updatedAt || entity.updatedAt === entity.createdAt;
      return {
        id: `${kind}-${entity.documentId}`,
        kind,
        title,
        action: wasCreated ? content.activity.createdLabel : content.activity.updatedLabel,
        time: formatRelativeTime(updatedAt, locale),
        timestamp: new Date(updatedAt).getTime(),
      };
    });

    return entries.sort((a, b) => b.timestamp - a.timestamp).slice(0, 8);
  }, [content.activity.createdLabel, content.activity.updatedLabel, events, locale, members, projects, publications]);

  const realIsHost = sessionInfo?.isHost ?? false;
  const isLocalDevAdmin = Boolean(import.meta.env.DEV && realIsHost && session?.user.username === LOCAL_DEV_ADMIN_USERNAME);
  const effectivePersona = isLocalDevAdmin ? devPersona : null;
  const isHost = effectivePersona ? effectivePersona === 'host' : realIsHost;
  // Coordenador audita só a própria equipe; o Host audita tudo.
  const isCoordinator = effectivePersona ? effectivePersona === 'coordinator' : (sessionInfo?.isCoordinator ?? false);
  const canReview = isHost || isCoordinator;
  /*
   * O painel completo abre na primeira aprovação e continua aberto: editar o
   * próprio cadastro devolve o registro para a fila (e tira do site público),
   * mas não tranca a pessoa para fora do portal.
   */
  const hasApprovedProfile = effectivePersona
    ? effectivePersona === 'host' || effectivePersona === 'coordinator' || (effectivePersona === 'member' && devMemberStage !== 'pending')
    : realIsHost || isCoordinator || (sessionInfo?.accessGranted ?? false);
  // Papel exibido no cartão de saudação (só rótulo; a regra vale no servidor).
  const roleType = effectivePersona
    ? effectivePersona === 'member'
      ? 'authenticated'
      : effectivePersona
    : realIsHost
      ? 'host'
      : isCoordinator
        ? 'coordinator'
        : hasApprovedProfile
          ? 'authenticated'
          : 'candidate';

  const selectDevPersona = useCallback((persona: DemoPersona) => {
    setDevPersona(persona);
    setActiveView(DEFAULT_VIEW_BY_PERSONA[persona]);
  }, []);
  const selectDevMemberStage = useCallback(
    (stage: DevMemberStage) => {
      // Pré-Cadastro: as etapas 1 a 4 moram na página de cadastro (em visualização).
      if (stage === 'pending') {
        window.location.assign(demoRegisterUrl(locale, 1));
        return;
      }
      setDevPersona('member');
      setDevMemberStage(stage);
      setActiveView(stage === 'trail' ? 'dashboard-trail' : 'dashboard-profile');
    },
    [locale],
  );

  /*
   * Escopo dos cadastros. O servidor já recusa editar o que é de outra pessoa
   * (ver backend/src/utils/submission.ts); aqui a lista também só mostra o que
   * é dela, para o painel não oferecer um botão que vai falhar.
   */
  const isMine = useCallback(
    (entity: { submittedByUsername?: string | null }) =>
      isHost || (!!sessionInfo?.username && entity.submittedByUsername === sessionInfo.username),
    [isHost, sessionInfo?.username],
  );

  const visibleProjects = useMemo(() => projects.filter(isMine), [isMine, projects]);
  const visibleEvents = useMemo(() => events.filter(isMine), [events, isMine]);
  const visiblePublications = useMemo(() => publications.filter(isMine), [isMine, publications]);
  const mappedVisibleProjects = useMemo(() => visibleProjects.map((entity) => mapProject(entity, locale)), [locale, visibleProjects]);
  const mappedVisibleEvents = useMemo(() => visibleEvents.map((entity) => mapEvent(entity, locale)), [locale, visibleEvents]);
  const upcomingVisibleEvents = useMemo(
    () =>
      mappedVisibleEvents
        .filter((event) => new Date(event.startsAt).getTime() >= Date.now())
        .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()),
    [mappedVisibleEvents],
  );
  // Integrantes na gestão: o Host vê todos; a pessoa, só o próprio cadastro.
  const visibleMembers = useMemo(
    () => (isHost ? members : members.filter((member) => member.documentId === sessionInfo?.profileId)),
    [isHost, members, sessionInfo?.profileId],
  );

  // Cadastro da própria pessoa, usado na tela de espera.
  const ownMember = useMemo(
    () => members.find((member) => member.documentId === sessionInfo?.profileId) ?? null,
    [members, sessionInfo?.profileId],
  );

  /*
   * Perfil mostrado na aba Perfil: o próprio cadastro. No dock de demonstração
   * (Host simulando a persona de integrante, sem cadastro próprio) mostra um
   * integrante aprovado como amostra, só para leitura.
   */
  const profileTabMember = useMemo(
    () =>
      ownMember ??
      (effectivePersona === 'member'
        ? (members.find((member) => member.submissionStatus === 'approved' && member.status !== 'former') ?? null)
        : null),
    [effectivePersona, members, ownMember],
  );

  /*
   * Cursos cadastrados pela coordenação. Enquanto não houver nenhum, a tela
   * segue mostrando o catálogo de demonstração: uma trilha vazia no primeiro
   * dia não ajudaria ninguém a entender para que a página serve.
   */
  /*
   * A trilha cadastrada substitui a de demonstração inteira — módulos e
   * competências juntos. Misturar as duas deixaria competência de arquivo
   * apontando para módulo que não existe mais, e o progresso contaria errado.
   */
  const trilhaCadastrada = trailModules.length > 0;
  const mappedTrailModules = useMemo(
    () => (trilhaCadastrada ? [...trailModules].sort(sortByOrder).map(moduleFromEntity) : TRAIL_MODULES),
    [trailModules, trilhaCadastrada],
  );
  const mappedTrailCompetencies = useMemo(
    () =>
      trilhaCadastrada
        ? sortCompetenciesByTrail(
            [...trailCompetencies].sort(sortByOrder).map(competencyFromEntity),
            mappedTrailModules,
          )
        : TRAIL_COMPETENCIES,
    [trailCompetencies, trilhaCadastrada, mappedTrailModules],
  );

  const mappedTrailExercises = useMemo(
    () =>
      sortExercisesByTrail(
        [...trailExercises].sort(sortByOrder).map(exerciseFromEntity),
        mappedTrailCompetencies,
      ),
    [trailExercises, mappedTrailCompetencies],
  );
  const ownTrailExercises = useMemo(() => sessionInfo?.completedTrailExercises ?? [], [sessionInfo]);

  const mappedTrailCourses = useMemo(() => trailCourses.map(courseFromEntity), [trailCourses]);

  const mappedTrailSteps = useMemo(() => trailSteps.map((entity) => mapTrailStep(entity, locale)), [locale, trailSteps]);

  /*
   * Progresso da pessoa logada. Vem de /api/session/me: no cadastro esses
   * campos são privados, justamente para que o progresso de um integrante não
   * saia na API pública nem nas relações populadas.
   */
  const ownTrailProgress = useMemo<string[]>(() => sessionInfo?.trailProgress ?? [], [sessionInfo]);

  const ownTrailItems = useMemo(() => sessionInfo?.completedTrailItems ?? [], [sessionInfo]);
  const ownTrailCourses = useMemo(() => sessionInfo?.completedTrailCourses ?? [], [sessionInfo]);

  // A porcentagem de cada módulo sai da contagem dos itens, não do banco.
  const trailProgress = useMemo(
    () => buildTrailProgress(mappedTrailCompetencies, ownTrailItems, ownTrailCourses),
    [mappedTrailCompetencies, ownTrailCourses, ownTrailItems],
  );

  const ownProfile = useMemo(
    () => (ownMember ? mapMember(ownMember, locale) : null),
    [locale, ownMember],
  );
  // Só etapas que ainda existem: contar as removidas levava o número além de 100%.
  const etapasFeitas = mappedTrailSteps.filter((step) => ownTrailProgress.includes(step.id)).length;
  const trailPercent = mappedTrailSteps.length === 0 ? 0 : Math.round((etapasFeitas / mappedTrailSteps.length) * 100);
  const trailComplete = effectivePersona === 'member'
    ? devMemberStage === 'complete'
    : trilhaDeEntradaConcluida({
        carregado: status === 'ready',
        etapas: mappedTrailSteps.map((step) => ({ id: step.id })),
        concluidas: ownTrailProgress,
      });
  /*
   * Sem cadastro aprovado, o lugar da pessoa é a página de cadastro: lá ficam o
   * questionário (etapa 3) e a espera pela análise (etapa 4). Quem tem cadastro
   * aprovado é integrante, mesmo que a conta ainda esteja marcada como
   * candidata (contas aprovadas antes da promoção automática).
   */
  const needsRegistration = !effectivePersona && status === 'ready' && !hasApprovedProfile;
  const memberNeedsTrail = !isHost && !isCoordinator && hasApprovedProfile && !trailComplete;

  useEffect(() => {
    const wasLocked = previousMemberNeedsTrail.current;
    previousMemberNeedsTrail.current = memberNeedsTrail;
    if (!wasLocked || memberNeedsTrail || shouldReduceMotion) return;

    setUnlockingSections(true);
    const timeout = window.setTimeout(() => setUnlockingSections(false), 900);
    return () => window.clearTimeout(timeout);
  }, [memberNeedsTrail, shouldReduceMotion]);
  const sectionById = useCallback(
    (id: string, overrides: Partial<DashboardSection> = {}): DashboardSection => ({
      ...(content.sections.find((section) => section.id === id) ?? { id, label: id }),
      ...overrides,
    }),
    [content.sections],
  );
  const sections = useMemo<DashboardSection[]>(() => {
    if (needsRegistration) return [];
    if (isHost)
      return [
        sectionById('dashboard-overview'),
        sectionById('dashboard-projects'),
        sectionById('dashboard-trail'),
        sectionById('dashboard-manage'),
        sectionById('dashboard-review'),
        sectionById('dashboard-users'),
      ];
    if (isCoordinator)
      return [
        sectionById('dashboard-overview'),
        sectionById('dashboard-projects'),
        sectionById('dashboard-trail'),
        sectionById('dashboard-manage'),
        sectionById('dashboard-review'),
      ];
    /*
     * Integrante: Perfil, Visão Geral e Projetos só abrem depois da trilha
     * (Integrante Pós-Cadastro vê tudo trancado, menos a trilha).
     */
    return [
      sectionById('dashboard-profile', { locked: memberNeedsTrail }),
      sectionById('dashboard-overview', { locked: memberNeedsTrail }),
      sectionById('dashboard-projects', { locked: memberNeedsTrail }),
      sectionById('dashboard-trail'),
    ];
  }, [isCoordinator, isHost, memberNeedsTrail, needsRegistration, sectionById]);

  /*
   * Área interna do integrante (Pós-Cadastro e Completo) e do coordenador:
   * cabeçalho e lateral próprios, no lugar da navegação pública. Cada um
   * mantém as próprias seções. Host, cadastro e tela de entrada continuam com
   * o visual de antes.
   */
  const memberPortal = Boolean(session) && status === 'ready' && !needsRegistration && !isHost && (isCoordinator || hasApprovedProfile);
  useMemberPortalFlag(memberPortal);

  useEffect(() => {
    if (needsRegistration) {
      window.location.replace(ROUTES.register[locale]);
      return;
    }
    // Enquanto os dados não chegaram, nenhuma tela é a certa: escolher agora
    // seria adivinhar, e a correção apareceria como um pulo na cara da pessoa.
    if (status !== 'ready' && !effectivePersona) return;
    if (memberNeedsTrail && activeView !== 'dashboard-trail') {
      setActiveView('dashboard-trail');
      return;
    }
    if (sections.length > 0 && !sections.some((section) => section.id === activeView && !section.locked)) {
      setActiveView(sections.find((section) => !section.locked)?.id ?? sections[0].id);
    }
  }, [activeView, effectivePersona, locale, memberNeedsTrail, needsRegistration, sections, status]);

  /*
   * Credencial vencida no meio do uso: o painel volta para a entrada em vez de
   * continuar tentando gravar com um token que o servidor já recusa.
   */
  useEffect(() => {
    const expirou = () => setSession(null);
    window.addEventListener(SESSION_EXPIRED_EVENT, expirou);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, expirou);
  }, []);

  /*
   * Marcar (ou desmarcar) algo da trilha: etapa, item, curso ou exercício.
   *
   * A tela muda na hora e a gravação segue atrás, uma de cada vez. O servidor
   * guarda a lista inteira, então duas gravações simultâneas — cada uma
   * partindo da lista que tinha em mãos — faziam a segunda apagar a primeira:
   * quem marcava dois itens seguidos perdia um. Por isso a fila, e por isso
   * cada gravação relê a lista antes de somar a própria mudança (o que também
   * cobre o portal aberto em duas abas).
   *
   * Se não der para gravar, a marca volta atrás e a pessoa é avisada.
   */
  const filaDoProgresso = useRef<Promise<void>>(Promise.resolve());
  const [falhaAoGravar, setFalhaAoGravar] = useState(false);
  const marcarProgresso = useCallback(
    (campo: CampoDeProgresso, id: string, done: boolean): Promise<void> => {
      if (!session || !ownMember) return Promise.resolve();
      const naTela = (feito: boolean) =>
        setSessionInfo((atual) => (atual ? { ...atual, [campo]: comMarca(atual[campo] ?? [], id, feito) } : atual));

      setFalhaAoGravar(false);
      naTela(done);
      filaDoProgresso.current = filaDoProgresso.current.then(async () => {
        try {
          const gravado = (await fetchSessionInfo(session.jwt))[campo] ?? [];
          await updateEntry('members', ownMember.documentId, { [campo]: comMarca(gravado, id, done) }, session.jwt);
        } catch {
          naTela(!done);
          setFalhaAoGravar(true);
        }
      });
      return filaDoProgresso.current;
    },
    [ownMember, session],
  );

  const toggleTrailStep = useCallback((id: string, done: boolean) => marcarProgresso('trailProgress', id, done), [marcarProgresso]);
  const toggleTrailItem = useCallback((id: string, done: boolean) => marcarProgresso('completedTrailItems', id, done), [marcarProgresso]);
  const toggleTrailCourse = useCallback((id: string, done: boolean) => marcarProgresso('completedTrailCourses', id, done), [marcarProgresso]);
  const concluirExercicio = useCallback((id: string) => marcarProgresso('completedTrailExercises', id, true), [marcarProgresso]);

  /*
   * Dossiê de cada submissão: o que o auditor lê antes de decidir. Para uma
   * pessoa, o perfil, a trilha, as publicações e os projetos dela; para um
   * projeto ou publicação, os dados e a equipe.
   */
  const buildMemberDossier = useCallback(
    (member: StrapiMemberEntity): DossierSection[] => {
      const d = content.review.dossier;
      const mapped = mapMember(member, locale);
      const completed = member.trailSummary?.steps ?? 0;
      const memberProjects = projects.filter(
        (project) =>
          project.owner?.documentId === member.documentId ||
          (project.team ?? []).some((teamMember) => teamMember.documentId === member.documentId),
      );
      const memberPublications = publications.filter(
        (publication) =>
          publication.submittedByUsername === member.submittedByUsername ||
          (publication.members ?? []).some((author) => author.documentId === member.documentId),
      );

      return [
        {
          heading: d.profileHeading,
          entries: [
            ...(mapped.status === 'current'
              ? [
                  { label: mapped.role || '—', meta: peopleContent.filters.find((f) => f.id === mapped.category)?.label },
                  ...(mapped.researchArea ? [{ label: mapped.researchArea }] : []),
                ]
              : [{ label: mapped.academicBackground || '—', meta: `${mapped.startDate} – ${mapped.endDate}` }]),
            { label: member.advisor?.name ?? d.noAdvisor },
            ...(mapped.bio ? [{ label: mapped.bio }] : []),
          ],
        },
        {
          heading: d.trailHeading,
          entries:
            mappedTrailSteps.length === 0
              ? []
              : [
                  {
                    label: content.trail.progressLabel
                      .replace('{done}', String(completed))
                      .replace('{total}', String(mappedTrailSteps.length)),
                  },
                ],
        },
        {
          heading: d.linksHeading,
          entries: mapped.links.map((link) => ({ label: link.label, href: link.href })),
        },
        {
          heading: d.publicationsHeading,
          entries: memberPublications.map((publication) => ({
            label: publication.title,
            meta: [publication.venue, publication.year].filter(Boolean).join(' · '),
            href: publication.url ?? undefined,
          })),
        },
        {
          heading: d.projectsHeading,
          entries: memberProjects.map((project) => ({
            label: project.title,
            meta: projectsContent.filters.find((f) => f.id === project.category)?.label,
          })),
        },
      ];
    },
    [content.review.dossier, content.trail.progressLabel, locale, mappedTrailSteps.length, peopleContent.filters, projects, projectsContent.filters, publications],
  );

  /*
   * Revisão de projeto ou publicação: a auditoria vê o que mudou, campo a
   * campo, com o rótulo que o próprio formulário usa — sem precisar decorar
   * nome de campo do Strapi.
   */
  const buildFieldChanges = useCallback(
    (entity: Record<string, unknown>, revision: { fields: Record<string, unknown> }, labels: Record<string, string>) => {
      const asText = (value: unknown): string => {
        if (value === null || value === undefined || value === '') return '';
        if (Array.isArray(value)) {
          return value
            .map((item) =>
              item && typeof item === 'object' && 'name' in (item as Record<string, unknown>)
                ? String((item as { name: unknown }).name)
                : String(item),
            )
            .join(', ');
        }
        if (typeof value === 'object') {
          const record = value as Record<string, unknown>;
          return String(record.name ?? record.title ?? record.url ?? '—');
        }
        if (typeof value === 'boolean') return value ? content.manage.yesLabel : content.manage.noLabel;
        return String(value);
      };

      return Object.entries(revision.fields).map(([field, after]) => ({
        label: labels[field] ?? field,
        before: asText(entity[field]),
        after: asText(after),
      }));
    },
    [content.manage.noLabel, content.manage.yesLabel],
  );

  /*
   * Fila de auditoria. O Host vê tudo; o coordenador vê a própria equipe: as
   * pessoas que o declararam orientador, os projetos de que ele é responsável
   * e as publicações enviadas pelos orientandos. O servidor recusa qualquer
   * decisão fora disso (backend/src/utils/submission.ts).
   */
  const reviewItems = useMemo<ReviewItem[]>(() => {
    const d = content.review.dossier;
    const profileId = sessionInfo?.profileId;
    const reviewableMembers = isHost ? members : members.filter((member) => member.advisor?.documentId === profileId);
    const adviseeUsernames = new Set(
      reviewableMembers.map((member) => member.submittedByUsername).filter((name): name is string => Boolean(name)),
    );
    const reviewableProjects = isHost ? projects : projects.filter((project) => project.owner?.documentId === profileId);
    const reviewablePublications = isHost
      ? publications
      : publications.filter((publication) => publication.submittedByUsername && adviseeUsernames.has(publication.submittedByUsername));

    return [
      ...reviewableMembers.map((member) => {
        const revision = member.pendingChanges;
        /*
         * Edição de um cadastro publicado: entra na fila como pendente, com o
         * antes (o que está no ar) e o depois (o que foi pedido) para comparar.
         */
        if (revision?.status === 'pending') {
          const after = { ...member, ...revision.fields } as StrapiMemberEntity;
          return {
            documentId: member.documentId,
            collection: 'members' as const,
            kind: 'member' as const,
            title: member.name,
            submittedBy: member.submittedByUsername ?? undefined,
            status: 'pending' as const,
            reviewNote: '',
            image: mapMember(member, locale).image || undefined,
            dossier: buildMemberDossier(after),
            revision: {
              before: mapMember(member, locale),
              after: mapMember(after, locale),
              changedFields: Object.keys(revision.fields),
              submittedAt: revision.submittedAt,
            },
          };
        }
        return {
          documentId: member.documentId,
          collection: 'members' as const,
          kind: 'member' as const,
          title: member.name,
          submittedBy: member.submittedByUsername ?? undefined,
          status: member.submissionStatus ?? 'pending',
          reviewNote: member.reviewNote ?? '',
          reviewedBy: member.reviewedByUsername ?? undefined,
          reviewedAt: member.reviewedAt ?? undefined,
          image: mapMember(member, locale).image || undefined,
          dossier: buildMemberDossier(member),
        };
      }),
      ...reviewableProjects.map((project) => {
        const revision = project.pendingChanges;
        if (revision?.status === 'pending') {
          return {
            documentId: project.documentId,
            collection: 'projects' as const,
            kind: 'project' as const,
            title: project.title,
            submittedBy: project.submittedByUsername ?? undefined,
            status: 'pending' as const,
            reviewNote: '',
            dossier: [],
            revision: {
              fieldChanges: buildFieldChanges(
                project as unknown as Record<string, unknown>,
                revision as { fields: Record<string, unknown> },
                content.manage.projects.fields,
              ),
              changedFields: Object.keys(revision.fields),
              submittedAt: revision.submittedAt,
            },
          };
        }
        return {
        documentId: project.documentId,
        collection: 'projects' as const,
        kind: 'project' as const,
        title: project.title,
        submittedBy: project.submittedByUsername ?? undefined,
        status: project.submissionStatus ?? 'pending',
        reviewNote: project.reviewNote ?? '',
        reviewedBy: project.reviewedByUsername ?? undefined,
        reviewedAt: project.reviewedAt ?? undefined,
        dossier: [
          {
            heading: d.projectsHeading,
            entries: [
              { label: projectsContent.filters.find((f) => f.id === project.category)?.label ?? '', meta: project.summary ?? undefined },
              ...(project.owner ? [{ label: project.owner.name }] : []),
              ...(project.team ?? []).map((teamMember) => ({ label: teamMember.name })),
            ],
          },
        ],
        };
      }),
      ...reviewablePublications.map((publication) => {
        const revision = publication.pendingChanges;
        if (revision?.status === 'pending') {
          return {
            documentId: publication.documentId,
            collection: 'publications' as const,
            kind: 'publication' as const,
            title: publication.title,
            submittedBy: publication.submittedByUsername ?? undefined,
            status: 'pending' as const,
            reviewNote: '',
            dossier: [],
            revision: {
              fieldChanges: buildFieldChanges(
                publication as unknown as Record<string, unknown>,
                revision as { fields: Record<string, unknown> },
                content.manage.publications.fields,
              ),
              changedFields: Object.keys(revision.fields),
              submittedAt: revision.submittedAt,
            },
          };
        }
        return {
        documentId: publication.documentId,
        collection: 'publications' as const,
        kind: 'publication' as const,
        title: publication.title,
        submittedBy: publication.submittedByUsername ?? undefined,
        status: publication.submissionStatus ?? 'pending',
        reviewNote: publication.reviewNote ?? '',
        reviewedBy: publication.reviewedByUsername ?? undefined,
        reviewedAt: publication.reviewedAt ?? undefined,
        dossier: [
          {
            heading: d.publicationsHeading,
            entries: [
              { label: publication.authors ?? '—', meta: [publication.venue, publication.year].filter(Boolean).join(' · ') },
              ...(publication.url ? [{ label: publication.url, href: publication.url }] : []),
              ...(publication.doi ? [{ label: `DOI ${publication.doi}` }] : []),
            ],
          },
        ],
        };
      }),
    ];
  }, [
    buildFieldChanges,
    buildMemberDossier,
    content.manage.projects.fields,
    content.manage.publications.fields,
    content.review.dossier,
    isHost,
    locale,
    members,
    projects,
    projectsContent.filters,
    publications,
    sessionInfo?.profileId,
  ]);

  /*
   * "Próximos passos": o que espera por cada pessoa, derivado do estado —
   * cadastro incompleto, próxima etapa da trilha, envio recusado, fila.
   */
  const nextSteps = useMemo(() => {
    const n = content.nextSteps;
    const items: Array<{ id: string; label: string; view: string }> = [];

    if (ownMember) {
      const missing = [
        !ownMember.photo && content.manage.members.fields.photo,
        !ownMember.bio && !ownMember.bioOptOut && content.manage.members.fields.bio,
        !(Array.isArray(ownMember.links) && ownMember.links.length > 0) && content.manage.members.fields.links,
      ].filter((label): label is string => Boolean(label));
      if (missing.length > 0) {
        items.push({ id: 'profile', label: n.completeProfile.replace('{missing}', missing.join(', ').toLowerCase()), view: 'dashboard-manage' });
      }
    }

    const nextStep = [...mappedTrailSteps]
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .find((step) => !ownTrailProgress.includes(step.id));
    if (nextStep) {
      items.push({
        id: 'trail',
        label: ownTrailProgress.length === 0 ? n.startTrail : n.continueTrail.replace('{step}', nextStep.title),
        view: 'dashboard-trail',
      });
    }

    const rejected = [...visibleProjects, ...visiblePublications, ...(ownMember ? [ownMember] : [])].find(
      (entity) => entity.submissionStatus === 'rejected',
    );
    if (rejected) {
      items.push({
        id: 'rejected',
        label: n.fixRejected.replace('{title}', 'title' in rejected ? rejected.title : rejected.name),
        view: 'dashboard-manage',
      });
    }

    const awaiting = [...visibleProjects, ...visiblePublications].filter((entity) => entity.submissionStatus === 'pending').length;
    if (awaiting > 0) items.push({ id: 'awaiting', label: n.awaitingReview.replace('{count}', String(awaiting)), view: 'dashboard-manage' });

    if (canReview) {
      const pending = reviewItems.filter((item) => item.status === 'pending').length;
      if (pending > 0) {
        items.push({
          id: 'queue',
          label: (isHost ? n.queuePending : n.teamPending).replace('{count}', String(pending)),
          view: 'dashboard-review',
        });
      }
    }

    const [nextEvent] = upcomingEvents;
    if (nextEvent) {
      items.push({
        id: 'event',
        label: n.nextEvent
          .replace('{title}', nextEvent.title)
          .replace('{when}', new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(nextEvent.startsAt))),
        view: 'dashboard-overview',
      });
    }

    return items;
  }, [canReview, content.manage.members.fields, content.nextSteps, isHost, locale, mappedTrailSteps, ownMember, ownTrailProgress, reviewItems, upcomingEvents, visibleProjects, visiblePublications]);

  // Equipe do coordenador (orientandos) ou, para o Host, os integrantes ativos — com progresso na trilha.
  const teamMembers = useMemo(() => {
    const profileId = sessionInfo?.profileId;
    const base = isHost
      ? members.filter((member) => member.status !== 'former' && member.documentId !== profileId)
      : members.filter((member) => member.advisor?.documentId === profileId);
    return base.map((member) => {
      const done = member.trailSummary?.steps ?? 0;
      const pending = [member, ...projects.filter((project) => project.submittedByUsername === member.submittedByUsername)].filter(
        (entity) => entity.submissionStatus === 'pending',
      ).length;
      return { entity: member, mapped: mapMember(member, locale), done, pending };
    });
  }, [isHost, locale, members, projects, sessionInfo?.profileId]);

  // Contagens na trilha lateral: fila para quem audita, recusados para quem cadastra.
  const railBadges = useMemo<Record<string, number>>(() => {
    const badges: Record<string, number> = {};
    const pendingQueue = reviewItems.filter((item) => item.status === 'pending').length;
    if (canReview && pendingQueue > 0) badges['dashboard-review'] = pendingQueue;
    const rejectedOwn = [...visibleProjects, ...visiblePublications, ...(ownMember ? [ownMember] : [])].filter(
      (entity) => entity.submissionStatus === 'rejected',
    ).length;
    if (rejectedOwn > 0) badges['dashboard-manage'] = rejectedOwn;
    return badges;
  }, [canReview, ownMember, reviewItems, visibleProjects, visiblePublications]);

  // Opções dos formulários: categorias iguais às dos filtros públicos e a lista
  // de integrantes cadastrados para vincular responsável e equipe.
  const memberCategories = useMemo(
    () => peopleContent.filters.filter((filter) => filter.id !== 'all').map((filter) => ({ value: filter.id, label: filter.label })),
    [peopleContent.filters],
  );
  const projectCategories = useMemo(
    () => projectsContent.filters.filter((filter) => filter.id !== 'all').map((filter) => ({ value: filter.id, label: filter.label })),
    [projectsContent.filters],
  );
  const memberOptions = useMemo(
    () => members.map((member) => ({ value: member.documentId, label: member.name })),
    [members],
  );

  /*
   * Cadastro de pessoa = o que o card e o painel de detalhes mostram: foto,
   * nome, função, área, bio, links, idade; ex-integrante troca função/área por
   * formação e período. Campos técnicos (ordem de exibição) só para o Host.
   */
  const memberFields = useMemo<FieldDef[]>(() => {
    const isFormer = (values: Record<string, unknown>) => values.status === 'former';
    const isCurrent = (values: Record<string, unknown>) => values.status !== 'former';
    return [
      { name: 'name', kind: 'text', required: true },
      { name: 'photo', kind: 'image' },
      {
        name: 'status',
        kind: 'select',
        options: [
          { value: 'current', label: content.manage.statusLabels.current },
          { value: 'former', label: content.manage.statusLabels.former },
        ],
      },
      { name: 'category', kind: 'select', options: memberCategories, visibleWhen: isCurrent },
      { name: 'role', kind: 'text', translatable: true, visibleWhen: isCurrent },
      { name: 'researchArea', kind: 'text', translatable: true, visibleWhen: isCurrent },
      { name: 'academicBackground', kind: 'text', translatable: true, visibleWhen: isFormer },
      { name: 'startDate', kind: 'date', visibleWhen: isFormer },
      { name: 'endDate', kind: 'date', visibleWhen: isFormer },
      { name: 'bio', kind: 'textarea', translatable: true },
      { name: 'birthDate', kind: 'date' },
      { name: 'advisor', kind: 'relationOne', options: memberOptions },
      { name: 'links', kind: 'lines', hint: content.manage.linksHint, wide: true },
      ...(isHost ? [{ name: 'displayOrder', kind: 'number' } as FieldDef] : []),
    ];
  }, [content.manage.linksHint, content.manage.statusLabels, isHost, memberCategories, memberOptions]);

  // Cadastro de projeto = o card e o painel de detalhes de Projetos, mais o
  // andamento usado no painel. Destaque na home e ordem são decisão do Host.
  const projectFields = useMemo<FieldDef[]>(
    () => [
      { name: 'title', kind: 'text', required: true, translatable: true },
      { name: 'category', kind: 'select', options: projectCategories },
      { name: 'cover', kind: 'image' },
      { name: 'summary', kind: 'textarea', translatable: true },
      { name: 'description', kind: 'textarea', translatable: true },
      { name: 'highlights', kind: 'lines', translatable: true, hint: content.manage.highlightsHint, wide: true },
      { name: 'owner', kind: 'relationOne', options: memberOptions },
      { name: 'team', kind: 'relationMany', options: memberOptions },
      { name: 'progress', kind: 'number' },
      { name: 'nextMilestone', kind: 'text', translatable: true },
      ...(isHost ? [{ name: 'featured', kind: 'checkbox' } as FieldDef, { name: 'displayOrder', kind: 'number' } as FieldDef] : []),
    ],
    [content.manage.highlightsHint, isHost, memberOptions, projectCategories],
  );

  const eventFields = useMemo<FieldDef[]>(
    () => [
      { name: 'title', kind: 'text', required: true, translatable: true },
      { name: 'startsAt', kind: 'datetime', required: true },
      { name: 'place', kind: 'text', translatable: true },
    ],
    [],
  );

  const publicationFields = useMemo<FieldDef[]>(
    () => [
      { name: 'title', kind: 'text', required: true, translatable: true },
      {
        name: 'kind',
        kind: 'select',
        options: (['journal', 'conference', 'thesis', 'chapter', 'other'] as const).map((kind) => ({
          value: kind,
          label: content.manage.publicationKinds[kind],
        })),
      },
      { name: 'authors', kind: 'text' },
      { name: 'venue', kind: 'text' },
      { name: 'year', kind: 'number' },
      { name: 'url', kind: 'text' },
      { name: 'doi', kind: 'text' },
      { name: 'abstract', kind: 'textarea', translatable: true },
      { name: 'members', kind: 'relationMany', options: memberOptions },
      { name: 'displayOrder', kind: 'number' },
    ],
    [content.manage.publicationKinds, memberOptions],
  );

  const displayProjects = canReview ? mappedProjects : mappedVisibleProjects;
  // Placeholder local: a integração com a lista real de notificações entra em uma etapa futura.
  const submitCandidateEmail = () => {
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(candidateEmail.trim());
    setCandidateMessage(valid ? 'success' : 'invalid');
  };
  const candidateArea = (
    <CandidateArea
      content={content.candidate}
      email={candidateEmail}
      message={candidateMessage}
      onEmailChange={(value) => {
        setCandidateEmail(value);
        setCandidateMessage('');
      }}
      onSubmit={submitCandidateEmail}
    />
  );

  if (!sessionChecked) return null;

  if (publicCandidateView) {
    return <section className="dashboard-canvas px-5 pb-32 pt-8 sm:px-8 xl:px-10">{candidateArea}</section>;
  }

  if (!session) {
    return (
      <section className="dashboard-canvas px-5 pb-24 pt-6 sm:px-8 sm:pt-8">
        <motion.div
          className={`${SURFACE} mx-auto max-w-lg p-8 text-center`}
          initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: shouldReduceMotion ? 0.12 : 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <h2 className="text-2xl font-bold text-[#101d70]">{content.auth.heading}</h2>
          <p className="mt-3 text-sm leading-relaxed text-[#40527a]">{content.auth.paragraph}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button type="button" onClick={() => window.dispatchEvent(new CustomEvent(OPEN_LOGIN_EVENT))} className={BUTTON_PRIMARY}>
              {content.auth.loginLabel}
            </button>
            <button type="button" onClick={() => window.dispatchEvent(new CustomEvent(OPEN_REGISTER_EVENT))} className={BUTTON_SECONDARY}>
              {content.auth.registerLabel}
            </button>
          </div>
        </motion.div>
        <DemoDock content={content.demo} />
      </section>
    );
  }

  return (
    <section
      className="dashboard-canvas px-5 pb-32 pt-8 sm:px-8 xl:px-10"
      // Área do integrante: sem o título da página, o conteúdo começa logo abaixo do cabeçalho fixo (5rem) + respiro.
      style={memberPortal ? { paddingTop: '8rem' } : undefined}
    >
      {memberPortal && (
        <>
          <MemberPortalHeader
            content={content.memberChrome}
            homeHref={ROUTES.home[locale]}
            locale={locale}
            currentPath={ROUTES.dashboard[locale]}
            userName={ownProfile?.name ?? session.user.username}
            userImage={ownProfile?.image}
            onSignOut={signOut}
          />
          <MemberPortalRail
            sections={sections.map((section) => ({ ...section, badge: railBadges[section.id] }))}
            label={content.sectionsLabel}
            content={content.memberChrome}
            active={activeView}
            unlocking={unlockingSections}
            onSelect={setActiveView}
          />
        </>
      )}
      <div
        className={`mx-auto grid max-w-[1800px] grid-cols-1 gap-6 lg:gap-8 ${sections.length && !memberPortal ? 'lg:grid-cols-[220px_minmax(0,1fr)]' : ''}`}
      >
        {sections.length > 0 && !memberPortal && (
          <SectionRail
            sections={sections}
            label={content.sectionsLabel}
            active={activeView}
            badges={railBadges}
            unlocking={unlockingSections}
            onSelect={setActiveView}
          />
        )}

        <div className="min-w-0">
          {/*
            Saudação e "Sair": fora da área interna do integrante, que tem cabeçalho
            próprio (o "Sair" ganha lugar novo depois).
          */}
          {!memberPortal && (
          <motion.div
            className="flex flex-wrap items-center justify-between gap-4 border-b border-[#202863]/10 pb-6"
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: shouldReduceMotion ? 0.12 : 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex min-w-0 max-w-full items-center gap-4">
              {/* Foto da pessoa com o anel da trilha em volta: o progresso se desenha na chegada. */}
              <ProgressRing
                percent={trailPercent}
                size={76}
                label={content.identity.trailLabel.replace('{percent}', String(trailPercent))}
              >
                <Avatar name={ownProfile?.name ?? session.user.username} image={ownProfile?.image} size={60} className="ring-2 ring-white" />
              </ProgressRing>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="min-w-0 max-w-full break-words text-lg font-bold leading-snug text-[#101d70]">
                    {content.greeting.replace('{name}', ownProfile?.name ?? session.user.username)}
                  </p>
                  <span className="rounded-full bg-[#eaf0fb] px-2.5 py-0.5 text-[0.68rem] font-bold uppercase tracking-wide text-[#202863]">
                    {content.users.roles[roleType]}
                  </span>
                </div>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-sm text-[#5a6a92]">
                  {ownProfile?.status === 'current' && ownProfile.role && <span>{ownProfile.role}</span>}
                  {ownMember?.createdAt && (
                    <span>
                      {content.identity.memberSince.replace(
                        '{date}',
                        new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric' }).format(new Date(ownMember.createdAt)),
                      )}
                    </span>
                  )}
                  {mappedTrailSteps.length > 0 && (
                    <span className="font-semibold text-[#2f6be6]">{content.identity.trailLabel.replace('{percent}', String(trailPercent))}</span>
                  )}
                </p>
              </div>
            </div>
            <button type="button" onClick={signOut} className={BUTTON_SECONDARY}>
              {content.signOut}
            </button>
          </motion.div>
          )}

          {status !== 'ready' ? (
            <DataState status={status} labels={content.states} onRetry={() => void load()} />
          ) : needsRegistration || !activeView ? (
            // A caminho da página de cadastro (etapa 3 ou 4), ou ainda sem
            // saber qual tela cabe a quem entrou.
            <DataState status="loading" labels={content.states} onRetry={() => void load()} />
          ) : (
            /*
             * Uma tela por vez: a trilha lateral escolhe a vista e a troca é um
             * fade curto. Visão geral reúne números, atividades e agenda; o
             * resto tem tela própria.
             */
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeView}
                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                transition={{ duration: shouldReduceMotion ? 0.1 : 0.24, ease: [0.22, 1, 0.36, 1] }}
                className={memberPortal ? undefined : 'mt-8'}
              >
                {activeView === 'dashboard-overview' && (
                  !canReview ? (
                    <section id="dashboard-overview" className="scroll-mt-28" aria-labelledby="dashboard-member-overview-heading">
                      <div className="grid grid-cols-12 gap-5">
                        <MetricCard icon="projects" label={content.memberOverview.projectsLabel} value={mappedVisibleProjects.length} index={0} />
                        <MetricCard icon="events" label={content.memberOverview.eventsLabel} value={upcomingVisibleEvents.length} index={1} />
                        <MetricCard icon="members" label={content.memberOverview.trailLabel} value={trailPercent} index={2} />
                        <Panel className="col-span-12 xl:col-span-7" delay={0.12} icon={<DashboardGlyph icon="projects" />} id="dashboard-member-overview-heading" title={content.memberOverview.heading}>
                          {mappedVisibleProjects.length === 0 ? (
                            <p className="mt-5 text-sm text-[#5a6a92]">{content.memberOverview.noProjects}</p>
                          ) : (
                            <ul className="mt-4">
                              {mappedVisibleProjects.map((project, index) => (
                                <Reveal as="li" key={project.id} delay={index * 0.04} className={ROW}>
                                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#eaf0fb] text-[#2f6be6]" aria-hidden="true">
                                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
                                      <DashboardGlyph icon="projects" />
                                    </svg>
                                  </span>
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-bold text-[#101d70]">{project.title}</p>
                                    {project.summary && <p className="mt-1 line-clamp-1 text-xs text-[#5a6a92]">{project.summary}</p>}
                                  </div>
                                  <StatusBadge status={project.submissionStatus} label={content.review.statusLabels[project.submissionStatus]} />
                                </Reveal>
                              ))}
                            </ul>
                          )}
                        </Panel>
                        <Panel className="col-span-12 xl:col-span-5" delay={0.16} icon={<DashboardGlyph icon="events" />} id="dashboard-member-events-heading" title={content.memberOverview.eventsLabel}>
                          {upcomingVisibleEvents.length === 0 ? (
                            <div className="mt-5 rounded-xl bg-[#f4f6fb] p-5 text-sm leading-relaxed text-[#5a6a92]">
                              <p>{content.memberOverview.noEvents}</p>
                              <p className="mt-2 text-xs">{content.memberOverview.futureCalendar}</p>
                            </div>
                          ) : (
                            <ul className="mt-4">
                              {upcomingVisibleEvents.map((event, index) => (
                                <Reveal as="li" key={event.id} delay={index * 0.04} className={ROW}>
                                  <div className="min-w-0 flex-1">
                                    <p className="text-sm font-bold text-[#101d70]">{event.title}</p>
                                    <p className="mt-1 text-xs text-[#8894b4]">
                                      {new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(event.startsAt))}
                                      {event.place ? ` · ${event.place}` : ''}
                                    </p>
                                  </div>
                                </Reveal>
                              ))}
                            </ul>
                          )}
                        </Panel>
                      </div>
                    </section>
                  ) : (
                  <>
              <div className="grid grid-cols-12 gap-5">
                <MetricCard icon="projects" label={content.metrics.projects} value={mappedProjects.length} index={0} />
                <MetricCard icon="members" label={content.metrics.members} value={activeMembers.length} index={1} />
                <MetricCard icon="formerMembers" label={content.metrics.formerMembers} value={formerMembers.length} index={2} />
                <MetricCard icon="events" label={content.metrics.upcomingEvents} value={upcomingEvents.length} index={3} />

              <Panel className="col-span-12 xl:col-span-7" delay={0.12} icon={<DashboardGlyph icon="projects" />} id="dashboard-next-heading" title={content.nextSteps.heading} badge={<CountPill>{nextSteps.length}</CountPill>}>
                {nextSteps.length === 0 ? (
                  <p className="mt-5 text-sm text-[#5a6a92]">{content.nextSteps.allDone}</p>
                ) : (
                  <ol className="mt-4">
                    {nextSteps.map((step, index) => (
                      <li key={step.id}>
                        <button
                          type="button"
                          onClick={() => setActiveView(step.view)}
                          className={`${ROW} w-[calc(100%+1.5rem)] text-left ${FOCUS_RING}`}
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

                <Panel
                  as="section"
                  className="col-span-12 min-w-0 xl:col-span-5"
                  delay={0.16}
                  icon={<DashboardGlyph icon="events" />}
                  id="dashboard-agenda-heading"
                  title={content.agenda.heading}
                  badge={<CountPill>{upcomingEvents.length}</CountPill>}
                >
                  <div className="mt-5">
                    {upcomingEvents.length === 0 ? (
                      <p className="py-8 text-center text-sm text-slate-500">{content.agenda.emptyState}</p>
                    ) : (
                      <ul>
                        {upcomingEvents.map((event, index) => {
                          const date = new Date(event.startsAt);
                          return (
                            <Reveal as="li" key={event.id} delay={index * 0.06} className={ROW}>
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
                  </div>
                </Panel>

              {canReview && (
                <Panel
                  className="col-span-12 xl:col-span-7"
                  delay={0.2}
                  icon={<DashboardGlyph icon="members" />}
                  id="dashboard-team-heading"
                  title={isHost ? content.team.headingHost : content.team.headingCoordinator}
                  badge={<CountPill>{teamMembers.length}</CountPill>}
                >
                  {teamMembers.length === 0 ? (
                    <p className="mt-5 text-sm text-[#5a6a92]">{content.team.emptyState}</p>
                  ) : (
                    <ul className="mt-4 grid gap-x-10 md:grid-cols-2">
                      {teamMembers.map(({ entity, mapped, done, pending }, index) => (
                        <Reveal as="li" key={entity.documentId} delay={index * 0.04} className={ROW}>
                          <Avatar name={mapped.name} image={mapped.image} size={40} />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="truncate text-sm font-bold text-[#101d70]">{mapped.name}</p>
                              {pending > 0 && (
                                <span className="rounded-full bg-[#fdf3e2] px-2 py-0.5 text-[0.62rem] font-bold uppercase tracking-wide text-[#8a5a12]">
                                  {pending} {content.team.pendingLabel}
                                </span>
                              )}
                            </div>
                            <div className="mt-1.5 flex items-center gap-2">
                              <div className="h-1 w-full max-w-[160px] overflow-hidden rounded-full bg-[#202863]/10" aria-hidden="true">
                                <motion.div
                                  className="h-full rounded-full bg-gradient-to-r from-[#2f6be6] to-[#202863]"
                                  initial={false}
                                  animate={{ width: `${mappedTrailSteps.length ? Math.round((done / mappedTrailSteps.length) * 100) : 0}%` }}
                                  transition={{ duration: shouldReduceMotion ? 0 : 0.8, ease: [0.22, 1, 0.36, 1] }}
                                />
                              </div>
                              <span className="text-[0.7rem] font-semibold tabular-nums text-[#5a6a92]">
                                {done}/{mappedTrailSteps.length}
                              </span>
                            </div>
                          </div>
                        </Reveal>
                      ))}
                    </ul>
                  )}
                </Panel>
              )}

                <Panel as="section" className={`col-span-12 min-w-0 ${canReview ? 'xl:col-span-5' : 'xl:col-span-12'}`} delay={0.24} icon={<DashboardGlyph icon="projects" />} id="dashboard-activity-heading" title={content.activity.heading}>
                  <div className="relative mt-5 pl-2">
                    {/* Trilho vertical que se desenha de cima para baixo ao entrar na tela. */}
                    <motion.span
                      aria-hidden="true"
                      className="absolute bottom-3 left-[1.35rem] top-3 w-px origin-top bg-gradient-to-b from-[#2f6be6]/60 via-[#202863]/20 to-transparent"
                      initial={shouldReduceMotion ? false : { scaleY: 0 }}
                      whileInView={{ scaleY: 1 }}
                      viewport={{ once: true, margin: '-60px' }}
                      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                    />
                    <ul>
                      <AnimatePresence mode="popLayout" initial={false}>
                        {activity.map((item) => (
                          <motion.li
                            key={item.id}
                            layout={!shouldReduceMotion}
                            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                            transition={{ duration: shouldReduceMotion ? 0.12 : 0.24, ease: 'easeOut' }}
                            className="group/activity relative flex items-start gap-4 py-3"
                          >
                            <span
                              className="relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#202863]/10 bg-white text-[#2f6be6] shadow-[0_2px_8px_rgba(32,40,99,0.08)] transition-transform duration-300 ease-out motion-safe:group-hover/activity:scale-110"
                              aria-hidden="true"
                            >
                              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
                                <EntityGlyph kind={item.kind} />
                              </svg>
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm leading-snug text-[#40527a]">
                                {content.activity.kinds[item.kind]} <span className="font-bold text-[#101d70]">{item.title}</span>{' '}
                                {item.action}
                              </p>
                              <p className="mt-1 text-xs font-medium text-[#8894b4]">{item.time}</p>
                            </div>
                          </motion.li>
                        ))}
                      </AnimatePresence>
                    </ul>
                    {activity.length === 0 && (
                      <p className="py-8 text-center text-sm text-slate-500">{content.activity.emptyState}</p>
                    )}
                  </div>
                </Panel>
              </div>

                  </>
                  )
                )}

                {activeView === 'dashboard-projects' && (
              <section id="dashboard-projects" className="scroll-mt-28" aria-labelledby="dashboard-projects-heading">
                <div className={`${CARD} px-6 py-4`}>
                  <SectionHeader
                    compact
                    id="dashboard-projects-heading"
                    title={content.projects.heading}
                    icon={<DashboardGlyph icon="projects" />}
                    badge={<CountPill>{displayProjects.length}</CountPill>}
                    action={
                      <a
                        href={content.projects.viewAllHref}
                        className={`group/link inline-flex items-center gap-1.5 rounded-sm text-sm font-bold text-[#202863] ${FOCUS_RING}`}
                      >
                        {content.projects.viewAllLabel}
                        <svg
                          viewBox="0 0 24 24"
                          className="h-4 w-4 motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover/link:translate-x-1"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          aria-hidden="true"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h13m0 0-5-5m5 5-5 5" />
                        </svg>
                      </a>
                    }
                  />
                </div>

                {displayProjects.length === 0 ? (
                  <p className={`${CARD} mt-5 p-8 text-center text-sm text-slate-500`}>{content.projects.emptyState}</p>
                ) : (
                  /* Um card por projeto, com capa, categoria, andamento e equipe — ocupa a largura inteira em 2 a 4 colunas. */
                  <ul className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                    {displayProjects.map((project, index) => (
                      <Reveal as="li" key={project.id} delay={index * 0.05} className={`${CARD} group/project flex flex-col`}>
                        <div className="p-3 pb-0">
                          <ProjectCover project={project} coverLabel={projectsContent.coverLabel} className="aspect-[16/9] w-full" />
                        </div>
                        <div className="flex flex-1 flex-col p-5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-[#eaf0fb] px-2.5 py-0.5 text-[0.66rem] font-bold uppercase tracking-wide text-[#202863]">
                              {projectsContent.filters.find((filter) => filter.id === project.category)?.label}
                            </span>
                            <StatusBadge status={project.submissionStatus} label={content.review.statusLabels[project.submissionStatus]} />
                          </div>
                          <h3 className="mt-3 text-[1.02rem] font-bold leading-snug text-[#101d70]">
                            {project.submissionStatus === 'approved' ? (
                              <a
                                href={`${content.projects.viewAllHref}?project=${encodeURIComponent(project.id)}`}
                                className={`rounded-sm transition-colors hover:text-[#2f6be6] ${FOCUS_RING}`}
                              >
                                {project.title}
                              </a>
                            ) : (
                              project.title
                            )}
                          </h3>
                          {project.summary && <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#40527a]">{project.summary}</p>}

                          <div className="mt-auto pt-5">
                            <div className="flex items-center justify-between text-xs font-semibold text-[#5a6a92]">
                              <span>{content.projects.progressLabel.replace('{progress}', String(project.progress))}</span>
                              <span className="tabular-nums text-[#2f6be6]">{project.progress}%</span>
                            </div>
                            <div
                              className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#202863]/10"
                              role="progressbar"
                              aria-valuenow={project.progress}
                              aria-valuemin={0}
                              aria-valuemax={100}
                            >
                              <motion.div
                                className="h-full rounded-full bg-gradient-to-r from-[#2f6be6] to-[#202863]"
                                initial={{ width: shouldReduceMotion ? `${project.progress}%` : '0%' }}
                                whileInView={{ width: `${project.progress}%` }}
                                viewport={{ once: true, margin: '-40px' }}
                                transition={{ duration: shouldReduceMotion ? 0 : 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
                              />
                            </div>
                            <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#202863]/8 pt-4">
                              <p className="min-w-0 truncate text-xs text-[#8894b4]">
                                {project.nextMilestone ? `${content.projects.deadlineLabel}: ${project.nextMilestone}` : '—'}
                              </p>
                              <ul className="flex shrink-0 -space-x-2" aria-label={content.projects.teamLabel}>
                                {project.team.map((member) => (
                                  <li
                                    key={member.id}
                                    title={member.name}
                                    className="grid h-8 w-8 place-items-center rounded-full border-2 border-white bg-[#dfe9ff] text-[0.68rem] font-bold text-[#2f6be6] transition-transform duration-300 group-hover/project:-translate-y-0.5"
                                  >
                                    {getInitials(member.name)}
                                    <span className="sr-only">{member.name}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        </div>
                      </Reveal>
                    ))}
                  </ul>
                )}
              </section>
                )}

                {activeView === 'dashboard-profile' && !canReview && (
                  <MemberProfileTab
                    content={content}
                    locale={locale}
                    portraitLabel={peopleContent.portraitLabel}
                    member={profileTabMember}
                    fields={memberFields}
                    jwt={session.jwt}
                    canEdit={Boolean(ownMember)}
                    onChanged={() => void load()}
                  />
                )}

                {activeView === 'dashboard-trail' && (
              <DashboardTrail
                content={content}
                locale={locale}
                // No modo de demonstração, um módulo em andamento; para quem entrou de
                // verdade, o que está gravado no próprio cadastro.
                progress={effectivePersona === 'member' ? DEMO_TRAIL_PROGRESS : trailProgress}
                courses={mappedTrailCourses}
                trilhaCadastrada={trilhaCadastrada}
                rawCourses={trailCourses}
                modules={mappedTrailModules}
                competencies={mappedTrailCompetencies}
                rawModules={trailModules}
                rawCompetencies={trailCompetencies}
                exercises={mappedTrailExercises}
                rawExercises={trailExercises}
                completedExercises={ownTrailExercises}
                onFinishExercise={ownMember ? concluirExercicio : undefined}
                onToggleItem={ownMember ? toggleTrailItem : undefined}
                onToggleCourse={ownMember ? toggleTrailCourse : undefined}
                // "Adicionar curso": só Host e coordenadores (papéis vindos da sessão validada pelo servidor).
                canManageCourses={canReview}
                steps={mappedTrailSteps}
                completed={ownTrailProgress}
                onToggle={ownMember ? toggleTrailStep : undefined}
                canEdit={canReview}
                rawSteps={trailSteps}
                jwt={session.jwt}
                onChanged={() => void load()}
              />
                )}

                {activeView === 'dashboard-manage' && isCoordinator && !isHost ? (
                  <DashboardReview
                    content={content}
                    items={reviewItems.filter((item) => item.kind === 'member')}
                    jwt={session.jwt}
                    locale={locale}
                    portraitLabel={peopleContent.portraitLabel}
                    scopeHint={content.review.teamScopeHint}
                    onChanged={() => void load()}
                  />
                ) : activeView === 'dashboard-manage' && (
              <section id="dashboard-manage" className={`${CARD} scroll-mt-28`} aria-labelledby="dashboard-manage-heading">
                <div className="border-b border-[#202863]/8 px-6 py-4">
                  <SectionHeader
                    compact
                    id="dashboard-manage-heading"
                    title={content.manage.heading}
                    description={isHost ? undefined : content.manage.onlyMineHint}
                    icon={<DashboardGlyph icon="projects" />}
                  />
                </div>
                <div className="px-6 pb-6">
                {/* Abas: o indicador desliza entre elas com layoutId. */}
                <div className="flex flex-wrap gap-1 border-b border-[#202863]/10" role="tablist" aria-label={content.manage.heading}>
                  {(
                    [
                      ['projects', content.manage.projects.heading, visibleProjects.length],
                      ['publications', content.manage.publications.heading, visiblePublications.length],
                      ['members', isHost ? content.manage.members.heading : content.profile.heading, visibleMembers.length],
                      ['events', content.manage.events.heading, visibleEvents.length],
                    ] as const
                  ).map(([tab, label, count]) => {
                    const isActive = manageTab === tab;
                    return (
                      <button
                        key={tab}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setManageTab(tab)}
                        className={`relative -mb-px inline-flex items-center gap-2 rounded-t-lg px-4 py-2.5 text-sm font-semibold transition-colors duration-200 ${FOCUS_RING} ${
                          isActive ? 'text-[#101d70]' : 'text-[#5a6a92] hover:text-[#202863]'
                        }`}
                      >
                        {label}
                        <span className={`rounded-full px-1.5 py-0.5 text-[0.65rem] font-bold tabular-nums ${isActive ? 'bg-[#202863] text-white' : 'bg-[#eaf0fb] text-[#202863]'}`}>
                          {count}
                        </span>
                        {isActive && (
                          <motion.span
                            aria-hidden="true"
                            layoutId={shouldReduceMotion ? undefined : 'dashboard-manage-tab'}
                            className="absolute inset-x-2 -bottom-px h-[3px] rounded-full bg-gradient-to-r from-[#2f6be6] to-[#202863]"
                            transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-6" role="tabpanel">
                  {manageTab === 'projects' && (
                  <ManagePanel
                    bare
                    collection="projects"
                    labels={content.manage}
                    formLabels={content.manage.projects}
                    stateLabels={content.states}
                    fields={projectFields}
                    scopeHint={isHost ? undefined : content.manage.onlyMineHint}
                    rows={visibleProjects.map((project) => ({
                      documentId: project.documentId,
                      label: project.title,
                      note: project.reviewNote ?? undefined,
                      badge: (
                        <StatusBadge
                          status={project.submissionStatus ?? 'pending'}
                          label={content.review.statusLabels[project.submissionStatus ?? 'pending']}
                        />
                      ),
                    }))}
                    entityById={new Map(projects.map((project) => [project.documentId, project as unknown as Record<string, unknown>]))}
                    jwt={session.jwt}
                    onChanged={() => void load()}
                  />
                  )}
                  {manageTab === 'publications' && (
                  <ManagePanel
                    bare
                    collection="publications"
                    labels={content.manage}
                    formLabels={content.manage.publications}
                    stateLabels={content.states}
                    fields={publicationFields}
                    scopeHint={isHost ? undefined : content.manage.onlyMineHint}
                    rows={visiblePublications.map((publication) => ({
                      documentId: publication.documentId,
                      label: publication.title,
                      note: publication.reviewNote ?? undefined,
                      badge: (
                        <StatusBadge
                          status={publication.submissionStatus ?? 'pending'}
                          label={content.review.statusLabels[publication.submissionStatus ?? 'pending']}
                        />
                      ),
                    }))}
                    entityById={
                      new Map(publications.map((publication) => [publication.documentId, publication as unknown as Record<string, unknown>]))
                    }
                    jwt={session.jwt}
                    onChanged={() => void load()}
                  />
                  )}
                  {manageTab === 'members' && (
                  <ManagePanel
                    bare
                    collection="members"
                    locale={locale}
                    labels={content.manage}
                    formLabels={
                      isHost ? content.manage.members : { ...content.manage.members, heading: content.profile.heading }
                    }
                    stateLabels={content.states}
                    fields={memberFields}
                    canCreate={isHost || !ownMember}
                    rows={visibleMembers.map((member) => ({
                      documentId: member.documentId,
                      label: member.name,
                      note: member.reviewNote ?? undefined,
                      badge: (
                        <StatusBadge
                          status={member.submissionStatus ?? 'pending'}
                          label={content.review.statusLabels[member.submissionStatus ?? 'pending']}
                        />
                      ),
                    }))}
                    entityById={new Map(members.map((member) => [member.documentId, member as unknown as Record<string, unknown>]))}
                    jwt={session.jwt}
                    onChanged={() => void load()}
                  />
                  )}
                  {manageTab === 'events' && (
                  <ManagePanel
                    bare
                    collection="events"
                    locale={locale}
                    labels={content.manage}
                    formLabels={content.manage.events}
                    stateLabels={content.states}
                    fields={eventFields}
                    scopeHint={isHost ? undefined : content.manage.onlyMineHint}
                    rows={visibleEvents.map((event) => ({ documentId: event.documentId, label: event.title }))}
                    entityById={new Map(events.map((event) => [event.documentId, event as unknown as Record<string, unknown>]))}
                    jwt={session.jwt}
                    onChanged={() => void load()}
                  />
                  )}
                </div>
                </div>
              </section>
                )}

                {activeView === 'dashboard-review' && canReview && (
                  <DashboardReview
                    content={content}
                    items={reviewItems}
                    jwt={session.jwt}
                    locale={locale}
                    portraitLabel={peopleContent.portraitLabel}
                    scopeHint={isHost ? undefined : content.review.teamScopeHint}
                    onChanged={() => void load()}
                  />
                )}

                {activeView === 'dashboard-users' && isHost && (
                  <DashboardUsers content={content} jwt={session.jwt} currentUserId={session.user.id} />
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </div>
      {/* Fixo na tela: o cartão marcado pode estar longe do topo da trilha. */}
      {falhaAoGravar && (
        <div
          role="alert"
          className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-xl items-center gap-3 rounded-xl border border-[#a63b32]/25 bg-[#fdeeed] px-4 py-3 text-sm font-semibold text-[#a63b32] shadow-[0_12px_32px_-12px_rgba(16,29,112,0.45)]"
        >
          <p className="min-w-0 flex-1">{content.trail.saveError}</p>
          <button
            type="button"
            aria-label={content.trail.dismissLabel}
            onClick={() => setFalhaAoGravar(false)}
            className={`grid h-9 w-9 shrink-0 place-items-center rounded-md text-lg leading-none hover:bg-[#a63b32]/10 ${FOCUS_RING}`}
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
      )}
      {isLocalDevAdmin ? (
        <DemoDock
          content={content.demo}
          activePersona={devPersona}
          activeMemberStage={devMemberStage}
          onSelectPersona={selectDevPersona}
          onSelectMemberStage={selectDevMemberStage}
          stageNav={
            devPersona === 'member' ? (
              <DemoStageNav
                current={content.demo.memberStages[devMemberStage]}
                previousLabel={registerFlowTranslations[locale].demo.previous}
                nextLabel={registerFlowTranslations[locale].demo.next}
                // Antes do Pós-Cadastro, a etapa 4 do cadastro; depois do Completo, nada.
                onPrevious={() =>
                  devMemberStage === 'complete' ? selectDevMemberStage('trail') : window.location.assign(demoRegisterUrl(locale, 4))
                }
                onNext={devMemberStage === 'trail' ? () => selectDevMemberStage('complete') : undefined}
              />
            ) : undefined
          }
        />
      ) : (
        <DemoDock content={content.demo} currentUsername={session.user.username} />
      )}
    </section>
  );
}
