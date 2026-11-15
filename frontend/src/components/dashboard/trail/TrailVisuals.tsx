import type { ReactElement, ReactNode } from 'react';
import type { CompetencyIcon, CourseIllustration, FeatureIcon, ModuleStatus } from './trailCatalog';

/*
 * Peças visuais da Trilha de Conhecimento: ícones de traço, ilustrações das
 * capas de curso e o estilo de cada situação de módulo. Ficam aqui para a
 * página (DashboardTrail.tsx) tratar só de layout e dados.
 */

type IconProps = { className?: string; strokeWidth?: number };

function Svg({ children, className = 'h-6 w-6', strokeWidth = 1.8 }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export const Icon = {
  branch: (p: IconProps) => (
    <Svg {...p}>
      <circle cx="6.5" cy="5.5" r="2.2" />
      <circle cx="6.5" cy="18.5" r="2.2" />
      <circle cx="17.5" cy="7.5" r="2.2" />
      <path d="M6.5 7.7v8.6M17.5 9.7c0 4.3-5.2 3.6-9.4 7" />
    </Svg>
  ),
  code: (p: IconProps) => (
    <Svg {...p}>
      <path d="m8 7.5-5 4.5 5 4.5M16 7.5l5 4.5-5 4.5M13.6 4.8l-3.2 14.4" />
    </Svg>
  ),
  image: (p: IconProps) => (
    <Svg {...p}>
      <rect x="3" y="4" width="18" height="16" rx="2.2" />
      <circle cx="9" cy="9.3" r="1.7" />
      <path d="m3.5 17.5 5.2-5.2 4 4 2.6-2.6 5.2 5.2" />
    </Svg>
  ),
  brain: (p: IconProps) => (
    <Svg {...p}>
      <path d="M12 4.5v15" />
      <path d="M12 6.2A3 3 0 0 0 6.6 5a3 3 0 0 0-2.4 4 3.2 3.2 0 0 0-.4 5.3A3.1 3.1 0 0 0 6.4 19a2.9 2.9 0 0 0 5.6.5" />
      <path d="M12 6.2A3 3 0 0 1 17.4 5a3 3 0 0 1 2.4 4 3.2 3.2 0 0 1 .4 5.3 3.1 3.1 0 0 1-2.6 4.7 2.9 2.9 0 0 1-5.6.5" />
      <path d="M8.4 9.6c.9.2 1.8.9 2.1 1.8M15.6 9.6c-.9.2-1.8.9-2.1 1.8M7.4 14.6c1 0 2 .5 2.6 1.3M16.6 14.6c-1 0-2 .5-2.6 1.3" />
    </Svg>
  ),
  checklist: (p: IconProps) => (
    <Svg {...p}>
      <rect x="5" y="4.5" width="14" height="16.5" rx="2" />
      <path d="M9 3h6v3H9z" />
      <path d="m8.3 11 1.3 1.3 2.2-2.3M8.3 16l1.3 1.3 2.2-2.3M13.8 11.5h2.4M13.8 16.5h2.4" />
    </Svg>
  ),
  trophy: (p: IconProps) => (
    <Svg {...p}>
      <path d="M7.5 4h9v5.5a4.5 4.5 0 0 1-9 0z" />
      <path d="M7.5 6H4.5v1.2A3.3 3.3 0 0 0 7.8 10.5M16.5 6h3v1.2a3.3 3.3 0 0 1-3.3 3.3" />
      <path d="M12 14v3.5M8.5 20.5h7M9.5 20.5c0-1.7 1.1-3 2.5-3s2.5 1.3 2.5 3" />
    </Svg>
  ),
  github: ({ className = 'h-6 w-6' }: IconProps) => (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M12 2.2a9.9 9.9 0 0 0-3.13 19.3c.5.09.68-.21.68-.48v-1.7c-2.77.6-3.35-1.33-3.35-1.33-.45-1.16-1.1-1.46-1.1-1.46-.9-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.89 1.52 2.33 1.08 2.9.83.09-.65.35-1.08.63-1.33-2.21-.25-4.54-1.1-4.54-4.92 0-1.09.39-1.98 1.03-2.67-.1-.26-.45-1.27.1-2.64 0 0 .84-.27 2.73 1.02a9.4 9.4 0 0 1 4.97 0c1.9-1.29 2.73-1.02 2.73-1.02.55 1.37.2 2.38.1 2.64.64.69 1.03 1.58 1.03 2.67 0 3.83-2.33 4.67-4.55 4.92.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A9.9 9.9 0 0 0 12 2.2Z" />
    </svg>
  ),
  python: ({ className = 'h-6 w-6' }: IconProps) => (
    // Duas serpentes nas cores da linguagem, como na referência.
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#3b74c4"
        d="M11.9 2C7.2 2 7.5 4 7.5 4v2.2H12v.7H5.7S2.6 6.5 2.6 11.3s2.7 4.6 2.7 4.6H7v-2.3s-.1-2.7 2.6-2.7h4.5s2.5 0 2.5-2.4V4.6S17 2 11.9 2Zm-2.5 1.5a.8.8 0 1 1 0 1.6.8.8 0 0 1 0-1.6Z"
      />
      <path
        fill="#f6c20f"
        d="M12.1 22c4.7 0 4.4-2 4.4-2v-2.2H12v-.7h6.3s3.1.4 3.1-4.4-2.7-4.6-2.7-4.6H17v2.3s.1 2.7-2.6 2.7H9.9s-2.5 0-2.5 2.4v3.9S7 22 12.1 22Zm2.5-1.5a.8.8 0 1 1 0-1.6.8.8 0 0 1 0 1.6Z"
      />
    </svg>
  ),
  layers: (p: IconProps) => (
    <Svg {...p}>
      <path d="M12 3.5 3 8l9 4.5L21 8z" />
      <path d="m3 12 9 4.5 9-4.5M3 16l9 4.5 9-4.5" />
    </Svg>
  ),
  shield: (p: IconProps) => (
    <Svg {...p}>
      <path d="M12 3.5 5 6.5v5c0 4.2 3 7.5 7 9 4-1.5 7-4.8 7-9v-5z" />
      <path d="m9 12 2 2 4-4" />
    </Svg>
  ),
  clock: (p: IconProps) => (
    <Svg {...p}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </Svg>
  ),
  bars: (p: IconProps) => (
    <Svg {...p}>
      <path d="M6 19v-4M12 19V9M18 19V5" />
    </Svg>
  ),
  levelBars: (p: IconProps) => (
    <Svg {...p}>
      <path d="M5 19v-3M10 19v-6M15 19V9M20 19V5" />
    </Svg>
  ),
  chevronRight: (p: IconProps) => (
    <Svg {...p}>
      <path d="m9.5 6 6 6-6 6" />
    </Svg>
  ),
  doubleChevron: (p: IconProps) => (
    <Svg {...p}>
      <path d="m6 6.5 5.5 5.5L6 17.5M12.5 6.5 18 12l-5.5 5.5" />
    </Svg>
  ),
  arrowRight: (p: IconProps) => (
    <Svg {...p}>
      <path d="M4.5 12h15M13.5 6l6 6-6 6" />
    </Svg>
  ),
  plus: (p: IconProps) => (
    <Svg {...p}>
      <path d="M12 5v14M5 12h14" />
    </Svg>
  ),
  book: (p: IconProps) => (
    <Svg {...p}>
      <path d="M3 5.5h6a3 3 0 0 1 3 3V20a2.5 2.5 0 0 0-2.5-2.5H3z" />
      <path d="M21 5.5h-6a3 3 0 0 0-3 3V20a2.5 2.5 0 0 1 2.5-2.5H21z" />
      <path d="M5.5 9h3.5M5.5 12h3.5M15 9h3.5M15 12h3.5" />
    </Svg>
  ),
  chart: (p: IconProps) => (
    <Svg {...p}>
      <rect x="3.5" y="12" width="4" height="8" rx="1" />
      <rect x="10" y="8" width="4" height="12" rx="1" />
      <rect x="16.5" y="4" width="4" height="16" rx="1" />
    </Svg>
  ),
  steps: (p: IconProps) => (
    <Svg {...p}>
      <path d="M4 6.5h10M4 12h10M4 17.5h10" />
      <path d="m16.5 6.5 1.5 1.5 3-3M16.5 12l1.5 1.5 3-3" />
    </Svg>
  ),
  externalLink: (p: IconProps) => (
    <Svg {...p}>
      <path d="M7 17 17 7M9 7h8v8" />
    </Svg>
  ),
  check: (p: IconProps) => (
    <Svg {...p}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </Svg>
  ),
  play: ({ className = 'h-3 w-3' }: IconProps) => (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M7 4.5v15l12-7.5z" />
    </svg>
  ),
  ring: (p: IconProps) => (
    <Svg {...p}>
      <circle cx="12" cy="12" r="7.5" />
    </Svg>
  ),
  lock: (p: IconProps) => (
    <Svg {...p}>
      <rect x="5" y="10.5" width="14" height="10" rx="2" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </Svg>
  ),
  hourglass: (p: IconProps) => (
    <Svg {...p}>
      <path d="M6.5 3.5h11M6.5 20.5h11M7.5 3.5c0 4 4.5 5 4.5 8.5s-4.5 4.5-4.5 8.5M16.5 3.5c0 4-4.5 5-4.5 8.5s4.5 4.5 4.5 8.5" />
    </Svg>
  ),
  openBook: (p: IconProps) => (
    <Svg {...p}>
      <path d="M12 7.2C10.3 5.6 7.6 5 3.5 5.2v12.6c4.1-.2 6.8.4 8.5 2 1.7-1.6 4.4-2.2 8.5-2V5.2c-4.1-.2-6.8.4-8.5 2z" />
      <path d="M12 7.2v12.6" />
    </Svg>
  ),
  document: (p: IconProps) => (
    <Svg {...p}>
      <path d="M6 3.5h8.5L18.5 7.5v13H6z" />
      <path d="M14.5 3.5v4h4M9 11.5h6M9 14.5h6M9 17.5h4" />
    </Svg>
  ),
  search: (p: IconProps) => (
    <Svg {...p}>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 5 5" />
    </Svg>
  ),
  chevronDown: (p: IconProps) => (
    <Svg {...p}>
      <path d="m6 9.5 6 6 6-6" />
    </Svg>
  ),
  chevronLeft: (p: IconProps) => (
    <Svg {...p}>
      <path d="m14.5 6-6 6 6 6" />
    </Svg>
  ),
  stack: (p: IconProps) => (
    <Svg {...p}>
      <path d="M12 4 3.5 8.5 12 13l8.5-4.5z" />
      <path d="m3.5 12.5 8.5 4.5 8.5-4.5M3.5 16.5 12 21l8.5-4.5" />
    </Svg>
  ),
  refresh: (p: IconProps) => (
    <Svg {...p}>
      <path d="M19.5 12a7.5 7.5 0 0 1-13.2 4.9M4.5 12a7.5 7.5 0 0 1 13.2-4.9" />
      <path d="M18 3.5v3.8h-3.8M6 20.5v-3.8h3.8" />
    </Svg>
  ),
};

export function FeatureGlyph({ icon, className }: { icon: FeatureIcon | CompetencyIcon; className?: string }) {
  const Glyph = Icon[icon];
  return <Glyph className={className} />;
}

/*
 * Visual de cada situação de módulo. "Em andamento" segue exatamente a
 * referência (borda amarelo-alaranjada, selo amarelo-claro, barra amarela);
 * as demais já ficam prontas para quando o progresso real existir.
 * badgeInline: o selo fica ao lado do número (destaque) em vez de no canto.
 */
export const STATUS_STYLES: Record<
  ModuleStatus,
  { card: string; badge: string; bar: string; badgeInline: boolean; icon: (p: IconProps) => ReactElement }
> = {
  'not-started': {
    card: 'border-[#e2e6f0] bg-white',
    badge: 'bg-[#f1f3f8] text-[#2c3557]',
    bar: 'bg-[#c9cfdf]',
    badgeInline: false,
    icon: (p) => <Icon.ring {...p} strokeWidth={2.2} />,
  },
  'in-progress': {
    card: 'border-[#f1cf78] bg-[linear-gradient(135deg,#fff9ec_0%,#fffdf8_55%,#ffffff_100%)] shadow-[0_10px_30px_-18px_rgba(214,153,0,0.45)]',
    badge: 'bg-[#fdefcc] text-[#5c3d00]',
    bar: 'bg-[#f4b30c]',
    badgeInline: true,
    icon: (p) => <Icon.play {...p} />,
  },
  completed: {
    card: 'border-[#b9e2c8] bg-[linear-gradient(135deg,#f2fbf5_0%,#ffffff_60%)]',
    badge: 'bg-[#dff4e7] text-[#185f35]',
    bar: 'bg-[#2f9e5c]',
    badgeInline: true,
    icon: (p) => <Icon.check {...p} strokeWidth={2.6} />,
  },
  locked: {
    card: 'border-[#e2e6f0] bg-[#fafbfd]',
    badge: 'bg-[#eceef4] text-[#5d6683]',
    bar: 'bg-[#c9cfdf]',
    badgeInline: false,
    icon: (p) => <Icon.lock {...p} strokeWidth={2.2} />,
  },
  'awaiting-review': {
    card: 'border-[#c9d6f6] bg-[linear-gradient(135deg,#f4f7ff_0%,#ffffff_60%)]',
    badge: 'bg-[#e4ebfd] text-[#1f3f9a]',
    bar: 'bg-[#2f6be6]',
    badgeInline: true,
    icon: (p) => <Icon.hourglass {...p} strokeWidth={2.2} />,
  },
};

/*
 * Capas ilustradas dos cursos: desenhos chapados em lilás, azul e amarelo,
 * no mesmo espírito das referências. São SVG para não depender de imagens.
 */
const NAVY = '#27318f';
const BLUE = '#5964d8';
const LILAC = '#c9cdf6';
const PALE = '#e3e6fb';
const YELLOW = '#f6c437';

export function CourseArt({ kind }: { kind: CourseIllustration }) {
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full" aria-hidden="true">
      <rect width="160" height="120" fill="#eef0fc" />
      <ellipse cx="80" cy="104" rx="62" ry="10" fill={PALE} />
      {kind === 'git-laptop' && (
        <g>
          <rect x="30" y="28" width="86" height="58" rx="5" fill={NAVY} />
          <rect x="35" y="33" width="76" height="48" rx="2" fill={BLUE} />
          <path d="M22 86h102l-6 9H28z" fill={LILAC} />
          <g fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round">
            <circle cx="52" cy="46" r="4.5" />
            <circle cx="52" cy="70" r="4.5" />
            <circle cx="72" cy="52" r="4.5" />
            <path d="M52 50.5v15M72 56.5c0 7-8 7-15.5 11" />
          </g>
          <rect x="92" y="20" width="38" height="32" rx="5" fill={YELLOW} />
          <path d="m104 30-5 6 5 6M118 30l5 6-5 6M113 28l-4 16" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      {kind === 'python' && (
        <g>
          <rect x="62" y="34" width="72" height="56" rx="6" fill="#fff" stroke={LILAC} strokeWidth="2" />
          <rect x="62" y="34" width="72" height="11" rx="5" fill={PALE} />
          <path d="m88 58-7 8 7 8M108 58l7 8-7 8M101 55l-6 22" fill="none" stroke={BLUE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="126" cy="26" r="5" fill="none" stroke={LILAC} strokeWidth="2" />
          <g transform="translate(18 26) scale(2.6)">
            <path fill="#3b74c4" d="M11.9 2C7.2 2 7.5 4 7.5 4v2.2H12v.7H5.7S2.6 6.5 2.6 11.3s2.7 4.6 2.7 4.6H7v-2.3s-.1-2.7 2.6-2.7h4.5s2.5 0 2.5-2.4V4.6S17 2 11.9 2Z" />
            <path fill="#f6c20f" d="M12.1 22c4.7 0 4.4-2 4.4-2v-2.2H12v-.7h6.3s3.1.4 3.1-4.4-2.7-4.6-2.7-4.6H17v2.3s.1 2.7-2.6 2.7H9.9s-2.5 0-2.5 2.4v3.9S7 22 12.1 22Z" />
            <circle cx="9.4" cy="4.3" r=".8" fill="#fff" />
            <circle cx="14.6" cy="19.7" r=".8" fill="#fff" />
          </g>
        </g>
      )}
      {kind === 'image-data' && (
        <g>
          <rect x="22" y="22" width="92" height="70" rx="5" fill="#fff" stroke={NAVY} strokeWidth="4" />
          <rect x="30" y="30" width="76" height="54" rx="2" fill={PALE} />
          <path d="M32 82 56 52l16 18 10-10 22 22z" fill={BLUE} />
          <circle cx="88" cy="44" r="7" fill={LILAC} />
          <g>
            <path d="M104 64v34c0 4 8 7 18 7s18-3 18-7V64" fill={YELLOW} />
            <ellipse cx="122" cy="64" rx="18" ry="7" fill="#fbd96b" />
            <path d="M104 76c0 4 8 7 18 7s18-3 18-7M104 88c0 4 8 7 18 7s18-3 18-7" fill="none" stroke="#e5a90f" strokeWidth="2" />
          </g>
        </g>
      )}
      {kind === 'ai-chip' && (
        <g>
          <g stroke={YELLOW} strokeWidth="2.4" fill="none">
            <path d="M80 30V12M80 90v16M50 60H28M110 60h22M60 40 44 24M100 40l16-16M60 80 44 96M100 80l16 16" />
          </g>
          <g fill="#fff" stroke={YELLOW} strokeWidth="2.4">
            {[
              [80, 12],
              [80, 106],
              [28, 60],
              [132, 60],
              [44, 24],
              [116, 24],
              [44, 96],
              [116, 96],
            ].map(([cx, cy]) => (
              <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="4" />
            ))}
          </g>
          <rect x="52" y="32" width="56" height="56" rx="8" fill={LILAC} />
          <rect x="58" y="38" width="44" height="44" rx="6" fill={NAVY} />
          <text x="80" y="68" textAnchor="middle" fontSize="22" fontWeight="700" fill="#fff" fontFamily="inherit">
            IA
          </text>
        </g>
      )}
      {kind === 'git-flow' && (
        <g>
          <g fill="none" stroke={YELLOW} strokeWidth="4" strokeLinecap="round">
            <circle cx="30" cy="26" r="7" />
            <circle cx="30" cy="94" r="7" />
            <circle cx="62" cy="38" r="7" />
            <path d="M30 33v54M62 45c0 18-26 16-31 40" />
          </g>
          <rect x="66" y="50" width="70" height="48" rx="5" fill="#fff" stroke={NAVY} strokeWidth="3.5" />
          <path d="M66 60h70" stroke={NAVY} strokeWidth="3" />
          <circle cx="73" cy="55" r="1.6" fill={NAVY} />
          <circle cx="79" cy="55" r="1.6" fill={NAVY} />
          <path d="m92 70-7 8 7 8M110 70l7 8-7 8M104 67l-7 22" fill="none" stroke={NAVY} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      {kind === 'layers' && (
        <g>
          <path d="M80 66 128 84 80 102 32 84z" fill={BLUE} />
          <path d="M80 50 128 68 80 86 32 68z" fill={NAVY} />
          <path d="M80 30 128 48 80 66 32 48z" fill={YELLOW} />
          <path d="M80 30 128 48 80 66z" fill="#f2b519" opacity="0.7" />
        </g>
      )}
    </svg>
  );
}
