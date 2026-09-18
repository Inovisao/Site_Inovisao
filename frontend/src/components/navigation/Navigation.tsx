import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import { getNavItems, isActiveRoute } from '../../config/navigation';
import { getMoreMenuItems } from '../../config/moreMenu';
import type { Locale } from '../../i18n/config';
import { getEquivalentPath } from '../../i18n/routes';
import { getTranslations } from '../../i18n/utils';
import LoginModal from './LoginModal';
import RegisterModal from './RegisterModal';
import { OPEN_LOGIN_EVENT, OPEN_REGISTER_EVENT } from '../../lib/loginEvent';

interface NavigationProps {
  currentPath: string;
  // indica se a página atual possui a seção hero (por enquanto, só a Home).
  hasHero?: boolean;
  locale: Locale;
  // Área de integrantes: a barra acompanha a rolagem (some ao descer, volta ao
  // subir) sobre uma faixa fosca. Nas páginas públicas ela fica fixa e sólida.
  portal?: boolean;
}

// usada apenas como estimativa inicial (SSR); o valor real vem de headerRef após montar.
const FALLBACK_HEADER_HEIGHT = 80;

// caminhos públicos das bandeiras (ver public/imagens/languages). Cada uma
// representa a ação de mudar PARA aquele idioma, nunca as duas aparecem juntas.
const BRAZIL_FLAG_SRC = '/imagens/languages/bandeira_brasil.png';
const USA_FLAG_SRC = '/imagens/languages/bandeira_eua.png';

interface LanguageSwitchLinkProps {
  locale: Locale;
  currentPath: string;
  transparent: boolean;
}

/**
 * botão de troca de idioma,(é um link real (não onclick) apontando para a
 * página equivalente no outro idioma, para funcionar com reload, URL direta,
 * histórico do navegador e SEO) exibe sempre a bandeira do idioma DE DESTINO
 * componente próprio (não interno a navigation) para não ser recriado a cada
 * render, e para que as duas instâncias (desktop e mobile) usem exatamente o
 * mesmo tamanho de imagem e contêiner, para evitar qualquer diferença visual.
 */
function LanguageSwitchLink({ locale, currentPath, transparent }: LanguageSwitchLinkProps) {
  const t = getTranslations(locale);
  const targetLocale: Locale = locale === 'en' ? 'pt-BR' : 'en';
  const [candidateQuery, setCandidateQuery] = useState('');
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setCandidateQuery(params.get('candidate') === '1' ? '?candidate=1' : '');
  }, [currentPath]);
  const targetPath = `${getEquivalentPath(currentPath, targetLocale)}${candidateQuery}`;
  const flagSrc = targetLocale === 'pt-BR' ? BRAZIL_FLAG_SRC : USA_FLAG_SRC;

  return (
    <a
      href={targetPath}
      hrefLang={targetLocale}
      data-language-switch-link
      aria-label={t.navigation.languageSwitchLabel}
      title={t.navigation.languageSwitchLabel}
      className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-sm transition duration-300 ease-out hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 motion-safe:hover:scale-105 motion-reduce:transition-none ${
        transparent ? 'focus-visible:ring-white/70' : 'focus-visible:ring-inovisao-navy/50'
      }`}
    >
      {/* decorativa: o nome acessível já vem do aria-label do link. */}
      <img src={flagSrc} alt="" aria-hidden="true" className="h-6 w-6 flex-shrink-0 object-contain" />
    </a>
  );
}

interface MoreMenuProps {
  locale: Locale;
  transparent: boolean;
  onOpenLogin: () => void;
}

/**
 * menu adicional (ícone de três linhas), independente do menu principal e do
 * menu mobile: dropdown próprio, com estado próprio, ancorado ao botão.
 * fecha ao pressionar esc, ao clicar fora, em um item, ou clicando
 * de novo no botão. Componente próprio (como LanguageSwitchLink) para não
 * ser recriado a cada render de navigation.
 */
function MoreMenu({ locale, transparent, onOpenLogin }: MoreMenuProps) {
  const t = getTranslations(locale);
  const items = getMoreMenuItems(locale);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const panelId = useId();
  const shouldReduceMotion = useReducedMotion();

  // fecha ao clicar fora do botão/painel ou ao pressionar esc.
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousedown', handlePointerDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? t.navigation.moreMenu.closeLabel : t.navigation.moreMenu.openLabel}
        data-login-focus-fallback
        onClick={() => setOpen((value) => !value)}
        className={`relative z-40 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded transition-colors duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 ${
          transparent ? 'text-white focus-visible:ring-white/70' : 'text-inovisao-navy focus-visible:ring-inovisao-navy/50'
        }`}
      >
        {/* fechado: três linhas horizontais fixas, alinhadas à direita, mesma espessura
            (3px), border-radius e opacidade, só o comprimento que varia. Aberto: seta para
            baixo (SVG), sem animação de transformação entre os dois estados AINDA! currentColor
            acompanha a cor do botão (branco/azul) nos dois casos. */}
        {open ? (
          <svg
            // tamanho da seta do menu dropdown: mude os números de width/height abaixo,
            // maior aumenta a seta, menor diminui (mantenha a mesma proporção, ~34:22).
            // a espessura do traço NÃO muda junto: "o strokeWidth abaixo é fixo em px de
            // tela por causa do vector-effect="non-scaling-stroke" no <path>."
            width="30"
            height="19"
            viewBox="0 0 34 22"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3 3l14 14 14-14" vectorEffect="non-scaling-stroke" />
          </svg>
        ) : (
          <span className="flex flex-col items-end justify-center gap-1.5" aria-hidden="true">
            <span className="h-[3px] w-6 rounded-full bg-current" />
            <span className="h-[3px] w-8 rounded-full bg-current" />
            <span className="h-[3px] w-[18px] rounded-full bg-current" />
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id={panelId}
            role="menu"
            aria-label={t.navigation.moreMenu.openLabel}
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: shouldReduceMotion ? 0.15 : 0.2, ease: 'easeOut' }}
            // painel sempre sólido (independente do estado do header), ancorado à direita do
            // botão: fica contido na largura da viewport, sem causar rolagem horizontal.
            className="absolute right-0 top-full z-40 mt-2 w-56 max-w-[calc(100vw-1.5rem)] origin-top-right rounded-lg border border-slate-900/10 bg-white py-2 shadow-lg"
          >
            <ul>
              {items.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    role="menuitem"
                    onClick={() => setOpen(false)}
                    className="block px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors duration-150 ease-out hover:bg-slate-50 hover:text-inovisao-navy focus-visible:bg-slate-50 focus-visible:text-inovisao-navy focus-visible:outline-none"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  role="menuitem"
                  aria-haspopup="dialog"
                  onClick={() => {
                    setOpen(false);
                    onOpenLogin();
                  }}
                  className="block w-full px-4 py-2.5 text-left text-sm font-medium text-slate-700 transition-colors duration-150 ease-out hover:bg-slate-50 hover:text-inovisao-navy focus-visible:bg-slate-50 focus-visible:text-inovisao-navy focus-visible:outline-none"
                >
                  {t.navigation.moreMenu.login}
                </button>
              </li>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * cabeçalho fixo único da aplicação.
 *
 * " em páginas com hero, observa uma sentinela posicionada no final do hero
 * (ver HeroSection.astro) com IntersectionObserver: enquanto o hero ainda
 * estiver atrás do header, a navegação fica transparente; assim que o hero
 * sai de trás do header, ela passa a usar fundo branco. Em páginas sem hero,
 * permanece sempre no estado sólido. Também controla o menu mobile, único
 * ponto da navegação com estado de abrir/fechar."
 */
export default function Navigation({ currentPath, hasHero = false, locale, portal = false }: NavigationProps) {
  const [isOverHero, setIsOverHero] = useState(hasHero);
  const [mobileOpen, setMobileOpen] = useState(false);
  /*
   * Deslocamento da barra, em px, preso à rolagem: rolar para baixo empurra a
   * barra para cima na mesma medida (até a altura dela); rolar para cima a traz
   * de volta na mesma medida. Uma mola suaviza e, quando a rolagem para no
   * meio, encaixa no estado mais próximo (toda visível ou toda escondida).
   */
  const headerOffset = useMotionValue(0);
  const headerY = useSpring(headerOffset, { stiffness: 260, damping: 32, mass: 0.6 });
  const [loginOpen, setLoginOpen] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const panelId = useId();
  const shouldReduceMotion = useReducedMotion();
  const t = getTranslations(locale);
  const navItems = getNavItems(locale);
  // a home do idioma atual (não sempre "/"), para o logo não trocar de idioma ao ser clicado.
  const homeHref = getEquivalentPath(currentPath, locale);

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

  useEffect(() => {
    // Só o portal esconde a barra ao rolar; nas demais páginas ela não sai do lugar.
    if (!portal || shouldReduceMotion) {
      headerOffset.set(0);
      return;
    }

    let lastY = window.scrollY;
    let offset = 0;
    let ticking = false;
    let settleTimer = 0;

    const update = () => {
      const y = window.scrollY;
      const height = headerRef.current?.offsetHeight ?? FALLBACK_HEADER_HEIGHT;
      const delta = y - lastY;
      lastY = y;

      // Perto do topo a barra fica sempre no lugar; com o menu aberto, também.
      if (y < 24 || mobileOpen) offset = 0;
      else offset = Math.min(height, Math.max(0, offset + delta));

      headerOffset.set(-offset);
      ticking = false;

      // Parou de rolar no meio do caminho: encaixa para o lado mais próximo.
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        offset = offset > height / 2 ? height : 0;
        headerOffset.set(-offset);
      }, 140);
    };

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.clearTimeout(settleTimer);
    };
  }, [headerOffset, mobileOpen, portal, shouldReduceMotion]);

  // A área de integrantes pede a entrada por aqui quando não há sessão salva:
  // o modal de login é da navegação, então ela escuta o pedido.
  useEffect(() => {
    const openLogin = () => setLoginOpen(true);
    const openRegister = () => setRegisterOpen(true);
    window.addEventListener(OPEN_LOGIN_EVENT, openLogin);
    window.addEventListener(OPEN_REGISTER_EVENT, openRegister);
    return () => {
      window.removeEventListener(OPEN_LOGIN_EVENT, openLogin);
      window.removeEventListener(OPEN_REGISTER_EVENT, openRegister);
    };
  }, []);

  // fecha o menu mobile ao trocar de rota (evita painel "preso" aberto após navegar).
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

  // classes do link desktop: cor conforme estado da barra + página ativa, e o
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
    <>
    {/*
      Faixa fosca fixa por trás da barra: com a barra no lugar, fica coberta;
      quando a barra sobe, é o que sobra no topo — o conteúdo passa por baixo
      desfocado, num gradiente que se dissolve. Não liga nem desliga: está
      sempre lá, então nada pisca.
    */}
    {portal && !transparent && (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-20 h-20 bg-gradient-to-b from-white/80 via-white/35 to-transparent backdrop-blur-lg [mask-image:linear-gradient(to_bottom,black_20%,transparent)]"
      />
    )}
    <motion.header
      ref={headerRef}
      style={{ y: headerY }}
      className={`fixed inset-x-0 top-0 z-30 flex h-20 items-center px-6 transition-colors duration-300 ease-out md:px-10 ${
        transparent
          ? 'bg-transparent'
          : portal
            ? 'bg-gradient-to-b from-white/95 to-white/75 shadow-[0_1px_0_rgba(32,40,99,0.06),0_10px_30px_-18px_rgba(32,40,99,0.25)] backdrop-blur-md'
            : 'border-b border-slate-900/10 bg-white/95 shadow-sm backdrop-blur-sm'
      }`}
    >
      <a
        href={homeHref}
        aria-label="INOVISÃO"
        className={`relative flex h-full items-center justify-center self-stretch rounded-sm transition-colors duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 ${
          transparent ? 'text-white focus-visible:ring-white/70' : 'text-inovisao-navy focus-visible:ring-inovisao-navy/50'
        }`}
      >
        {/* Logo: a caixa agora tem a proporção real do logotipo (~4.64:1), então basta
            ajustar w-[150px] para o tamanho; a altura acompanha. translate-y positivo desce, negativo sobe. */}
        <span aria-hidden="true" className="nav-logotype h-[33px] w-[135px] translate-y-[1px] transition-colors duration-300 ease-out" />
      </a>

      <nav aria-label={t.navigation.mainNavigationLabel} className="ml-auto flex items-center gap-2">
        <ul className="hidden items-center gap-8 md:flex">
          {navItems.map((item) => {
            const isActive = isActiveRoute(item.href, currentPath);
            return (
              <li key={item.href}>
                <a href={item.href} aria-current={isActive ? 'page' : undefined} className={getDesktopLinkClasses(isActive)}>
                  {item.label}
                </a>
              </li>
            );
          })}
          {/* seletor de idioma: sempre por último, na mesma lista (mesmo espaçamento dos demais itens). */}
          <li>
            <LanguageSwitchLink locale={locale} currentPath={currentPath} transparent={transparent} />
          </li>
        </ul>

        {/* menu dropdown: único elemento da navegação com estado (aberto/fechado). */}
        <div className="md:hidden">
          <button
            type="button"
            aria-expanded={mobileOpen}
            aria-controls={panelId}
            aria-label={mobileOpen ? t.navigation.closeMenu : t.navigation.openMenu}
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
                aria-label={t.navigation.mainNavigationLabel}
                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                transition={{ duration: shouldReduceMotion ? 0.15 : 0.25, ease: 'easeOut' }}
                // fundo sempre sólido quando aberto, independente do estado do header,
                // para garantir contraste sobre o hero.
                className="fixed inset-x-0 top-20 z-30 border-b border-slate-900/10 bg-white shadow-lg"
              >
                <ul className="flex flex-col divide-y divide-slate-900/10 px-6 py-2">
                  {navItems.map((item) => {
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
                  {/* mesmo seletor de idioma do desktop: aparece uma única vez, aqui dentro do painel mobile. */}
                  <li className="py-2">
                    <LanguageSwitchLink locale={locale} currentPath={currentPath} transparent={false} />
                  </li>
                </ul>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* menu hamburguer ( que contém CNPQ Directory, Datasets, Login): sempre visível, no desktop e no
            mobile, como último elemento à direita, após a lista de idioma/links no desktop, e
            após o botão do menu hamburguer no mobile (que só mostra Home/People/Projects). */}
        <MoreMenu locale={locale} transparent={transparent} onOpenLogin={() => setLoginOpen(true)} />
      </nav>
    </motion.header>
    <AnimatePresence>
      {loginOpen && (
        <LoginModal
          locale={locale}
          onClose={() => setLoginOpen(false)}
          onRegister={() => {
            setLoginOpen(false);
            setRegisterOpen(true);
          }}
        />
      )}
      {registerOpen && (
        <RegisterModal
          locale={locale}
          onClose={() => setRegisterOpen(false)}
          onBackToLogin={() => {
            setRegisterOpen(false);
            setLoginOpen(true);
          }}
        />
      )}
    </AnimatePresence>
    </>
  );
}
