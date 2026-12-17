import { motion, useReducedMotion } from 'motion/react';
import type { Locale } from '../../i18n/config';
import { registerFlowTranslations } from '../../i18n/registerFlow';
import { getTranslations } from '../../i18n/utils';
import { useEffect, useRef, useState } from 'react';
import RegistrationProfileForm from './RegistrationProfileForm';
import './registerFlow.css';

/*
 * Etapas 3 e 4 da página de cadastro.
 *
 * A etapa 3 é o mesmo questionário "Meu cadastro" do painel, com a apresentação
 * própria do cadastro (RegistrationProfileForm): mesmos campos, mesmas
 * validações e o mesmo envio — o
 * servidor continua decidindo tudo (cadastro nasce pendente, um por pessoa, só
 * o autor edita). A etapa 4 mostra a situação até a auditoria decidir.
 */

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202863] focus-visible:ring-offset-2';

interface RegistrationFormStepProps {
  locale: Locale;
  titleId: string;
  jwt: string;
  // Cadastro já enviado (edição a partir da etapa 4).
  entity?: Record<string, unknown>;
  preview?: boolean;
  onSubmitted: () => void;
  onCancel?: () => void;
}

export function RegistrationFormStep({ locale, titleId, jwt, entity, preview, onSubmitted, onCancel }: RegistrationFormStepProps) {
  const flow = registerFlowTranslations[locale];
  const dashboard = getTranslations(locale).dashboard;
  const shouldReduceMotion = useReducedMotion();
  const editing = Boolean(entity);

  // Mesma entrada da etapa 2: cada bloco sobe um pouco depois do anterior.
  const enter = (order: number) => ({
    initial: shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] as const, delay: order * 0.05 },
  });

  return (
    <div>
      <motion.h2 {...enter(0)} id={titleId} className="register-page__form-title">
        {editing ? flow.registration.editHeading : flow.registration.heading}
      </motion.h2>
      <motion.p {...enter(1)} className="register-page__form-lead">
        {editing ? flow.registration.editParagraph : flow.registration.paragraph}
      </motion.p>
      {/* A chave recria o formulário ao trocar de cadastro (ex.: depois de editar). */}
      <RegistrationProfileForm
        key={String(entity?.documentId ?? 'new')}
        locale={locale}
        entity={entity}
        jwt={jwt}
        savingLabel={dashboard.states.saving}
        submitLabel={dashboard.profile.submitLabel}
        preview={preview}
        onSaved={onSubmitted}
        onCancel={onCancel}
      />
    </div>
  );
}

interface RegistrationReviewStepProps {
  locale: Locale;
  titleId: string;
  status: 'pending' | 'rejected';
  reviewNote?: string | null;
  // Falso quando o servidor não tem como avisar por e-mail.
  notifiesByEmail: boolean;
  // Consulta a situação de novo, sem tirar a pessoa desta tela.
  onCheck?: () => Promise<void>;
  onEdit: () => void;
  onSignOut?: () => void;
}

export function RegistrationReviewStep({ locale, titleId, status, reviewNote, notifiesByEmail, onCheck, onEdit, onSignOut }: RegistrationReviewStepProps) {
  const flow = registerFlowTranslations[locale];
  const shouldReduceMotion = useReducedMotion();
  const copy = flow.review[status];
  const [check, setCheck] = useState<'idle' | 'checking' | 'done'>('idle');
  const checking = useRef(false);

  const runCheck = async () => {
    if (!onCheck || checking.current) return;
    checking.current = true;
    setCheck('checking');
    await onCheck();
    checking.current = false;
    setCheck('done');
  };
  const runCheckRef = useRef(runCheck);
  runCheckRef.current = runCheck;

  // Quem volta para a aba quer saber se já saiu: confere sozinho.
  useEffect(() => {
    const onFocus = () => {
      if (document.visibilityState === 'visible') void runCheckRef.current();
    };
    document.addEventListener('visibilitychange', onFocus);
    return () => document.removeEventListener('visibilitychange', onFocus);
  }, []);

  return (
    <motion.div
      className="register-review"
      role="status"
      initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
    >
      <span className={`register-review__icon register-review__icon--${status}`} aria-hidden="true">
        {status === 'pending' ? (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="8.5" />
            <path d="M12 7.5V12l3 2" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="8.5" />
            <path d="M12 7.5v5.5M12 16.3v.2" />
          </svg>
        )}
      </span>
      <div className="register-review__heading">
        <h2 id={titleId} className="register-page__form-title">
          {copy.heading}
        </h2>
        <span className={`register-review__badge register-review__badge--${status}`}>{copy.badge}</span>
      </div>
      <p className="register-review__text">{copy.paragraph}</p>

      {reviewNote && (
        <div className="register-review__note">
          <p className="register-review__note-label">{flow.review.reviewNoteLabel}</p>
          <p className="register-review__note-text">{reviewNote}</p>
        </div>
      )}

      <p className="register-review__email">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="2.5" />
          <path d="M3 7.5 12 13l9-5.5" />
        </svg>
        {notifiesByEmail ? flow.review.emailNote : flow.review.noEmailNote}
      </p>
      {check === 'done' && status === 'pending' && <p className="register-review__text">{flow.review.stillPending}</p>}

      <div className="register-review__actions">
        <button type="button" onClick={onEdit} className={`register-review__button register-review__button--primary ${FOCUS_RING}`}>
          {flow.review.edit}
        </button>
        {onCheck && status === 'pending' && (
          <button
            type="button"
            onClick={() => void runCheck()}
            disabled={check === 'checking'}
            className={`register-review__button register-review__button--secondary ${FOCUS_RING}`}
          >
            {check === 'checking' ? flow.review.checking : flow.review.checkNow}
          </button>
        )}
        {onSignOut && (
          <button type="button" onClick={onSignOut} className={`register-review__button register-review__button--secondary ${FOCUS_RING}`}>
            {flow.review.signOut}
          </button>
        )}
      </div>
    </motion.div>
  );
}
