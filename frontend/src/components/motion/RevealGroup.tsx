import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
import { duracaoEntrada, motionTokens, viewportPadrao } from '../../lib/motion';
import { revealOffset, revealVisible, type RevealDirection } from './Reveal';

interface RevealGroupProps {
  children: ReactNode;
  className?: string;
  /** Segundos entre um item e o seguinte. */
  stagger?: number;
  /** Segundos antes do primeiro item. */
  delay?: number;
  as?: 'div' | 'ul' | 'ol' | 'section';
}

/**
 * Lista cujos itens entram em sequência quando o grupo aparece na tela.
 * Cada filho deve ser um <RevealItem>.
 */
export function RevealGroup({ children, className, stagger = motionTokens.stagger, delay = 0, as = 'div' }: RevealGroupProps) {
  const reduced = !!useReducedMotion();
  const Tag = motion[as];
  return (
    <Tag
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={viewportPadrao}
      variants={{ hidden: {}, visible: { transition: { staggerChildren: reduced ? 0 : stagger, delayChildren: reduced ? 0 : delay } } }}
    >
      {children}
    </Tag>
  );
}

interface RevealItemProps {
  children: ReactNode;
  className?: string;
  direction?: RevealDirection;
  as?: 'div' | 'li' | 'article' | 'span';
}

export function RevealItem({ children, className, direction = 'up', as = 'div' }: RevealItemProps) {
  const reduced = !!useReducedMotion();
  const Tag = motion[as];
  return (
    <Tag
      className={className}
      variants={{
        hidden: revealOffset(direction, reduced),
        visible: {
          ...revealVisible,
          transition: { duration: duracaoEntrada(reduced, motionTokens.duration.lenta), ease: motionTokens.easing.suave },
        },
      }}
    >
      {children}
    </Tag>
  );
}
