import { useEffect, useId, useRef, useState } from 'react';
import type { ChangeEvent, ComponentProps, MouseEvent } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import SmoothInput from '../form/SmoothInput';
import type { Locale } from '../../i18n/config';
import { ROUTES } from '../../i18n/routes';
import { CONFIRM_EMAIL_PARAM, fetchLoginOptions, googleLoginUrl, isUnconfirmedError, login, requestPasswordReset, type LoginOptions } from '../../lib/auth';
import { servidorIndisponivel, StrapiError } from '../../lib/strapi';
import { getTranslations } from '../../i18n/utils';

/**
 * Entrada da área de integrantes: uma gaveta que desliza pela direita, por cima
 * da página, sem levar ninguém para outro lugar.
 *
 * Antes era uma arte em PNG com o formulário posicionado sobre ela em
 * porcentagens — certinha na tela de quem desenhou, apertada em qualquer outra.
 * Agora usa o mesmo sistema visual do resto do projeto (o azul institucional no
 * topo, os campos do painel, o âmbar na ação principal) e funciona do celular ao
 * monitor largo.
 */

interface LoginPanelProps {
  locale: Locale;
  onClose: () => void;
  // Abre a criação de conta (quem ainda não é integrante).
  onRegister?: () => void;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const PASSWORD_MASK_CHARACTER = '•';
const PASSWORD_REVEAL_DURATION_MS = 500;

const INPUT =
  'w-full rounded-xl border border-[#202863]/15 bg-white px-3.5 py-2.5 text-sm text-[#101d70] transition duration-200 placeholder:text-[#8894b4] hover:border-[#202863]/30 focus:border-[#2f6be6] focus:outline-none focus:ring-2 focus:ring-[#2f6be6]/25';
const FOCUS_RING = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2f6be6] focus-visible:ring-offset-2';

export default function LoginPanel({ locale, onClose, onRegister }: LoginPanelProps) {
  const t = getTranslations(locale).login.form;
  const titleId = useId();
  const usernameId = useId();
  const passwordId = useId();
  const panelRef = useRef<HTMLDivElement | null>(null);
  const usernameInputRef = useRef<HTMLInputElement | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const previousOverflowRef = useRef<string>('');
  const passwordInputRef = useRef<HTMLInputElement | null>(null);
  const passwordAnimationRef = useRef<number | null>(null);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [passwordValue, setPasswordValue] = useState('');
  const [visualPassword, setVisualPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  // "Esqueci a senha" acontece aqui mesmo: o painel troca de face, em vez de
  // mandar a pessoa para outra página e perder o caminho de volta.
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);
  const [forgotError, setForgotError] = useState<string | null>(null);
  const forgotEmailId = useId();
  // O que o servidor oferece hoje (Google, e-mail). Pedir isto ao abrir também
  // já acorda o servidor enquanto a pessoa digita.
  const [options, setOptions] = useState<LoginOptions | null>(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    let active = true;
    void fetchLoginOptions().then((result) => {
      if (active) setOptions(result);
    });
    return () => {
      active = false;
    };
  }, []);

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
    } catch (erro) {
      // Senha certa, e-mail ainda sem confirmar: leva ao passo do código no cadastro.
      if (isUnconfirmedError(erro) && identifier.includes('@')) {
        window.location.assign(`${ROUTES.register[locale]}?${CONFIRM_EMAIL_PARAM}=${encodeURIComponent(identifier)}`);
        return;
      }
      const muitas = erro instanceof StrapiError && erro.status === 429;
      setLoginError(muitas ? t.tooManyAttempts : servidorIndisponivel(erro) ? t.connectionError : t.error);
      setSubmitting(false);
    }
  };

  // O Strapi responde 200 mesmo para e-mail inexistente, e a mensagem respeita
  // isso: confirmar que a conta existe entregaria quem é do laboratório.
  const handleForgot: NonNullable<ComponentProps<'form'>['onSubmit']> = async (event) => {
    event.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setForgotError(null);
    try {
      await requestPasswordReset(forgotEmail.trim());
    } catch (erro) {
      // E-mail desconhecido recebe a mesma resposta de sempre — é o ponto. Já um
      // servidor fora do ar precisa aparecer: engolir isso faria a pessoa esperar
      // para sempre um e-mail que nunca foi enviado.
      if (servidorIndisponivel(erro)) {
        setForgotError(t.forgotError);
        setSubmitting(false);
        return;
      }
    }
    setForgotSent(true);
    setSubmitting(false);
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

      const focusableElements = Array.from(panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR) ?? []).filter(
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

      // Devolve o foco a quem abriu o painel; se aquele botão não existir mais,
      // o menu do header serve de ponto de retorno.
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
  };

  const handlePasswordChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextValue = event.currentTarget.value;
    stopPasswordAnimation();
    setPasswordValue(nextValue);
    setVisualPassword(passwordVisible ? nextValue : maskPassword(nextValue.length));
  };

  // A senha não aparece de uma vez: as bolinhas viram letras uma a uma (e o
  // contrário ao esconder). Com "reduzir movimento", a troca é direta.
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

    let characterIndex = 0;
    const stepDuration = Math.max(35, PASSWORD_REVEAL_DURATION_MS / totalCharacters);

    passwordAnimationRef.current = window.setInterval(() => {
      characterIndex += 1;
      const prefix = nextVisible ? currentValue.slice(0, characterIndex) : maskPassword(characterIndex);
      const suffix = startFrame.slice(characterIndex);
      setVisualPassword(`${prefix}${suffix}`.slice(0, totalCharacters));

      if (characterIndex >= totalCharacters) {
        stopPasswordAnimation();
        setVisualPassword(finalFrame);
      }
    }, stepDuration);
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex justify-end bg-[#070d2b]/45 backdrop-blur-sm"
      onMouseDown={closeFromBackdrop}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: shouldReduceMotion ? 0.12 : 0.18, ease: 'easeOut' }}
    >
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onMouseDown={(event) => event.stopPropagation()}
        initial={shouldReduceMotion ? { opacity: 0 } : { x: '100%' }}
        animate={shouldReduceMotion ? { opacity: 1 } : { x: 0 }}
        exit={shouldReduceMotion ? { opacity: 0 } : { x: '100%' }}
        transition={{ duration: shouldReduceMotion ? 0.12 : 0.32, ease: [0.22, 1, 0.36, 1] }}
        className="flex h-full w-full max-w-[26rem] flex-col overflow-y-auto bg-white shadow-[-24px_0_60px_-30px_rgba(7,13,43,0.55)] outline-none"
      >
        {/* Topo no azul institucional, com a marca em máscara (a mesma da barra,
            sem imagem nova) e o fio âmbar que a separa do formulário. */}
        <div className="bg-gradient-to-br from-[#101d70] to-[#070d2b] px-6 pb-7 pt-6 text-white">
          <div className="flex items-start justify-between gap-4">
            <span aria-hidden="true" className="nav-logotype h-[30px] w-[124px] text-white" />
            <button
              type="button"
              onClick={onClose}
              aria-label={t.closeLabel}
              className="-mr-1 -mt-1 grid h-9 w-9 place-items-center rounded-full text-white/70 transition-colors duration-200 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <h2 id={titleId} className="mt-7 text-2xl font-bold leading-tight">
            {t.heading}
          </h2>
          <p className="mt-1.5 text-sm text-blue-100/80">{t.subtitle}</p>
        </div>
        <div aria-hidden="true" className="h-1 bg-[#FEB13F]" />

        {forgotOpen ? (
          <div className="flex flex-1 flex-col px-6 pb-7 pt-6">
            <h3 className="text-lg font-bold text-[#101d70]">{t.forgotHeading}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#5a6a92]">{options?.email === false ? t.forgotNoEmail : t.forgotParagraph}</p>

            {options?.email === false ? null : forgotSent ? (
              <p className="mt-5 rounded-xl border border-[#2f6be6]/20 bg-[#eaf1ff] px-3.5 py-3 text-sm text-[#1e3f8f]" role="status">
                {t.forgotSent}
              </p>
            ) : (
              <form className="mt-5 flex flex-col gap-4" onSubmit={handleForgot}>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor={forgotEmailId} className="text-xs font-bold uppercase tracking-wide text-[#5a6a92]">
                    {t.forgotEmailLabel}
                  </label>
                  <input
                    id={forgotEmailId}
                    type="email"
                    required
                    autoComplete="email"
                    value={forgotEmail}
                    onChange={(event) => setForgotEmail(event.currentTarget.value)}
                    className={INPUT}
                  />
                </div>
                {forgotError && (
                  <p className="rounded-xl border border-[#a63b32]/25 bg-[#fdeeed] px-3.5 py-2.5 text-sm text-[#a63b32]" role="alert">
                    {forgotError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className={`rounded-full bg-[#FEB13F] py-3 text-sm font-bold text-[#3d2a06] transition duration-200 hover:brightness-105 disabled:opacity-60 ${FOCUS_RING}`}
                >
                  {submitting ? t.submitting : t.forgotSubmit}
                </button>
              </form>
            )}

            <button
              type="button"
              onClick={() => {
                setForgotOpen(false);
                setForgotSent(false);
              }}
              className={`mt-auto pt-7 text-sm font-bold text-[#2f6be6] hover:underline ${FOCUS_RING}`}
            >
              {t.forgotBack}
            </button>
          </div>
        ) : (
        <div className="flex flex-1 flex-col px-6 pb-7 pt-6">
          {/* O Google vem antes do formulário: é o caminho de um clique. */}
          {options?.google && (
          <>
          <a
            href={googleLoginUrl()}
            className={`flex items-center justify-center gap-2.5 rounded-xl border border-[#202863]/15 bg-white py-2.5 text-sm font-semibold text-[#101d70] transition duration-200 hover:border-[#202863]/30 hover:bg-[#f8faff] ${FOCUS_RING}`}
          >
            {/* Marca do Google nas cores oficiais; decorativa, o texto ao lado nomeia a ação. */}
            <svg viewBox="0 0 48 48" className="h-[18px] w-[18px]" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.6 30.2.5 24 .5 14.6.5 6.5 5.8 2.6 13.4l7.8 6.1C12.3 13.7 17.7 9.5 24 9.5Z"
              />
              <path
                fill="#4285F4"
                d="M46.5 24.5c0-1.6-.1-2.8-.4-4.1H24v8.1h12.9c-.3 2.1-1.7 5.3-4.8 7.4l7.6 5.9c4.5-4.2 6.8-10.3 6.8-17.3Z"
              />
              <path fill="#FBBC05" d="M10.4 28.5c-.5-1.5-.8-3-.8-4.5s.3-3.1.8-4.5l-7.8-6.1C1 16.5 0 20.1 0 24s1 7.5 2.6 10.6l7.8-6.1Z" />
              <path
                fill="#34A853"
                d="M24 47.5c6.2 0 11.5-2 15.3-5.6l-7.6-5.9c-2 1.4-4.8 2.4-7.7 2.4-6.3 0-11.7-4.2-13.6-10l-7.8 6.1C6.5 42.2 14.6 47.5 24 47.5Z"
              />
            </svg>
            {t.google}
          </a>

          <div className="my-5 flex items-center gap-3" aria-hidden="true">
            <span className="h-px flex-1 bg-[#202863]/10" />
            <span className="text-xs font-semibold uppercase tracking-wider text-[#8894b4]">{t.orSeparator}</span>
            <span className="h-px flex-1 bg-[#202863]/10" />
          </div>
          </>
          )}

          <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
            <div className="flex flex-col gap-1.5">
              <label htmlFor={usernameId} className="text-xs font-bold uppercase tracking-wide text-[#5a6a92]">
                {t.usernameLabel}
              </label>
              <SmoothInput
                ref={usernameInputRef}
                id={usernameId}
                type="text"
                autoComplete="username"
                placeholder={t.usernamePlaceholder}
                className={INPUT}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={passwordId} className="text-xs font-bold uppercase tracking-wide text-[#5a6a92]">
                {t.passwordLabel}
              </label>
              <div className="relative">
                <SmoothInput
                  ref={passwordInputRef}
                  id={passwordId}
                  type={passwordVisible ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={passwordValue}
                  onChange={handlePasswordChange}
                  visualValue={visualPassword}
                  placeholder={t.passwordPlaceholder}
                  className={`${INPUT} pr-12 text-transparent caret-[#101d70]`}
                />
                {/* Camada que desenha a senha (o campo fica transparente), para a
                    revelação letra a letra acontecer sem o navegador interferir. */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 right-12 flex items-center overflow-hidden px-3.5 text-sm text-[#101d70]"
                >
                  <span className="block truncate whitespace-pre">{visualPassword}</span>
                </div>
                <button
                  type="button"
                  aria-label={passwordToggleLabel}
                  aria-pressed={passwordVisible}
                  onClick={handlePasswordToggle}
                  className="absolute inset-y-0 right-1 grid w-10 place-items-center rounded-lg text-[#8894b4] transition-colors duration-150 hover:text-[#2f6be6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2f6be6]/40"
                >
                  <motion.svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className="h-[18px] w-[18px]"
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
              <button
                type="button"
                onClick={() => setForgotOpen(true)}
                className={`self-end rounded-sm text-xs font-semibold text-[#2f6be6] hover:underline ${FOCUS_RING}`}
              >
                {t.forgotPassword}
              </button>
            </div>

            {loginError && (
              <p className="rounded-xl border border-[#a63b32]/25 bg-[#fdeeed] px-3.5 py-2.5 text-sm text-[#a63b32]" role="alert">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className={`mt-1 rounded-full bg-[#FEB13F] py-3 text-sm font-bold text-[#3d2a06] transition duration-200 hover:brightness-105 disabled:opacity-60 ${FOCUS_RING}`}
            >
              {submitting ? t.submitting : t.submit}
            </button>
          </form>

          {onRegister && (
            <p className="mt-auto pt-7 text-center text-sm text-[#5a6a92]">
              {t.noAccount}{' '}
              <button
                type="button"
                onClick={onRegister}
                className={`rounded-sm font-bold text-[#2f6be6] hover:underline ${FOCUS_RING}`}
              >
                {t.registerNow}
              </button>
            </p>
          )}
        </div>
        )}
      </motion.div>
    </motion.div>
  );
}
