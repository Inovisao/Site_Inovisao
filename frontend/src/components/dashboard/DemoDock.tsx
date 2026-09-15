import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import type { DashboardTranslations } from '../../i18n/translations';
import { login } from '../../lib/auth';
import { FOCUS_RING } from './dashboardUi';

/**
 * Dock de demonstração: troca de persona com um clique, para ver o painel
 * como candidato em análise, integrante, coordenador e Host.
 *
 * Só existe no servidor de desenvolvimento (import.meta.env.DEV) e só quando
 * PUBLIC_DEMO_ACCOUNTS está definido no .env do frontend — nunca vai para o
 * build de produção.
 */

export type DemoPersona = 'candidate' | 'member' | 'coordinator' | 'host';

const PERSONA_ORDER: DemoPersona[] = ['candidate', 'member', 'coordinator', 'host'];

interface DemoAccount {
  persona: DemoPersona;
  username: string;
  password: string;
}

// "candidate=usuario:senha,member=usuario:senha,..."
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
  if (persona === 'candidate') {
    return (
      <>
        <circle cx="12" cy="8" r="3.25" />
        <path strokeLinecap="round" d="M5.5 20v-1.25a6.5 6.5 0 0 1 13 0V20" />
        <path strokeLinecap="round" d="M18.5 4.5v3M20 6h-3" />
      </>
    );
  }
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
}

export default function DemoDock({ content, currentUsername }: DemoDockProps) {
  const [switching, setSwitching] = useState<DemoPersona | null>(null);
  const [error, setError] = useState<string | null>(null);
  const shouldReduceMotion = useReducedMotion();

  if (DEMO_ACCOUNTS.length === 0) return null;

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
      className="pointer-events-none fixed inset-x-0 bottom-5 z-40 flex justify-center px-4"
      initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: shouldReduceMotion ? 0.12 : 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.4 }}
    >
      <div className="pointer-events-auto flex items-end gap-1 rounded-2xl border border-white/60 bg-white/75 p-1.5 shadow-[0_18px_40px_rgba(11,18,54,0.18)] backdrop-blur-md">
        <span className="hidden self-center px-2.5 text-[0.62rem] font-bold uppercase tracking-[0.18em] text-[#8894b4] sm:block">
          {content.label}
        </span>

        {DEMO_ACCOUNTS.map((account) => {
          const isActive = account.username === currentUsername;
          const isSwitching = switching === account.persona;
          return (
            <motion.button
              key={account.persona}
              type="button"
              disabled={switching !== null}
              onClick={() => void enterAs(account)}
              aria-pressed={isActive}
              title={`${content.personas[account.persona]} · ${account.username}`}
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
                    <PersonaGlyph persona={account.persona} />
                  </svg>
                )}
              </span>
              <span className="truncate">{content.personas[account.persona]}</span>
              {/* Ponto de "app aberto", como num dock. */}
              <span
                aria-hidden="true"
                className={`h-1 w-1 rounded-full transition-opacity duration-300 ${isActive ? 'bg-[#2f6be6] opacity-100' : 'opacity-0'}`}
              />
            </motion.button>
          );
        })}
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
