import { lazy, Suspense, useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, m, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import { getNavItems, isActiveRoute, type NavItem } from '../../config/navigation';
import { getMoreMenuItems } from '../../config/moreMenu';
import type { Locale } from '../../i18n/config';
import { navigate } from 'astro:transitions/client';
import { getEquivalentPath, ROUTES } from '../../i18n/routes';
import { getTranslations } from '../../i18n/utils';
/*
 * A entrada do portal só aparece quando alguém pede. Importada no topo, ela
 * viajava em toda página pública — mais de 100 KB de formulário, validação e
 * máscara de senha baixados por quem só veio ler as publicações. Com import
 * dinâmico, o arquivo é pedido no clique.
 */
const LoginPanel = lazy(() => import('./LoginPanel'));
import { OPEN_LOGIN_EVENT, OPEN_REGISTER_EVENT } from '../../lib/loginEvent';
import { comMovimento } from '../motion/ComMovimento';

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
// Exportado: o cabeçalho da área interna do integrante (MemberPortalChrome.tsx) usa a mesma bandeira.
export function LanguageSwitchLink({ locale, currentPath, transparent }: LanguageSwitchLinkProps) {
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

interface MenuDropdownProps {
  locale: Locale;
  currentPath: string;
  transparent: boolean;
  navItems: NavItem[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Menu único do header: um botão rotulado MENU que abre um dropdown ancorado a
 * ele. Antes eram dois controles lado a lado no mobile (um hambúrguer com as
 * páginas e um ícone de três linhas com os links utilitários), sem rótulo e sem
 * diferença visível entre eles — ninguém adivinhava qual abria o quê.
 *
 * O painel é o mesmo nos dois tamanhos de tela; a diferença é que as páginas só
 * aparecem nele no mobile, já que no desktop elas estão na barra. Fecha com Esc,
 * ao clicar fora, ao escolher um item ou clicando de novo no botão.
 *
 * O estado mora na navegação (e não aqui) porque a barra do portal precisa saber
 * que o menu está aberto para não subir ao rolar.
 */
function MenuDropdown({ locale, currentPath, transparent, navItems, open, onOpenChange }: MenuDropdownProps) {
  const t = getTranslations(locale);
  const items = getMoreMenuItems(locale);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const panelId = useId();
  const shouldReduceMotion = useReducedMotion();

  // fecha ao clicar fora do botão/painel ou ao pressionar esc.
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onOpenChange(false);
    };
    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousedown', handlePointerDown);
    };
  }, [onOpenChange, open]);

  const itemClasses =
    'block w-full px-4 py-2.5 text-left text-sm font-medium text-slate-700 transition-colors duration-150 ease-out hover:bg-slate-50 hover:text-inovisao-navy focus-visible:bg-slate-50 focus-visible:text-inovisao-navy focus-visible:outline-none';

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? t.navigation.moreMenu.closeLabel : t.navigation.moreMenu.openLabel}
        data-login-focus-fallback
        onClick={() => onOpenChange(!open)}
        className={`relative z-40 flex h-10 flex-shrink-0 items-center gap-1.5 rounded px-2 text-sm font-semibold uppercase tracking-wide transition-colors duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 ${
          transparent ? 'text-white focus-visible:ring-white/70' : 'text-inovisao-navy focus-visible:ring-inovisao-navy/50'
        }`}
      >
        {t.navigation.moreMenu.label}
        {/* A seta gira 180° ao abrir: é o que indica que o painel pertence a este botão. */}
        <svg
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={`transition-transform duration-300 ease-out motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
        >
          <path d="M5 9l7 7 7-7" />
        </svg>
      </button>

      <AnimatePresence>
        {open && (
          <m.div
            id={panelId}
            role="menu"
            aria-label={t.navigation.moreMenu.openLabel}
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: shouldReduceMotion ? 0.15 : 0.2, ease: 'easeOut' }}
            // painel sempre sólido (independente do estado do header), ancorado à direita do
            // botão: fica contido na largura da viewport, sem causar rolagem horizontal.
            className="absolute right-0 top-full z-40 mt-2 w-60 max-w-[calc(100vw-1.5rem)] origin-top-right overflow-hidden rounded-lg border border-slate-900/10 bg-white py-2 shadow-lg"
          >
            {/* As páginas estão na barra no desktop; aqui elas existem só no mobile. */}
            <div className="md:hidden">
              <p className="px-4 pb-1 pt-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {t.navigation.moreMenu.pagesLabel}
              </p>
              <ul>
                {navItems.map((item) => {
                  const isActive = isActiveRoute(item.href, currentPath);
                  return (
                    <li key={item.href}>
                      <a
                        href={item.href}
                        role="menuitem"
                        aria-current={isActive ? 'page' : undefined}
                        onClick={() => onOpenChange(false)}
                        className={`${itemClasses} ${isActive ? 'text-inovisao-navy' : ''}`}
                      >
                        {item.label}
                      </a>
                    </li>
                  );
                })}
              </ul>
              <div className="my-2 flex items-center justify-between border-t border-slate-900/10 px-4 pt-3">
                <LanguageSwitchLink locale={locale} currentPath={currentPath} transparent={false} />
              </div>
            </div>

            <ul className="border-t border-slate-900/10 pt-1 md:border-t-0 md:pt-0">
              {items.map((item) =>
                item.pending ? (
                  // Sem URL ainda: continua à vista, mas não clica (um "#" só frustra).
                  <li key={item.label}>
                    <span
                      role="menuitem"
                      aria-disabled="true"
                      className="flex w-full items-center justify-between px-4 py-2.5 text-left text-sm font-medium text-slate-400"
                    >
                      {item.label}
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        {t.navigation.moreMenu.soon}
                      </span>
                    </span>
                  </li>
                ) : (
                  <li key={item.label}>
                    <a href={item.href} role="menuitem" onClick={() => onOpenChange(false)} className={itemClasses}>
                      {item.label}
                    </a>
                  </li>
                ),
              )}
            </ul>
          </m.div>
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
function Navigation({ currentPath, hasHero = false, locale, portal = false }: NavigationProps) {
  const [isOverHero, setIsOverHero] = useState(hasHero);
  const [menuOpen, setMenuOpen] = useState(false);
  /*
   * Deslocamento da barra, em px, preso à rolagem: rolar para baixo empurra a
   * barra para cima na mesma medida (até a altura dela); rolar para cima a traz
   * de volta na mesma medida. Uma mola suaviza e, quando a rolagem para no
   * meio, encaixa no estado mais próximo (toda visível ou toda escondida).
   */
  const headerOffset = useMotionValue(0);
  const headerY = useSpring(headerOffset, { stiffness: 260, damping: 32, mass: 0.6 });
  const [loginOpen, setLoginOpen] = useState(false);
  // O cadastro é uma página própria: todo pedido de "criar conta" (login,
  // área de integrantes, links antigos com ?register=1) leva para ela.
  const goToRegister = () => {
    void navigate(ROUTES.register[locale]);
  };
  const headerRef = useRef<HTMLElement | null>(null);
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
    // currentPath: a navegação persiste entre páginas (transition:persist), mas o hero
    // é trocado junto com a página (ex.: ao mudar de idioma). Sem isso, o observer
    // continuaria preso à sentinela antiga, já fora do DOM.
  }, [hasHero, currentPath]);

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
      if (y < 24 || menuOpen) offset = 0;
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
  }, [headerOffset, menuOpen, portal, shouldReduceMotion]);

  // A área de integrantes pede a entrada por aqui quando não há sessão salva:
  // o modal de login é da navegação, então ela escuta o pedido. Depende do
  // idioma porque a navegação persiste entre páginas (inclusive na troca de
  // idioma) e o cadastro precisa abrir na versão certa.
  useEffect(() => {
    const openLogin = () => setLoginOpen(true);
    const openRegister = () => {
      void navigate(ROUTES.register[locale]);
    };
    window.addEventListener(OPEN_LOGIN_EVENT, openLogin);
    window.addEventListener(OPEN_REGISTER_EVENT, openRegister);
    return () => {
      window.removeEventListener(OPEN_LOGIN_EVENT, openLogin);
      window.removeEventListener(OPEN_REGISTER_EVENT, openRegister);
    };
  }, [locale]);

  // fecha o menu ao trocar de rota (evita painel "preso" aberto após navegar).
  useEffect(() => {
    setMenuOpen(false);
  }, [currentPath]);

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
        data-site-chrome
        className="pointer-events-none fixed inset-x-0 top-0 z-20 h-20 bg-gradient-to-b from-white/80 via-white/35 to-transparent backdrop-blur-lg [mask-image:linear-gradient(to_bottom,black_20%,transparent)]"
      />
    )}
    {/* data-site-chrome: a área interna do integrante esconde esta barra (ver global.css). */}
    <m.header
      ref={headerRef}
      data-site-chrome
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

        {/* Menu único do header (páginas no mobile e links utilitários nos dois
            tamanhos): último elemento à direita, com rótulo visível. A entrada do
            portal não fica aqui — é o próprio Portal de integrantes que pede a
            identificação, e é de lá que o painel de entrada abre. */}
        <MenuDropdown
          locale={locale}
          currentPath={currentPath}
          transparent={transparent}
          navItems={navItems}
          open={menuOpen}
          onOpenChange={setMenuOpen}
        />
      </nav>
    </m.header>
    <AnimatePresence>
      {loginOpen && (
        <Suspense fallback={null}>
          <LoginPanel
            locale={locale}
            onClose={() => setLoginOpen(false)}
            onRegister={() => {
              setLoginOpen(false);
              goToRegister();
            }}
          />
        </Suspense>
      )}
    </AnimatePresence>
    </>
  );
}

export default comMovimento(Navigation);
