/*
 * Comportamento do kit de movimento (estilos em styles/motion.css, onde está a
 * lista dos atributos). Carregado uma vez pelo BaseLayout e válido para o site
 * inteiro: basta escrever o atributo no elemento, em .astro ou em React.
 *
 * Tudo aqui é delegado ou observado — nenhum elemento precisa se registrar, e
 * o que o React desenhar depois também é encontrado.
 */

const REDUCE_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)');
const FINE_POINTER = window.matchMedia('(hover: hover) and (pointer: fine)');

// Intervalo entre itens que entram juntos (o mesmo "stagger" de lib/motion.ts).
const STEP_MS = 80;
const WORD_STEP_MS = 38;
// Uma lista longa não deixa o último item esperando mais que isto.
const MAX_DELAY_MS = 900;
// Tempo, além do atraso, até a entrada terminar e o elemento voltar a ser "normal".
const SETTLE_MS = 800;

declare global {
  interface Window {
    __inovisaoMotionKit?: boolean;
  }
}

const PENDING = '[data-reveal]:not([data-revealed])';

let revealObserver: IntersectionObserver | undefined;
let domObserver: MutationObserver | undefined;

/**
 * Mostra o elemento. Depois que a entrada termina, "done" tira dele as regras
 * de transição do kit: o hover e as transições próprias voltam a valer.
 */
const reveal = (element: HTMLElement, delay = 0) => {
  if (element.dataset.revealed !== undefined) return;
  revealObserver?.unobserve(element);
  if (delay) element.style.setProperty('--reveal-delay', `${delay}ms`);
  element.dataset.revealed = '';
  window.setTimeout(() => {
    element.dataset.revealed = 'done';
    element.style.removeProperty('--reveal-delay');
  }, delay + SETTLE_MS);
};

/** data-split="words": cada palavra vira um bloco que entra na sua vez. */
const splitWords = (element: HTMLElement) => {
  if (element.dataset.splitDone !== undefined) return;
  element.dataset.splitDone = '';
  // Só texto puro: dividir um título com links ou ênfases dentro quebraria a marcação.
  if (element.children.length > 0) return;
  const words = (element.textContent ?? '').split(/(\s+)/);
  const fragment = document.createDocumentFragment();
  for (const word of words) {
    if (!word.trim()) {
      fragment.append(word);
      continue;
    }
    const span = document.createElement('span');
    span.className = 'ui-word';
    span.dataset.reveal = element.dataset.splitEffect ?? 'blur';
    span.dataset.revealStep = String(WORD_STEP_MS);
    span.textContent = word;
    fragment.append(span);
  }
  // Os leitores de tela continuam lendo a frase inteira: os espaços seguem como texto.
  element.replaceChildren(fragment);
};

/** data-reveal-group: os filhos diretos passam a entrar, cada um na sua vez. */
const prepareGroup = (group: HTMLElement) => {
  for (const child of group.children) {
    if (child instanceof HTMLElement && child.dataset.reveal === undefined) {
      child.dataset.reveal = group.dataset.revealGroup || 'up';
    }
  }
};

const scan = (root: ParentNode) => {
  root.querySelectorAll<HTMLElement>('[data-split="words"]').forEach(splitWords);
  root.querySelectorAll<HTMLElement>('[data-reveal-group]').forEach(prepareGroup);
  root.querySelectorAll<HTMLElement>(PENDING).forEach((element) => {
    if (REDUCE_MOTION.matches) reveal(element);
    else revealObserver?.observe(element);
  });
};

const createRevealObserver = () =>
  new IntersectionObserver(
    (entries) => {
      // Quem aparece no mesmo instante entra em fila, na ordem da página.
      let delay = 0;
      for (const entry of entries) {
        const element = entry.target as HTMLElement;
        if (entry.isIntersecting) {
          reveal(element, Math.min(delay, MAX_DELAY_MS));
          delay += Number(element.dataset.revealStep) || STEP_MS;
        } else if (entry.boundingClientRect.bottom < 0) {
          // Já ficou para trás (página aberta no meio, rolagem restaurada): aparece sem esperar.
          reveal(element);
        }
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
  );

/*
 * Rede de segurança: numa rolagem muito rápida o observador pode não avisar de
 * um elemento ultrapassado entre dois quadros. Quando a rolagem para, tudo que
 * já passou da borda inferior da tela e ainda está escondido é mostrado.
 */
let sweepTimer: number | undefined;
const sweep = () => {
  window.clearTimeout(sweepTimer);
  sweepTimer = window.setTimeout(() => {
    document.querySelectorAll<HTMLElement>(PENDING).forEach((element) => {
      if (element.getBoundingClientRect().top < window.innerHeight) reveal(element);
    });
  }, 350);
};

const start = () => {
  document.documentElement.classList.add('motion-on');
  revealObserver?.disconnect();
  domObserver?.disconnect();
  revealObserver = createRevealObserver();
  scan(document);

  // O que o React (ou qualquer script) desenhar depois também entra no kit.
  domObserver = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (!(node instanceof HTMLElement)) continue;
        if (node.matches(PENDING)) revealObserver?.observe(node);
        scan(node);
      }
    }
  });
  domObserver.observe(document.body, { childList: true, subtree: true });
};

/* ---------- Efeitos de ponteiro (um ouvinte só, para o site todo) ---------- */

let magnet: HTMLElement | null = null;
let tilted: HTMLElement | null = null;

const releaseMagnet = () => {
  magnet?.style.removeProperty('--mag-x');
  magnet?.style.removeProperty('--mag-y');
  magnet = null;
};

const releaseTilt = () => {
  tilted?.style.removeProperty('--tilt-x');
  tilted?.style.removeProperty('--tilt-y');
  tilted = null;
};

const onPointerMove = (event: PointerEvent) => {
  if (!FINE_POINTER.matches || REDUCE_MOTION.matches || !(event.target instanceof Element)) return;

  const spotlight = event.target.closest<HTMLElement>('[data-spotlight]');
  if (spotlight) {
    const box = spotlight.getBoundingClientRect();
    spotlight.style.setProperty('--spot-x', `${event.clientX - box.left}px`);
    spotlight.style.setProperty('--spot-y', `${event.clientY - box.top}px`);
  }

  const nextMagnet = event.target.closest<HTMLElement>('[data-magnetic]');
  if (nextMagnet !== magnet) releaseMagnet();
  if (nextMagnet) {
    magnet = nextMagnet;
    const box = nextMagnet.getBoundingClientRect();
    const strength = Number(nextMagnet.dataset.magnetic) || 0.25;
    nextMagnet.style.setProperty('--mag-x', `${((event.clientX - box.left - box.width / 2) * strength).toFixed(1)}px`);
    nextMagnet.style.setProperty('--mag-y', `${((event.clientY - box.top - box.height / 2) * strength).toFixed(1)}px`);
  }

  const nextTilt = event.target.closest<HTMLElement>('[data-tilt]');
  if (nextTilt !== tilted) releaseTilt();
  if (nextTilt) {
    tilted = nextTilt;
    const box = nextTilt.getBoundingClientRect();
    const max = Number(nextTilt.dataset.tilt) || 6;
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    nextTilt.style.setProperty('--tilt-x', `${(-y * max).toFixed(2)}deg`);
    nextTilt.style.setProperty('--tilt-y', `${(x * max).toFixed(2)}deg`);
  }
};

if (!window.__inovisaoMotionKit) {
  window.__inovisaoMotionKit = true;

  // "astro:page-load" dispara no primeiro carregamento e a cada troca de página.
  document.addEventListener('astro:page-load', start);
  // Na troca de página o <html> perde as classes: devolve antes da primeira pintura.
  document.addEventListener('astro:after-swap', () => document.documentElement.classList.add('motion-on'));
  if (document.readyState !== 'loading') start();
  else document.addEventListener('DOMContentLoaded', start, { once: true });

  window.addEventListener('scroll', sweep, { passive: true });
  REDUCE_MOTION.addEventListener('change', () => scan(document));

  document.addEventListener('pointermove', onPointerMove, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => {
    releaseMagnet();
    releaseTilt();
  });
}

export {};
