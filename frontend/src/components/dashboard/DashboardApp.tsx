import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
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
import DashboardReview, { StatusBadge, type ReviewItem } from './DashboardReview';
import DashboardUsers from './DashboardUsers';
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

/** Trilha lateral: acompanha a rolagem, como em Navigation.tsx. */
function SectionRail({ sections, label }: { sections: DashboardTranslations['sections']; label: string }) {
  const [activeId, setActiveId] = useState(sections[0]?.id ?? '');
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
                <span className="relative">{section.label}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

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
  // Quem entrou e se tem o papel Host (auditor).
  const [sessionInfo, setSessionInfo] = useState<SessionInfo | null>(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    setSession(getSession());
    setSessionChecked(true);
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

  const isHost = sessionInfo?.isHost ?? false;
  // Coordenador audita só a própria equipe; o Host audita tudo.
  const isCoordinator = sessionInfo?.isCoordinator ?? false;
  const canReview = isHost || isCoordinator;
  const profileStatus = sessionInfo?.profileStatus ?? 'none';
  /*
   * O painel completo abre na primeira aprovação e continua aberto: editar o
   * próprio cadastro devolve o registro para a fila (e tira do site público),
   * mas não tranca a pessoa para fora do portal.
   */
  const hasFullAccess = isHost || (sessionInfo?.accessGranted ?? false);
  // Situação mostrada na tela de espera (quem chega aqui ainda não foi aprovado).
  const waitingStatus = profileStatus === 'approved' ? 'pending' : profileStatus;

  const sections = useMemo(
    () =>
      content.sections.filter((section) => {
        if (section.id === 'dashboard-review') return canReview;
        if (section.id === 'dashboard-users') return isHost;
        return true;
      }),
    [canReview, content.sections, isHost],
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
   * Fila de auditoria. O Host vê tudo; o coordenador vê a própria equipe: as
   * pessoas que o declararam orientador e os projetos de que ele é responsável.
   * O servidor recusa qualquer decisão fora disso (backend/src/utils/submission.ts).
   */
  const reviewItems = useMemo<ReviewItem[]>(
    () => {
      const profileId = sessionInfo?.profileId;
      const reviewableProjects = isHost
        ? projects
        : projects.filter((project) => project.owner?.documentId === profileId);
      const reviewableMembers = isHost
        ? members
        : members.filter((member) => member.advisor?.documentId === profileId);

      return [
      ...reviewableProjects.map((project) => ({
        documentId: project.documentId,
        collection: 'projects' as const,
        kind: 'project' as const,
        title: project.title,
        submittedBy: project.submittedByUsername ?? undefined,
        status: project.submissionStatus ?? 'pending',
        reviewNote: project.reviewNote ?? '',
      })),
      ...reviewableMembers.map((member) => ({
        documentId: member.documentId,
        collection: 'members' as const,
        kind: 'member' as const,
        title: member.name,
        submittedBy: member.submittedByUsername ?? undefined,
        status: member.submissionStatus ?? 'pending',
        reviewNote: member.reviewNote ?? '',
      })),
      ];
    },
    [isHost, members, projects, sessionInfo?.profileId],
  );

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
      { name: 'advisor', kind: 'relationOne', options: memberOptions },
      { name: 'displayOrder', kind: 'number' },
    ],
    [content.manage.linksHint, content.manage.statusLabels, memberCategories, memberOptions],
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

  if (!sessionChecked) return null;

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
    <section className="bg-white px-5 pb-16 pt-8 sm:px-8">
      <div className="mx-auto grid max-w-[1432px] gap-8 lg:grid-cols-[188px_minmax(0,1fr)]">
        <SectionRail sections={sections} label={content.sectionsLabel} />

        <div className="min-w-0">
          <div className={`${CARD_CLASSES} flex flex-wrap items-center justify-between gap-4 p-5`}>
            <div className="flex items-center gap-3">
              <span
                className="grid h-12 w-12 place-items-center rounded-full bg-[#dfe9ff] text-base font-bold text-[#2f6be6]"
                aria-hidden="true"
              >
                {getInitials(session.user.username)}
              </span>
              <div className="min-w-0">
                <p className="text-base font-bold leading-snug text-[#101d70]">
                  {content.greeting.replace('{name}', session.user.username)}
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
          ) : !hasFullAccess ? (
            /*
             * Tela de espera: quem acabou de se cadastrar preenche o próprio
             * perfil e acompanha a situação. O resto do painel só abre quando a
             * auditoria aprova (a regra também vale no servidor).
             */
            <section id="dashboard-overview" className="mt-10 scroll-mt-28" aria-labelledby="dashboard-profile-heading">
              <div className={`${CARD_CLASSES} p-6`}>
                <div className="flex flex-wrap items-center gap-3">
                  <h2 id="dashboard-profile-heading" className="text-lg font-bold text-[#101d70]">
                    {content.profile.statusHeadings[waitingStatus]}
                  </h2>
                  {waitingStatus !== 'none' && (
                    <StatusBadge status={waitingStatus} label={content.review.statusLabels[waitingStatus]} />
                  )}
                </div>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#40527a]">
                  {content.profile.statusParagraphs[waitingStatus]}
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
                  labels={content.manage}
                  formLabels={{ ...content.manage.members, heading: content.profile.heading }}
                  stateLabels={content.states}
                  fields={memberFields}
                  canCreate={!ownMember}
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
                  <ManagePanel
                    collection="members"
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
                  <ManagePanel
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
                </div>
              </section>

              {canReview && (
                <DashboardReview
                  content={content}
                  items={reviewItems}
                  jwt={session.jwt}
                  scopeHint={isHost ? undefined : content.review.teamScopeHint}
                  onChanged={() => void load()}
                />
              )}

              {isHost && <DashboardUsers content={content} jwt={session.jwt} currentUserId={session.user.id} />}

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
            </>
          )}
        </div>
      </div>
    </section>
  );
}
