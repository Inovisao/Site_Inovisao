import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState, type ReactNode } from 'react';
import type { DashboardTranslations } from '../../i18n/translations';
import { login } from '../../lib/auth';
import { FOCUS_RING } from './dashboardUi';

/**
 * Dock de demonstração: troca de persona com um clique, para ver o painel
 * como integrante, coordenador e Host.
 *
 * Só existe no servidor de desenvolvimento (import.meta.env.DEV) e só quando
 * PUBLIC_DEMO_ACCOUNTS está definido no .env do frontend — nunca vai para o
 * build de produção.
 */

export type DemoPersona = 'member' | 'coordinator' | 'host';
export type DevMemberStage = 'pending' | 'trail' | 'complete';

const PERSONA_ORDER: DemoPersona[] = ['member', 'coordinator', 'host'];

interface DemoAccount {
  persona: DemoPersona;
  username: string;
  password: string;
}

// "member=usuario:senha,coordinator=usuario:senha,host=usuario:senha"
function parseAccounts(raw: string | undefined): DemoAccount[] {
  if (!raw) return [];

  return raw
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .flatMap((entry) => {
      const [persona, credentials] = entry.split('=');
      const [username, password] = (credentials ?? '').split(':');
      if (!PERSONA_ORDER.includes(persona as DemoPersona) || !username || !password) return [];
      return [{ persona: persona as DemoPersona, username, password }];
    });
}

export const DEMO_ACCOUNTS: DemoAccount[] = import.meta.env.DEV ? parseAccounts(import.meta.env.PUBLIC_DEMO_ACCOUNTS) : [];

function PersonaGlyph({ persona }: { persona: DemoPersona }) {
  if (persona === 'member') {
    return (
      <>
        <circle cx="12" cy="8" r="3.25" />
        <path strokeLinecap="round" d="M5.5 20v-1.25a6.5 6.5 0 0 1 13 0V20" />
      </>
    );
  }
  if (persona === 'coordinator') {
    return (
      <>
        <circle cx="12" cy="5.5" r="2.2" />
        <circle cx="6" cy="16" r="2.2" />
        <circle cx="18" cy="16" r="2.2" />
        <path strokeLinecap="round" d="M10.4 7.5 7.4 13.8M13.6 7.5l3 6.3M8.2 16h7.6" />
      </>
    );
  }
  return (
    <>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3.5 5 6.5v5c0 4.2 3 7.5 7 9 4-1.5 7-4.8 7-9v-5z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="m9 12 2 2 4-4" />
    </>
  );
}

interface DemoDockProps {
  content: DashboardTranslations['demo'];
  currentUsername?: string;
  activePersona?: DemoPersona;
  activeMemberStage?: DevMemberStage;
  onSelectPersona?: (persona: DemoPersona) => void;
  onSelectMemberStage?: (stage: DevMemberStage) => void;
  // Setas para passar pelas fases do integrante (ver DemoStageNav), ao lado das personas.
  stageNav?: ReactNode;
}

const MEMBER_STAGES: DevMemberStage[] = ['pending', 'trail', 'complete'];

export default function DemoDock({
  content,
  currentUsername,
  activePersona,
  activeMemberStage,
  onSelectPersona,
  onSelectMemberStage,
  stageNav,
}: DemoDockProps) {
  const [switching, setSwitching] = useState<DemoPersona | null>(null);
  const [memberMenuOpen, setMemberMenuOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const shouldReduceMotion = useReducedMotion();
  const isViewSwitcher = Boolean(activePersona && onSelectPersona);

  if (!isViewSwitcher && DEMO_ACCOUNTS.length === 0) return null;

  const enterAs = async (account: DemoAccount) => {
    setSwitching(account.persona);
    setError(null);
    try {
      await login(account.username, account.password);
      window.location.reload();
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : String(loginError));
      setSwitching(null);
    }
  };

  return (
    <motion.div
      role="toolbar"
      aria-label={content.label}
      className="pointer-events-none fixed inset-x-0 bottom-5 z-40 flex justify-center px-4 sm:justify-end sm:px-5"
      initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: shouldReduceMotion ? 0.12 : 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.4 }}
    >
      <div className="pointer-events-auto flex items-end gap-1 rounded-2xl border border-white/60 bg-white/75 p-1.5 shadow-[0_18px_40px_rgba(11,18,54,0.18)] backdrop-blur-md">
        <span className="hidden self-center px-2.5 text-[0.62rem] font-bold uppercase tracking-[0.18em] text-[#8894b4] sm:block">
          {content.label}
        </span>

        {(isViewSwitcher ? PERSONA_ORDER : DEMO_ACCOUNTS.map((account) => account.persona)).map((persona) => {
          const account = DEMO_ACCOUNTS.find((item) => item.persona === persona);
          const isActive = isViewSwitcher ? activePersona === persona : account?.username === currentUsername;
          const isSwitching = switching === persona;
          const hasMemberStages = isViewSwitcher && persona === 'member' && Boolean(onSelectMemberStage);
          return (
            <div
              key={persona}
              className="relative"
              onMouseEnter={() => hasMemberStages && setMemberMenuOpen(true)}
              onMouseLeave={() => hasMemberStages && setMemberMenuOpen(false)}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setMemberMenuOpen(false);
              }}
            >
              <AnimatePresence>
                {hasMemberStages && memberMenuOpen && (
                  <motion.div
                    role="menu"
                    aria-label={content.personas.member}
                    className="absolute bottom-[calc(100%+0.65rem)] left-0 w-56 rounded-xl border border-white/70 bg-white/95 p-1.5 shadow-[0_16px_36px_rgba(11,18,54,0.2)] backdrop-blur-md"
                    initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: shouldReduceMotion ? 0.1 : 0.2, ease: 'easeOut' }}
                  >
                    {MEMBER_STAGES.map((stage) => (
                      <button
                        key={stage}
                        type="button"
                        role="menuitemradio"
                        aria-checked={isActive && activeMemberStage === stage}
                        onClick={() => {
                          onSelectMemberStage?.(stage);
                          setMemberMenuOpen(false);
                        }}
                        className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-bold transition-colors ${FOCUS_RING} ${
                          isActive && activeMemberStage === stage
                            ? 'bg-[#202863] text-white'
                            : 'text-[#40527a] hover:bg-[#eaf0fb] hover:text-[#202863]'
                        }`}
                      >
                        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${isActive && activeMemberStage === stage ? 'bg-white' : 'bg-[#2f6be6]'}`} />
                        {content.memberStages[stage]}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>

              <motion.button
                type="button"
                disabled={!isViewSwitcher && switching !== null}
                onClick={() => {
                  if (hasMemberStages) setMemberMenuOpen(true);
                  else if (isViewSwitcher) onSelectPersona?.(persona);
                  else if (account) void enterAs(account);
                }}
                aria-pressed={isActive}
                aria-haspopup={hasMemberStages ? 'menu' : undefined}
                aria-expanded={hasMemberStages ? memberMenuOpen : undefined}
                title={isViewSwitcher ? content.personas[persona] : `${content.personas[persona]} · ${account?.username}`}
                className={`group/dock relative flex w-[4.6rem] flex-col items-center gap-1 rounded-xl px-1 pb-1.5 pt-2 text-[0.62rem] font-bold transition-colors duration-200 disabled:opacity-60 ${FOCUS_RING} ${
                  isActive ? 'text-[#101d70]' : 'text-[#5a6a92] hover:text-[#202863]'
                }`}
                whileHover={shouldReduceMotion ? undefined : { y: -4 }}
                transition={{ type: 'spring', stiffness: 400, damping: 24 }}
              >
                <span
                  className={`grid h-10 w-10 place-items-center rounded-xl transition-all duration-300 ${
                    isActive
                      ? 'bg-gradient-to-br from-[#2f6be6] to-[#202863] text-white shadow-[0_8px_18px_rgba(47,107,230,0.35)]'
                      : 'bg-[#eaf0fb] text-[#2f6be6] group-hover/dock:bg-[#dfe9ff]'
                  }`}
                  aria-hidden="true"
                >
                  {isSwitching ? (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-current/30 border-t-current motion-reduce:animate-none" />
                  ) : (
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <PersonaGlyph persona={persona} />
                    </svg>
                  )}
                </span>
                <span className="truncate">{content.personas[persona]}</span>
                <span
                  aria-hidden="true"
                  className={`h-1 w-1 rounded-full transition-opacity duration-300 ${isActive ? 'bg-[#2f6be6] opacity-100' : 'opacity-0'}`}
                />
              </motion.button>
            </div>
          );
        })}
        {stageNav && <div className="ml-1 self-center border-l border-[#202863]/10 pl-1">{stageNav}</div>}
      </div>

      <AnimatePresence>
        {error && (
          <motion.p
            role="alert"
            className="pointer-events-auto absolute -top-10 rounded-full bg-[#fdeeed] px-4 py-1.5 text-xs font-semibold text-[#a63b32] shadow"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
