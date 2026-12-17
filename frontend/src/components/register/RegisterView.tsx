import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { ComponentProps } from 'react';
import type { Locale } from '../../i18n/config';
import { ROUTES } from '../../i18n/routes';
import { getTranslations } from '../../i18n/utils';
import RevealPasswordInput from '../form/RevealPasswordInput';
import { registerFlowTranslations } from '../../i18n/registerFlow';
import { fetchSessionInfo, getEntry } from '../../lib/adminApi';
import {
  clearSession,
  CONFIRM_EMAIL_PARAM,
  confirmEmailCode,
  fetchLoginOptions,
  getSession,
  isUnconfirmedError,
  login,
  register,
  resendConfirmation,
  SESSION_EXPIRED_EVENT,
  type LoginOptions,
} from '../../lib/auth';
import { DEMO_PARAM, DEMO_STEP_PARAM, demoDashboardUrl, isLocalDevAdminSession } from '../../lib/demoFlow';
import DemoStageNav from '../dashboard/DemoStageNav';
import LoginPanel from '../navigation/LoginPanel';
import DottedWave from './DottedWave';
import MembersOnlyNotice from './MembersOnlyNotice';
import { RegistrationFormStep, RegistrationReviewStep } from './RegistrationSteps';
import { isStrongPassword, MIN_PASSWORD_LENGTH, passwordChecks } from '../../lib/passwordPolicy';
import { servidorIndisponivel, StrapiError } from '../../lib/strapi';

interface RegisterViewProps {
  locale: Locale;
}

// Homônimos: "Ana Souza", "Ana Souza 2"… antes de concluir que o e-mail já tem conta.
const MAX_USERNAME_ATTEMPTS = 4;
const CODE_LENGTH = 6;
// O aviso de "área só para integrantes" espera a página assentar antes de entrar.
const NOTICE_DELAY_MS = 1500;
// Intervalo mínimo entre dois pedidos de código novo.
const RESEND_COOLDOWN_SECONDS = 30;

const INPUT =
  'w-full rounded-xl border border-[#202863]/15 bg-white px-3.5 py-3 text-sm text-[#101d70] transition duration-200 placeholder:text-[#8894b4] hover:border-[#202863]/30 focus:border-[#2f6be6] focus:outline-none focus:ring-2 focus:ring-[#2f6be6]/25';

// Rótulos no mesmo estilo do painel de login, para as duas telas falarem a mesma língua.
const LABEL = 'text-xs font-bold uppercase tracking-wide text-[#1a2560]';

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202863] focus-visible:ring-offset-2';

/*
 * O Strapi exige um nome de usuário único. Em vez de pedir um, ele é montado a
 * partir do nome e do sobrenome ("Ana Souza") — é o que aparece na lista de
 * usuários e na saudação do painel. Para entrar, a pessoa usa o e-mail.
 */
const toUsername = (firstName: string, lastName: string) => `${firstName} ${lastName}`.replace(/\s+/g, ' ').trim();

const isTakenError = (error: unknown) => error instanceof StrapiError && /already taken/i.test(error.message);

/*
 * Situação de quem já tem conta (sessão aberta):
 *  - checking: consultando o servidor;
 *  - registration: etapa 3, o questionário (primeiro envio ou edição);
 *  - review: etapa 4, aguardando a análise (ou recusado, com o parecer);
 *  - loadError: o servidor não respondeu.
 * Quem já foi aprovado (ou é Host/Coordenador) vai direto para o painel.
 */
type AccountPhase = 'checking' | 'registration' | 'review' | 'loadError';
const LAST_STEP = 4;

/** Uma regra da senha: bolinha que fica verde, com um check, quando cumprida. */
function Rule({ label, ok, reduceMotion }: { label: string; ok: boolean; reduceMotion: boolean | null }) {
  return (
    <li className={`flex items-center gap-1.5 text-[0.72rem] font-medium leading-5 transition-colors duration-300 ${ok ? 'text-[#1f7a4d]' : 'text-[#8894b4]'}`}>
      <span
        className={`grid h-3 w-3 shrink-0 place-items-center rounded-full transition-colors duration-300 ${ok ? 'bg-[#1f7a4d] text-white' : 'border border-[#202863]/25'}`}
        aria-hidden="true"
      >
        <AnimatePresence initial={false}>
          {ok && (
            <motion.svg
              key="check"
              viewBox="0 0 24 24"
              className="h-2 w-2"
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.4 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="m5 12.5 4.5 4.5L19 7.5" />
            </motion.svg>
          )}
        </AnimatePresence>
      </span>
      {label}
    </li>
  );
}

/**
 * Cadastro de quem ainda não é integrante, em página própria: à esquerda, o
 * caminho até virar integrante (quatro passos, com o atual marcado); à direita,
 * a etapa atual. 1: a conta (papel Candidato); 2: o código de 6 dígitos enviado
 * por e-mail (quando a confirmação está ligada); 3: o questionário de
 * integrante; 4: a espera pela análise. Aprovado, o painel abre.
 *
 * Com ?demo=1&etapa=N, a conta local AdministradorProgramador vê as etapas em
 * modo de visualização (nada é salvo), com setas para passar de uma à outra.
 */
export default function RegisterView({ locale }: RegisterViewProps) {
  const t = getTranslations(locale).register;
  const formTitleId = useId();
  const rulesId = useId();
  const matchId = useId();
  const codeId = useId();
  const codeHintId = useId();
  const ids = { firstName: useId(), lastName: useId(), email: useId(), password: useId(), confirm: useId() };
  const firstInputRef = useRef<HTMLInputElement | null>(null);
  const codeInputRef = useRef<HTMLInputElement | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Senhas controladas para as checagens ao vivo.
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  // Servidor com confirmação ligada: a conta existe, mas só vale depois do código.
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);
  // Conta criada, e-mail não enviado: dá para pedir outro código sem cadastrar de novo.
  const [emailFailed, setEmailFailed] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState('');
  const [code, setCode] = useState('');
  const [codeFocused, setCodeFocused] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [resent, setResent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  // Aviso "área só para integrantes": abre sempre que se chega à página.
  const [noticeOpen, setNoticeOpen] = useState(false);
  // A página não tem a barra de navegação, então o painel de login abre daqui.
  const [loginOpen, setLoginOpen] = useState(false);
  const [accountPhase, setAccountPhase] = useState<AccountPhase | null>(null);
  const [ownEntity, setOwnEntity] = useState<Record<string, unknown> | null>(null);
  const [reviewStatus, setReviewStatus] = useState<'pending' | 'rejected'>('pending');
  // Modo de visualização do card Demo: a etapa mostrada (1 a 4).
  const [previewStep, setPreviewStep] = useState<number | null>(null);
  const [options, setOptions] = useState<LoginOptions | null>(null);
  const noticeTimer = useRef<number | undefined>(undefined);
  const flow = registerFlowTranslations[locale];
  const preview = previewStep !== null;
  const shouldReduceMotion = useReducedMotion();

  const checks = passwordChecks(password);
  const matchOk = confirm.length > 0 && password === confirm;
  const currentStep =
    previewStep !== null
      ? previewStep - 1
      : accountPhase === 'review'
        ? 3
        : accountPhase !== null || verified
          ? 2
          : awaitingConfirmation
            ? 1
            : 0;

  // Sem confirmação por e-mail no servidor, a etapa do código não existe: anunciá-la confunde.
  const steps = t.steps
    .map((step, order) => ({ ...step, order }))
    .filter((step) => step.order !== 1 || currentStep === 1 || preview || options?.confirmation !== false);

  const scheduleNotice = useCallback(() => {
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNoticeOpen(true), NOTICE_DELAY_MS);
  }, []);

  /*
   * Etapas 3 e 4: a situação vem do servidor (/session/me), nunca do navegador.
   * O cadastro em si só é lido para preencher a edição.
   */
  const loadAccount = useCallback(async (silent = false) => {
    const session = getSession();
    if (!session) {
      setAccountPhase(null);
      return;
    }
    // Conferência em segundo plano: a tela de espera continua no lugar.
    if (!silent) setAccountPhase('checking');
    try {
      const info = await fetchSessionInfo(session.jwt);
      // Coordenador convidado sem cadastro também entra: o painel pede o perfil dele.
      if (info.isHost || info.isCoordinator || info.accessGranted) {
        window.location.replace(ROUTES.dashboard[locale]);
        return;
      }
      const entity = info.profileId
        ? await getEntry<Record<string, unknown>>('members', info.profileId, session.jwt)
        : null;
      setOwnEntity(entity);
      setReviewStatus(info.profileStatus === 'rejected' ? 'rejected' : 'pending');
      setAccountPhase(entity && info.profileStatus !== 'none' ? 'review' : 'registration');
    } catch (loadError) {
      // Sessão vencida: volta para a etapa 1.
      if (loadError instanceof StrapiError && (loadError.status === 401 || loadError.status === 403)) {
        clearSession();
        setAccountPhase(null);
        return;
      }
      if (!silent) setAccountPhase('loadError');
    }
  }, [locale]);

  useEffect(() => {
    // Pergunta o que o servidor oferece e, de quebra, o acorda enquanto a pessoa preenche.
    void fetchLoginOptions().then(setOptions);
    // A sessão venceu no meio do questionário: volta à entrada em vez de falhar calado.
    const expired = () => {
      setAccountPhase(null);
      setLoginOpen(true);
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, expired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, expired);
  }, []);

  // Modo de visualização: monta a etapa pedida sem falar com o servidor.
  const goToPreviewStep = useCallback(
    (step: number) => {
      const params = new URLSearchParams(window.location.search);
      params.set(DEMO_PARAM, '1');
      params.set(DEMO_STEP_PARAM, String(step));
      window.history.replaceState({}, '', `${window.location.pathname}?${params.toString()}`);
      setPreviewStep(step);
      setNoticeOpen(false);
      setError(null);
      setCodeError(null);
      setCode('');
      setAwaitingConfirmation(step === 2);
      setRegisteredEmail(step === 2 ? flow.demo.previewEmail : '');
      setEmailFailed(false);
      setOwnEntity(null);
      setReviewStatus('pending');
      setAccountPhase(step === 3 ? 'registration' : step === 4 ? 'review' : null);
      if (step === 1) scheduleNotice();
      window.scrollTo({ top: 0 });
    },
    [flow.demo.previewEmail, scheduleNotice],
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    if (params.get(DEMO_PARAM) === '1' && isLocalDevAdminSession()) {
      const step = Math.min(LAST_STEP, Math.max(1, Number(params.get(DEMO_STEP_PARAM)) || 1));
      // O Host é confirmado pelo servidor; sem isso, a página segue o caminho normal.
      fetchSessionInfo(getSession()!.jwt)
        .then((info) => (info.isHost ? goToPreviewStep(step) : void loadAccount()))
        .catch(() => void loadAccount());
      return () => window.clearTimeout(noticeTimer.current);
    }

    const pending = params.get(CONFIRM_EMAIL_PARAM);
    if (pending) {
      setRegisteredEmail(pending);
      // Quem volta do login para digitar o código já é integrante: sem aviso.
      setAwaitingConfirmation(true);
      return;
    }
    // Conta já criada: segue de onde parou (etapa 3 ou 4), sem o aviso.
    if (getSession()) {
      void loadAccount();
      return;
    }
    scheduleNotice();
    return () => window.clearTimeout(noticeTimer.current);
  }, [goToPreviewStep, loadAccount, scheduleNotice]);

  const closeNotice = () => {
    setNoticeOpen(false);
    window.setTimeout(() => firstInputRef.current?.focus(), 0);
  };

  useEffect(() => {
    if (awaitingConfirmation) codeInputRef.current?.focus();
  }, [awaitingConfirmation]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((seconds) => seconds - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const openLogin = () => setLoginOpen(true);

  const handleSubmit: NonNullable<ComponentProps<'form'>['onSubmit']> = async (event) => {
    event.preventDefault();
    if (submitting) return;

    const form = new FormData(event.currentTarget);
    const firstName = String(form.get('firstName') ?? '');
    const lastName = String(form.get('lastName') ?? '');
    const email = String(form.get('email') ?? '').trim();
    const baseUsername = toUsername(firstName, lastName);

    if (!isStrongPassword(password)) {
      setError(t.weakPassword);
      return;
    }
    if (password !== confirm) {
      setError(t.mismatch);
      return;
    }
    // Visualização: nenhuma conta é criada.
    if (preview) {
      goToPreviewStep(2);
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      let resultado: Awaited<ReturnType<typeof register>> | null = null;
      for (let attempt = 1; attempt <= MAX_USERNAME_ATTEMPTS && !resultado; attempt += 1) {
        const username = attempt === 1 ? baseUsername : `${baseUsername} ${attempt}`;
        try {
          resultado = await register(username, email, password);
        } catch (registerError) {
          if (!isTakenError(registerError) || attempt === MAX_USERNAME_ATTEMPTS) throw registerError;
        }
      }
      if (!resultado) throw new Error('register failed');

      if (!resultado.session) {
        const failed = 'emailFailed' in resultado;
        setRegisteredEmail(email);
        setEmailFailed(failed);
        setCooldown(failed ? 0 : RESEND_COOLDOWN_SECONDS);
        setAwaitingConfirmation(true);
        setSubmitting(false);
        return;
      }
      // Conta pronta (sem confirmação por e-mail): direto para a etapa 3.
      setSubmitting(false);
      await loadAccount();
    } catch (registerError) {
      const muitas = registerError instanceof StrapiError && registerError.status === 429;
      /*
       * E-mail que já tem conta costuma ser a própria pessoa repetindo o cadastro
       * (o primeiro envio demorou e ela não viu o resultado). Com a mesma senha,
       * segue de onde parou; com outra, a mensagem manda entrar.
       */
      if (isTakenError(registerError)) {
        try {
          await login(email, password);
          setSubmitting(false);
          await loadAccount();
          return;
        } catch (loginFailure) {
          if (isUnconfirmedError(loginFailure)) {
            setRegisteredEmail(email);
            setAwaitingConfirmation(true);
            setSubmitting(false);
            return;
          }
        }
      }
      setError(muitas ? t.tooManyAttempts : servidorIndisponivel(registerError) ? t.connectionError : t.error);
      setSubmitting(false);
    }
  };

  const verify = async (value: string) => {
    if (verifying || value.length !== CODE_LENGTH) return;
    if (preview) {
      goToPreviewStep(3);
      return;
    }
    setVerifying(true);
    setCodeError(null);
    try {
      await confirmEmailCode(registeredEmail, value);
      // Etapa 2 concluída: segue para a 3, o questionário.
      setVerified(true);
      setVerifying(false);
      setAwaitingConfirmation(false);
      await loadAccount();
    } catch (verifyError) {
      const message = verifyError instanceof StrapiError ? verifyError.message : '';
      const expired = /expired/i.test(message);
      const locked = /too many/i.test(message);
      if (!locked && servidorIndisponivel(verifyError)) {
        // O código nem foi conferido: ele fica no campo para tentar de novo.
        setCodeError(t.connectionError);
      } else {
        setCodeError(expired ? t.codeExpired : locked ? t.codeLocked : t.codeInvalid);
        setCode('');
      }
      setVerifying(false);
      // O campo fica desabilitado durante a conferência; o foco volta depois de reabilitado.
      window.setTimeout(() => codeInputRef.current?.focus(), 0);
    }
  };

  const resend = async () => {
    if (cooldown > 0 || preview) return;
    setCodeError(null);
    try {
      await resendConfirmation(registeredEmail);
      setResent(true);
      setEmailFailed(false);
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setCode('');
      codeInputRef.current?.focus();
    } catch {
      setResent(false);
      setEmailFailed(true);
    }
  };

  const enter = (step: number) => ({
    initial: shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] as const, delay: step * 0.05 },
  });

  return (
    <main className={`register-page${accountPhase === 'registration' ? ' register-page--long' : ''}`}>
      {/* ============ Coluna da marca: o caminho até virar integrante ============ */}
      <section className="register-brand register-page__brand">
        {/* Ondas pontilhadas: no canto superior direito e embaixo. */}
        <DottedWave className="register-page__wave register-page__wave--top" color="#a9c1ff" shape="crest" />
        <DottedWave className="register-page__wave register-page__wave--bottom" color="#FEB13F" shape="valley" animated />
        {/* Sem a barra de navegação nesta página: a saída fica aqui. */}
        <a
          href={ROUTES.home[locale]}
          className="group register-page__back"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4 transition-transform duration-300 group-hover:-translate-x-0.5 motion-reduce:transition-none" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M19 12H5M11 6l-6 6 6 6" />
          </svg>
          {t.backHome}
        </a>
        <div className="register-page__brand-content">
          <span aria-hidden="true" className="logo-icon register-page__symbol" />
          <h1 className="register-page__title">{t.heading}</h1>
          <p className="register-page__lead">{t.paragraph}</p>

          <ol className="register-page__steps">
            {steps.map((step, index) => {
              const isCurrent = step.order === currentStep;
              const isDone = step.order < currentStep;
              const isLast = index === steps.length - 1;
              return (
                <motion.li
                  key={step.title}
                  className="register-page__step"
                  aria-current={isCurrent ? 'step' : undefined}
                  initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1], delay: shouldReduceMotion ? 0 : 0.15 + index * 0.08 }}
                >
                  {/* trilha entre os passos */}
                  {!isLast && (
                    <span
                      className={`register-page__step-line${isDone ? ' is-done' : ''}`}
                      aria-hidden="true"
                    />
                  )}
                  {/*
                   * Número e check ficam os dois no círculo: ao concluir a etapa, o
                   * número some e o check é desenhado (ver global.css).
                   */}
                  <span
                    className={`register-page__step-dot${isCurrent ? ' is-current' : isDone ? ' is-done' : ''}`}
                  >
                    <span className="register-page__step-number" aria-hidden={isDone || undefined}>
                      {index + 1}
                    </span>
                    <svg viewBox="0 0 24 24" className="register-page__step-check" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
                      <path pathLength={1} strokeLinecap="round" strokeLinejoin="round" d="m5 12.5 4.5 4.5L19 7.5" />
                    </svg>
                  </span>
                  <div className="register-page__step-text">
                    <p className="register-page__step-title">
                      {step.title}
                      {/* O selo desliza de uma etapa para a outra (layoutId), depois que a linha chega. */}
                      {isCurrent && (
                        <motion.span
                          layoutId="register-current-step"
                          className="register-page__badge"
                          transition={{
                            layout: shouldReduceMotion
                              ? { duration: 0 }
                              : { duration: 0.55, ease: [0.22, 1, 0.36, 1], delay: 0.55 },
                          }}
                        >
                          {t.currentStep}
                        </motion.span>
                      )}
                    </p>
                    <p className="register-page__step-description">{step.description}</p>
                  </div>
                </motion.li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* ============ Metade do formulário ============ */}
      <section className="register-page__form" aria-labelledby={formTitleId}>
        <div className="register-page__form-content">
          {accountPhase === 'checking' ? (
            <p className="register-flow-loading" role="status">
              {flow.loading}
            </p>
          ) : accountPhase === 'loadError' ? (
            <div role="alert">
              <p className="rounded-lg bg-[#fdeeed] px-4 py-3 text-sm font-medium text-[#a63b32]">{flow.loadError}</p>
              <button
                type="button"
                onClick={() => void loadAccount()}
                className={`mt-4 inline-flex min-h-11 items-center rounded-full bg-[#202863] px-6 text-sm font-bold text-white transition hover:bg-[#2f6be6] ${FOCUS_RING}`}
              >
                {flow.retry}
              </button>
            </div>
          ) : accountPhase === 'registration' ? (
            /* ============ Etapa 3: o questionário de integrante ============ */
            <RegistrationFormStep
              locale={locale}
              titleId={formTitleId}
              jwt={getSession()?.jwt ?? ''}
              entity={ownEntity ?? undefined}
              preview={preview}
              onSubmitted={() => (preview ? goToPreviewStep(4) : void loadAccount())}
              onCancel={ownEntity && !preview ? () => setAccountPhase('review') : undefined}
            />
          ) : accountPhase === 'review' ? (
            /* ============ Etapa 4: aguardando a análise ============ */
            <RegistrationReviewStep
              locale={locale}
              titleId={formTitleId}
              status={reviewStatus}
              notifiesByEmail={options?.email !== false}
              onCheck={preview ? undefined : () => loadAccount(true)}
              reviewNote={typeof ownEntity?.reviewNote === 'string' ? ownEntity.reviewNote : null}
              onEdit={() => (preview ? goToPreviewStep(3) : setAccountPhase('registration'))}
              onSignOut={
                preview
                  ? undefined
                  : () => {
                      clearSession();
                      window.location.assign(ROUTES.home[locale]);
                    }
              }
            />
          ) : awaitingConfirmation ? (
            /* ============ Passo 2: o código enviado por e-mail ============ */
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void verify(code);
              }}
            >
              <motion.span {...enter(0)} className="grid h-14 w-14 place-items-center rounded-2xl bg-[#eaf1ff] text-[#2f6be6]" aria-hidden="true">
                <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 7.5 12 13l9-5.5" />
                  <rect x="3" y="5" width="18" height="14" rx="2.5" />
                </svg>
              </motion.span>
              <motion.h2 {...enter(1)} id={formTitleId} className="mt-6 text-2xl font-bold text-[#101d70] sm:text-3xl">
                {t.confirmationHeading}
              </motion.h2>
              <motion.div {...enter(2)}>
                <p className="mt-3 text-sm leading-relaxed text-[#5a6a92] sm:text-base">
                  {emailFailed ? t.confirmationFailedParagraph : t.confirmationParagraph}
                </p>
                {registeredEmail && <p className="mt-2 break-all text-sm font-semibold text-[#101d70]">{registeredEmail}</p>}
              </motion.div>

              <motion.div {...enter(3)} className="mt-8 flex flex-col gap-2">
                <label htmlFor={codeId} className={LABEL}>
                  {t.codeLabel}
                </label>
                {/*
                 * Um campo só, invisível, por cima de seis casas desenhadas: colar,
                 * o preenchimento automático do celular e o apagar funcionam como em
                 * qualquer campo, e as casas só mostram o que foi digitado.
                 */}
                <div className="relative">
                  <div className="grid grid-cols-6 gap-2 sm:gap-3" aria-hidden="true">
                    {Array.from({ length: CODE_LENGTH }, (_, index) => {
                      const digit = code[index] ?? '';
                      const active = codeFocused && !verifying && (index === code.length || (code.length === CODE_LENGTH && index === CODE_LENGTH - 1));
                      return (
                        <span
                          key={index}
                          className={`relative grid h-14 place-items-center rounded-xl border bg-white text-2xl font-bold tabular-nums text-[#101d70] transition duration-200 sm:h-16 ${
                            codeError
                              ? 'border-[#d4574c]/60'
                              : active
                                ? 'border-[#2f6be6] ring-2 ring-[#2f6be6]/25'
                                : digit
                                  ? 'border-[#202863]/30'
                                  : 'border-[#202863]/15'
                          }`}
                        >
                          {digit && (
                            <motion.span
                              key={digit + index}
                              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.2, ease: 'easeOut' }}
                            >
                              {digit}
                            </motion.span>
                          )}
                          {active && !digit && <span className="h-6 w-px animate-pulse bg-[#2f6be6] motion-reduce:animate-none" />}
                        </span>
                      );
                    })}
                  </div>
                  <input
                    ref={codeInputRef}
                    id={codeId}
                    name="code"
                    value={code}
                    onChange={(event) => {
                      const digits = event.target.value.replace(/\D/g, '').slice(0, CODE_LENGTH);
                      setCode(digits);
                      setCodeError(null);
                      if (digits.length === CODE_LENGTH) void verify(digits);
                    }}
                    onFocus={() => setCodeFocused(true)}
                    onBlur={() => setCodeFocused(false)}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="\d{6}"
                    maxLength={CODE_LENGTH}
                    required
                    disabled={verifying}
                    aria-describedby={codeHintId}
                    aria-invalid={codeError ? true : undefined}
                    data-typing-effect="off"
                    className="absolute inset-0 h-full w-full cursor-text rounded-xl bg-transparent text-transparent caret-transparent opacity-0 outline-none"
                  />
                </div>
                <p id={codeHintId} className="text-xs text-[#8894b4]">
                  {t.codeHint}
                </p>
              </motion.div>

              {codeError && (
                <p className="mt-5 rounded-lg bg-[#fdeeed] px-4 py-3 text-sm font-medium text-[#a63b32]" role="alert">
                  {codeError}
                </p>
              )}

              <motion.div {...enter(4)}>
                <button
                  type="submit"
                  disabled={verifying || code.length !== CODE_LENGTH}
                  className={`mt-7 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#202863] px-6 text-sm font-bold text-white shadow-[0_10px_24px_rgba(32,40,99,0.25)] transition duration-300 hover:-translate-y-px hover:bg-[#2f6be6] disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none ${FOCUS_RING}`}
                >
                  {verifying && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none" aria-hidden="true" />}
                  {verifying ? t.verifying : t.verify}
                </button>

                <p className="mt-6 text-center text-sm text-[#5a6a92]" aria-live="polite">
                  {resent && cooldown > 0 ? (
                    <span className="font-semibold text-[#1f7a4d]">{t.resendSent}</span>
                  ) : (
                    <>{t.resendPrompt} </>
                  )}{' '}
                  <button
                    type="button"
                    onClick={resend}
                    disabled={cooldown > 0}
                    className={`rounded-sm font-bold text-[#2f6be6] hover:underline disabled:cursor-default disabled:font-semibold disabled:text-[#8894b4] disabled:no-underline ${FOCUS_RING}`}
                  >
                    {cooldown > 0 ? t.resendWait.replace('{seconds}', String(cooldown)) : t.resend}
                  </button>
                </p>
              </motion.div>
            </form>
          ) : (
            <form onSubmit={handleSubmit}>
              <h2 id={formTitleId} className="register-page__form-title">
                {t.formHeading}
              </h2>
              <p className="register-page__form-lead">{t.formParagraph}</p>

              <div className="mt-8 grid gap-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor={ids.firstName} className={LABEL}>
                      {t.firstNameLabel}
                    </label>
                    <input
                      ref={firstInputRef}
                      id={ids.firstName}
                      name="firstName"
                      required
                      autoComplete="given-name"
                      placeholder={t.firstNamePlaceholder}
                      className={INPUT}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor={ids.lastName} className={LABEL}>
                      {t.lastNameLabel}
                    </label>
                    <input
                      id={ids.lastName}
                      name="lastName"
                      required
                      autoComplete="family-name"
                      placeholder={t.lastNamePlaceholder}
                      className={INPUT}
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor={ids.email} className={LABEL}>
                    {t.emailLabel}
                  </label>
                  <input
                    id={ids.email}
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder={t.emailPlaceholder}
                    className={INPUT}
                  />
                </div>

                <div className="grid items-start gap-5 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor={ids.password} className={LABEL}>
                      {t.passwordLabel}
                    </label>
                    <RevealPasswordInput
                      id={ids.password}
                      name="password"
                      showLabel={t.showPassword}
                      hideLabel={t.hidePassword}
                      required
                      minLength={MIN_PASSWORD_LENGTH}
                      autoComplete="new-password"
                      placeholder={t.passwordPlaceholder}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      aria-describedby={rulesId}
                      className={INPUT}
                    />
                    {/* Regras da senha, uma por linha, conferidas enquanto se digita. */}
                    <ul id={rulesId} className="mt-1 flex flex-col gap-0.5" aria-live="polite">
                      <Rule label={t.ruleLength} ok={checks.length} reduceMotion={shouldReduceMotion} />
                      <Rule label={t.ruleUppercase} ok={checks.uppercase} reduceMotion={shouldReduceMotion} />
                      <Rule label={t.ruleNumber} ok={checks.number} reduceMotion={shouldReduceMotion} />
                      <Rule label={t.ruleSymbol} ok={checks.symbol} reduceMotion={shouldReduceMotion} />
                    </ul>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor={ids.confirm} className={LABEL}>
                      {t.confirmLabel}
                    </label>
                    <RevealPasswordInput
                      id={ids.confirm}
                      name="confirm"
                      showLabel={t.showPassword}
                      hideLabel={t.hidePassword}
                      required
                      minLength={MIN_PASSWORD_LENGTH}
                      autoComplete="new-password"
                      placeholder={t.confirmPlaceholder}
                      value={confirm}
                      onChange={(event) => setConfirm(event.target.value)}
                      aria-describedby={matchId}
                      className={INPUT}
                    />
                    <ul id={matchId} className="mt-1" aria-live="polite">
                      <Rule label={t.ruleMatch} ok={matchOk} reduceMotion={shouldReduceMotion} />
                    </ul>
                  </div>
                </div>
              </div>

              {error && (
                <p className="mt-6 rounded-lg bg-[#fdeeed] px-4 py-3 text-sm font-medium text-[#a63b32]" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className={`mt-8 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#202863] px-6 text-sm font-bold text-white shadow-[0_10px_24px_rgba(32,40,99,0.25)] transition duration-300 hover:-translate-y-px hover:bg-[#2f6be6] disabled:opacity-60 motion-reduce:transition-none ${FOCUS_RING}`}
              >
                {submitting && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none" aria-hidden="true" />}
                {submitting ? t.submitting : t.submit}
              </button>

              <p className="mt-6 text-center text-sm text-[#5a6a92]">
                {t.haveAccount}{' '}
                <button type="button" onClick={openLogin} className={`rounded-sm font-bold text-[#2f6be6] hover:underline ${FOCUS_RING}`}>
                  {t.backToLogin}
                </button>
              </p>
            </form>
          )}
        </div>
      </section>

      <AnimatePresence>
        {noticeOpen && (
          <MembersOnlyNotice content={t.notice} joinHref={`${ROUTES.dashboard[locale]}?candidate=1`} backHref={ROUTES.home[locale]} onClose={closeNotice} />
        )}
      </AnimatePresence>
      {previewStep !== null && (
        <div className="register-demo" role="toolbar" aria-label={flow.demo.label}>
          <div className="register-demo__row">
            <span className="register-demo__label">{flow.demo.label}</span>
            <DemoStageNav
              current={flow.demo.stepOf.replace('{step}', String(previewStep))}
              previousLabel={flow.demo.previous}
              nextLabel={flow.demo.next}
              // Antes da etapa 1, o painel; depois da 4, o Integrante Pós-Cadastro.
              onPrevious={() =>
                previewStep > 1 ? goToPreviewStep(previewStep - 1) : window.location.assign(ROUTES.dashboard[locale])
              }
              onNext={() =>
                previewStep < LAST_STEP ? goToPreviewStep(previewStep + 1) : window.location.assign(demoDashboardUrl(locale, 'trail'))
              }
            />
          </div>
          {/* O aviso fica aqui, e não no topo da página: a visualização é idêntica ao cadastro real. */}
          <p className="register-demo__note">{flow.demo.previewBanner}</p>
        </div>
      )}
      <AnimatePresence>
        {loginOpen && <LoginPanel locale={locale} onClose={() => setLoginOpen(false)} onRegister={() => setLoginOpen(false)} />}
      </AnimatePresence>
    </main>
  );
}
