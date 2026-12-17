import * as Popover from '@radix-ui/react-popover';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useId, useRef, useState } from 'react';
import type { Locale } from '../../i18n/config';
import type { DashboardTranslations } from '../../i18n/translations';
import { LanguageSwitchLink } from '../navigation/Navigation';
import type { NextStep } from './DashboardPanels';
import { Avatar, FOCUS_RING } from './dashboardUi';

/*
 * Cabeçalho e lateral da área interna do integrante (Integrante Pós-Cadastro e
 * Integrante Completo), do coordenador e do Host, cada um com as próprias seções. Só o
 * visual muda: quem decide as seções, os contadores, o bloqueio e a
 * tela aberta continua sendo o DashboardApp.
 *
 * Enquanto esta área está na tela, o <html> recebe data-member-portal e o
 * global.css esconde a navegação pública (marcada com data-site-chrome) e abre
 * espaço para a faixa azul. As demais páginas não são tocadas.
 */

// badge: contador que o painel já calculava (fila de auditoria, cadastros devolvidos).
export type MemberRailSection = { id: string; label: string; locked?: boolean; badge?: number };

const UNLOCKABLE = ['dashboard-profile', 'dashboard-overview', 'dashboard-projects'];
const EASE = [0.22, 1, 0.36, 1] as const;

function SectionGlyph({ id }: { id: string }) {
  if (id === 'dashboard-trail') {
    return (
      <>
        <path strokeLinejoin="round" d="M12 4 2.5 9 12 14l9.5-5z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M6.5 11.2v4.3c0 1.4 2.5 3 5.5 3s5.5-1.6 5.5-3v-4.3M21.5 9v5" />
      </>
    );
  }
  if (id === 'dashboard-profile') {
    return (
      <>
        <circle cx="12" cy="8" r="3.6" />
        <path strokeLinecap="round" d="M4.8 20.2a7.2 7.2 0 0 1 14.4 0" />
      </>
    );
  }
  if (id === 'dashboard-overview') {
    return (
      <>
        <rect x="4" y="4" width="6.5" height="6.5" rx="1.4" />
        <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.4" />
        <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.4" />
        <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.4" />
      </>
    );
  }
  if (id === 'dashboard-manage') {
    // Cadastros: folha com lápis.
    return (
      <>
        <path strokeLinecap="round" strokeLinejoin="round" d="M13 4H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" />
        <path strokeLinecap="round" strokeLinejoin="round" d="m17.6 3.4 3 3L13 14l-3.6.6.6-3.6z" />
      </>
    );
  }
  if (id === 'dashboard-agenda') {
    return (
      <>
        <rect x="4" y="5.5" width="16" height="14.5" rx="2" />
        <path strokeLinecap="round" d="M4 10h16M9 3.5v4M15 3.5v4" />
      </>
    );
  }
  if (id === 'dashboard-users') {
    // Contas: chave.
    return (
      <>
        <circle cx="8" cy="14.5" r="4.2" />
        <path strokeLinecap="round" strokeLinejoin="round" d="m11 11.5 8-8M16 6.5l2.8 2.8M13.4 9.1l1.8 1.8" />
      </>
    );
  }
  if (id === 'dashboard-review') {
    // Auditoria: escudo com visto.
    return (
      <>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 3.5 5 6.5v5c0 4.2 3 7.5 7 9 4-1.5 7-4.8 7-9v-5z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="m9 12 2 2 4-4" />
      </>
    );
  }
  // Projetos: camadas.
  return (
    <>
      <path strokeLinejoin="round" d="M12 3.5 3 8l9 4.5L21 8z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="m3 12 9 4.5 9-4.5M3 16l9 4.5 9-4.5" />
    </>
  );
}

/** Cadeado; ao destravar (fim da trilha), a alça abre e ele cai, como no seletor antigo. */
function LockGlyph({ unlocking, className }: { unlocking: boolean; className: string }) {
  const shouldReduceMotion = useReducedMotion();
  const animateOpen = unlocking && !shouldReduceMotion;

  return (
    <motion.svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
      initial={false}
      animate={animateOpen ? { y: [0, -2, 16], rotate: [0, -10, 22], opacity: [1, 1, 0] } : { y: 0, rotate: 0, opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: shouldReduceMotion ? 0 : 0.85, ease: EASE }}
    >
      <rect x="5.5" y="10" width="13" height="9" rx="2" />
      <motion.path
        strokeLinecap="round"
        d="M8 10V7a4 4 0 0 1 8 0v3"
        animate={animateOpen ? { y: [0, -2, -2], rotate: [0, -18, -18] } : { y: 0, rotate: 0 }}
        style={{ transformOrigin: '16px 10px' }}
        transition={{ duration: shouldReduceMotion ? 0 : 0.42, ease: 'easeOut' }}
      />
    </motion.svg>
  );
}

// O sino mostra o que depende da pessoa: os mesmos "Próximos passos" da Visão Geral, de qualquer tela.
function NotificationsButton({
  content,
  items,
  onOpenItem,
}: {
  content: DashboardTranslations['memberChrome'];
  items: NextStep[];
  onOpenItem: (view: string) => void;
}) {
  const shouldReduceMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const label = items.length > 0 ? `${content.notificationsLabel} (${items.length})` : content.notificationsLabel;

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label={label}
          title={label}
          className={`relative grid h-11 w-11 place-items-center rounded-full text-[#101d70] transition-colors duration-200 hover:bg-[#eaf0fb] data-[state=open]:bg-[#eaf0fb] ${FOCUS_RING}`}
        >
          <svg viewBox="0 0 24 24" className="h-[26px] w-[26px]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 2h-15z" />
            <path strokeLinecap="round" d="M10 21h4" />
          </svg>
          {items.length > 0 && (
            <span
              aria-hidden="true"
              // O número vem por CSS: o nome do botão já o diz, e como texto ele seria lido de novo.
              data-total={items.length}
              className="absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#c0483f] px-1 text-[0.65rem] font-bold tabular-nums leading-none text-white ring-2 ring-white before:content-[attr(data-total)]"
            />
          )}
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="end" sideOffset={10} className="z-50 outline-none">
          <motion.div
            className="w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-[#202863]/10 bg-white p-4 shadow-[0_18px_40px_rgba(11,18,54,0.16)]"
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: shouldReduceMotion ? 0.1 : 0.18, ease: 'easeOut' }}
          >
            <p className="text-[0.68rem] font-bold uppercase tracking-[0.16em] text-[#8894b4]">{content.notificationsLabel}</p>
            {items.length === 0 ? (
              <p className="mt-2 text-sm text-[#40527a]">{content.notificationsEmpty}</p>
            ) : (
              <ul className="-mx-2 mt-2">
                {items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        onOpenItem(item.view);
                      }}
                      className={`w-full rounded-lg px-2 py-2.5 text-left text-sm font-semibold leading-snug text-[#101d70] transition hover:bg-[#f4f6fb] ${FOCUS_RING}`}
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export function MemberPortalHeader({
  content,
  homeHref,
  onSignOut,
  locale,
  currentPath,
  userName,
  userImage,
  notifications,
  onOpenNotification,
}: {
  content: DashboardTranslations['memberChrome'];
  homeHref: string;
  // Para a bandeira de troca de idioma (a mesma da navegação do site).
  locale: Locale;
  currentPath: string;
  userName: string;
  userImage?: string | null;
  onSignOut: () => void;
  notifications: NextStep[];
  onOpenNotification: (view: string) => void;
}) {
  return (
    <header className="fixed inset-x-0 top-0 z-30 flex h-20 items-center border-b border-[#202863]/10 bg-white px-4 sm:px-6 md:px-10">
      {/* Mesmo logo e mesma posição da navegação pública. */}
      <a
        href={homeHref}
        aria-label={content.homeLabel}
        className="flex h-full items-center self-stretch rounded-sm text-inovisao-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inovisao-navy/50"
      >
        <span aria-hidden="true" className="nav-logotype h-[33px] w-[135px] translate-y-[1px]" />
      </a>

      <div className="ml-auto flex items-center gap-3 sm:gap-5">
        {/*
          * Saída do portal, em palavras.
          *
          * A única porta para fora era o logo, sem rótulo visível, e não havia
          * "Sair" nenhum: quem entrava ficava preso na área interna, sem como
          * voltar ao site nem encerrar a sessão num computador compartilhado.
          */}
        <a
          href={homeHref}
          className="hidden items-center gap-1.5 rounded-md px-2 py-1.5 text-[0.9rem] font-semibold text-[#2c3557] hover:text-inovisao-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inovisao-navy/50 sm:inline-flex"
        >
          {content.backToSite}
        </a>
        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex min-h-9 items-center rounded-md border border-[#d6dcec] px-3 py-1.5 text-[0.9rem] font-semibold text-[#2c3557] transition hover:border-[#aab4cf] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inovisao-navy/50"
        >
          {content.signOut}
        </button>
        <NotificationsButton content={content} items={notifications} onOpenItem={onOpenNotification} />
        <LanguageSwitchLink locale={locale} currentPath={currentPath} transparent={false} />
        {/* No celular o retrato não cabe: ele empurrava os botões contra o logo
            e saía achatado. O nome continua disponível para leitor de tela. */}
        <span aria-hidden="true" className="hidden h-10 w-px bg-[#202863]/12 sm:block" />
        <span title={userName} className="shrink-0 rounded-full">
          <span className="hidden sm:block">
            <Avatar name={userName} image={userImage ?? undefined} size={52} className="ring-2 ring-[#eaf0fb]" />
          </span>
          <span className="sr-only">{userName}</span>
        </span>
      </div>
    </header>
  );
}

export function MemberPortalRail({
  sections,
  label,
  content,
  active,
  unlocking,
  onSelect,
}: {
  sections: MemberRailSection[];
  label: string;
  content: DashboardTranslations['memberChrome'];
  active: string;
  unlocking: boolean;
  onSelect: (id: string) => void;
}) {
  const shouldReduceMotion = useReducedMotion();
  const listId = useId();
  const toggleRef = useRef<HTMLButtonElement | null>(null);
  const closeTimer = useRef(0);
  // Depois do Esc, o foco volta ao botão de abrir sem reabrir a barra.
  const skipFocusOpen = useRef(false);
  // Três motivos para estar aberta: mouse em cima, foco de teclado dentro, ou aberta pelo botão (toque/teclado).
  const [hovered, setHovered] = useState(false);
  const [focusOpen, setFocusOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const open = hovered || focusOpen || pinned;

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  const closeAll = () => {
    window.clearTimeout(closeTimer.current);
    setHovered(false);
    setFocusOpen(false);
    setPinned(false);
  };

  return (
    <>
      {/* Aberta pelo botão (toque): um véu leve fecha ao tocar fora. */}
      <AnimatePresence>
        {pinned && (
          <motion.div
            aria-hidden="true"
            className="fixed inset-x-0 bottom-0 top-20 z-[29] bg-[#0b1236]/15"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.2 }}
            onClick={closeAll}
          />
        )}
      </AnimatePresence>

      <nav
        aria-label={label}
        className="fixed bottom-0 left-0 top-20 z-30"
        onPointerEnter={(event) => {
          if (event.pointerType !== 'mouse') return;
          window.clearTimeout(closeTimer.current);
          setHovered(true);
        }}
        onPointerLeave={(event) => {
          if (event.pointerType !== 'mouse') return;
          window.clearTimeout(closeTimer.current);
          closeTimer.current = window.setTimeout(() => setHovered(false), 120);
        }}
        onFocus={(event) => {
          // Só o foco de teclado abre: clique e toque não deixam :focus-visible.
          if (skipFocusOpen.current) {
            skipFocusOpen.current = false;
            return;
          }
          if (event.target instanceof HTMLElement && event.target.matches(':focus-visible')) setFocusOpen(true);
        }}
        onBlur={(event) => {
          if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
          setFocusOpen(false);
          setPinned(false);
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Escape' || !open) return;
          event.stopPropagation();
          closeAll();
          if (document.activeElement !== toggleRef.current) {
            skipFocusOpen.current = true;
            toggleRef.current?.focus({ preventScroll: true });
          }
        }}
      >
        <div
          className={`flex h-full flex-col overflow-hidden rounded-tr-[1.75rem] bg-gradient-to-b from-[#101d70] to-[#0c1559] transition-[width,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
            open ? 'w-[17rem] shadow-[14px_0_40px_-14px_rgba(11,18,54,0.45)]' : 'w-14 shadow-none sm:w-[4.5rem]'
          }`}
        >
          {/* Faixa de cima: o botão de abrir/recolher, alinhado à coluna dos ícones. */}
          <div className="flex h-16 shrink-0 items-center pl-[7px] sm:pl-[15px]">
            <button
              ref={toggleRef}
              type="button"
              aria-expanded={open}
              aria-controls={listId}
              aria-label={open ? content.collapseNav : content.expandNav}
              title={open ? content.collapseNav : content.expandNav}
              onClick={() => (open ? closeAll() : setPinned(true))}
              className="grid h-10 w-10 place-items-center rounded-xl text-white/70 transition-colors duration-200 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                {open ? <path d="M15 6l-6 6 6 6" /> : <path d="M4 7h16M4 12h16M4 17h10" />}
              </svg>
            </button>
          </div>

          <ul id={listId} className="flex flex-col gap-1.5">
            {sections.map((section) => {
              const isActive = section.id === active;
              const isLocked = Boolean(section.locked);
              const isUnlocking = unlocking && !isLocked && UNLOCKABLE.includes(section.id);
              return (
                <li key={section.id} className="relative">
                  {isActive && (
                    /*
                     * O layoutId só leva o realce de um item a outro; o formato
                     * fica na peça de dentro, em CSS.
                     * Fechada: aba presa à borda, fundida com a página.
                     * Aberta: botão fechado, com azul em volta.
                     * Só a abertura anima o formato (mesma duração e curva da
                     * largura da barra). Ao recolher, a aba volta a se encaixar
                     * na borda no primeiro quadro, e a barra encolhe com ela já
                     * presa — sem o botão fechado aparecer no caminho.
                     */
                    <motion.span
                      aria-hidden="true"
                      layoutId={shouldReduceMotion ? undefined : 'member-rail-tab'}
                      transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                      className="absolute inset-0"
                    >
                      <span
                        className={`absolute inset-y-0 left-2 bg-white sm:left-2.5 ${
                          open
                            ? 'right-2 rounded-2xl transition-[right,border-radius] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none sm:right-2.5'
                            : 'right-0 rounded-l-2xl rounded-r-none transition-none'
                        }`}
                      >
                        {/*
                         * Cantos côncavos da aba fechada. Ao abrir, recolhem-se
                         * logo no começo (a aba se solta da borda); ao fechar,
                         * voltam de imediato, junto com o encaixe.
                         */}
                        {(['top', 'bottom'] as const).map((edge) => (
                          <span
                            key={edge}
                            className={`absolute right-0 h-4 w-4 ${
                              edge === 'top'
                                ? '-top-4 origin-bottom-right bg-[radial-gradient(circle_at_0_0,transparent_15.5px,#fff_16px)]'
                                : '-bottom-4 origin-top-right bg-[radial-gradient(circle_at_0_100%,transparent_15.5px,#fff_16px)]'
                            } ${
                              open
                                ? 'scale-50 opacity-0 transition-[opacity,transform] duration-150 ease-out motion-reduce:transition-none'
                                : 'scale-100 opacity-100 transition-none'
                            }`}
                          />
                        ))}
                      </span>
                    </motion.span>
                  )}
                  <button
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    aria-label={section.badge ? `${section.label} (${section.badge})` : section.label}
                    disabled={isLocked}
                    title={isLocked ? `${section.label} · ${content.lockedHint}` : open ? undefined : section.label}
                    onClick={() => {
                      if (isLocked) return;
                      onSelect(section.id);
                      setPinned(false);
                    }}
                    className={`group relative flex h-14 w-full items-center gap-4 whitespace-nowrap pl-[17px] pr-5 text-left text-[0.95rem] transition-colors duration-200 focus-visible:outline-none sm:pl-[25px] ${
                      isActive
                        ? 'font-bold text-[#1d2fc4]'
                        : isLocked
                          ? 'cursor-not-allowed font-medium text-white/55'
                          : 'font-medium text-white/90 hover:text-white'
                    }`}
                  >
                    {!isActive && !isLocked && (
                      <span aria-hidden="true" className="absolute inset-y-1 left-2 right-2 rounded-xl bg-white/[0.07] opacity-0 transition-opacity duration-200 group-hover:opacity-100 sm:left-2.5" />
                    )}
                    {/* Foco de teclado com o mesmo contorno arredondado do botão. */}
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-y-0.5 left-1 right-1 rounded-[1.1rem] opacity-0 ring-2 group-focus-visible:opacity-100 sm:left-1.5 sm:right-1.5 ${
                        isActive ? 'ring-[#7fa6ff]' : 'ring-white/75'
                      }`}
                    />
                    <span aria-hidden="true" className="relative grid h-[22px] w-[22px] shrink-0 place-items-center">
                      <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="none" stroke="currentColor" strokeWidth="1.7">
                        <SectionGlyph id={section.id} />
                      </svg>
                      {/* Fechada, o contador vira um selo no canto do ícone. */}
                      {section.badge ? (
                        <span
                          className={`absolute -right-2.5 -top-2 grid h-4 min-w-4 place-items-center rounded-full bg-[#2f6be6] px-1 text-[0.58rem] font-bold tabular-nums leading-none text-white ring-2 transition-opacity duration-200 motion-reduce:transition-none ${
                            isActive ? 'ring-white' : 'ring-[#101d70]'
                          } ${open ? 'opacity-0' : 'opacity-100'}`}
                        >
                          {section.badge}
                        </span>
                      ) : null}
                      {/* Fechada, o cadeado vira um selo no canto do ícone. */}
                      {isLocked && (
                        <span
                          className={`absolute -bottom-1.5 -right-1.5 grid h-3.5 w-3.5 place-items-center rounded-full bg-[#0c1559] text-white/80 transition-opacity duration-200 motion-reduce:transition-none ${
                            open ? 'opacity-0' : 'opacity-100'
                          }`}
                        >
                          <svg viewBox="0 0 24 24" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="2.6">
                            <rect x="5.5" y="10" width="13" height="9" rx="2" />
                            <path strokeLinecap="round" d="M8 10V7a4 4 0 0 1 8 0v3" />
                          </svg>
                        </span>
                      )}
                    </span>
                    <span
                      className={`relative min-w-0 flex-1 truncate transition-opacity duration-200 motion-reduce:transition-none ${
                        open ? 'opacity-100 delay-75' : 'opacity-0'
                      }`}
                    >
                      {section.label}
                    </span>
                    {section.badge ? (
                      <span
                        aria-hidden="true"
                        className={`relative shrink-0 rounded-full bg-[#2f6be6] px-1.5 py-0.5 text-[0.62rem] font-bold tabular-nums leading-none text-white transition-opacity duration-200 motion-reduce:transition-none ${
                          open ? 'opacity-100' : 'opacity-0'
                        }`}
                      >
                        {section.badge}
                      </span>
                    ) : null}
                    <AnimatePresence initial={false}>
                      {(isLocked || isUnlocking) && (
                        <motion.span
                          key={`lock-${section.id}`}
                          exit={{ opacity: 0 }}
                          className={`relative shrink-0 transition-opacity duration-200 motion-reduce:transition-none ${open ? 'opacity-100' : 'opacity-0'}`}
                        >
                          <LockGlyph unlocking={isUnlocking} className="h-[18px] w-[18px]" />
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>
    </>
  );
}

/**
 * Marca o <html> enquanto a área interna do integrante está na tela (ver global.css).
 *
 * A troca de idioma navega com as transições do Astro, que substituem os
 * atributos do <html> pelos da página nova. O painel persiste entre as duas
 * (transition:persist), então a marca é levada junto: posta na página nova
 * antes da troca (sem piscar a navegação pública) e reposta depois, por garantia.
 * Fora da área do integrante nada muda.
 */
export function useMemberPortalFlag(active: boolean) {
  useEffect(() => {
    if (!active) return;
    /*
     * Marca o <html> e esconde o título "Área de integrantes" com o atributo
     * hidden (não depende de CSS): a área do integrante abre direto no conteúdo.
     */
    const apply = (doc: Document) => {
      doc.documentElement.setAttribute('data-member-portal', '');
      doc.querySelectorAll<HTMLElement>('[data-dashboard-hero]').forEach((hero) => {
        hero.hidden = true;
      });
    };
    apply(document);

    // Só leva a marca se a página nova também for o painel (troca de idioma); ao sair dele, não.
    const isDashboard = (doc: Document) => Boolean(doc.querySelector('.dashboard-backdrop'));
    const keepOnNewPage = (event: Event) => {
      const next = (event as Event & { newDocument?: Document }).newDocument;
      if (next && isDashboard(next)) apply(next);
    };
    const restore = () => {
      if (isDashboard(document)) apply(document);
      else document.documentElement.removeAttribute('data-member-portal');
    };
    document.addEventListener('astro:before-swap', keepOnNewPage);
    document.addEventListener('astro:after-swap', restore);

    return () => {
      document.removeEventListener('astro:before-swap', keepOnNewPage);
      document.removeEventListener('astro:after-swap', restore);
      document.documentElement.removeAttribute('data-member-portal');
      document.querySelectorAll<HTMLElement>('[data-dashboard-hero]').forEach((hero) => {
        hero.hidden = false;
      });
    };
  }, [active]);
}

