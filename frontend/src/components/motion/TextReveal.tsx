import { motion, useReducedMotion } from 'motion/react';
import { motionTokens, viewportPadrao } from '../../lib/motion';

interface TextRevealProps {
  text: string;
  className?: string;
  /** Segundos entre uma palavra e a seguinte. */
  stagger?: number;
  delay?: number;
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span';
}

/**
 * Texto que entra palavra por palavra, saindo do desfoque.
 * Em .astro, o equivalente é data-split="words".
 */
export default function TextReveal({ text, className, stagger = 0.04, delay = 0, as = 'p' }: TextRevealProps) {
  const reduced = !!useReducedMotion();
  const Tag = motion[as];
  const words = text.split(/(\s+)/);

  // Com movimento reduzido o texto não é dividido: aparece inteiro, no lugar.
  if (reduced) return <Tag className={className}>{text}</Tag>;

  return (
    <Tag
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={viewportPadrao}
      variants={{ hidden: {}, visible: { transition: { staggerChildren: stagger, delayChildren: delay } } }}
    >
      {words.map((word, index) =>
        word.trim() ? (
          <motion.span
            key={index}
            className="inline-block"
            variants={{
              hidden: { opacity: 0, y: 10, filter: 'blur(8px)' },
              visible: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.6, ease: motionTokens.easing.suave } },
            }}
          >
            {word}
          </motion.span>
        ) : (
          // Os espaços continuam sendo texto: a leitura por voz ouve a frase inteira.
          word
        ),
      )}
    </Tag>
  );
}
