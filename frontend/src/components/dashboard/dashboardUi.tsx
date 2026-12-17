import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
import { useImagem } from '../../lib/useImagem';

/**
 * Peças visuais compartilhadas pelo painel. O conteúdo se apoia direto no
 * fundo (lavagem azul + malha de pontos, como nas páginas públicas); caixas
 * são a exceção, para o que precisa de destaque. Filetes separam blocos,
 * e o movimento é curto e com propósito: entrada por rolagem, progresso que
 * se desenha, indicadores que deslizam.
 */

// Superfície leve, para o pouco que precisa se destacar do fundo (formulários abertos, dossiê).
export const SURFACE = 'rounded-2xl border border-[#202863]/10 bg-white/85 shadow-[0_6px_18px_rgba(32,40,99,0.05)] backdrop-blur-[2px]';

// Card do painel: branco sólido, borda, sombra em duas camadas e um filete de
// acento no topo que só aparece no hover — o card "acende" sem pular.
export const CARD =
  'relative overflow-hidden rounded-2xl border border-[#202863]/10 bg-white shadow-[0_1px_2px_rgba(32,40,99,0.04),0_10px_30px_-12px_rgba(32,40,99,0.12)] transition-shadow duration-300 hover:shadow-[0_1px_2px_rgba(32,40,99,0.04),0_18px_40px_-14px_rgba(32,40,99,0.18)] before:absolute before:inset-x-0 before:top-0 before:h-[3px] before:bg-gradient-to-r before:from-[#2f6be6] before:to-[#202863] before:opacity-0 before:transition-opacity before:duration-300 hover:before:opacity-100';

// Mantido para compatibilidade com os blocos que ainda usam caixa.
export const CARD_CLASSES = SURFACE;

// Filete horizontal entre itens de uma lista.
export const HAIRLINE = 'border-b border-[#202863]/8 last:border-b-0';

export const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202863] focus-visible:ring-offset-2';

export const INPUT_CLASSES =
  'w-full rounded-xl border border-[#202863]/15 bg-white px-3.5 py-2.5 text-sm text-[#101d70] shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] transition duration-200 placeholder:text-[#8894b4] hover:border-[#202863]/30 focus:border-[#2f6be6] focus:outline-none focus:ring-2 focus:ring-[#2f6be6]/25';

export const BUTTON_PRIMARY =
  `inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-[#202863] px-5 py-2 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(32,40,99,0.20)] transition duration-300 ease-out hover:-translate-y-px hover:bg-[#2f6be6] hover:shadow-[0_12px_26px_rgba(47,107,230,0.30)] active:translate-y-0 disabled:opacity-60 disabled:shadow-none motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${FOCUS_RING}`;

export const BUTTON_SECONDARY =
  `inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-[#202863]/12 bg-white/70 px-5 py-2 text-sm font-semibold text-[#202863] transition duration-300 ease-out hover:border-[#202863]/25 hover:bg-white disabled:opacity-60 motion-reduce:transition-none ${FOCUS_RING}`;

export const BUTTON_DANGER =
  `inline-flex min-h-9 items-center justify-center rounded-full px-3.5 py-1.5 text-xs font-bold text-[#a63b32] transition duration-200 hover:bg-[#fdeeed] disabled:opacity-60 ${FOCUS_RING}`;

// Linha de lista: sem caixa, com tinta no hover e um deslize de 2px para a direita.
export const ROW =
  `group/row -mx-3 flex flex-wrap items-center gap-3 rounded-xl px-3 py-3.5 transition-[background-color,transform] duration-300 ease-out hover:bg-white/70 motion-safe:hover:translate-x-0.5 ${HAIRLINE}`;

// Card com respiro interno (compatibilidade com quem usa a constante direto).
export const PANEL = `${CARD} p-6`;

/**
 * Card de painel: cabeçalho próprio (ícone, título, contagem, ação) separado
 * do corpo por um filete, corpo com respiro e rodapé opcional. Entra por
 * rolagem com pequeno atraso em relação aos vizinhos.
 */
export function Panel({
  children,
  className = '',
  bodyClassName = '',
  delay = 0,
  as = 'section',
  footer,
  ...header
}: {
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  delay?: number;
  as?: 'div' | 'section';
  footer?: ReactNode;
} & Partial<SectionHeaderProps>) {
  const hasHeader = Boolean(header.title && header.id);

  return (
    <Reveal as={as} delay={delay} className={`${CARD} flex flex-col ${className}`}>
      {hasHeader && (
        <div className="border-b border-[#202863]/8 px-6 py-4">
          <SectionHeader compact {...(header as SectionHeaderProps)} />
        </div>
      )}
      <div className={`flex-1 px-6 py-5 ${bodyClassName}`}>{children}</div>
      {footer && <div className="border-t border-[#202863]/8 px-6 py-3 text-xs text-[#5a6a92]">{footer}</div>}
    </Reveal>
  );
}

interface SectionHeaderProps {
  id: string;
  eyebrow?: string;
  title: string;
  description?: string;
  badge?: ReactNode;
  action?: ReactNode;
  // Ícone em chip, à esquerda do título (svg de traço, viewBox 24).
  icon?: ReactNode;
  // Versão para cabeçalho de card: menor, sem o filete lateral.
  compact?: boolean;
}

/** Cabeçalho de seção: filete de acento que se desenha ao entrar na tela, título e ação. */
export function SectionHeader({ id, eyebrow, title, description, badge, action, icon, compact = false }: SectionHeaderProps) {
  const shouldReduceMotion = useReducedMotion();

  if (compact) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {icon && (
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#eaf0fb] text-[#2f6be6]" aria-hidden="true">
              <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8">
                {icon}
              </svg>
            </span>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id={id} className="text-[0.95rem] font-bold leading-tight text-[#101d70]">
                {title}
              </h2>
              {badge}
            </div>
            {description && <p className="mt-0.5 text-xs leading-snug text-[#5a6a92]">{description}</p>}
          </div>
        </div>
        {action}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="relative min-w-0 pl-4">
        <motion.span
          aria-hidden="true"
          className="absolute left-0 top-0 h-full w-[3px] origin-top rounded-full bg-gradient-to-b from-[#2f6be6] to-[#202863]"
          initial={shouldReduceMotion ? false : { scaleY: 0 }}
          whileInView={{ scaleY: 1 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        />
        {eyebrow && <p className="text-[0.68rem] font-bold uppercase tracking-[0.18em] text-[#8894b4]">{eyebrow}</p>}
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 id={id} className="text-lg font-bold leading-tight text-[#101d70] sm:text-xl">
            {title}
          </h2>
          {badge}
        </div>
        {description && <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#40527a]">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/** Pílula de contagem usada ao lado dos títulos. */
export function CountPill({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-full bg-[#eaf0fb] px-2.5 py-0.5 text-xs font-bold tabular-nums text-[#202863]">{children}</span>
  );
}

interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  as?: 'div' | 'section' | 'li' | 'article';
  // Âncora, para quem precisa ser alvo de rolagem (ver a trilha).
  id?: string;
}

/** Entrada por rolagem: sobe 14px e aparece, uma vez. Respeita prefers-reduced-motion. */
export function Reveal({ children, className, delay = 0, as = 'div', id }: RevealProps) {
  const shouldReduceMotion = useReducedMotion();
  const Component = motion[as];

  return (
    <Component
      id={id}
      className={className}
      initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: shouldReduceMotion ? 0.15 : 0.55, ease: [0.22, 1, 0.36, 1], delay: shouldReduceMotion ? 0 : delay }}
    >
      {children}
    </Component>
  );
}

/** Ponto que "respira" devagar: sinaliza pendência sem chamar atenção demais. */
export function BreathingDot({ className = 'bg-[#e0a100]' }: { className?: string }) {
  return (
    <span className="relative inline-flex h-2 w-2" aria-hidden="true">
      <span className={`absolute inline-flex h-full w-full animate-[breathe_2.6s_ease-in-out_infinite] rounded-full opacity-60 motion-reduce:animate-none ${className}`} />
      <span className={`relative inline-flex h-2 w-2 rounded-full ${className}`} />
    </span>
  );
}

const getInitials = (name: string) =>
  name
    .replace(/^(Prof\.|Dr\.|Dra\.)\s+/i, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

interface AvatarProps {
  name: string;
  image?: string;
  // Diâmetro em px.
  size?: number;
  className?: string;
}

/** Foto da pessoa; sem foto, as iniciais sobre o azul-claro do laboratório. */
export function Avatar({ name, image, size = 40, className = '' }: AvatarProps) {
  const foto = useImagem(image);
  const style = { width: size, height: size, fontSize: Math.max(11, Math.round(size * 0.36)) };

  if (foto.src) {
    return (
      <img
        {...foto}
        alt=""
        aria-hidden="true"
        width={size}
        height={size}
        style={style}
        className={`shrink-0 rounded-full object-cover ${className}`}
        loading="lazy"
        decoding="async"
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      style={style}
      className={`grid shrink-0 place-items-center rounded-full bg-[#dfe9ff] font-bold text-[#2f6be6] ${className}`}
    >
      {getInitials(name)}
    </span>
  );
}

interface ProgressRingProps {
  // 0 a 100.
  percent: number;
  size?: number;
  stroke?: number;
  children?: ReactNode;
  label?: string;
}

/** Anel de progresso que se desenha ao aparecer; o conteúdo (avatar) fica no centro. */
export function ProgressRing({ percent, size = 72, stroke = 4, children, label }: ProgressRingProps) {
  const shouldReduceMotion = useReducedMotion();
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, percent));

  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg
        className="absolute inset-0 -rotate-90"
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role={label ? 'img' : undefined}
        aria-label={label}
        aria-hidden={label ? undefined : true}
      >
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(32,40,99,0.10)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#dashboard-ring-gradient)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={shouldReduceMotion ? false : { strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference * (1 - clamped / 100) }}
          transition={{ duration: shouldReduceMotion ? 0 : 1.1, ease: [0.22, 1, 0.36, 1], delay: 0.3 }}
        />
        <defs>
          <linearGradient id="dashboard-ring-gradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2f6be6" />
            <stop offset="100%" stopColor="#202863" />
          </linearGradient>
        </defs>
      </svg>
      <span className="relative">{children}</span>
    </span>
  );
}
