import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { NAV_ITEMS, isActiveRoute } from '../../config/navigation';

interface NavigationProps {
  currentPath: string;
  // indica se a página atual possui a seção hero (por enquanto, só a Home).
  hasHero?: boolean;
}

// usada apenas como estimativa inicial (SSR); o valor real vem de headerRef após montar.
const FALLBACK_HEADER_HEIGHT = 80;

/**
 * cabeçalho fixo único da aplicação.
 *
 * em páginas com hero, observa uma sentinela posicionada no final do hero
 * (ver HeroSection.astro) com IntersectionObserver: enquanto o hero ainda
 * estiver atrás do header, a navegação fica transparente; assim que o hero
 * sai de trás do header, ela passa a usar fundo branco. Em páginas sem hero,
 * permanece sempre no estado sólido. Também controla o menu mobile, único
 * ponto da navegação com estado de abrir/fechar.
 */
export default function Navigation({ currentPath, hasHero = false }: NavigationProps) {
  const [isOverHero, setIsOverHero] = useState(hasHero);
  const [mobileOpen, setMobileOpen] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const panelId = useId();
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (!hasHero) return;
    const sentinel = document.getElementById('hero-sentinel');
    if (!sentinel) return;

    const headerHeight = headerRef.current?.offsetHeight ?? FALLBACK_HEADER_HEIGHT;
    // rootMargin desloca o topo da área observada para logo abaixo do header:
    // a sentinela só "sai" da interseção quando o hero termina de passar por trás dele.
    const observer = new IntersectionObserver(
      ([entry]) => setIsOverHero(entry.isIntersecting),
      { rootMargin: `-${headerHeight}px 0px 0px 0px`, threshold: 0 },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasHero]);

  // Fecha o menu mobile ao trocar de rota (evita painel "preso" aberto após navegar).
  useEffect(() => {
    setMobileOpen(false);
  }, [currentPath]);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen]);

  const transparent = hasHero && isOverHero;

  // Classes do link desktop: cor conforme estado da barra + página ativa, e o
  // sublinhado animado (pseudo-elemento ::after, via transform: scaleX() — não
  // anima width nem desloca o texto). Ativo para o item da rota atual;
  // hover/focus-visible acionam o mesmo sublinhado nos demais.
  const getDesktopLinkClasses = (isActive: boolean) => {
    const color = transparent
      ? isActive
        ? 'text-white focus-visible:ring-white/70'
        : 'text-white/85 hover:text-white focus-visible:ring-white/70'
      : isActive
        ? 'text-inovisao-navy focus-visible:ring-inovisao-navy/50'
        : 'text-slate-700 hover:text-inovisao-navy focus-visible:ring-inovisao-navy/50';

    const underline = isActive
      ? 'after:scale-x-100'
      : 'after:scale-x-0 hover:after:scale-x-100 focus-visible:after:scale-x-100';

    return `relative inline-block rounded-sm pb-1 text-sm font-medium tracking-wide uppercase transition-colors duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:origin-left after:rounded-full after:bg-current after:transition-transform after:duration-300 after:ease-out after:content-[''] motion-reduce:after:transition-none ${color} ${underline}`;
  };

  // Classes do link mobile: o sublinhado fica em um <span> interno (inline-block),
  // para acompanhar apenas a largura do texto, não a largura total do painel.
  // O hover/focus do <a> (via classe "group") aciona o sublinhado do <span> filho.
  const getMobileLinkUnderlineClasses = (isActive: boolean) => {
    const color = isActive ? 'text-inovisao-navy' : 'text-slate-700 group-hover:text-inovisao-navy';
    const underline = isActive
      ? 'after:scale-x-100'
      : 'after:scale-x-0 group-hover:after:scale-x-100 group-focus-visible:after:scale-x-100';

    return `relative inline-block pb-1 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:origin-left after:rounded-full after:bg-current after:transition-transform after:duration-300 after:ease-out after:content-[''] motion-reduce:after:transition-none ${color} ${underline}`;
  };

  return (
    <header
      ref={headerRef}
      className={`fixed inset-x-0 top-0 z-30 flex h-20 items-center px-6 transition-colors duration-300 ease-out md:px-10 ${
        transparent ? 'bg-transparent' : 'border-b border-slate-900/10 bg-white/95 shadow-sm backdrop-blur-sm'
      }`}
    >
      <a
        href="/"
        className={`rounded-sm text-lg font-semibold tracking-[0.2em] uppercase transition-colors duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 ${
          transparent ? 'text-white focus-visible:ring-white/70' : 'text-inovisao-navy focus-visible:ring-inovisao-navy/50'
        }`}
      >
        INOVISÃO
      </a>

      <nav aria-label="Navegação principal" className="ml-auto flex items-center">
        <ul className="hidden items-center gap-8 md:flex">
          {NAV_ITEMS.map((item) => {
            const isActive = isActiveRoute(item.href, currentPath);
            return (
              <li key={item.href}>
                <a href={item.href} aria-current={isActive ? 'page' : undefined} className={getDesktopLinkClasses(isActive)}>
                  {item.label}
                </a>
              </li>
            );
          })}
        </ul>

        {/* Menu mobile: único elemento da navegação com estado (aberto/fechado). */}
        <div className="md:hidden">
          <button
            type="button"
            aria-expanded={mobileOpen}
            aria-controls={panelId}
            aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
            onClick={() => setMobileOpen((value) => !value)}
            className={`relative z-40 flex h-10 w-10 items-center justify-center rounded transition-colors duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 ${
              transparent ? 'text-white focus-visible:ring-white/70' : 'text-inovisao-navy focus-visible:ring-inovisao-navy/50'
            }`}
          >
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              {mobileOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 6l12 12M18 6L6 18" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M4 12h16M4 17h16" />
              )}
            </svg>
          </button>

          <AnimatePresence>
            {mobileOpen && (
              <motion.div
                id={panelId}
                role="dialog"
                aria-modal="true"
                aria-label="Navegação principal"
                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                transition={{ duration: shouldReduceMotion ? 0.15 : 0.25, ease: 'easeOut' }}
                // fundo sempre sólido quando aberto, independente do estado do header,
                // para garantir contraste sobre o hero.
                className="fixed inset-x-0 top-20 z-30 border-b border-slate-900/10 bg-white shadow-lg"
              >
                <ul className="flex flex-col divide-y divide-slate-900/10 px-6 py-2">
                  {NAV_ITEMS.map((item) => {
                    const isActive = isActiveRoute(item.href, currentPath);
                    return (
                      <li key={item.href}>
                        <a
                          href={item.href}
                          aria-current={isActive ? 'page' : undefined}
                          className="group block rounded-sm py-4 text-base font-medium tracking-wide uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inovisao-navy/50"
                        >
                          <span className={getMobileLinkUnderlineClasses(isActive)}>{item.label}</span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </nav>
    </header>
  );
}
