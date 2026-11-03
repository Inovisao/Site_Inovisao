import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import type { ComponentPropsWithoutRef } from 'react';

/*
 * Campo de senha com o olho no canto direito. Mostrar e esconder não é
 * instantâneo: as bolinhas viram letras uma a uma, da esquerda para a direita,
 * e as letras voltam a ser bolinhas na mesma ordem.
 *
 * Durante a troca o texto do campo fica transparente e uma camada por cima
 * desenha cada quadro. No fim, a camada some e o campo volta a se desenhar
 * sozinho (e o efeito de digitação global volta a valer nele).
 */

// Mesmo caractere que o navegador usa nas senhas (ver scripts/typingEffect.ts).
const MASK = typeof navigator !== 'undefined' && /firefox/i.test(navigator.userAgent) ? '●' : '•';
// Tempo por letra: devagar o bastante para ver a troca, sem fazer esperar.
const MIN_STEP_MS = 35;
const MAX_STEP_MS = 65;
const TOTAL_MS = 500;

interface RevealPasswordInputProps extends Omit<ComponentPropsWithoutRef<'input'>, 'type' | 'value'> {
  value: string;
  showLabel: string;
  hideLabel: string;
}

export default function RevealPasswordInput({ value, showLabel, hideLabel, className = '', style, onChange, onFocus, ...props }: RevealPasswordInputProps) {
  const [visible, setVisible] = useState(false);
  // Quadro da animação em andamento; null quando o campo se desenha sozinho.
  const [frame, setFrame] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const targetRef = useRef(false);
  const shouldReduceMotion = useReducedMotion();

  const stop = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => stop, []);

  // Qualquer interação com o campo no meio da troca pula direto para o fim.
  const finish = () => {
    if (timerRef.current === null) return;
    stop();
    setVisible(targetRef.current);
    setFrame(null);
  };

  const toggle = () => {
    const next = !(timerRef.current !== null ? targetRef.current : visible);
    const total = value.length;
    stop();
    targetRef.current = next;

    if (shouldReduceMotion || total === 0) {
      setVisible(next);
      setFrame(null);
      return;
    }

    const frameAt = (count: number) =>
      next ? value.slice(0, count) + MASK.repeat(total - count) : MASK.repeat(count) + value.slice(count);
    const step = Math.min(MAX_STEP_MS, Math.max(MIN_STEP_MS, TOTAL_MS / total));
    let count = 0;

    setFrame(frameAt(0));
    timerRef.current = window.setInterval(() => {
      count += 1;
      if (count > total) {
        stop();
        setVisible(next);
        setFrame(null);
        return;
      }
      setFrame(frameAt(count));
    }, step);
  };

  const shown = timerRef.current !== null ? targetRef.current : visible;
  const animating = frame !== null;

  return (
    <div className="relative">
      <input
        {...props}
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(event) => {
          finish();
          onChange?.(event);
        }}
        onFocus={(event) => {
          finish();
          onFocus?.(event);
        }}
        className={`${className} pr-11`}
        // A cor do texto troca na hora: com transição, as bolinhas surgiriam esmaecidas no fim.
        style={{
          ...style,
          transitionProperty: 'border-color, box-shadow, background-color',
          ...(animating ? { color: 'transparent', WebkitTextFillColor: 'transparent' } : {}),
        }}
      />
      {animating && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 right-11 flex items-center overflow-hidden px-3.5 text-sm text-[#101d70]"
        >
          <span className="whitespace-pre">
            {Array.from(frame).map((character, index) => (
              // A chave muda quando a letra muda: só a casa trocada anima.
              <span key={`${index}-${character}`} className="password-flip">
                {character}
              </span>
            ))}
          </span>
        </div>
      )}
      <button
        type="button"
        aria-label={shown ? hideLabel : showLabel}
        aria-pressed={shown}
        aria-controls={props.id}
        onClick={toggle}
        className="absolute inset-y-0 right-1 grid w-10 place-items-center rounded-lg text-[#8894b4] transition-colors duration-150 hover:text-[#2f6be6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2f6be6]/40"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="h-[18px] w-[18px]">
          <motion.path
            d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"
            initial={false}
            animate={{ scaleY: shown ? 1 : 0.78 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.2, ease: 'easeOut' }}
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
          />
          <motion.circle
            cx="12"
            cy="12"
            r="2.5"
            initial={false}
            animate={{ opacity: shown ? 1 : 0.55, scale: shown ? 1 : 0.45 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.2, ease: 'easeOut' }}
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
          />
          <motion.path
            d="M4 4l16 16"
            initial={false}
            animate={{ opacity: shown ? 0 : 1, pathLength: shown ? 0 : 1 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.2, ease: 'easeOut' }}
          />
        </svg>
      </button>
    </div>
  );
}
