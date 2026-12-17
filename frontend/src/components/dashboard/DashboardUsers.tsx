import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import type { DashboardTranslations } from '../../i18n/translations';
import type { PortalRoleType, PortalUser } from '../../lib/adminApi';
import { listPortalUsers, mensagemDeErro, updatePortalUser } from '../../lib/adminApi';
import DataState from '../common/DataState';
import { CARD, CountPill, FOCUS_RING, ROW, SectionHeader } from './dashboardUi';

/**
 * Contas do portal, administradas pelo próprio site (só para o Host): é aqui
 * que o auditor promove alguém a integrante ou a auditor e bloqueia acesso.
 * Quem se cadastra pelo site entra como Candidato e só enxerga o próprio
 * cadastro até ser aprovado.
 */

interface DashboardUsersProps {
  content: DashboardTranslations;
  jwt: string;
  currentUserId: number;
}



// Na ordem da alçada, do menor para o maior. O coordenador fica entre os dois:
// ele audita a própria equipe, e o Host audita todo mundo. Faltava aqui, e por
// isso não havia como nomear um coordenador sem abrir o admin do Strapi.
const ROLE_ORDER: PortalRoleType[] = ['candidate', 'authenticated', 'coordinator', 'host'];

export default function DashboardUsers({ content, jwt, currentUserId }: DashboardUsersProps) {
  const labels = content.users;
  const [users, setUsers] = useState<PortalUser[]>([]);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Enquanto a lista não chega, "nenhuma conta" seria uma afirmação falsa.
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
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
  }, [jwt, attempt]);

  const change = async (user: PortalUser, data: { roleType?: PortalRoleType; blocked?: boolean }) => {
    setBusyId(user.id);
    setError(null);

    try {
      const updated = await updatePortalUser(user.id, data, jwt);
      setUsers((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    } catch (changeError) {
      setError(mensagemDeErro(content.states.saveError, changeError));
    } finally {
      setBusyId(null);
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
        />
      </div>
      <div className="px-6 pb-4">

      {error && (
        <p className="mt-4 rounded-lg bg-[#fdeeed] px-4 py-3 text-sm font-medium text-[#a63b32]" role="alert">
          {error}
        </p>
      )}

      <div className="mt-5">
        {status !== 'ready' ? (
          <DataState status={status} labels={content.states} onRetry={() => setAttempt((current) => current + 1)} />
        ) : users.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">{labels.emptyState}</p>
        ) : (
          <ul>
            {users.map((user, index) => {
              const isSelf = user.id === currentUserId;
              return (
                <motion.li
                  key={user.id}
                  initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: shouldReduceMotion ? 0.12 : 0.24,
                    ease: 'easeOut',
                    delay: shouldReduceMotion ? 0 : index * 0.03,
                  }}
                  className={ROW}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-bold text-[#101d70]">{user.username}</p>
                      {isSelf && (
                        <span className="rounded-full bg-[#eaf0fb] px-2.5 py-1 text-[0.68rem] font-bold uppercase tracking-wide text-[#202863]">
                          {labels.selfLabel}
                        </span>
                      )}
                      {user.blocked && (
                        <span className="rounded-full bg-[#fdeeed] px-2.5 py-1 text-[0.68rem] font-bold uppercase tracking-wide text-[#a63b32]">
                          {labels.blockedLabel}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs font-medium text-[#8894b4]">{user.email}</p>
                  </div>

                  <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#8894b4]">
                    {labels.roleLabel}
                    <select
                      value={user.roleType}
                      disabled={isSelf || busyId === user.id}
                      onChange={(event) => void change(user, { roleType: event.currentTarget.value as PortalRoleType })}
                      className="rounded-lg border border-[#202863]/15 bg-white px-3 py-1.5 text-sm font-semibold normal-case tracking-normal text-[#101d70] transition focus:border-[#2f6be6] focus:outline-none focus:ring-2 focus:ring-[#2f6be6]/25 disabled:opacity-50"
                    >
                      {ROLE_ORDER.map((role) => (
                        <option key={role} value={role}>
                          {labels.roles[role]}
                        </option>
                      ))}
                    </select>
                  </label>

                  <button
                    type="button"
                    disabled={isSelf || busyId === user.id}
                    onClick={() => void change(user, { blocked: !user.blocked })}
                    className={`rounded-full px-4 py-2 text-xs font-bold transition disabled:opacity-50 ${FOCUS_RING} ${
                      user.blocked
                        ? 'bg-[#e6f4ec] text-[#1c7a4b] hover:bg-[#d6ecdf]'
                        : 'bg-[#fdeeed] text-[#a63b32] hover:bg-[#fbdedb]'
                    }`}
                  >
                    {user.blocked ? labels.unblockLabel : labels.blockLabel}
                  </button>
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
