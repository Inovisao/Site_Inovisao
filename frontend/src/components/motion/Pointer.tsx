import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';

/*
 * Efeitos que seguem o ponteiro. Os três são só o atributo certo no elemento:
 * quem move as coisas é scripts/motionKit.ts, com um único ouvinte para o site
 * inteiro. Em telas de toque e com "reduzir movimento" eles não fazem nada.
 */

interface PointerProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

/** O conteúdo é puxado na direção do ponteiro. strength: 0.1 (quase nada) a 0.5 (bastante). */
export function Magnetic({ children, strength = 0.25, className, ...rest }: PointerProps & { strength?: number }) {
  return (
    <div {...rest} className={`inline-block ${className ?? ''}`} data-magnetic={strength}>
      {children}
    </div>
  );
}

/** Cartão com uma luz que acompanha o ponteiro. color aceita qualquer cor CSS. */
export function SpotlightCard({ children, color, size, style, ...rest }: PointerProps & { color?: string; size?: string }) {
  const vars = { ...(color ? { '--spot-color': color } : {}), ...(size ? { '--spot-size': size } : {}) } as CSSProperties;
  return (
    <div {...rest} style={{ ...vars, ...style }} data-spotlight="">
      {children}
    </div>
  );
}

/** Cartão que inclina em 3D conforme o ponteiro. max: graus de inclinação. */
export function TiltCard({ children, max = 6, ...rest }: PointerProps & { max?: number }) {
  return (
    <div {...rest} data-tilt={max}>
      {children}
    </div>
  );
}
