import { useEffect, useId, useRef, useState } from 'react';
import type { ChangeEvent, ComponentProps, MouseEvent } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import SmoothInput from '../form/SmoothInput';
import loginImage from '../../assets/images/login.png';
import ilustracaoDecorativa from '../../assets/images/ilustracao_decorativa.png';
import type { Locale } from '../../i18n/config';
import { ROUTES } from '../../i18n/routes';
import { login } from '../../lib/auth';
import { getTranslations } from '../../i18n/utils';

interface LoginModalProps {
  locale: Locale;
  onClose: () => void;
  // Abre a criação de conta (quem ainda não é integrante).
  onRegister?: () => void;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const PASSWORD_MASK_CHARACTER = '\u2022';
const PASSWORD_REVEAL_DURATION_MS = 500;

export default function LoginModal({ locale, onClose, onRegister }: LoginModalProps) {
  const t = getTranslations(locale).login.form;
  const dialogTitleId = useId();
  const usernameId = useId();
  const passwordId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const usernameInputRef = useRef<HTMLInputElement | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const previousOverflowRef = useRef<string>('');
  const passwordInputRef = useRef<HTMLInputElement | null>(null);
  const passwordAnimationRef = useRef<number | null>(null);
  const isPasswordAnimatingRef = useRef(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [passwordValue, setPasswordValue] = useState('');
  const [visualPassword, setVisualPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const shouldReduceMotion = useReducedMotion();
  // Autenticação real: o users-permissions do Strapi valida usuário e senha e
  // devolve o JWT que autoriza os cadastros feitos no painel.
  const handleSubmit: NonNullable<ComponentProps<'form'>['onSubmit']> = async (event) => {
    event.preventDefault();
    if (submitting) return;

    const identifier = usernameInputRef.current?.value.trim() ?? '';

    setSubmitting(true);
    setLoginError(null);

    try {
      await login(identifier, passwordValue);
      window.location.assign(ROUTES.dashboard[locale]);
    } catch {
      setLoginError(t.error);
      setSubmitting(false);
    }
  };

  const passwordToggleLabel =
    locale === 'pt-BR'
      ? passwordVisible
        ? 'Ocultar senha'
        : 'Mostrar senha'
      : passwordVisible
        ? 'Hide password'
        : 'Show password';

  useEffect(() => {
    openerRef.current = document.activeElement as HTMLElement | null;
    previousOverflowRef.current = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.setTimeout(() => usernameInputRef.current?.focus(), 0);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== 'Tab') return;

      const focusableElements = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR) ?? []).filter(
        (element) => !element.hasAttribute('disabled') && element.offsetParent !== null,
      );

      if (focusableElements.length === 0) {
        event.preventDefault();
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflowRef.current;

      const opener = openerRef.current;
      window.setTimeout(() => {
        if (opener?.isConnected) {
          opener.focus();
          return;
        }

        document.querySelector<HTMLButtonElement>('[data-login-focus-fallback]')?.focus();
      }, 0);
    };
  }, [onClose]);

  useEffect(() => {
    return () => {
      if (passwordAnimationRef.current !== null) {
        window.clearInterval(passwordAnimationRef.current);
      }
    };
  }, []);

  const closeFromBackdrop = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onClose();
  };

  const maskPassword = (length: number) => PASSWORD_MASK_CHARACTER.repeat(length);

  const stopPasswordAnimation = () => {
    if (passwordAnimationRef.current !== null) {
      window.clearInterval(passwordAnimationRef.current);
      passwordAnimationRef.current = null;
    }
    isPasswordAnimatingRef.current = false;
  };

  const handlePasswordChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextValue = event.currentTarget.value;
    stopPasswordAnimation();
    setPasswordValue(nextValue);
    setVisualPassword(passwordVisible ? nextValue : maskPassword(nextValue.length));
  };

  const handlePasswordToggle = () => {
    const nextVisible = !passwordVisible;
    const currentValue = passwordInputRef.current?.value ?? passwordValue;
    const totalCharacters = currentValue.length;
    const startFrame = visualPassword.padEnd(totalCharacters, PASSWORD_MASK_CHARACTER).slice(0, totalCharacters);
    const finalFrame = nextVisible ? currentValue : maskPassword(totalCharacters);

    stopPasswordAnimation();
    setPasswordVisible(nextVisible);

    if (shouldReduceMotion || totalCharacters === 0) {
      setVisualPassword(finalFrame);
      return;
    }

    isPasswordAnimatingRef.current = true;
    let characterIndex = 0;
    const stepDuration = Math.max(35, PASSWORD_REVEAL_DURATION_MS / totalCharacters);

    passwordAnimationRef.current = window.setInterval(() => {
      characterIndex += 1;
      const prefix = nextVisible ? currentValue.slice(0, characterIndex) : maskPassword(characterIndex);
      const suffix = startFrame.slice(characterIndex);
      const nextFrame = `${prefix}${suffix}`.slice(0, totalCharacters);

      setVisualPassword(nextFrame);

      if (characterIndex >= totalCharacters) {
        stopPasswordAnimation();
        setVisualPassword(finalFrame);
      }
    }, stepDuration);
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-x-hidden overflow-y-auto bg-black/45 px-4 py-6 backdrop-blur-sm"
      onMouseDown={closeFromBackdrop}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: shouldReduceMotion ? 0.12 : 0.18, ease: 'easeOut' }}
    >
      <motion.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={dialogTitleId}
        className="relative w-[82vw] max-w-none max-h-[91vh] overflow-hidden rounded-[3rem] shadow-2xl outline-none"
        onMouseDown={(event) => event.stopPropagation()}
        initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
        animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
        transition={{ duration: shouldReduceMotion ? 0.12 : 0.2, ease: 'easeOut' }}
      >
        <img src={loginImage.src} alt="" className="block h-auto w-full object-contain" />

        <img
          src="/imagens/logo_inovisao.png"
          alt=""
          className="pointer-events-none absolute left-[1%] top-[1%] z-30 w-[20%] max-w-[200px] object-contain"
        />

        <img
          src={ilustracaoDecorativa.src}
          alt=""
          className="pointer-events-none absolute left-[1%] top-[21%] z-10 w-[55%] max-w-[1000px] object-contain"
        />

        <div className="absolute inset-y-0 right-[2%] z-20 flex w-[38%] items-center justify-center px-[4%]">
          <form className="flex w-full max-w-xs flex-col gap-y-[6%] text-white" onSubmit={handleSubmit}>
            <h2 id={dialogTitleId} className="mb-[8%] text-[clamp(1.6rem,3.6vw,3rem)] font-semibold leading-none">
              {t.heading}
            </h2>

            <div className="flex flex-col gap-y-1">
              <label htmlFor={usernameId} className="text-[clamp(0.5rem,1.1vw,0.85rem)] text-blue-100">
                {t.usernameLabel}
              </label>
              <SmoothInput
                ref={usernameInputRef}
                id={usernameId}
                type="text"
                placeholder={t.usernamePlaceholder}
                className="rounded-full border border-blue-400/30 bg-blue-950/70 px-[8%] py-[4%] text-[clamp(0.5rem,1vw,0.8rem)] text-white placeholder:text-blue-200/60 focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-300/50"
              />
            </div>

            <div className="flex flex-col gap-y-1">
              <label htmlFor={passwordId} className="text-[clamp(0.5rem,1.1vw,0.85rem)] text-blue-100">
                {t.passwordLabel}
              </label>
              <div className="relative">
                <SmoothInput
                  ref={passwordInputRef}
                  id={passwordId}
                  type={passwordVisible ? 'text' : 'password'}
                  value={passwordValue}
                  onChange={handlePasswordChange}
                  visualValue={visualPassword}
                  placeholder={t.passwordPlaceholder}
                  className="w-full rounded-full border border-blue-400/30 bg-blue-950/70 px-[8%] py-[4%] pr-[18%] text-[clamp(0.5rem,1vw,0.8rem)] text-transparent caret-white placeholder:text-blue-200/60 focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-300/50"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 right-[18%] flex items-center overflow-hidden rounded-full px-[8%] py-[4%] text-[clamp(0.5rem,1vw,0.8rem)] text-white"
                >
                  <span className="block truncate whitespace-pre">{visualPassword}</span>
                </div>
                <button
                  type="button"
                  aria-label={passwordToggleLabel}
                  aria-pressed={passwordVisible}
                  onClick={handlePasswordToggle}
                  className="absolute inset-y-0 right-[5%] flex w-[12%] max-w-9 items-center justify-center rounded-full text-blue-200/80 transition-colors duration-150 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/50"
                >
                  <motion.svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className="h-[clamp(0.75rem,1.4vw,1.05rem)] w-[clamp(0.75rem,1.4vw,1.05rem)]"
                    initial={false}
                  >
                    <motion.path
                      d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"
                      animate={{ scaleY: passwordVisible ? 1 : 0.78 }}
                      transition={{ duration: shouldReduceMotion ? 0 : 0.18, ease: 'easeOut' }}
                      style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                    />
                    <motion.circle
                      cx="12"
                      cy="12"
                      r="2.5"
                      animate={{ opacity: passwordVisible ? 1 : 0.55, scale: passwordVisible ? 1 : 0.45 }}
                      transition={{ duration: shouldReduceMotion ? 0 : 0.18, ease: 'easeOut' }}
                      style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                    />
                    <motion.path
                      d="M4 4l16 16"
                      animate={{ opacity: passwordVisible ? 0 : 1, pathLength: passwordVisible ? 0 : 1 }}
                      transition={{ duration: shouldReduceMotion ? 0 : 0.18, ease: 'easeOut' }}
                    />
                  </motion.svg>
                </button>
              </div>
              <a href="#" className="self-end text-[clamp(0.45rem,0.9vw,0.7rem)] text-sky-200 hover:underline">
                {t.forgotPassword}
              </a>
            </div>

            {loginError && (
              <p className="rounded-lg bg-red-500/15 px-3 py-2 text-[clamp(0.5rem,1vw,0.78rem)] text-red-100" role="alert">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-[6%] rounded-full bg-[#FEB13F] py-[4%] text-[clamp(0.55rem,1.1vw,0.85rem)] font-semibold text-white hover:bg-[#FEB13F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              {submitting ? t.submitting : t.submit}
            </button>

            {onRegister && (
              <p className="mt-[4%] text-center text-[clamp(0.45rem,0.9vw,0.72rem)] text-blue-100/80">
                {t.noAccount}{' '}
                <button type="button" onClick={onRegister} className="font-semibold text-sky-200 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 rounded-sm">
                  {t.registerNow}
                </button>
              </p>
            )}
          </form>
        </div>
      </motion.div>
    </motion.div>
  );
}
