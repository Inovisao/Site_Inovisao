import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useId, useRef } from 'react';
import type { KeyboardEvent } from 'react';
import type { Translations } from '../../i18n/translations';

interface MembersOnlyNoticeProps {
  content: Translations['register']['notice'];
  // Área de candidatos: quem quer entrar no laboratório deixa o e-mail lá.
  joinHref: string;
  // Para onde o "Voltar" leva: a página de onde a pessoa veio (o início).
  backHref: string;
  // Só "Sou integrante" fecha o aviso e libera o cadastro.
  onClose: () => void;
}

// Estilos em global.css (.members-notice…): ver o comentário de lá sobre o porquê.

/** Seta do botão "Quero fazer parte do Inovisão". */
function Arrow() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

/** Três integrantes: os das pontas em azul-marinho, o do meio em destaque âmbar. */
function MembersIcon() {
  return (
    <svg viewBox="0 0 64 64" className="members-notice__icon" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="32" cy="32" r="32" fill="#fff3df" />
      <g stroke="#101d70" strokeWidth="2.2">
        <circle cx="18" cy="26.5" r="4.8" />
        <path d="M9.5 43.5v-2a7 7 0 0 1 7-7h3" />
        <circle cx="46" cy="26.5" r="4.8" />
        <path d="M54.5 43.5v-2a7 7 0 0 0-7-7h-3" />
      </g>
      <g stroke="#f29a12" strokeWidth="2.6">
        <circle cx="32" cy="23.5" r="6.2" />
        <path d="M21 45.5v-2.5a8.5 8.5 0 0 1 8.5-8.5h5a8.5 8.5 0 0 1 8.5 8.5v2.5" />
      </g>
    </svg>
  );
}

/** Malha de linhas curvas, bem discreta, no lado direito do cabeçalho. */
function HeaderMesh() {
  return (
    <svg viewBox="0 0 240 72" preserveAspectRatio="xMaxYMid slice" className="members-notice__circuit" fill="none" aria-hidden="true">
      <g stroke="#ffffff" strokeWidth="0.9">
        <path d="M0 64C60 60 90 20 150 18s70 30 90 34" />
        <path d="M20 72C80 62 110 32 160 30s60 22 80 24" />
        <path d="M40 0c30 20 70 30 110 26s70-20 90-12" />
        <path d="M70 72c20-24 60-40 100-40s56 10 70 4" />
        <path d="M100 0c10 18 40 30 80 30s50-12 60-20" />
      </g>
      <g fill="#ffffff">
        <circle cx="150" cy="18" r="1.8" />
        <circle cx="160" cy="30" r="1.8" />
        <circle cx="198" cy="27" r="1.8" />
        <circle cx="120" cy="46" r="1.8" />
      </g>
    </svg>
  );
}

/**
 * Aviso que abre ao entrar na página de cadastro: a conta é só para quem já
 * faz parte do Inovisão. Quem é integrante segue para o formulário ("Sou
 * integrante"); quem quer fazer parte vai para a área de candidatos, onde
 * deixa o e-mail para saber das vagas.
 *
 * Não há X nem Esc: o aviso é uma pergunta, e fechá-lo sem responder deixava
 * qualquer pessoa cair no formulário. As saídas são responder ou "Voltar".
 */
export default function MembersOnlyNotice({ content, joinHref, backHref, onClose }: MembersOnlyNoticeProps) {
  const titleId = useId();
  const textId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    // O foco vai para o diálogo, não para um botão: nenhuma resposta fica pré-escolhida.
    dialogRef.current?.focus({ preventScroll: true });
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  // Tab circula só dentro do aviso.
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab') return;
    const focusable = dialogRef.current?.querySelectorAll<HTMLElement>('a[href], button');
    if (!focusable?.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <motion.div
      className="members-notice-overlay"
      initial={{ opacity: 0, backdropFilter: 'blur(0px)' }}
      animate={{ opacity: 1, backdropFilter: 'blur(5px)' }}
      exit={{ opacity: 0, backdropFilter: 'blur(0px)' }}
      transition={{ duration: reduce ? 0.12 : 0.35, ease: 'easeOut' }}
    >
      <motion.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={textId}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className="members-notice"
        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={reduce ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }}
        transition={{ duration: reduce ? 0.12 : 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        <header className="members-notice__header">
          <HeaderMesh />
          <span aria-hidden="true" className="nav-logotype members-notice__logo" />
          <a href={backHref} className="members-notice__back">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M19 12H5M11 6l-6 6 6 6" />
            </svg>
            {content.back}
          </a>
        </header>
        <div aria-hidden="true" className="members-notice__rule" />

        <div className="members-notice__body">
          <MembersIcon />
          <h2 id={titleId} className="members-notice__title">
            {content.heading}
          </h2>
          <p id={textId} className="members-notice__text">
            {content.paragraph}
          </p>

          <button type="button" onClick={onClose} className="members-notice__button members-notice__button--primary">
            {content.continue}
          </button>

          <div className="members-notice__divider" aria-hidden="true">
            {content.or}
          </div>

          <p className="members-notice__text" style={{ marginTop: 0 }}>
            {content.interest}
          </p>

          <a href={joinHref} className="members-notice__button members-notice__button--secondary">
            {content.join}
            <Arrow />
          </a>
        </div>
      </motion.div>
    </motion.div>
  );
}
