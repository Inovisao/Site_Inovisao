import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useId, useMemo, useState } from 'react';
import type { ComponentProps } from 'react';
import type { Locale } from '../../i18n/config';
import { ROUTES } from '../../i18n/routes';
import type { DashboardTranslations } from '../../i18n/translations';
import type { PortalRoleType, PortalUser } from '../../lib/adminApi';
import { createAccessLink, invitePortalUser, listPortalUsers, mensagemDeErro, updatePortalUser } from '../../lib/adminApi';
import { StrapiError, type StrapiMemberEntity } from '../../lib/strapi';
import DataState from '../common/DataState';
import { BUTTON_PRIMARY, BUTTON_SECONDARY, CARD, CountPill, FOCUS_RING, INPUT_CLASSES, ROW, SectionHeader } from './dashboardUi';

/**
 * Contas do portal, administradas pelo próprio site (só para o Host): quem
 * entra, o que cada pessoa pode fazer e a qual cadastro a conta pertence.
 *
 * Convite e "link de acesso" não dependem de e-mail: o servidor devolve um
 * código de uso único, e o Host manda o link por onde costuma falar com a
 * pessoa, que escolhe a própria senha (ver backend/src/utils/acessoDeConta.ts).
 */

interface DashboardUsersProps {
  content: DashboardTranslations;
  locale: Locale;
  jwt: string;
  currentUserId: number;
  members: StrapiMemberEntity[];
  onChanged: () => void | Promise<void>;
}

// Na ordem da alçada, do menor para o maior. O coordenador fica entre os dois:
// ele audita a própria equipe, e o Host audita todo mundo.
const ROLE_ORDER: PortalRoleType[] = ['candidate', 'authenticated', 'coordinator', 'host'];
const FILTERS = ['all', 'noProfile', 'candidate', 'authenticated', 'coordinator', 'host', 'blocked'] as const;
type UserFilter = (typeof FILTERS)[number];

const semAcento = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const passaNoFiltro = (user: PortalUser, filtro: UserFilter) => {
  if (filtro === 'all') return true;
  if (filtro === 'noProfile') return !user.profileId;
  if (filtro === 'blocked') return user.blocked;
  return user.roleType === filtro;
};

const PILL = 'rounded-full px-2.5 py-1 text-[0.68rem] font-bold uppercase tracking-wide';
const SMALL_ACTION = `inline-flex min-h-9 items-center rounded-full bg-[#eaf0fb] px-4 py-1.5 text-xs font-bold text-[#202863] transition hover:bg-[#dfe9ff] disabled:opacity-50 ${FOCUS_RING}`;
const LABEL = 'text-[0.7rem] font-bold uppercase tracking-[0.12em] text-[#5a6a92]';

interface LinkPronto {
  name: string;
  url: string;
}

export default function DashboardUsers({ content, locale, jwt, currentUserId, members, onChanged }: DashboardUsersProps) {
  const labels = content.users;
  const ids = { search: useId(), filter: useId(), profile: useId(), name: useId(), email: useId(), role: useId(), link: useId() };
  const [users, setUsers] = useState<PortalUser[]>([]);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Enquanto a lista não chega, "nenhuma conta" seria uma afirmação falsa.
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<UserFilter>('all');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteProfile, setInviteProfile] = useState('');
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviting, setInviting] = useState(false);
  const [linkPronto, setLinkPronto] = useState<LinkPronto | null>(null);
  const [copied, setCopied] = useState(false);
  // Conta cuja escolha de cadastro está aberta.
  const [linking, setLinking] = useState<number | null>(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    let active = true;
    setStatus('loading');

    listPortalUsers(jwt)
      .then((list) => {
        if (!active) return;
        setUsers(list);
        setStatus('ready');
      })
      .catch(() => {
        if (active) setStatus('error');
      });

    return () => {
      active = false;
    };
  }, [attempt, jwt]);

  /*
   * Cadastros que podem ganhar uma conta: sem dono, ou registrados por um Host
   * em nome de outra pessoa. Os que já são de alguém não aparecem.
   */
  const available = useMemo(() => {
    const hosts = new Set(users.filter((user) => user.roleType === 'host').map((user) => user.username));
    return members
      .filter((member) => !member.submittedByUsername || hosts.has(member.submittedByUsername))
      // O cadastro do próprio Host já tem dono.
      .filter((member) => !users.some((user) => user.profileId === member.documentId))
      .sort((a, b) => a.name.localeCompare(b.name, locale));
  }, [locale, members, users]);

  const visible = useMemo(() => {
    const termo = semAcento(search.trim());
    return users.filter(
      (user) =>
        passaNoFiltro(user, filter) &&
        (!termo || semAcento(`${user.username} ${user.email} ${user.profileName ?? ''}`).includes(termo)),
    );
  }, [filter, search, users]);

  const change = async (user: PortalUser, data: Parameters<typeof updatePortalUser>[1]) => {
    setBusyId(user.id);
    setError(null);

    try {
      const updated = await updatePortalUser(user.id, data, jwt);
      setUsers((current) =>
        current.map((item) => {
          if (item.id === updated.id) return updated;
          // O cadastro mudou de conta: a antiga não o tem mais.
          return updated.profileId && item.profileId === updated.profileId
            ? { ...item, profileId: null, profileName: null, profileStatus: 'none' as const }
            : item;
        }),
      );
      setLinking(null);
      if (data.profileId !== undefined) await onChanged();
    } catch (changeError) {
      setError(mensagemDeErro(content.states.saveError, changeError));
    } finally {
      setBusyId(null);
    }
  };

  const showLink = (name: string, code: string, convite: boolean) => {
    const params = new URLSearchParams({ code, ...(convite ? { convite: '1' } : {}) });
    setCopied(false);
    setLinkPronto({ name, url: `${window.location.origin}${ROUTES.passwordReset[locale]}?${params.toString()}` });
  };

  const accessLink = async (user: PortalUser) => {
    if (!window.confirm(labels.confirmLink.replace('{name}', user.profileName ?? user.username))) return;
    setBusyId(user.id);
    setError(null);
    try {
      const { code } = await createAccessLink(user.id, jwt);
      setUsers((current) => current.map((item) => (item.id === user.id ? { ...item, confirmed: true } : item)));
      showLink(user.profileName ?? user.username, code, false);
    } catch (linkError) {
      setError(mensagemDeErro(content.states.saveError, linkError));
    } finally {
      setBusyId(null);
    }
  };

  const invite: NonNullable<ComponentProps<'form'>['onSubmit']> = async (event) => {
    event.preventDefault();
    if (inviting) return;
    const form = new FormData(event.currentTarget);

    setInviting(true);
    setInviteError(null);
    try {
      const { user, code } = await invitePortalUser(
        {
          email: String(form.get('email') ?? ''),
          name: String(form.get('name') ?? ''),
          memberId: inviteProfile || undefined,
          roleType: String(form.get('role') ?? 'authenticated') as PortalRoleType,
        },
        jwt,
      );
      setUsers((current) => [...current, user].sort((a, b) => a.username.localeCompare(b.username, locale)));
      setInviteOpen(false);
      setInviteProfile('');
      showLink(user.profileName ?? user.username, code, true);
      await onChanged();
    } catch (inviteFailure) {
      const repetido = inviteFailure instanceof StrapiError && /email already taken/i.test(inviteFailure.message);
      setInviteError(repetido ? labels.invite.emailTaken : mensagemDeErro(content.states.saveError, inviteFailure));
    } finally {
      setInviting(false);
    }
  };

  const copy = async () => {
    if (!linkPronto) return;
    try {
      await navigator.clipboard.writeText(linkPronto.url);
      setCopied(true);
    } catch {
      // Sem permissão de área de transferência: o campo já fica selecionado para copiar à mão.
      document.getElementById(ids.link)?.focus();
    }
  };

  return (
    <section id="dashboard-users" className={`${CARD} scroll-mt-28`} aria-labelledby="dashboard-users-heading">
      <div className="border-b border-[#202863]/8 px-6 py-4">
        <SectionHeader
          compact
          id="dashboard-users-heading"
          title={labels.heading}
          description={labels.paragraph}
          icon={
            <>
              <circle cx="8" cy="9" r="3" />
              <circle cx="16" cy="9" r="3" />
              <path strokeLinecap="round" d="M3.5 19a4.5 4.5 0 0 1 9 0" />
              <path strokeLinecap="round" d="M11.5 19a4.5 4.5 0 0 1 9 0" />
            </>
          }
          badge={<CountPill>{users.length}</CountPill>}
          action={
            <button
              type="button"
              aria-expanded={inviteOpen}
              onClick={() => {
                setInviteError(null);
                setInviteOpen((open) => !open);
              }}
              className={BUTTON_PRIMARY}
            >
              {labels.invite.openLabel}
            </button>
          }
        />
      </div>
      <div className="px-6 pb-4">
        {linkPronto && (
          <div role="status" className="mt-4 rounded-xl border border-[#2f6be6]/25 bg-[#eaf1ff] p-4">
            <p className="text-sm font-bold text-[#101d70]">{labels.link.heading.replace('{name}', linkPronto.name)}</p>
            <p className="mt-1 text-sm text-[#40527a]">{labels.link.paragraph}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <input
                id={ids.link}
                readOnly
                aria-label={labels.link.fieldLabel}
                value={linkPronto.url}
                onFocus={(event) => event.currentTarget.select()}
                className={`${INPUT_CLASSES} min-w-0 flex-1 basis-60`}
              />
              <button type="button" onClick={() => void copy()} className={BUTTON_PRIMARY}>
                {copied ? labels.link.copiedLabel : labels.link.copyLabel}
              </button>
              <button type="button" onClick={() => setLinkPronto(null)} className={BUTTON_SECONDARY}>
                {labels.link.closeLabel}
              </button>
            </div>
          </div>
        )}

        {inviteOpen && (
          <form onSubmit={invite} className="mt-4 rounded-2xl border border-[#202863]/10 bg-[#f8faff] p-5">
            <h3 className="text-base font-bold text-[#101d70]">{labels.invite.heading}</h3>
            <p className="mt-1 text-sm text-[#40527a]">{labels.invite.paragraph}</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="flex min-w-0 flex-col gap-1.5">
                <label htmlFor={ids.profile} className={LABEL}>
                  {labels.invite.profileLabel}
                </label>
                <select
                  id={ids.profile}
                  value={inviteProfile}
                  onChange={(event) => setInviteProfile(event.currentTarget.value)}
                  className={INPUT_CLASSES}
                >
                  <option value="">{labels.invite.noProfileOption}</option>
                  {available.map((member) => (
                    <option key={member.documentId} value={member.documentId}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </div>
              {!inviteProfile && (
                <div className="flex min-w-0 flex-col gap-1.5">
                  <label htmlFor={ids.name} className={LABEL}>
                    {labels.invite.nameLabel}
                  </label>
                  <input id={ids.name} name="name" required minLength={3} maxLength={60} autoComplete="off" className={INPUT_CLASSES} />
                </div>
              )}
              <div className="flex min-w-0 flex-col gap-1.5">
                <label htmlFor={ids.email} className={LABEL}>
                  {labels.invite.emailLabel}
                </label>
                <input id={ids.email} name="email" type="email" required autoComplete="off" className={INPUT_CLASSES} />
              </div>
              <div className="flex min-w-0 flex-col gap-1.5">
                <label htmlFor={ids.role} className={LABEL}>
                  {labels.roleLabel}
                </label>
                <select id={ids.role} name="role" defaultValue="authenticated" className={INPUT_CLASSES}>
                  {ROLE_ORDER.filter((role) => role !== 'candidate').map((role) => (
                    <option key={role} value={role}>
                      {labels.roles[role]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {inviteError && (
              <p className="mt-4 rounded-lg bg-[#fdeeed] px-4 py-3 text-sm font-medium text-[#a63b32]" role="alert">
                {inviteError}
              </p>
            )}
            <div className="mt-5 flex flex-wrap gap-3">
              <button type="submit" disabled={inviting} className={BUTTON_PRIMARY}>
                {inviting ? content.states.saving : labels.invite.submitLabel}
              </button>
              <button type="button" onClick={() => setInviteOpen(false)} className={BUTTON_SECONDARY}>
                {content.manage.cancelLabel}
              </button>
            </div>
          </form>
        )}

        {error && (
          <p className="mt-4 rounded-lg bg-[#fdeeed] px-4 py-3 text-sm font-medium text-[#a63b32]" role="alert">
            {error}
          </p>
        )}

        {status === 'ready' && users.length > 0 && (
          <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem]">
            <input
              id={ids.search}
              type="search"
              aria-label={labels.searchLabel}
              placeholder={labels.searchPlaceholder}
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
              className={INPUT_CLASSES}
            />
            <select
              id={ids.filter}
              aria-label={labels.filterLabel}
              value={filter}
              onChange={(event) => setFilter(event.currentTarget.value as UserFilter)}
              className={INPUT_CLASSES}
            >
              {FILTERS.map((item) => (
                <option key={item} value={item}>
                  {labels.filters[item]} ({users.filter((user) => passaNoFiltro(user, item)).length})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="mt-3">
          {status !== 'ready' ? (
            <DataState status={status} labels={content.states} onRetry={() => setAttempt((current) => current + 1)} />
          ) : visible.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">{users.length === 0 ? labels.emptyState : labels.noResults}</p>
          ) : (
            <ul>
              {visible.map((user, index) => {
                const isSelf = user.id === currentUserId;
                const busy = busyId === user.id;
                return (
                  <motion.li
                    key={user.id}
                    initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: shouldReduceMotion ? 0.12 : 0.24,
                      ease: 'easeOut',
                      delay: shouldReduceMotion ? 0 : Math.min(index, 10) * 0.03,
                    }}
                    className={ROW}
                  >
                    <div className="min-w-0 flex-1 basis-full lg:basis-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="min-w-0 truncate text-sm font-bold text-[#101d70]">{user.username}</p>
                        {isSelf && <span className={`${PILL} bg-[#eaf0fb] text-[#202863]`}>{labels.selfLabel}</span>}
                        {user.blocked && <span className={`${PILL} bg-[#fdeeed] text-[#a63b32]`}>{labels.blockedLabel}</span>}
                        {!user.confirmed && <span className={`${PILL} bg-[#fdf3e2] text-[#8a5a12]`}>{labels.unconfirmedLabel}</span>}
                        {!user.profileId && <span className={`${PILL} bg-[#fdf3e2] text-[#8a5a12]`}>{labels.noProfileLabel}</span>}
                      </div>
                      <p className="mt-0.5 truncate text-xs font-medium text-[#5a6a92]">{user.email}</p>
                      {user.profileName && (
                        <p className="mt-0.5 text-xs text-[#5a6a92]">
                          {labels.profileOf.replace('{name}', user.profileName)}
                          {user.profileStatus !== 'none' && ` · ${content.review.statusLabels[user.profileStatus]}`}
                        </p>
                      )}
                    </div>

                    <label className="flex min-w-0 items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#5a6a92]">
                      {labels.roleLabel}
                      <select
                        value={user.roleType}
                        disabled={isSelf || busy}
                        onChange={(event) => {
                          const roleType = event.currentTarget.value as PortalRoleType;
                          // Um toque errado na lista não pode criar um Host nem tirar o acesso de ninguém.
                          if (window.confirm(labels.confirmRole.replace('{name}', user.username).replace('{role}', labels.roles[roleType])))
                            void change(user, { roleType });
                        }}
                        className="min-h-9 min-w-0 rounded-lg border border-[#202863]/15 bg-white px-3 py-1.5 text-sm font-semibold normal-case tracking-normal text-[#101d70] transition focus:border-[#2f6be6] focus:outline-none focus:ring-2 focus:ring-[#2f6be6]/25 disabled:opacity-50"
                      >
                        {ROLE_ORDER.map((role) => (
                          <option key={role} value={role}>
                            {labels.roles[role]}
                          </option>
                        ))}
                      </select>
                    </label>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        aria-expanded={linking === user.id}
                        onClick={() => setLinking((current) => (current === user.id ? null : user.id))}
                        className={SMALL_ACTION}
                      >
                        {user.profileId ? labels.changeProfileLabel : labels.linkProfileLabel}
                      </button>
                      {!isSelf && (
                        <button type="button" disabled={busy || user.blocked} onClick={() => void accessLink(user)} className={SMALL_ACTION}>
                          {labels.accessLinkLabel}
                        </button>
                      )}
                      {!isSelf && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            if (user.blocked || window.confirm(labels.confirmBlock.replace('{name}', user.username)))
                              void change(user, { blocked: !user.blocked });
                          }}
                          className={`min-h-9 rounded-full px-4 py-1.5 text-xs font-bold transition disabled:opacity-50 ${FOCUS_RING} ${
                            user.blocked
                              ? 'bg-[#e6f4ec] text-[#1c7a4b] hover:bg-[#d6ecdf]'
                              : 'bg-[#fdeeed] text-[#a63b32] hover:bg-[#fbdedb]'
                          }`}
                        >
                          {user.blocked ? labels.unblockLabel : labels.blockLabel}
                        </button>
                      )}
                    </div>

                    {linking === user.id && (
                      <form
                        className="basis-full rounded-xl border border-[#202863]/10 bg-[#f8faff] p-4"
                        onSubmit={(event) => {
                          event.preventDefault();
                          const profileId = String(new FormData(event.currentTarget).get('profile') ?? '');
                          if (profileId !== (user.profileId ?? '')) void change(user, { profileId: profileId || null });
                          else setLinking(null);
                        }}
                      >
                        <label className="flex flex-col gap-1.5">
                          <span className={LABEL}>{labels.chooseProfileLabel}</span>
                          <select name="profile" defaultValue={user.profileId ?? ''} className={INPUT_CLASSES}>
                            <option value="">{labels.noProfileLabel}</option>
                            {user.profileId && !available.some((member) => member.documentId === user.profileId) && (
                              <option value={user.profileId}>{user.profileName}</option>
                            )}
                            {available.map((member) => (
                              <option key={member.documentId} value={member.documentId}>
                                {member.name}
                              </option>
                            ))}
                          </select>
                        </label>
                        <p className="mt-2 text-xs leading-relaxed text-[#5a6a92]">{labels.linkHint}</p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button type="submit" disabled={busy} className={BUTTON_PRIMARY}>
                            {busy ? content.states.saving : content.manage.saveLabel}
                          </button>
                          <button type="button" onClick={() => setLinking(null)} className={BUTTON_SECONDARY}>
                            {content.manage.cancelLabel}
                          </button>
                        </div>
                      </form>
                    )}
                  </motion.li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
