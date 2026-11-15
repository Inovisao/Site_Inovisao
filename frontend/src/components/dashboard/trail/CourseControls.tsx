import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { FOCUS_RING } from '../dashboardUi';
import { Icon } from './TrailVisuals';

/*
 * Controles da lista de cursos da Trilha: menu suspenso (filtros e ordenaÃ§Ã£o)
 * e paginaÃ§Ã£o. SÃ³ visual e teclado; quem decide o que filtrar Ã© a pÃ¡gina.
 */

const CONTROL_BORDER = 'border border-[#dde2ee] bg-white shadow-[0_1px_2px_rgba(16,29,112,0.04)]';

export interface DropdownOption<T extends string> {
  value: T;
  label: string;
}

/**
 * Menu suspenso acessÃ­vel (botÃ£o + listbox). Fecha com Esc, clique fora ou Tab;
 * setas navegam entre as opÃ§Ãµes. `placeholder` aparece enquanto o valor Ã© o
 * neutro ("all"); escolhido um filtro, o botÃ£o mostra a opÃ§Ã£o e ganha destaque.
 */
export function Dropdown<T extends string>({
  label,
  icon,
  value,
  options,
  onChange,
  placeholder,
  neutral,
  align = 'left',
  variant = 'filter',
  className = '',
}: {
  label: string;
  icon?: ReactNode;
  value: T;
  options: DropdownOption<T>[];
  onChange: (value: T) => void;
  placeholder?: string;
  neutral?: T;
  align?: 'left' | 'right';
  variant?: 'filter' | 'sort';
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLLIElement | null>>([]);
  const listId = useId();

  const selected = options.find((option) => option.value === value);
  const isNeutral = neutral !== undefined && value === neutral;
  const shown = isNeutral && placeholder ? placeholder : (selected?.label ?? placeholder ?? label);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    // Abre com o foco na opÃ§Ã£o atual, como um select nativo.
    const index = Math.max(0, options.findIndex((option) => option.value === value));
    optionRefs.current[index]?.focus();
    return () => document.removeEventListener('pointerdown', onPointer);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) buttonRef.current?.focus();
  };

  const choose = (next: T) => {
    onChange(next);
    close();
  };

  const onListKey = (event: KeyboardEvent<HTMLUListElement>) => {
    const current = optionRefs.current.findIndex((node) => node === document.activeElement);
    const move = (to: number) => {
      event.preventDefault();
      optionRefs.current[(to + options.length) % options.length]?.focus();
    };
    if (event.key === 'ArrowDown') move(current + 1);
    else if (event.key === 'ArrowUp') move(current - 1);
    else if (event.key === 'Home') move(0);
    else if (event.key === 'End') move(options.length - 1);
    else if (event.key === 'Escape') {
      event.preventDefault();
      close();
    } else if (event.key === 'Tab') close(false);
    else if ((event.key === 'Enter' || event.key === ' ') && current >= 0) {
      event.preventDefault();
      choose(options[current].value);
    }
  };

  const buttonClass =
    variant === 'sort'
      ? `h-[34px] w-full min-w-[11.5rem] gap-2 px-3.5 text-[0.86rem] font-bold text-[#101d70]`
      : `h-[42px] w-full gap-2 px-3 sm:gap-2.5 sm:px-3.5 text-[0.9rem] font-medium ${isNeutral ? 'text-[#1b2559]' : 'text-[#101d70]'}`;

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={`${label}: ${selected?.label ?? shown}`}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setOpen(true);
          }
        }}
        className={`inline-flex items-center rounded-[10px] ${CONTROL_BORDER} transition duration-200 hover:border-[#c3cbe0] ${FOCUS_RING} ${buttonClass} ${
          !isNeutral && variant === 'filter' ? 'border-[#9aa5c8] bg-[#f5f7fd]' : ''
        } ${open ? 'border-[#9aa5c8]' : ''}`}
      >
        {icon && (
          // No celular, sem o Ã­cone: o nome do filtro cabe inteiro.
          <span className={`shrink-0 text-[#2c3557] ${variant === 'filter' ? 'max-sm:hidden' : ''}`} aria-hidden="true">
            {icon}
          </span>
        )}
        <span className="min-w-0 flex-1 truncate text-left">{shown}</span>
        <Icon.chevronDown
          className={`h-4 w-4 shrink-0 text-[#2c3557] transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          strokeWidth={2.2}
        />
      </button>

      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          onKeyDown={onListKey}
          className={`absolute top-[calc(100%+6px)] z-30 min-w-full overflow-hidden rounded-[12px] ${CONTROL_BORDER} p-1.5 shadow-[0_16px_36px_-18px_rgba(16,29,112,0.4)] ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {options.map((option, index) => {
            const isSelected = option.value === value;
            return (
              <li
                key={option.value}
                ref={(node) => {
                  optionRefs.current[index] = node;
                }}
                role="option"
                aria-selected={isSelected}
                tabIndex={-1}
                onClick={() => choose(option.value)}
                className={`flex cursor-pointer items-center justify-between gap-4 whitespace-nowrap rounded-[8px] px-3 py-2 text-[0.88rem] outline-none transition-colors duration-150 hover:bg-[#f1f3fa] focus:bg-[#eceffa] ${
                  isSelected ? 'font-bold text-[#101d70]' : 'font-medium text-[#1b2559]'
                }`}
              >
                {option.label}
                {isSelected && <Icon.check className="h-4 w-4 shrink-0 text-[#101d70]" strokeWidth={2.4} />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// NÃºmeros das pÃ¡ginas; com muitas pÃ¡ginas, reticÃªncias no meio: 1 â€¦ 4 5 6 â€¦ 12.
function pageItems(page: number, total: number): Array<number | 'gap'> {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  const items: Array<number | 'gap'> = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(total - 1, page + 1);
  if (start > 2) items.push('gap');
  for (let current = start; current <= end; current += 1) items.push(current);
  if (end < total - 1) items.push('gap');
  items.push(total);
  return items;
}

export function Pagination({
  page,
  total,
  onChange,
  labels,
}: {
  page: number;
  total: number;
  onChange: (page: number) => void;
  labels: { navigation: string; previous: string; next: string; page: (page: number) => string; pageOf: string };
}) {
  const stepClass = `inline-flex h-[30px] items-center gap-1.5 rounded-[8px] px-3 text-[0.78rem] font-bold transition duration-200 ${FOCUS_RING} disabled:cursor-not-allowed`;
  return (
    <nav aria-label={labels.navigation} className="flex flex-wrap items-center justify-center gap-x-2 gap-y-2.5 sm:gap-x-3">
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        className={`${stepClass} ${CONTROL_BORDER} text-[#101d70] hover:border-[#c3cbe0] disabled:border-[#eceff5] disabled:bg-[#fafbfd] disabled:text-[#aab2c8] disabled:shadow-none`}
      >
        <Icon.chevronLeft className="h-3.5 w-3.5 max-sm:hidden" strokeWidth={2.2} />
        {labels.previous}
      </button>

      <ol className="flex items-center gap-1.5 sm:gap-2">
        {pageItems(page, total).map((item, index) =>
          item === 'gap' ? (
            <li key={`gap-${index}`} className="px-0.5 text-[0.78rem] text-[#7a86a8]" aria-hidden="true">
              â€¦
            </li>
          ) : (
            <li key={item}>
              <button
                type="button"
                onClick={() => onChange(item)}
                aria-label={labels.page(item)}
                aria-current={item === page ? 'page' : undefined}
                className={`inline-grid h-[30px] min-w-[30px] place-items-center rounded-[8px] px-1.5 text-[0.78rem] font-bold transition duration-200 ${FOCUS_RING} ${
                  item === page
                    ? 'bg-[#101d70] text-white shadow-[0_6px_14px_-8px_rgba(16,29,112,0.7)]'
                    : `${CONTROL_BORDER} text-[#101d70] hover:border-[#c3cbe0]`
                }`}
              >
                {item}
              </button>
            </li>
          ),
        )}
      </ol>

      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page >= total}
        className={`${stepClass} ${CONTROL_BORDER} text-[#101d70] hover:border-[#c3cbe0] disabled:border-[#eceff5] disabled:bg-[#fafbfd] disabled:text-[#aab2c8] disabled:shadow-none`}
      >
        {labels.next}
        <Icon.chevronRight className="h-3.5 w-3.5 max-sm:hidden" strokeWidth={2.2} />
      </button>

      <span className="ml-1 hidden h-5 w-px bg-[#dfe3ee] sm:block" aria-hidden="true" />
      <span className="basis-full text-center text-[0.78rem] text-[#3b4566] sm:basis-auto" aria-live="polite">
        {labels.pageOf}
      </span>
    </nav>
  );
}
