import type { CSSProperties, ReactNode } from 'react';

interface ShinyTextProps {
  children: ReactNode;
  className?: string;
  /** Cor do texto. */
  base?: string;
  /** Cor do brilho que atravessa. */
  glow?: string;
  /** Segundos de uma passagem. */
  duration?: number;
}

/** Texto com um brilho que atravessa devagar. Para uma palavra ou selo, não para parágrafos. */
export default function ShinyText({ children, className, base, glow, duration }: ShinyTextProps) {
  const style = {
    ...(base ? { '--shiny-base': base } : {}),
    ...(glow ? { '--shiny-glow': glow } : {}),
    ...(duration ? { '--shiny-duration': `${duration}s` } : {}),
  } as CSSProperties;
  return (
    <span className={`ui-shiny ${className ?? ''}`} style={style}>
      {children}
    </span>
  );
}
