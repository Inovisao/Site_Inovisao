import type { CSSProperties, ReactNode } from 'react';

interface MarqueeProps {
  children: ReactNode;
  className?: string;
  /** Segundos de uma volta completa. */
  duration?: number;
  /** Espaço entre os itens (qualquer medida CSS). */
  gap?: string;
  reverse?: boolean;
}

/**
 * Faixa de itens que desliza sem fim e para ao passar o mouse.
 * O conteúdo é repetido uma vez, escondido da leitura por voz, para a emenda
 * não aparecer. Com "reduzir movimento" vira uma fileira que rola na mão.
 */
export default function Marquee({ children, className, duration = 40, gap = '2rem', reverse = false }: MarqueeProps) {
  const style = { '--marquee-duration': `${duration}s`, '--marquee-gap': gap } as CSSProperties;
  return (
    <div className={`ui-marquee ${className ?? ''}`} style={style} data-direction={reverse ? 'reverse' : undefined}>
      <div className="ui-marquee__track">{children}</div>
      <div className="ui-marquee__track" aria-hidden="true">
        {children}
      </div>
    </div>
  );
}
