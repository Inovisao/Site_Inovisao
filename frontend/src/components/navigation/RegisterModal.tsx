import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useId, useRef, useState } from 'react';
import type { ComponentProps } from 'react';
import type { Locale } from '../../i18n/config';
import { ROUTES } from '../../i18n/routes';
import { getTranslations } from '../../i18n/utils';
import { register, resendConfirmation } from '../../lib/auth';

interface RegisterModalProps {
  locale: Locale;
  onClose: () => void;
  onBackToLogin: () => void;
}

const INPUT =
  'w-full rounded-xl border border-[#202863]/15 bg-white px-3.5 py-2.5 text-sm text-[#101d70] transition duration-200 placeholder:text-[#8894b4] hover:border-[#202863]/30 focus:border-[#2f6be6] focus:outline-none focus:ring-2 focus:ring-[#2f6be6]/25';

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202863] focus-visible:ring-offset-2';

/**
 * Criação de conta de quem ainda não é integrante. À esquerda, o que acontece
 * depois (cadastro → análise → portal); à direita, o formulário. A conta nasce
 * com o papel Candidato e cai direto na tela de cadastro do painel.
 */
export default function RegisterModal({ locale, onClose, onBackToLogin }: RegisterModalProps) {
  const t = getTranslations(locale).register;
  const titleId = useId();
  const ids = { username: useId(), email: useId(), password: useId(), confirm: useId() };
  const firstInputRef = useRef<HTMLInputElement | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Servidor com confirmação ligada: a conta existe, mas só vale depois do
  // clique no e-mail — não há para onde levar a pessoa ainda.
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);
  // Conta criada, e-mail não enviado: dá para reenviar sem cadastrar de novo.
  const [emailFailed, setEmailFailed] = useState(false);
  const [resent, setResent] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState('');
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.setTimeout(() => firstInputRef.current?.focus(), 0);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  const handleSubmit: NonNullable<ComponentProps<'form'>['onSubmit']> = async (event) => {
    event.preventDefault();
    if (submitting) return;

    const form = new FormData(event.currentTarget);
    const username = String(form.get('username') ?? '').trim();
    const email = String(form.get('email') ?? '').trim();
    const password = String(form.get('password') ?? '');
    const confirm = String(form.get('confirm') ?? '');

    if (password !== confirm) {
      setError(t.mismatch);
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const resultado = await register(username, email, password);
      if (!resultado.session) {
        setRegisteredEmail(email);
        setEmailFailed('emailFailed' in resultado);
        setAwaitingConfirmation(true);
        setSubmitting(false);
        return;
      }
      window.location.assign(ROUTES.dashboard[locale]);
    } catch {
      setError(t.error);
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0b1236]/55 px-4 py-6 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: shouldReduceMotion ? 0.12 : 0.2, ease: 'easeOut' }}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="grid w-full max-w-4xl overflow-hidden rounded-[2rem] bg-white shadow-[0_30px_80px_rgba(11,18,54,0.35)] md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]"
        initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }}
        transition={{ duration: shouldReduceMotion ? 0.12 : 0.32, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Painel da marca: o caminho até virar integrante, em três passos. */}
        <div className="relative overflow-hidden bg-inovisao-navy px-8 py-9 text-white">
          <div
            className="pointer-events-none absolute inset-0"
            aria-hidden="true"
            style={{ background: 'radial-gradient(70% 60% at 20% 0%, rgba(47,107,230,0.55), transparent 65%)' }}
          />
          <span aria-hidden="true" className="logo-icon relative block h-10 w-14 text-white/90" />
          <h2 id={titleId} className="relative mt-6 text-2xl font-bold leading-tight">
            {t.heading}
          </h2>
          <p className="relative mt-3 text-sm leading-relaxed text-blue-100/85">{t.paragraph}</p>

          <ol className="relative mt-8 space-y-5">
            {t.steps.map((step, index) => (
              <motion.li
                key={step.title}
                className="flex gap-3"
                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1], delay: shouldReduceMotion ? 0 : 0.15 + index * 0.08 }}
              >
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-white/40 text-xs font-bold">
                  {index + 1}
                </span>
                <div>
                  <p className="text-sm font-bold">{step.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-blue-100/75">{step.description}</p>
                </div>
              </motion.li>
            ))}
          </ol>
        </div>

        {awaitingConfirmation ? (
          <div className="relative flex flex-col items-center justify-center px-8 py-12 text-center" role="status">
            <span className="grid h-14 w-14 place-items-center rounded-full bg-[#eaf1ff] text-[#2f6be6]" aria-hidden="true">
              <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 7.5 12 13l9-5.5" />
                <rect x="3" y="5" width="18" height="14" rx="2.5" />
              </svg>
            </span>
            <h3 className="mt-5 text-xl font-bold text-[#101d70]">{t.confirmationHeading}</h3>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-[#5a6a92]">
              {emailFailed ? t.confirmationFailedParagraph : t.confirmationParagraph}
            </p>
            {emailFailed && (
              <button
                type="button"
                onClick={async () => {
                  try {
                    await resendConfirmation(registeredEmail);
                    setResent(true);
                  } catch {
                    setResent(false);
                  }
                }}
                className={`mt-4 rounded-full border border-[#202863]/15 px-5 py-2 text-sm font-bold text-[#2f6be6] transition hover:bg-[#f8faff] ${FOCUS_RING}`}
              >
                {resent ? t.resendSent : t.resend}
              </button>
            )}
            <button
              type="button"
              onClick={onBackToLogin}
              className={`mt-7 inline-flex min-h-11 items-center justify-center rounded-full bg-[#202863] px-7 text-sm font-bold text-white transition duration-300 hover:bg-[#2f6be6] ${FOCUS_RING}`}
            >
              {t.backToLogin}
            </button>
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="relative px-8 py-9">
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className={`absolute right-5 top-5 grid h-9 w-9 place-items-center rounded-full text-[#5a6a92] transition hover:bg-[#f4f6fb] hover:text-[#202863] ${FOCUS_RING}`}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
              <path strokeLinecap="round" d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>

          <div className="grid gap-4">
            <div>
              <label htmlFor={ids.username} className="text-[0.7rem] font-bold uppercase tracking-[0.12em] text-[#5a6a92]">
                {t.usernameLabel}
              </label>
              <input ref={firstInputRef} id={ids.username} name="username" required autoComplete="username" className={`${INPUT} mt-1.5`} />
            </div>
            <div>
              <label htmlFor={ids.email} className="text-[0.7rem] font-bold uppercase tracking-[0.12em] text-[#5a6a92]">
                {t.emailLabel}
              </label>
              <input id={ids.email} name="email" type="email" required autoComplete="email" className={`${INPUT} mt-1.5`} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor={ids.password} className="text-[0.7rem] font-bold uppercase tracking-[0.12em] text-[#5a6a92]">
                  {t.passwordLabel}
                </label>
                <input id={ids.password} name="password" type="password" required minLength={6} autoComplete="new-password" className={`${INPUT} mt-1.5`} />
              </div>
              <div>
                <label htmlFor={ids.confirm} className="text-[0.7rem] font-bold uppercase tracking-[0.12em] text-[#5a6a92]">
                  {t.confirmLabel}
                </label>
                <input id={ids.confirm} name="confirm" type="password" required minLength={6} autoComplete="new-password" className={`${INPUT} mt-1.5`} />
              </div>
            </div>
          </div>

          {error && (
            <p className="mt-4 rounded-lg bg-[#fdeeed] px-4 py-3 text-sm font-medium text-[#a63b32]" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className={`mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[#202863] px-6 text-sm font-bold text-white shadow-[0_10px_24px_rgba(32,40,99,0.25)] transition duration-300 hover:-translate-y-px hover:bg-[#2f6be6] disabled:opacity-60 motion-reduce:transition-none ${FOCUS_RING}`}
          >
            {submitting && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none" aria-hidden="true" />}
            {submitting ? t.submitting : t.submit}
          </button>

          <p className="mt-5 text-center text-sm text-[#5a6a92]">
            {t.haveAccount}{' '}
            <button type="button" onClick={onBackToLogin} className={`font-bold text-[#2f6be6] hover:underline ${FOCUS_RING} rounded-sm`}>
              {t.backToLogin}
            </button>
          </p>
        </form>
        )}
      </motion.div>
    </motion.div>
  );
}
