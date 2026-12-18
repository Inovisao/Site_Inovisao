import * as Popover from '@radix-ui/react-popover';
import { useEffect, useId, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { DayPicker, type DropdownProps } from 'react-day-picker';
import { enUS, ptBR } from 'react-day-picker/locale';
import 'react-day-picker/style.css';
import type { Locale } from '../../i18n/config';
import './date-picker.css';
import { INVALID_DATE } from './date-picker-valor';

/*
 * Seletor de datas do site, no padrão do shadcn/ui Date Picker: um campo de
 * texto, o botão do calendário e o calendário numa caixa flutuante. Usa as
 * mesmas peças do shadcn (react-day-picker e Radix Popover), com o visual do
 * Inovisão — sem o instalador do shadcn, que trocaria o tema do site todo.
 *
 * O texto segue o idioma da página: DD/MM/AAAA em português e MM/DD/YYYY em
 * inglês. O valor que sai daqui é sempre o mesmo, independente do idioma:
 *   - DateField:  "AAAA-MM-DD"
 *   - MonthField: "AAAA-MM"
 *   - ""          quando o campo está vazio
 *   - INVALID_DATE quando há algo digitado que não forma uma data válida
 * Quem usa decide o que fazer com cada caso (as validações continuam lá).
 */

export { INVALID_DATE };

const TEXTS = {
  'pt-BR': {
    open: 'Abrir calendário',
    clear: 'Limpar',
    today: 'Hoje',
    thisMonth: 'Este mês',
    previousYear: 'Ano anterior',
    nextYear: 'Próximo ano',
    year: 'Ano',
    datePlaceholder: 'dd/mm/aaaa',
    monthPlaceholder: 'mm/aaaa',
  },
  en: {
    open: 'Open calendar',
    clear: 'Clear',
    today: 'Today',
    thisMonth: 'This month',
    previousYear: 'Previous year',
    nextYear: 'Next year',
    year: 'Year',
    datePlaceholder: 'mm/dd/yyyy',
    monthPlaceholder: 'mm/yyyy',
  },
} satisfies Record<Locale, Record<string, string>>;

const pad = (value: number) => String(value).padStart(2, '0');
const toIso = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const fromIso = (iso: string): Date | undefined => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return undefined;
  const date = new Date(+match[1], +match[2] - 1, +match[3]);
  return date.getFullYear() === +match[1] && date.getMonth() === +match[2] - 1 && date.getDate() === +match[3] ? date : undefined;
};

// Só dígitos, com as barras no lugar: "__/__/____" ou "__/____".
const maskDigits = (value: string, groups: number[]) => {
  const digits = value.replace(/\D/g, '').slice(0, groups.reduce((sum, size) => sum + size, 0));
  const parts: string[] = [];
  let start = 0;
  for (const size of groups) {
    if (start >= digits.length) break;
    parts.push(digits.slice(start, start + size));
    start += size;
  }
  return parts.join('/');
};

const dateToText = (iso: string, locale: Locale) => {
  const date = fromIso(iso);
  if (!date) return '';
  const [day, month, year] = [pad(date.getDate()), pad(date.getMonth() + 1), String(date.getFullYear()).padStart(4, '0')];
  return locale === 'en' ? `${month}/${day}/${year}` : `${day}/${month}/${year}`;
};

const textToDate = (text: string, locale: Locale): string => {
  if (!text) return '';
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  if (!match) return INVALID_DATE;
  const [first, second, year] = [match[1], match[2], match[3]];
  const iso = locale === 'en' ? `${year}-${first}-${second}` : `${year}-${second}-${first}`;
  return fromIso(iso) && +year > 0 ? iso : INVALID_DATE;
};

const monthToText = (value: string) => (/^\d{4}-\d{2}$/.test(value) ? `${value.slice(5)}/${value.slice(0, 4)}` : '');
const textToMonth = (text: string): string => {
  if (!text) return '';
  const match = /^(\d{2})\/(\d{4})$/.exec(text);
  return match && +match[1] >= 1 && +match[1] <= 12 && +match[2] > 0 ? `${match[2]}-${match[1]}` : INVALID_DATE;
};

const CalendarIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
    <path d="M3.5 9.5h17M8 3v4M16 3v4" />
  </svg>
);

const Chevron = ({ direction }: { direction: 'left' | 'right' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={direction === 'left' ? 'm15 6-6 6 6 6' : 'm9 6 6 6-6 6'} />
  </svg>
);

/*
 * Lista de mês ou de ano no topo do calendário. Substitui o <select> do
 * navegador, que não aceita estilo quando aberto: botão arredondado, lista
 * branca de altura fixa com rolagem, item escolhido em azul-marinho e o atual
 * com contorno amarelo. Teclado: setas, Home/End, Enter e Esc.
 */
type ListboxOption = { value: number; label: string; disabled?: boolean };

function Listbox({
  value,
  options,
  onChange,
  label,
  currentValue,
  disabled,
}: {
  value: number;
  options: ListboxOption[];
  onChange: (value: number) => void;
  label?: string;
  // O "atual" (este mês ou este ano) ganha o contorno amarelo.
  currentValue?: number;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(value);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const selected = options.find((option) => option.value === value);
  const enabled = options.filter((option) => !option.disabled);

  // Ao abrir: o item escolhido aparece no meio da lista, e a lista recebe o foco.
  useEffect(() => {
    if (!open) return;
    setActive(value);
    const list = listRef.current;
    const item = list?.querySelector<HTMLElement>(`[data-value="${value}"]`);
    if (list && item) {
      // Posiciona na hora (sem a rolagem suave), já com o escolhido no meio.
      list.style.scrollBehavior = 'auto';
      list.scrollTop = item.offsetTop - list.clientHeight / 2 + item.offsetHeight / 2;
      requestAnimationFrame(() => list.style.removeProperty('scroll-behavior'));
    }
    list?.focus({ preventScroll: true });
    const close = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open, value]);

  // O item ativo (teclado) fica sempre visível.
  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector<HTMLElement>(`[data-value="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active, open]);

  const choose = (next: number) => {
    onChange(next);
    setOpen(false);
    buttonRef.current?.focus();
  };
  const move = (step: number) => {
    const index = enabled.findIndex((option) => option.value === active);
    const next = enabled[Math.min(enabled.length - 1, Math.max(0, (index < 0 ? 0 : index) + step))];
    if (next) setActive(next.value);
  };

  return (
    <div className={`inv-listbox${open ? ' is-open' : ''}`} ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className="inv-listbox__button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={label ? `${label}: ${selected?.label ?? ''}` : undefined}
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
      >
        <span>{selected?.label}</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          tabIndex={-1}
          aria-label={label}
          aria-activedescendant={`${listId}-${active}`}
          className="inv-listbox__list"
          onKeyDown={(event) => {
            const keys: Record<string, () => void> = {
              ArrowDown: () => move(1),
              ArrowUp: () => move(-1),
              PageDown: () => move(5),
              PageUp: () => move(-5),
              Home: () => enabled[0] && setActive(enabled[0].value),
              End: () => enabled.length && setActive(enabled[enabled.length - 1].value),
              Enter: () => choose(active),
              ' ': () => choose(active),
              // Esc fecha só a lista, não o calendário inteiro.
              Escape: () => {
                setOpen(false);
                buttonRef.current?.focus();
              },
              Tab: () => setOpen(false),
            };
            const action = keys[event.key];
            if (!action) return;
            if (event.key !== 'Tab') event.preventDefault();
            event.stopPropagation();
            action();
          }}
        >
          {options.map((option) => (
            <li
              key={option.value}
              id={`${listId}-${option.value}`}
              role="option"
              data-value={option.value}
              aria-selected={option.value === value}
              aria-disabled={option.disabled || undefined}
              className={[
                'inv-listbox__option',
                option.value === value ? 'is-selected' : '',
                option.value === active ? 'is-active' : '',
                option.value === currentValue ? 'is-current' : '',
              ].join(' ')}
              onPointerEnter={() => !option.disabled && setActive(option.value)}
              onClick={() => !option.disabled && choose(option.value)}
            >
              {option.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* As listas de mês e ano do calendário de dias usam a Listbox acima. */
function CalendarDropdown(props: DropdownProps) {
  const today = new Date();
  const isYear = props.options?.some((option) => option.value > 11) ?? false;
  return (
    <Listbox
      value={Number(props.value)}
      options={props.options ?? []}
      label={props['aria-label']}
      disabled={props.disabled}
      currentValue={isYear ? today.getFullYear() : undefined}
      onChange={(next) => props.onChange?.({ target: { value: String(next) } } as ChangeEvent<HTMLSelectElement>)}
    />
  );
}

type FieldProps = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  locale: Locale;
  // Classe do campo de texto (cada tela mantém o seu estilo de campo).
  inputClassName: string;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  invalid?: boolean;
  describedBy?: string;
  autoComplete?: string;
};

/* Campo + botão + caixa flutuante, comum aos dois seletores. */
function PickerShell({
  props,
  text,
  setText,
  emit,
  maxLength,
  placeholder,
  open,
  setOpen,
  children,
}: {
  props: FieldProps;
  text: string;
  setText: (text: string) => void;
  emit: (text: string) => void;
  maxLength: number;
  placeholder: string;
  open: boolean;
  setOpen: (open: boolean) => void;
  children: ReactNode;
}) {
  const t = TEXTS[props.locale];
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      {/* A caixa se alinha ao campo inteiro, não só ao botão. */}
      <Popover.Anchor asChild>
      <div className="inv-date">
        <input
          id={props.id}
          className={`${props.inputClassName} inv-date__input`}
          inputMode="numeric"
          autoComplete={props.autoComplete ?? 'off'}
          maxLength={maxLength}
          placeholder={props.placeholder ?? placeholder}
          value={text}
          disabled={props.disabled}
          aria-required={props.required || undefined}
          aria-invalid={props.invalid || undefined}
          aria-describedby={props.describedBy}
          onChange={(event) => {
            const next = event.target.value;
            setText(next);
            emit(next);
          }}
        />
        <Popover.Trigger asChild>
          <button type="button" className="inv-date__trigger" aria-label={t.open} disabled={props.disabled}>
            <CalendarIcon />
          </button>
        </Popover.Trigger>
      </div>
      </Popover.Anchor>
      <Popover.Portal>
        <Popover.Content
          className="inv-calendar"
          align="end"
          sideOffset={8}
          collisionPadding={12}
          aria-label={t.open}
          // Com a lista de mês ou ano aberta, o Esc fecha só a lista (ela trata a tecla).
          onEscapeKeyDown={(event) => {
            if ((event.currentTarget as HTMLElement | null)?.querySelector?.('.inv-listbox.is-open') || document.querySelector('.inv-calendar .inv-listbox.is-open')) {
              event.preventDefault();
            }
          }}
        >
          {children}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

/* ---------------------------------------------------------------- Dia */

export function DateField(props: FieldProps & { min?: string; max?: string }) {
  const { value, onChange, locale, min, max } = props;
  const t = TEXTS[locale];
  const [text, setText] = useState(() => dateToText(value, locale));
  const [open, setOpen] = useState(false);
  const selected = fromIso(value);
  const minDate = min ? fromIso(min) : undefined;
  const maxDate = max ? fromIso(max) : undefined;
  const today = new Date();
  const [month, setMonth] = useState<Date>(() => selected ?? maxDate ?? today);

  // Valor trocado por fora (ex.: cadastro carregado): o texto acompanha.
  useEffect(() => {
    if (value === INVALID_DATE) return;
    if (textToDate(text, locale) !== value) setText(dateToText(value, locale));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, locale]);

  // Ao abrir, o calendário mostra o mês da data escolhida.
  useEffect(() => {
    if (open) setMonth(selected ?? maxDate ?? today);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const choose = (date: Date | undefined) => {
    const iso = date ? toIso(date) : '';
    setText(dateToText(iso, locale));
    onChange(iso);
    setOpen(false);
  };
  const todayAllowed = (!minDate || today >= minDate) && (!maxDate || toIso(today) <= toIso(maxDate));

  return (
    <PickerShell
      props={props}
      text={text}
      setText={(next) => setText(maskDigits(next, [2, 2, 4]))}
      emit={(next) => onChange(textToDate(maskDigits(next, [2, 2, 4]), locale))}
      maxLength={10}
      placeholder={t.datePlaceholder}
      open={open}
      setOpen={setOpen}
    >
      <DayPicker
        mode="single"
        locale={locale === 'en' ? enUS : ptBR}
        selected={selected}
        onSelect={choose}
        month={month}
        onMonthChange={setMonth}
        captionLayout="dropdown"
        startMonth={minDate ?? new Date(1920, 0)}
        endMonth={maxDate ?? new Date(today.getFullYear() + 10, 11)}
        disabled={[...(minDate ? [{ before: minDate }] : []), ...(maxDate ? [{ after: maxDate }] : [])]}
        showOutsideDays
        autoFocus
        components={{ Dropdown: CalendarDropdown }}
      />
      <div className="inv-calendar__footer">
        <button type="button" className="inv-calendar__clear" onClick={() => choose(undefined)}>
          {t.clear}
        </button>
        <button type="button" className="inv-calendar__today" disabled={!todayAllowed} onClick={() => choose(today)}>
          {t.today}
        </button>
      </div>
    </PickerShell>
  );
}

/* ---------------------------------------------------------------- Mês */

export function MonthField(props: FieldProps) {
  const { value, onChange, locale } = props;
  const t = TEXTS[locale];
  const [text, setText] = useState(() => monthToText(value));
  const [open, setOpen] = useState(false);
  const now = new Date();
  const selectedYear = /^\d{4}-\d{2}$/.test(value) ? +value.slice(0, 4) : undefined;
  const selectedMonth = selectedYear !== undefined ? +value.slice(5) : undefined;
  const [year, setYear] = useState(selectedYear ?? now.getFullYear());
  const monthNames = useMemo(() => {
    const format = new Intl.DateTimeFormat(locale, { month: 'short' });
    return Array.from({ length: 12 }, (_, index) => format.format(new Date(2000, index, 1)).replace('.', ''));
  }, [locale]);
  const years = useMemo(() => {
    const last = now.getFullYear() + 5;
    return Array.from({ length: last - 1970 + 1 }, (_, index) => last - index);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (value === INVALID_DATE) return;
    if (textToMonth(text) !== value) setText(monthToText(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  useEffect(() => {
    if (open) setYear(selectedYear ?? now.getFullYear());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const choose = (next: string) => {
    setText(monthToText(next));
    onChange(next);
    setOpen(false);
  };

  return (
    <PickerShell
      props={props}
      text={text}
      setText={(next) => setText(maskDigits(next, [2, 4]))}
      emit={(next) => onChange(textToMonth(maskDigits(next, [2, 4])))}
      maxLength={7}
      placeholder={t.monthPlaceholder}
      open={open}
      setOpen={setOpen}
    >
      <div className="inv-months">
        <div className="inv-months__header">
          <button type="button" className="inv-months__nav" aria-label={t.previousYear} onClick={() => setYear((y) => y - 1)}>
            <Chevron direction="left" />
          </button>
          <Listbox
            value={year}
            label={t.year}
            currentValue={now.getFullYear()}
            options={(years.includes(year) ? years : [year, ...years]).map((option) => ({ value: option, label: String(option) }))}
            onChange={setYear}
          />
          <button type="button" className="inv-months__nav" aria-label={t.nextYear} onClick={() => setYear((y) => y + 1)}>
            <Chevron direction="right" />
          </button>
        </div>
        <div className="inv-months__grid">
          {monthNames.map((name, index) => {
            const isSelected = year === selectedYear && index + 1 === selectedMonth;
            const isCurrent = year === now.getFullYear() && index === now.getMonth();
            return (
              <button
                key={name}
                type="button"
                className={`inv-months__month${isSelected ? ' is-selected' : ''}${isCurrent ? ' is-current' : ''}`}
                aria-pressed={isSelected}
                autoFocus={isSelected}
                onClick={() => choose(`${year}-${pad(index + 1)}`)}
              >
                {name}
              </button>
            );
          })}
        </div>
      </div>
      <div className="inv-calendar__footer">
        <button type="button" className="inv-calendar__clear" onClick={() => choose('')}>
          {t.clear}
        </button>
        <button type="button" className="inv-calendar__today" onClick={() => choose(`${now.getFullYear()}-${pad(now.getMonth() + 1)}`)}>
          {t.thisMonth}
        </button>
      </div>
    </PickerShell>
  );
}
