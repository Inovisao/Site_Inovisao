import { animate, useInView, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

interface AnimatedCountProps {
  value: number;
}

/**
 * Contador que sobe de 0 até o valor final quando entra na tela. Com
 * "prefers-reduced-motion" o número aparece direto, sem contagem.
 * Usado pelos números da Home e pelas métricas do painel.
 */
export default function AnimatedCount({ value }: AnimatedCountProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const isInView = useInView(ref, { once: true, margin: '-60px' });
  const shouldReduceMotion = useReducedMotion();
  const [displayed, setDisplayed] = useState(0);

  useEffect(() => {
    if (shouldReduceMotion) {
      setDisplayed(value);
      return;
    }
    if (!isInView) return;

    const controls = animate(0, value, {
      duration: 1,
      ease: 'easeOut',
      onUpdate: (current) => setDisplayed(Math.round(current)),
    });
    return () => controls.stop();
  }, [isInView, shouldReduceMotion, value]);

  return <span ref={ref}>{displayed}</span>;
}
