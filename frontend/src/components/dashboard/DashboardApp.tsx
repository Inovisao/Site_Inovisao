import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DashboardTranslations, PeopleTranslations, ProjectsTranslations } from '../../i18n/translations';
import type { Locale } from '../../i18n/config';
import { clearSession, getSession, type Session } from '../../lib/auth';
import { fetchSessionInfo, listEntries, type SessionInfo } from '../../lib/adminApi';
import { mapEvent, mapMember, mapProject, StrapiError } from '../../lib/strapi';
import type { StrapiEventEntity, StrapiMemberEntity, StrapiProjectEntity } from '../../lib/strapi';
import { OPEN_LOGIN_EVENT } from '../../lib/loginEvent';
import AnimatedCount from '../common/AnimatedCount';
import DataState from '../common/DataState';
import ManagePanel, { type FieldDef } from './DashboardManage';
<<<<<<< Updated upstream
import DashboardReview, { StatusBadge, type ReviewItem } from './DashboardReview';
=======
import DashboardReview, { StatusBadge, type DossierSection, type ReviewItem } from './DashboardReview';
import DashboardTrail from './DashboardTrail';
import { ProjectCover } from '../projects/ProjectsDirectory';
import DemoDock, { type DemoPersona, type DevMemberStage } from './DemoDock';
>>>>>>> Stashed changes
import DashboardUsers from './DashboardUsers';
import MemberProfileTab from './MemberProfileTab';
import { DashboardGlyph, EntityGlyph, type DashboardEntityKind, type DashboardIcon } from './dashboardIcons';

interface DashboardAppProps {
  content: DashboardTranslations;
  // Rótulos de categoria reaproveitados das páginas públicas, para o cadastro
  // usar exatamente os mesmos nomes que o site exibe.
  peopleContent: PeopleTranslations;
  projectsContent: ProjectsTranslations;
  locale: Locale;
}

const CARD_CLASSES = 'rounded-2xl border border-[#202863]/10 bg-white shadow-[0_6px_18px_rgba(32,40,99,0.05)]';

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202863] focus-visible:ring-offset-2';

// Seções da trilha lateral que só o Host enxerga.
const HOST_ONLY_SECTIONS = ['dashboard-review', 'dashboard-users'];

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

<<<<<<< Updated upstream
/** Trilha lateral: acompanha a rolagem, como em Navigation.tsx. */
function SectionRail({ sections, label }: { sections: DashboardTranslations['sections']; label: string }) {
  const [activeId, setActiveId] = useState(sections[0]?.id ?? '');
=======
const LOCAL_DEV_ADMIN_USERNAME = 'AdministradorProgramador';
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
>>>>>>> Stashed changes
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const elements = sections
      .map(({ id }) => document.getElementById(id))
      .filter((section): section is HTMLElement => section !== null);
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setActiveId(visible.target.id);
      },
      { rootMargin: '-96px 0px -55% 0px', threshold: 0 },
    );

    elements.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [sections]);

  return (
<<<<<<< Updated upstream
    <nav aria-label={label} className="hidden lg:block">
      <ul className="sticky top-28 flex flex-col gap-1">
        {sections.map((section) => {
          const isActive = section.id === activeId;
          return (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                aria-current={isActive ? 'true' : undefined}
                className={`relative block rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors duration-200 ease-out ${FOCUS_RING} ${
                  isActive ? 'text-[#101d70]' : 'text-[#5a6a92] hover:text-[#202863]'
=======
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
>>>>>>> Stashed changes
                }`}
              >
                {isActive && (
                  <motion.span
                    aria-hidden="true"
                    layoutId={shouldReduceMotion ? undefined : 'dashboard-rail-indicator'}
                    className="absolute inset-0 rounded-lg bg-[#eaf0fb]"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
<<<<<<< Updated upstream
                <span className="relative">{section.label}</span>
              </a>
=======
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
>>>>>>> Stashed changes
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

<<<<<<< Updated upstream
function MetricCard({
  icon,
  label,
  value,
  index,
}: {
  icon: DashboardIcon;
  label: string;
  value: number;
  index: number;
}) {
=======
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
>>>>>>> Stashed changes
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.article
      initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: shouldReduceMotion ? 0.12 : 0.3,
        ease: 'easeOut',
        delay: shouldReduceMotion ? 0 : index * 0.06,
      }}
      className={`${CARD_CLASSES} p-5 motion-safe:transition motion-safe:duration-300 motion-safe:ease-out motion-safe:hover:-translate-y-1 motion-safe:hover:shadow-[0_14px_30px_rgba(32,40,99,0.10)]`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium leading-snug text-[#40527a]">{label}</p>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#dfe9ff] text-[#2f6be6]" aria-hidden="true">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
            <DashboardGlyph icon={icon} />
          </svg>
        </span>
      </div>
      <p className="mt-3 text-4xl font-bold tabular-nums leading-none text-[#101d70]">
        <AnimatedCount value={value} />
      </p>
    </motion.article>
  );
}

export default function DashboardApp({ content, peopleContent, projectsContent, locale }: DashboardAppProps) {
  const [session, setSession] = useState<Session | null>(null);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [members, setMembers] = useState<StrapiMemberEntity[]>([]);
  const [projects, setProjects] = useState<StrapiProjectEntity[]>([]);
  const [events, setEvents] = useState<StrapiEventEntity[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
<<<<<<< Updated upstream
=======
  // Tela aberta no painel (uma por vez) — atividades e agenda moram na visão geral.
  const [activeView, setActiveView] = useState('dashboard-overview');
  const [devPersona, setDevPersona] = useState<DemoPersona>('host');
  const [devMemberStage, setDevMemberStage] = useState<DevMemberStage>('pending');
  const [unlockingSections, setUnlockingSections] = useState(false);
  const previousMemberNeedsTrail = useRef(false);
  const [publicCandidateView, setPublicCandidateView] = useState(false);
  const [candidateEmail, setCandidateEmail] = useState('');
  const [candidateMessage, setCandidateMessage] = useState<'success' | 'invalid' | ''>('');
  // Aba aberta nos cadastros (uma superfície, em vez de quatro caixas empilhadas).
  const [manageTab, setManageTab] = useState<'projects' | 'publications' | 'members' | 'events'>('projects');
>>>>>>> Stashed changes
  // Quem entrou e se tem o papel Host (auditor).
  const [sessionInfo, setSessionInfo] = useState<SessionInfo | null>(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
<<<<<<< Updated upstream
    setSession(getSession());
    setSessionChecked(true);
=======
    const stored = getSession();
    const params = new URLSearchParams(window.location.search);
    setSession(stored);
    setPublicCandidateView(params.get('candidate') === '1');
    setSessionChecked(true);

    // Mantém compatibilidade com links antigos; os CTAs públicos usam a área de Candidato.
    if (!stored && params.get('register') === '1') {
      window.setTimeout(() => window.dispatchEvent(new CustomEvent(OPEN_REGISTER_EVENT)), 150);
    }
>>>>>>> Stashed changes
  }, []);

  const load = useCallback(async () => {
    if (!session) return;
    setStatus('loading');

    try {
      const [memberList, projectList, eventList, info] = await Promise.all([
        listEntries<StrapiMemberEntity>('members', session.jwt),
        listEntries<StrapiProjectEntity>('projects', session.jwt),
        listEntries<StrapiEventEntity>('events', session.jwt),
        fetchSessionInfo(session.jwt),
      ]);
      setMembers(memberList);
      setProjects(projectList);
      setEvents(eventList);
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
  }, [content.activity.createdLabel, content.activity.updatedLabel, events, locale, members, projects]);

<<<<<<< Updated upstream
  const isHost = sessionInfo?.isHost ?? false;
  const profileStatus = sessionInfo?.profileStatus ?? 'none';
  // O painel completo só abre depois que a auditoria aprova o cadastro da pessoa.
  const hasFullAccess = isHost || profileStatus === 'approved';

  const sections = useMemo(
    () => content.sections.filter((section) => !HOST_ONLY_SECTIONS.includes(section.id) || isHost),
    [content.sections, isHost],
=======
  const realIsHost = sessionInfo?.isHost ?? false;
  const isLocalDevAdmin = Boolean(import.meta.env.DEV && realIsHost && session?.user.username === LOCAL_DEV_ADMIN_USERNAME);
  const effectivePersona = isLocalDevAdmin ? devPersona : null;
  const isHost = effectivePersona ? effectivePersona === 'host' : realIsHost;
  // Coordenador audita só a própria equipe; o Host audita tudo.
  const isCoordinator = effectivePersona ? effectivePersona === 'coordinator' : (sessionInfo?.isCoordinator ?? false);
  const canReview = isHost || isCoordinator;
  const realRoleType = sessionInfo?.roleType ?? 'candidate';
  const profileStatus = sessionInfo?.profileStatus ?? 'none';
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
  // Situação mostrada na tela de espera (quem chega aqui ainda não foi aprovado).
  const waitingStatus = profileStatus === 'approved' ? 'pending' : profileStatus;

  const selectDevPersona = useCallback((persona: DemoPersona) => {
    setDevPersona(persona);
    setActiveView(DEFAULT_VIEW_BY_PERSONA[persona]);
  }, []);
  const selectDevMemberStage = useCallback((stage: DevMemberStage) => {
    setDevPersona('member');
    setDevMemberStage(stage);
    setActiveView(stage === 'pending' ? 'dashboard-manage' : stage === 'trail' ? 'dashboard-trail' : 'dashboard-profile');
  }, []);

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
>>>>>>> Stashed changes
  );

  // Cadastro da própria pessoa, usado na tela de espera.
  const ownMember = useMemo(
    () => members.find((member) => member.documentId === sessionInfo?.profileId) ?? null,
    [members, sessionInfo?.profileId],
  );

<<<<<<< Updated upstream
  const reviewItems = useMemo<ReviewItem[]>(
    () => [
      ...projects.map((project) => ({
=======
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

  const mappedTrailSteps = useMemo(() => trailSteps.map((entity) => mapTrailStep(entity, locale)), [locale, trailSteps]);

  // Etapas concluídas pela pessoa logada (guardadas no próprio cadastro).
  const ownTrailProgress = useMemo<string[]>(
    () => (Array.isArray(ownMember?.trailProgress) ? ownMember.trailProgress.filter((id): id is string => typeof id === 'string') : []),
    [ownMember],
  );

  const ownProfile = useMemo(
    () => (ownMember ? mapMember(ownMember, locale) : null),
    [locale, ownMember],
  );
  const trailPercent = mappedTrailSteps.length === 0 ? 0 : Math.round((ownTrailProgress.length / mappedTrailSteps.length) * 100);
  const trailComplete = effectivePersona === 'member'
    ? devMemberStage === 'complete'
    : mappedTrailSteps.length > 0 && mappedTrailSteps.every((step) => ownTrailProgress.includes(step.id));
  const isCandidateView = !effectivePersona && realRoleType === 'candidate';
  const isPendingMember = !isCandidateView && !hasApprovedProfile;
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
    if (isCandidateView) return [];
    if (isPendingMember) return [sectionById('dashboard-manage', { label: content.profile.singleSectionLabel })];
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
  }, [content.profile.singleSectionLabel, isCandidateView, isCoordinator, isHost, isPendingMember, memberNeedsTrail, sectionById]);

  useEffect(() => {
    if (isCandidateView) {
      if (activeView !== 'dashboard-candidate') setActiveView('dashboard-candidate');
      return;
    }
    if (memberNeedsTrail && activeView !== 'dashboard-trail') {
      setActiveView('dashboard-trail');
      return;
    }
    if (sections.length > 0 && !sections.some((section) => section.id === activeView && !section.locked)) {
      setActiveView(sections.find((section) => !section.locked)?.id ?? sections[0].id);
    }
  }, [activeView, isCandidateView, memberNeedsTrail, sections]);

  const toggleTrailStep = useCallback(
    async (stepId: string, done: boolean) => {
      if (!session || !ownMember) return;
      const next = done ? [...new Set([...ownTrailProgress, stepId])] : ownTrailProgress.filter((id) => id !== stepId);
      await updateEntry('members', ownMember.documentId, { trailProgress: next }, session.jwt);
      await load();
    },
    [load, ownMember, ownTrailProgress, session],
  );

  /*
   * Dossiê de cada submissão: o que o auditor lê antes de decidir. Para uma
   * pessoa, o perfil, a trilha, as publicações e os projetos dela; para um
   * projeto ou publicação, os dados e a equipe.
   */
  const buildMemberDossier = useCallback(
    (member: StrapiMemberEntity): DossierSection[] => {
      const d = content.review.dossier;
      const mapped = mapMember(member, locale);
      const completed = Array.isArray(member.trailProgress) ? member.trailProgress.length : 0;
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
      ...reviewableProjects.map((project) => ({
>>>>>>> Stashed changes
        documentId: project.documentId,
        collection: 'projects' as const,
        kind: 'project' as const,
        title: project.title,
        submittedBy: project.submittedByUsername ?? undefined,
        status: project.submissionStatus ?? 'pending',
        reviewNote: project.reviewNote ?? '',
      })),
      ...members.map((member) => ({
        documentId: member.documentId,
        collection: 'members' as const,
        kind: 'member' as const,
        title: member.name,
        submittedBy: member.submittedByUsername ?? undefined,
        status: member.submissionStatus ?? 'pending',
        reviewNote: member.reviewNote ?? '',
      })),
<<<<<<< Updated upstream
    ],
    [members, projects],
  );
=======
    ];
  }, [buildMemberDossier, content.review.dossier, isHost, locale, members, projects, projectsContent.filters, publications, sessionInfo?.profileId]);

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
      const done = Array.isArray(member.trailProgress) ? member.trailProgress.length : 0;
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
>>>>>>> Stashed changes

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

  const memberFields = useMemo<FieldDef[]>(
    () => [
      { name: 'name', kind: 'text', required: true },
      {
        name: 'status',
        kind: 'select',
        options: [
          { value: 'current', label: content.manage.statusLabels.current },
          { value: 'former', label: content.manage.statusLabels.former },
        ],
      },
      { name: 'category', kind: 'select', options: memberCategories },
      { name: 'role', kind: 'text', translatable: true },
      { name: 'researchArea', kind: 'text', translatable: true },
      { name: 'bio', kind: 'textarea', translatable: true },
      { name: 'photo', kind: 'image' },
      { name: 'photoPosition', kind: 'text' },
      { name: 'academicBackground', kind: 'text', translatable: true },
      { name: 'startDate', kind: 'date' },
      { name: 'endDate', kind: 'date' },
      { name: 'birthDate', kind: 'date' },
      { name: 'links', kind: 'lines', hint: content.manage.linksHint },
      { name: 'displayOrder', kind: 'number' },
    ],
    [content.manage.linksHint, content.manage.statusLabels, memberCategories],
  );

  const projectFields = useMemo<FieldDef[]>(
    () => [
      { name: 'title', kind: 'text', required: true, translatable: true },
      { name: 'category', kind: 'select', options: projectCategories },
      { name: 'summary', kind: 'textarea', translatable: true },
      { name: 'description', kind: 'textarea', translatable: true },
      { name: 'highlights', kind: 'lines', translatable: true, hint: content.manage.highlightsHint },
      { name: 'cover', kind: 'image' },
      { name: 'coverPosition', kind: 'text' },
      { name: 'featured', kind: 'checkbox' },
      { name: 'progress', kind: 'number' },
      { name: 'nextMilestone', kind: 'text', translatable: true },
      { name: 'owner', kind: 'relationOne', options: memberOptions },
      { name: 'team', kind: 'relationMany', options: memberOptions },
      { name: 'displayOrder', kind: 'number' },
    ],
    [content.manage.highlightsHint, memberOptions, projectCategories],
  );

  const eventFields = useMemo<FieldDef[]>(
    () => [
      { name: 'title', kind: 'text', required: true, translatable: true },
      { name: 'startsAt', kind: 'datetime', required: true },
      { name: 'place', kind: 'text', translatable: true },
    ],
    [],
  );

<<<<<<< Updated upstream
=======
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

  const memberRegistrationLabels = {
    ...content.manage.members,
    heading: content.profile.heading,
    newLabel: content.profile.startLabel,
  };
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

>>>>>>> Stashed changes
  if (!sessionChecked) return null;

  if (publicCandidateView) {
    return <section className="dashboard-canvas px-5 pb-32 pt-8 sm:px-8 xl:px-10">{candidateArea}</section>;
  }

  if (!session) {
    return (
      <section className="bg-white px-5 py-24 sm:px-8">
        <div className={`${CARD_CLASSES} mx-auto max-w-lg p-8 text-center`}>
          <h2 className="text-2xl font-bold text-[#101d70]">{content.auth.heading}</h2>
          <p className="mt-3 text-sm leading-relaxed text-[#40527a]">{content.auth.paragraph}</p>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent(OPEN_LOGIN_EVENT))}
            className={`mt-6 min-h-11 rounded-full bg-[#202863] px-7 py-2.5 text-sm font-bold text-white transition duration-200 ease-out hover:bg-[#2f6be6] ${FOCUS_RING}`}
          >
            {content.auth.loginLabel}
          </button>
        </div>
      </section>
    );
  }

  return (
<<<<<<< Updated upstream
    <section className="bg-white px-5 pb-16 pt-8 sm:px-8">
      <div className="mx-auto grid max-w-[1432px] gap-8 lg:grid-cols-[188px_minmax(0,1fr)]">
        <SectionRail sections={sections} label={content.sectionsLabel} />

        <div className="min-w-0">
          <div className={`${CARD_CLASSES} flex flex-wrap items-center justify-between gap-4 p-5`}>
            <div className="flex items-center gap-3">
              <span
                className="grid h-12 w-12 place-items-center rounded-full bg-[#dfe9ff] text-base font-bold text-[#2f6be6]"
                aria-hidden="true"
=======
    <section className="dashboard-canvas px-5 pb-32 pt-8 sm:px-8 xl:px-10">
      <div className={`mx-auto grid max-w-[1800px] grid-cols-1 gap-6 lg:gap-8 ${sections.length ? 'lg:grid-cols-[220px_minmax(0,1fr)]' : ''}`}>
        {sections.length > 0 && (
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
>>>>>>> Stashed changes
              >
                {getInitials(session.user.username)}
              </span>
              <div className="min-w-0">
<<<<<<< Updated upstream
                <p className="text-base font-bold leading-snug text-[#101d70]">
                  {content.greeting.replace('{name}', session.user.username)}
=======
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
>>>>>>> Stashed changes
                </p>
                <p className="mt-0.5 text-sm text-[#5a6a92]">{content.paragraph}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={signOut}
              className={`rounded-md border border-[#202863] px-5 py-2 text-sm font-bold text-[#202863] transition hover:bg-[#202863] hover:text-white ${FOCUS_RING}`}
            >
              {content.signOut}
            </button>
          </div>

          {status !== 'ready' ? (
            <DataState status={status} labels={content.states} onRetry={() => void load()} />
          ) : isCandidateView ? (
            candidateArea
          ) : isPendingMember ? (
            /*
             * Tela de espera: quem acabou de se cadastrar preenche o próprio
             * perfil e acompanha a situação. O resto do painel só abre quando a
             * auditoria aprova (a regra também vale no servidor).
             */
<<<<<<< Updated upstream
            <section id="dashboard-overview" className="mt-10 scroll-mt-28" aria-labelledby="dashboard-profile-heading">
              <div className={`${CARD_CLASSES} p-6`}>
=======
            <section id="dashboard-manage" className="mt-10 scroll-mt-28" aria-labelledby="dashboard-profile-heading">
              <div className={`${SURFACE} p-6`}>
>>>>>>> Stashed changes
                <div className="flex flex-wrap items-center gap-3">
                  <h2 id="dashboard-profile-heading" className="text-lg font-bold text-[#101d70]">
                    {content.profile.statusHeadings[profileStatus]}
                  </h2>
                  {profileStatus !== 'none' && (
                    <StatusBadge status={profileStatus} label={content.review.statusLabels[profileStatus]} />
                  )}
                </div>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#40527a]">
                  {content.profile.statusParagraphs[profileStatus]}
                </p>

                {ownMember?.reviewNote && (
                  <div className="mt-4 rounded-lg bg-[#f4f6fb] px-4 py-3">
                    <p className="text-xs font-bold uppercase tracking-wide text-[#8894b4]">
                      {content.profile.reviewNoteLabel}
                    </p>
                    <p className="mt-1 text-sm text-[#40527a]">{ownMember.reviewNote}</p>
                  </div>
                )}
              </div>

              <div className="mt-4">
                <ManagePanel
                  collection="members"
                  locale={locale}
                  labels={content.manage}
                  formLabels={memberRegistrationLabels}
                  stateLabels={content.states}
                  fields={memberFields}
                  canCreate={!ownMember}
                  submitLabel={content.profile.submitLabel}
                  rows={
                    ownMember
                      ? [
                          {
                            documentId: ownMember.documentId,
                            label: ownMember.name,
                            badge: (
                              <StatusBadge
                                status={ownMember.submissionStatus ?? 'pending'}
                                label={content.review.statusLabels[ownMember.submissionStatus ?? 'pending']}
                              />
                            ),
                          },
                        ]
                      : []
                  }
                  entityById={
                    new Map(
                      ownMember ? [[ownMember.documentId, ownMember as unknown as Record<string, unknown>]] : [],
                    )
                  }
                  jwt={session.jwt}
                  onChanged={() => void load()}
                />
              </div>
            </section>
          ) : (
<<<<<<< Updated upstream
            <>
              <section id="dashboard-overview" className="mt-10 scroll-mt-28" aria-labelledby="dashboard-overview-heading">
                <h2 id="dashboard-overview-heading" className="text-lg font-bold text-[#101d70]">
                  {content.metrics.heading}
                </h2>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <MetricCard icon="projects" label={content.metrics.projects} value={mappedProjects.length} index={0} />
                  <MetricCard icon="members" label={content.metrics.members} value={activeMembers.length} index={1} />
                  <MetricCard icon="formerMembers" label={content.metrics.formerMembers} value={formerMembers.length} index={2} />
                  <MetricCard icon="events" label={content.metrics.upcomingEvents} value={upcomingEvents.length} index={3} />
                </div>
              </section>
=======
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
                className="mt-8"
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
>>>>>>> Stashed changes

              <section id="dashboard-projects" className="mt-10 scroll-mt-28" aria-labelledby="dashboard-projects-heading">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 id="dashboard-projects-heading" className="text-lg font-bold text-[#101d70]">
                    {content.projects.heading}
                  </h2>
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
                </div>

                {mappedProjects.length === 0 ? (
                  <p className="mt-6 text-center text-slate-500">{content.projects.emptyState}</p>
                ) : (
                  <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {mappedProjects.map((project) => (
                      <article
                        key={project.id}
                        className={`${CARD_CLASSES} flex flex-col p-5 motion-safe:transition motion-safe:duration-300 motion-safe:ease-out motion-safe:hover:-translate-y-1 motion-safe:hover:shadow-[0_14px_30px_rgba(32,40,99,0.10)]`}
                      >
                        <span className="w-fit rounded-full bg-[#f4f6fb] px-3 py-1 text-xs font-semibold text-[#202863]">
                          {projectsContent.filters.find((filter) => filter.id === project.category)?.label}
                        </span>
                        <h3 className="mt-3 text-base font-bold leading-snug text-[#101d70]">{project.title}</h3>

                        <div className="mt-4">
                          <div className="flex items-center justify-between text-xs font-semibold text-[#40527a]">
                            <span>{content.projects.progressLabel.replace('{progress}', String(project.progress))}</span>
                            <span className="tabular-nums text-[#2f6be6]">{project.progress}%</span>
                          </div>
                          <div
                            className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#eef3ff]"
                            role="progressbar"
                            aria-valuenow={project.progress}
                            aria-valuemin={0}
                            aria-valuemax={100}
                          >
                            <motion.div
                              className="h-full rounded-full bg-gradient-to-r from-[#2f6be6] to-[#202863]"
                              initial={{ width: shouldReduceMotion ? `${project.progress}%` : '0%' }}
                              whileInView={{ width: `${project.progress}%` }}
                              viewport={{ once: true, margin: '-60px' }}
                              transition={{ duration: shouldReduceMotion ? 0 : 0.85, ease: 'easeOut' }}
                            />
                          </div>
                        </div>

                        <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#202863]/10 pt-4">
                          <div className="min-w-0">
                            <p className="text-[0.7rem] font-semibold uppercase tracking-wide text-[#8894b4]">
                              {content.projects.deadlineLabel}
                            </p>
                            <p className="mt-1 truncate text-sm font-semibold text-[#40527a]">{project.nextMilestone || '—'}</p>
                          </div>
                          <ul className="flex shrink-0 -space-x-2" aria-label={content.projects.teamLabel}>
                            {project.team.map((member) => (
                              <li
                                key={member.id}
                                title={member.name}
                                className="grid h-8 w-8 place-items-center rounded-full border-2 border-white bg-[#dfe9ff] text-[0.7rem] font-bold text-[#2f6be6] shadow-[0_2px_6px_rgba(32,40,99,0.12)]"
                              >
                                {getInitials(member.name)}
                                <span className="sr-only">{member.name}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>

              <section id="dashboard-manage" className="mt-10 scroll-mt-28" aria-labelledby="dashboard-manage-heading">
                <h2 id="dashboard-manage-heading" className="text-lg font-bold text-[#101d70]">
                  {content.manage.heading}
                </h2>
                <div className="mt-4 grid gap-4">
                  <ManagePanel
                    collection="projects"
                    labels={content.manage}
                    formLabels={content.manage.projects}
                    stateLabels={content.states}
                    fields={projectFields}
                    rows={projects.map((project) => ({
                      documentId: project.documentId,
                      label: project.title,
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
                  <ManagePanel
                    collection="members"
                    labels={content.manage}
                    formLabels={content.manage.members}
                    stateLabels={content.states}
                    fields={memberFields}
                    rows={members.map((member) => ({
                      documentId: member.documentId,
                      label: member.name,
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
                  <ManagePanel
                    collection="events"
                    labels={content.manage}
                    formLabels={content.manage.events}
                    stateLabels={content.states}
                    fields={eventFields}
                    rows={events.map((event) => ({ documentId: event.documentId, label: event.title }))}
                    entityById={new Map(events.map((event) => [event.documentId, event as unknown as Record<string, unknown>]))}
                    jwt={session.jwt}
                    onChanged={() => void load()}
                  />
                </div>
              </section>

              {isHost && (
                <>
                  <DashboardReview content={content} items={reviewItems} jwt={session.jwt} onChanged={() => void load()} />
                  <DashboardUsers content={content} jwt={session.jwt} currentUserId={session.user.id} />
                </>
              )}

              <div className="mt-10 grid gap-8 xl:grid-cols-[minmax(0,1fr)_336px]">
                <section id="dashboard-activity" className="min-w-0 scroll-mt-28" aria-labelledby="dashboard-activity-heading">
                  <h2 id="dashboard-activity-heading" className="text-lg font-bold text-[#101d70]">
                    {content.activity.heading}
                  </h2>
                  <div className={`${CARD_CLASSES} mt-4 px-5 py-2`}>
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
                            className="group/activity flex items-start gap-4 border-b border-[#202863]/8 py-4 last:border-b-0"
                          >
                            <span
                              className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#dfe9ff] text-[#2f6be6] motion-safe:transition motion-safe:duration-300 motion-safe:ease-out motion-safe:group-hover/activity:scale-105"
                              aria-hidden="true"
                            >
                              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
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
                </section>

                <section id="dashboard-agenda" className="min-w-0 scroll-mt-28" aria-labelledby="dashboard-agenda-heading">
                  <h2 id="dashboard-agenda-heading" className="text-lg font-bold text-[#101d70]">
                    {content.agenda.heading}
                  </h2>
                  <div className={`${CARD_CLASSES} mt-4 px-5 py-2`}>
                    {upcomingEvents.length === 0 ? (
                      <p className="py-8 text-center text-sm text-slate-500">{content.agenda.emptyState}</p>
                    ) : (
                      <ul>
                        {upcomingEvents.map((event) => {
                          const date = new Date(event.startsAt);
                          return (
                            <li key={event.id} className="flex items-center gap-4 border-b border-[#202863]/8 py-4 last:border-b-0">
                              <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-[#f4f6fb] text-[#202863]">
                                <span className="text-lg font-bold leading-none tabular-nums">
                                  {new Intl.DateTimeFormat(locale, { day: '2-digit' }).format(date)}
                                </span>
                                <span className="mt-0.5 text-[0.65rem] font-bold uppercase tracking-wide text-[#2f6be6]">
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
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </section>
              </div>
<<<<<<< Updated upstream
            </>
          )}
        </div>
      </div>
=======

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
      {isLocalDevAdmin ? (
        <DemoDock
          content={content.demo}
          activePersona={devPersona}
          activeMemberStage={devMemberStage}
          onSelectPersona={selectDevPersona}
          onSelectMemberStage={selectDevMemberStage}
        />
      ) : (
        <DemoDock content={content.demo} currentUsername={session.user.username} />
      )}
>>>>>>> Stashed changes
    </section>
  );
}
