/*
 * Efeito de digitação para todos os campos de texto do site.
 *
 * Enquanto um campo está em foco, o texto dele fica transparente e uma camada
 * sobreposta (no <body>, presa à posição do campo a cada quadro) desenha as
 * mesmas letras: as que acabaram de entrar sobem e aparecem; as apagadas
 * descem e somem. O campo continua sendo o elemento real — cursor, seleção,
 * colar, preenchimento automático e leitores de tela funcionam como sempre.
 * Ao sair do campo, a camada some e o texto volta a ser desenhado por ele.
 *
 * Vale para qualquer campo atual ou futuro, sem mudar componente nenhum. Para
 * desligar em um campo (ou em um trecho inteiro da página), use
 * data-typing-effect="off" nele ou em um ancestral.
 */

declare global {
  interface Window {
    __inovisaoTypingEffectReady?: boolean;
  }
}

type TextField = HTMLInputElement | HTMLTextAreaElement;

interface FreshRange {
  start: number;
  end: number;
  startedAt: number;
}

interface Session {
  field: TextField;
  overlay: HTMLDivElement;
  text: HTMLDivElement;
  isTextarea: boolean;
  mask: string | null;
  value: string;
  fresh: FreshRange[];
  lineHeight: number;
  frame: number;
}

const TEXT_INPUT_TYPES = new Set(['text', 'email', 'password', 'search', 'url', 'tel']);
// Duração da entrada de cada letra (precisa bater com .typing-in em global.css).
const ENTER_MS = 340;
// Acima disso, apagar não gera uma "letra fantasma" por caractere (ex.: Ctrl+A, Delete).
const MAX_GHOSTS = 40;
// Firefox desenha senhas com "●"; os demais navegadores, com "•".
const PASSWORD_MASK = typeof navigator !== 'undefined' && /firefox/i.test(navigator.userAgent) ? '●' : '•';

let session: Session | null = null;

const isTextField = (element: EventTarget | null): element is TextField => {
  if (element instanceof HTMLTextAreaElement) return true;
  return element instanceof HTMLInputElement && TEXT_INPUT_TYPES.has(element.type);
};

const isEligible = (field: TextField) =>
  !field.readOnly &&
  !field.disabled &&
  !field.closest('[data-typing-effect="off"]') &&
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const px = (value: string) => parseFloat(value) || 0;

// Monta o texto exibido: trechos recém-digitados viram <span class="typing-in">,
// com atraso negativo para a animação continuar de onde estava a cada redesenho.
const render = (current: Session, now: number) => {
  const shown = current.mask ? current.mask.repeat(current.value.length) : current.value;
  const fragment = document.createDocumentFragment();
  let cursor = 0;

  for (const range of current.fresh) {
    if (range.start > cursor) fragment.append(shown.slice(cursor, range.start));
    const span = document.createElement('span');
    span.className = 'typing-in';
    span.style.animationDelay = `${-(now - range.startedAt)}ms`;
    span.textContent = shown.slice(range.start, range.end);
    fragment.append(span);
    cursor = range.end;
  }
  if (cursor < shown.length) fragment.append(shown.slice(cursor));

  current.text.replaceChildren(fragment);
};

// Mede onde estavam as letras que acabaram de ser apagadas (no texto antigo),
// para deixá-las "fantasmas" naquele ponto enquanto somem.
const measureDeleted = (current: Session, oldValue: string, start: number, end: number) => {
  const shown = current.mask ? current.mask.repeat(oldValue.length) : oldValue;
  const fragment = document.createDocumentFragment();
  const marks: HTMLSpanElement[] = [];

  fragment.append(shown.slice(0, start));
  for (let index = start; index < end; index += 1) {
    const mark = document.createElement('span');
    mark.textContent = shown[index];
    marks.push(mark);
    fragment.append(mark);
  }
  fragment.append(shown.slice(end));
  current.text.replaceChildren(fragment);

  return marks.map((mark) => ({ char: mark.textContent ?? '', left: mark.offsetLeft, top: mark.offsetTop }));
};

const sync = (current: Session, now: number) => {
  const oldValue = current.value;
  const newValue = current.field.value;
  if (oldValue === newValue) return;

  // Diferença entre o valor antigo e o novo: prefixo e sufixo em comum.
  const shortest = Math.min(oldValue.length, newValue.length);
  let prefix = 0;
  while (prefix < shortest && oldValue[prefix] === newValue[prefix]) prefix += 1;
  let suffix = 0;
  while (
    suffix < shortest - prefix &&
    oldValue[oldValue.length - 1 - suffix] === newValue[newValue.length - 1 - suffix]
  ) {
    suffix += 1;
  }

  const deletedEnd = oldValue.length - suffix;
  const insertedEnd = newValue.length - suffix;
  const delta = insertedEnd - deletedEnd;

  const ghosts =
    deletedEnd > prefix && deletedEnd - prefix <= MAX_GHOSTS ? measureDeleted(current, oldValue, prefix, deletedEnd) : [];

  current.fresh = current.fresh
    .filter((range) => now - range.startedAt < ENTER_MS && (range.end <= prefix || range.start >= deletedEnd))
    .map((range) => (range.start >= deletedEnd ? { ...range, start: range.start + delta, end: range.end + delta } : range));
  if (insertedEnd > prefix) current.fresh.push({ start: prefix, end: insertedEnd, startedAt: now });
  current.fresh.sort((a, b) => a.start - b.start);

  current.value = newValue;
  render(current, now);

  for (const ghost of ghosts) {
    const span = document.createElement('span');
    span.className = 'typing-out';
    span.textContent = ghost.char;
    span.style.left = `${ghost.left}px`;
    span.style.top = `${ghost.top}px`;
    span.addEventListener('animationend', () => span.remove(), { once: true });
    current.text.append(span);
  }
};

// Acompanha o campo a cada quadro: posição, rolagem interna e mudanças de valor
// (inclusive as feitas por código, como limpar o formulário).
const tick = () => {
  const current = session;
  if (!current) return;
  const { field, overlay, text } = current;

  if (!field.isConnected) {
    deactivate();
    return;
  }

  const styles = window.getComputedStyle(field);
  const rect = field.getBoundingClientRect();
  const borderLeft = px(styles.borderLeftWidth);
  const borderTop = px(styles.borderTopWidth);
  const paddingLeft = px(styles.paddingLeft);
  const paddingTop = px(styles.paddingTop);

  overlay.style.transform = `translate(${rect.left + borderLeft}px, ${rect.top + borderTop}px)`;
  overlay.style.width = `${field.clientWidth}px`;
  overlay.style.height = `${field.clientHeight}px`;

  if (current.isTextarea) {
    text.style.left = `${paddingLeft}px`;
    text.style.top = `${paddingTop}px`;
    text.style.width = `${field.clientWidth - paddingLeft - px(styles.paddingRight)}px`;
  } else {
    // Campos de uma linha centralizam o texto na altura útil.
    const contentHeight = field.clientHeight - paddingTop - px(styles.paddingBottom);
    text.style.left = `${paddingLeft}px`;
    text.style.top = `${paddingTop + (contentHeight - current.lineHeight) / 2}px`;
  }
  text.style.transform = `translate(${-field.scrollLeft}px, ${-field.scrollTop}px)`;

  sync(current, performance.now());
  current.frame = requestAnimationFrame(tick);
};

const activate = (field: TextField) => {
  deactivate();
  if (!isEligible(field)) return;

  const styles = window.getComputedStyle(field);
  // Campo que já desenha o próprio texto (cor transparente, ex.: a senha do
  // login, que revela letra a letra): duas camadas brigariam pelo mesmo lugar.
  if (styles.color === 'transparent' || /,\s*0\)$/.test(styles.color)) return;
  const placeholderColor = window.getComputedStyle(field, '::placeholder').color;
  const isTextarea = field instanceof HTMLTextAreaElement;

  const overlay = document.createElement('div');
  overlay.className = 'typing-overlay';
  overlay.setAttribute('aria-hidden', 'true');
  overlay.style.color = styles.color;
  overlay.style.font = `${styles.fontStyle} ${styles.fontWeight} ${styles.fontSize} / ${styles.lineHeight} ${styles.fontFamily}`;
  overlay.style.letterSpacing = styles.letterSpacing;
  overlay.style.wordSpacing = styles.wordSpacing;
  overlay.style.textTransform = styles.textTransform;
  overlay.style.fontFeatureSettings = styles.fontFeatureSettings;
  overlay.style.fontVariationSettings = styles.fontVariationSettings;
  overlay.style.fontKerning = styles.fontKerning;

  const text = document.createElement('div');
  text.className = 'typing-overlay-text';
  text.style.whiteSpace = isTextarea ? 'pre-wrap' : 'pre';
  if (isTextarea) {
    text.style.overflowWrap = styles.overflowWrap;
    text.style.wordBreak = styles.wordBreak;
  }
  overlay.append(text);
  document.body.append(overlay);

  // Altura de uma linha, para centralizar o texto em campos de uma linha.
  text.textContent = 'x';
  const lineHeight = text.offsetHeight;
  text.textContent = '';

  // O campo passa a desenhar só o cursor, a seleção e o texto de exemplo.
  field.style.setProperty('--typing-caret', styles.caretColor === 'auto' ? styles.color : styles.caretColor);
  field.style.setProperty('--typing-placeholder', placeholderColor);
  field.classList.add('typing-active');

  session = {
    field,
    overlay,
    text,
    isTextarea,
    mask: field instanceof HTMLInputElement && field.type === 'password' ? PASSWORD_MASK : null,
    value: field.value,
    fresh: [],
    lineHeight,
    frame: 0,
  };
  render(session, performance.now());
  session.frame = requestAnimationFrame(tick);
};

function deactivate() {
  const current = session;
  if (!current) return;
  session = null;

  cancelAnimationFrame(current.frame);
  current.overlay.remove();
  current.field.classList.remove('typing-active');
  current.field.style.removeProperty('--typing-caret');
  current.field.style.removeProperty('--typing-placeholder');
}

if (typeof window !== 'undefined' && !window.__inovisaoTypingEffectReady) {
  window.__inovisaoTypingEffectReady = true;

  document.addEventListener('focusin', (event) => {
    if (isTextField(event.target)) activate(event.target);
  });
  document.addEventListener('focusout', (event) => {
    if (session && event.target === session.field) deactivate();
  });
  // Troca de página (view transitions): nenhum campo antigo continua ativo.
  document.addEventListener('astro:before-swap', deactivate);
}

export {};
