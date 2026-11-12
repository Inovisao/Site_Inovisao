import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
import { deslocamentoEntrada, duracaoEntrada, motionTokens, viewportPadrao } from '../../lib/motion';

export type RevealDirection = 'up' | 'down' | 'left' | 'right' | 'scale' | 'blur' | 'fade';

/** Estado inicial de cada direção. Com movimento reduzido sobra só o fade. */
export const revealOffset = (direction: RevealDirection, reduced: boolean, distance: number = motionTokens.distancia.md) => {
  const d = deslocamentoEntrada(reduced, distance);
  switch (direction) {
    case 'down':
      return { opacity: 0, y: -d };
    case 'left':
      return { opacity: 0, x: -d * 1.5 };
    case 'right':
      return { opacity: 0, x: d * 1.5 };
    case 'scale':
      return { opacity: 0, scale: reduced ? 1 : 0.94 };
    case 'blur':
      return { opacity: 0, y: d * 0.6, filter: reduced ? 'blur(0px)' : 'blur(8px)' };
    case 'fade':
      return { opacity: 0 };
    default:
      return { opacity: 0, y: d };
  }
};

export const revealVisible = { opacity: 1, x: 0, y: 0, scale: 1, filter: 'blur(0px)' };

interface RevealProps {
  children: ReactNode;
  className?: string;
  direction?: RevealDirection;
  /** Segundos de espera antes de entrar. */
  delay?: number;
  /** Pixels percorridos na entrada. */
  distance?: number;
  /** Entra ao montar, em vez de esperar aparecer na tela (conteúdo da primeira dobra). */
  immediate?: boolean;
  as?: 'div' | 'section' | 'article' | 'li' | 'span' | 'header' | 'figure';
}

/**
 * Entrada de um bloco quando ele aparece na tela, uma vez só.
 * Em .astro, o equivalente é o atributo data-reveal (styles/motion.css).
 */
export default function Reveal({ children, className, direction = 'up', delay = 0, distance, immediate = false, as = 'div' }: RevealProps) {
  const reduced = !!useReducedMotion();
  const Tag = motion[as];
  const transition = {
    duration: duracaoEntrada(reduced, motionTokens.duration.lenta),
    ease: motionTokens.easing.suave,
    delay: reduced ? 0 : delay,
  };
  const visible = immediate ? { animate: revealVisible } : { whileInView: revealVisible, viewport: viewportPadrao };

  return (
    <Tag className={className} initial={revealOffset(direction, reduced, distance)} transition={transition} {...visible}>
      {children}
    </Tag>
  );
}
