import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ComponentProps, ReactNode } from 'react';
import type { DashboardFormTranslations, DashboardTranslations } from '../../i18n/translations';
import type { Locale } from '../../i18n/config';
import MemberProfileForm from './MemberProfileForm';
import { DateField, INVALID_DATE } from '../ui/date-picker';
import type { Collection } from '../../lib/adminApi';
import { createEntry, deleteEntry, mensagemDeErro, updateEntry, uploadImage } from '../../lib/adminApi';
import { mediaUrl, type StrapiMediaEntity } from '../../lib/strapi';
import type { StrapiEventEntity, StrapiMemberEntity, StrapiProjectEntity } from '../../lib/strapi';
import { BUTTON_DANGER, BUTTON_PRIMARY, BUTTON_SECONDARY, CARD_CLASSES, FOCUS_RING, INPUT_CLASSES, ROW } from './dashboardUi';

/**
 * Cadastros da área de integrantes: criar, editar e excluir projetos, pessoas e
 * compromissos. É a única origem do conteúdo do site — cada registro salvo aqui
 * ganha um id (documentId do Strapi), exibido na lista e usado pelas páginas
 * públicas para ligar projeto e pessoa.
 */

type FieldKind =
  | 'text'
  | 'textarea'
  | 'number'
  | 'date'
  | 'datetime'
  | 'checkbox'
  | 'select'
  | 'lines'
  | 'image'
  | 'relationOne'
  | 'relationMany';

interface FieldDef {
  name: string;
  kind: FieldKind;
  required?: boolean;
  // Campos de texto do conteúdo têm par em inglês (<name>En), opcional.
  translatable?: boolean;
  options?: Array<{ value: string; label: string }>;
  hint?: string;
  // Limites de um campo numérico.
  min?: number;
  max?: number;
  // Só aparece quando a condição vale para os valores atuais (ex.: campos de ex-integrante).
  visibleWhen?: (values: Record<string, unknown>) => boolean;
  // Ocupa a linha inteira do grid.
  wide?: boolean;
}

type FieldValue = string | boolean | string[] | File | null;
type FormValues = Record<string, FieldValue>;

// Valor de um campo de imagem quando a pessoa pediu para tirar a atual.
const SEM_IMAGEM = 'remover';
// O mesmo limite do servidor (ver config/plugins.ts no backend).
const IMAGEM_MAX_BYTES = 10 * 1024 * 1024;
// Acima disto, procurar rolando a lista deixa de ser razoável.
const LINHAS_SEM_BUSCA = 8;
const semAcento = (texto: string) => texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();




// Texto multilinha → lista, e vice-versa (destaques do projeto).
const linesToArray = (value: string): string[] =>
  value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

// "rótulo|url" por linha → links do integrante.
const linesToLinks = (value: string) =>
  linesToArray(value).map((line) => {
    const [label, href] = line.split('|').map((part) => part?.trim() ?? '');
    return { kind: 'other' as const, label: label || href, href: href || undefined };
  });

const linksToLines = (value: unknown): string =>
  Array.isArray(value)
    ? value
        .map((item) => {
          const link = item as { label?: string; href?: string };
          return link?.label ? `${link.label}|${link.href ?? ''}` : '';
        })
        .filter(Boolean)
        .join('\n')
    : '';

const arrayToLines = (value: unknown): string =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string').join('\n') : '';

// "2026-03-14T17:00:00.000Z" → "2026-03-14T14:00" (formato do input datetime-local, no fuso local).
const toDateTimeInput = (value?: string | null): string => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};

interface EntityRow {
  documentId: string;
  label: string;
  // Segunda linha: o que distingue registros de mesmo nome (a data do compromisso).
  detail?: string;
  // Selo de situação da submissão (pendente/aprovado/recusado).
  badge?: ReactNode;
  // Parecer deixado pela auditoria, quando houver.
  note?: string;
}

interface ManagePanelProps {
  locale?: Locale;
  collection: Collection;
  labels: DashboardTranslations['manage'];
  formLabels: DashboardFormTranslations;
  stateLabels: DashboardTranslations['states'];
  fields: FieldDef[];
  rows: EntityRow[];
  // Entidade crua do Strapi, para preencher o formulário na edição.
  entityById: Map<string, Record<string, unknown>>;
  jwt: string;
  onChanged: () => void;
  // Falso quando a pessoa já tem o registro que podia criar (o próprio perfil).
  canCreate?: boolean;
  // Aviso exibido acima da lista (ex.: "você vê apenas o que enviou").
  scopeHint?: string;
  // Sem caixa nem título próprio: usado dentro das abas de Cadastros.
  bare?: boolean;
  submitLabel?: string;
  // Host: salvar já publica, e guardar como pendente é a outra opção.
  canPublish?: boolean;
  // Cadastro de pessoa: o Host cadastra quem ainda não mandou foto.
  photoRequired?: boolean;
}

function initialValues(fields: FieldDef[], entity?: Record<string, unknown>): FormValues {
  const values: FormValues = {};

  for (const field of fields) {
    const raw = entity?.[field.name];

    switch (field.kind) {
      case 'checkbox':
        values[field.name] = Boolean(raw);
        break;
      case 'lines':
        values[field.name] = field.name === 'links' ? linksToLines(raw) : arrayToLines(raw);
        break;
      case 'datetime':
        values[field.name] = toDateTimeInput(raw as string | null);
        break;
      case 'image':
        values[field.name] = null;
        break;
      case 'relationOne': {
        const relation = raw as { documentId?: string } | null | undefined;
        values[field.name] = relation?.documentId ?? '';
        break;
      }
      case 'relationMany': {
        const relations = (raw as Array<{ documentId: string }> | null | undefined) ?? [];
        values[field.name] = relations.map((item) => item.documentId);
        break;
      }
      case 'select':
        /*
         * Cadastro novo começa na primeira opção, não em branco. Uma lista
         * vazia envia null, e um campo obrigatório no servidor (a área e o
         * nível de um curso, por exemplo) devolve 400 — erro que a pessoa não
         * tem como adivinhar olhando um formulário aparentemente preenchido.
         */
        values[field.name] =
          raw === null || raw === undefined ? (field.options?.[0]?.value ?? '') : String(raw);
        break;
      default:
        values[field.name] = raw === null || raw === undefined ? '' : String(raw);
    }

    if (field.translatable) {
      const english = entity?.[`${field.name}En`];
      values[`${field.name}En`] =
        field.kind === 'lines' ? arrayToLines(english) : english === null || english === undefined ? '' : String(english);
    }
  }

  return values;
}

async function buildPayload(fields: FieldDef[], values: FormValues, jwt: string): Promise<Record<string, unknown>> {
  const payload: Record<string, unknown> = {};

  for (const field of fields) {
    const value = values[field.name];

    switch (field.kind) {
      case 'checkbox':
        payload[field.name] = Boolean(value);
        break;
      case 'number':
        payload[field.name] = value === '' ? null : Number(value);
        break;
      case 'date':
      case 'text':
      case 'textarea':
      case 'select':
        payload[field.name] = value === '' ? null : String(value);
        break;
      case 'datetime':
        payload[field.name] = value === '' ? null : new Date(String(value)).toISOString();
        break;
      case 'lines':
        payload[field.name] = field.name === 'links' ? linesToLinks(String(value)) : linesToArray(String(value));
        break;
      case 'image':
        // Só envia quando um arquivo novo foi escolhido; caso contrário mantém a imagem atual.
        if (value instanceof File) payload[field.name] = await uploadImage(value, jwt);
        else if (value === SEM_IMAGEM) payload[field.name] = null;
        break;
      case 'relationOne':
        payload[field.name] = { set: value ? [String(value)] : [] };
        break;
      case 'relationMany':
        payload[field.name] = { set: Array.isArray(value) ? value : [] };
        break;
    }

    if (field.translatable) {
      const english = values[`${field.name}En`];
      const key = `${field.name}En`;
      payload[key] =
        field.kind === 'lines' ? linesToArray(String(english ?? '')) : english === '' ? null : String(english ?? '');
    }
  }

  return payload;
}

/*
 * Data e hora (eventos): o dia vem do seletor de datas do site e a hora fica num
 * campo ao lado. O valor continua "AAAA-MM-DDTHH:mm", como no campo do navegador.
 */
function DateTimeField({ id, value, onChange, locale }: { id: string; value: string; onChange: (next: string) => void; locale: Locale }) {
  const [time, setTime] = useState(() => value.slice(11, 16));
  const date = value.slice(0, 10);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_8rem] gap-2">
      <DateField
        id={id}
        locale={locale}
        inputClassName={INPUT_CLASSES}
        value={date}
        onChange={(next) => onChange(next && next !== INVALID_DATE ? `${next}T${time || '00:00'}` : '')}
      />
      <input
        type="time"
        aria-label={locale === 'en' ? 'Time' : 'Horário'}
        value={time}
        onChange={(event) => {
          setTime(event.currentTarget.value);
          if (date) onChange(`${date}T${event.currentTarget.value || '00:00'}`);
        }}
        className={INPUT_CLASSES}
      />
    </div>
  );
}

// Escolher, conferir e tirar a imagem: antes ela só aparecia depois de salva.
function ImageField({
  id,
  value,
  current,
  onChange,
  labels,
}: {
  id: string;
  value: FieldValue;
  current?: string;
  onChange: (next: FieldValue) => void;
  labels: DashboardTranslations['manage'];
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [invalida, setInvalida] = useState(false);
  const [local, setLocal] = useState<string | undefined>();
  useEffect(() => {
    if (!(value instanceof File)) return setLocal(undefined);
    const url = URL.createObjectURL(value);
    setLocal(url);
    return () => URL.revokeObjectURL(url);
  }, [value]);
  const mostrada = local ?? (value === SEM_IMAGEM ? undefined : current);

  return (
    <div className="flex flex-col gap-2">
      {mostrada && (
        <img src={mostrada} alt="" className="aspect-video w-full max-w-xs rounded-xl border border-[#202863]/10 bg-[#f4f6fb] object-cover" />
      )}
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept="image/*"
        aria-describedby={invalida ? `${id}-erro` : undefined}
        onChange={(event) => {
          const arquivo = event.currentTarget.files?.[0] ?? null;
          const recusada = !!arquivo && (!arquivo.type.startsWith('image/') || arquivo.size > IMAGEM_MAX_BYTES);
          setInvalida(recusada);
          if (recusada) event.currentTarget.value = '';
          onChange(recusada ? null : arquivo);
        }}
        className="w-full min-w-0 text-sm text-[#40527a] file:mr-3 file:rounded-full file:border-0 file:bg-[#dfe9ff] file:px-4 file:py-2 file:text-sm file:font-semibold file:text-[#202863]"
      />
      {invalida && (
        <p id={`${id}-erro`} role="alert" className="text-xs font-medium text-[#a63b32]">
          {labels.imageInvalid}
        </p>
      )}
      {mostrada && (
        <button
          type="button"
          onClick={() => {
            if (inputRef.current) inputRef.current.value = '';
            onChange(current ? SEM_IMAGEM : null);
          }}
          className={`${BUTTON_DANGER} self-start`}
        >
          {labels.removeImageLabel}
        </button>
      )}
    </div>
  );
}

function Field({
  field,
  label,
  value,
  onChange,
  labels,
  locale,
  currentImage,
}: {
  field: FieldDef;
  label: string;
  value: FieldValue;
  onChange: (next: FieldValue) => void;
  labels: DashboardTranslations['manage'];
  locale: Locale;
  currentImage?: string;
}) {
  const id = `${field.name}-${label.replace(/\s+/g, '-').toLowerCase()}`;

  if (field.kind === 'checkbox') {
    return (
      <label className="flex items-center gap-3 text-sm font-semibold text-[#101d70]" htmlFor={id}>
        <input
          id={id}
          type="checkbox"
          checked={Boolean(value)}
          onChange={(event) => onChange(event.currentTarget.checked)}
          className="h-4 w-4 rounded border-[#202863]/30 text-[#2f6be6] focus:ring-[#2f6be6]"
        />
        {label}
      </label>
    );
  }

  /*
   * Várias pessoas: uma caixa para cada uma. A lista nativa de seleção múltipla
   * desmarcava todo mundo a cada clique sem Ctrl — a equipe do projeto virava
   * uma pessoa só, e ninguém percebia antes de salvar.
   */
  if (field.kind === 'relationMany') {
    const escolhidos = Array.isArray(value) ? value : [];
    return (
      <fieldset className="flex min-w-0 flex-col gap-1.5">
        <legend className="mb-1.5 text-[0.7rem] font-bold uppercase tracking-[0.12em] text-[#5a6a92]">{label}</legend>
        <div className="max-h-48 overflow-y-auto rounded-xl border border-[#202863]/15 bg-white p-1.5">
          {field.options?.map((option) => (
            <label
              key={option.value}
              className="flex min-h-9 cursor-pointer items-center gap-3 rounded-lg px-2.5 py-1.5 text-sm text-[#101d70] hover:bg-[#f4f6fb]"
            >
              <input
                type="checkbox"
                checked={escolhidos.includes(option.value)}
                onChange={(event) =>
                  onChange(
                    event.currentTarget.checked
                      ? [...escolhidos, option.value]
                      : escolhidos.filter((escolhido) => escolhido !== option.value),
                  )
                }
                className="h-4 w-4 shrink-0 rounded border-[#202863]/30 text-[#2f6be6] focus:ring-[#2f6be6]"
              />
              {option.label}
            </label>
          ))}
        </div>
      </fieldset>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[0.7rem] font-bold uppercase tracking-[0.12em] text-[#5a6a92]">
        {label}
        {field.required && <span className="ml-1 font-medium normal-case text-[#c0483f]">({labels.requiredLabel})</span>}
      </label>

      {field.kind === 'textarea' && (
        <textarea
          id={id}
          rows={4}
          value={String(value ?? '')}
          onChange={(event) => onChange(event.currentTarget.value)}
          className={INPUT_CLASSES}
        />
      )}

      {field.kind === 'lines' && (
        <>
          <textarea
            id={id}
            rows={3}
            value={String(value ?? '')}
            onChange={(event) => onChange(event.currentTarget.value)}
            className={INPUT_CLASSES}
          />
          {field.hint && <p className="text-xs text-[#5a6a92]">{field.hint}</p>}
        </>
      )}

      {field.kind === 'select' && (
        <select
          id={id}
          value={String(value ?? '')}
          onChange={(event) => onChange(event.currentTarget.value)}
          className={INPUT_CLASSES}
        >
          {field.options?.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}

      {field.kind === 'relationOne' && (
        <select
          id={id}
          value={String(value ?? '')}
          onChange={(event) => onChange(event.currentTarget.value)}
          className={INPUT_CLASSES}
        >
          <option value="">{labels.noneLabel}</option>
          {field.options?.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}

      {field.kind === 'image' && (
        <ImageField id={id} value={value} current={currentImage} onChange={onChange} labels={labels} />
      )}

      {field.kind === 'date' && (
        <DateField
          id={id}
          locale={locale}
          inputClassName={INPUT_CLASSES}
          value={String(value ?? '')}
          // Data incompleta conta como vazia, como fazia o campo do navegador.
          onChange={(next) => onChange(next === INVALID_DATE ? '' : next)}
        />
      )}

      {field.kind === 'datetime' && (
        <DateTimeField id={id} locale={locale} value={String(value ?? '')} onChange={onChange} />
      )}

      {(field.kind === 'text' || field.kind === 'number') && (
        <input
          id={id}
          type={field.kind === 'number' ? 'number' : 'text'}
          min={field.min}
          max={field.max}
          value={String(value ?? '')}
          onChange={(event) => onChange(event.currentTarget.value)}
          className={INPUT_CLASSES}
        />
      )}
    </div>
  );
}

export default function ManagePanel({
  locale = 'en',
  collection,
  labels,
  formLabels,
  stateLabels,
  fields,
  rows,
  entityById,
  jwt,
  onChanged,
  canCreate = true,
  scopeHint,
  bare = false,
  submitLabel,
  canPublish = false,
  photoRequired,
}: ManagePanelProps) {
  // null = formulário fechado; '' = criando; documentId = editando aquele registro.
  const [editing, setEditing] = useState<string | null>(null);
  const [values, setValues] = useState<FormValues>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // A versão em inglês fica recolhida: é opcional e não pode competir com o cadastro principal.
  const [englishOpen, setEnglishOpen] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  const visibleFields = fields.filter((field) => !field.visibleWhen || field.visibleWhen(values));
  const translatableFields = visibleFields.filter((field) => field.translatable);

  const [busca, setBusca] = useState('');
  const linhas = useMemo(() => {
    const termo = semAcento(busca.trim());
    return termo ? rows.filter((row) => semAcento(`${row.label} ${row.detail ?? ''}`).includes(termo)) : rows;
  }, [busca, rows]);
  // O formulário abre no alto da lista: quem clicou em "Editar" lá embaixo é levado até ele.
  const formRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (editing === null) return;
    const alvo = formRef.current;
    alvo?.scrollIntoView({ behavior: shouldReduceMotion ? 'auto' : 'smooth', block: 'start' });
    alvo?.querySelector<HTMLElement>('input:not([type=file]), textarea, select')?.focus({ preventScroll: true });
  }, [editing, shouldReduceMotion]);

  const registro = editing ? entityById.get(editing) : undefined;
  // Quem já está no ar continua no ar ao ser editado: só se decide publicar o que não está.
  const decidePublicar = canPublish && registro?.submissionStatus !== 'approved';

  const openForm = (documentId: string) => {
    setError(null);
    setEditing(documentId);
    setValues(initialValues(fields, documentId ? entityById.get(documentId) : undefined));
  };

  const closeForm = () => {
    setEditing(null);
    setValues({});
  };

  const handleSubmit: NonNullable<ComponentProps<'form'>['onSubmit']> = async (event) => {
    event.preventDefault();
    if (editing === null) return;

    // O servidor recusaria de qualquer jeito, só que em inglês e sem o rótulo.
    const faltando = visibleFields
      .filter((field) => field.required && !String(values[field.name] ?? '').trim())
      .map((field) => formLabels.fields[field.name] ?? field.name);
    if (faltando.length > 0) {
      setError(labels.requiredError.replace('{fields}', faltando.join(', ')));
      return;
    }

    const foraDoLimite = visibleFields.find((field) => {
      const valor = values[field.name];
      if (field.kind !== 'number' || valor === '' || valor === undefined) return false;
      const numero = Number(valor);
      return Number.isNaN(numero) || numero < (field.min ?? -Infinity) || numero > (field.max ?? Infinity);
    });
    if (foraDoLimite) {
      setError(
        labels.rangeError
          .replace('{field}', formLabels.fields[foraDoLimite.name] ?? foraDoLimite.name)
          .replace('{min}', String(foraDoLimite.min ?? '—'))
          .replace('{max}', String(foraDoLimite.max ?? '—')),
      );
      return;
    }
    const botao = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;

    setBusy(true);
    setError(null);

    try {
      const payload = await buildPayload(fields, values, jwt);
      if (decidePublicar) payload.submissionStatus = botao?.value === 'pending' ? 'pending' : 'approved';
      if (editing === '') {
        await createEntry(collection, payload, jwt);
      } else {
        await updateEntry(collection, editing, payload, jwt);
      }
      closeForm();
      onChanged();
    } catch (submitError) {
      setError(mensagemDeErro(stateLabels.saveError, submitError));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async ({ documentId, label }: EntityRow) => {
    // O nome na pergunta: com a lista cheia, é fácil ter clicado na linha vizinha.
    if (!window.confirm(`${label}\n\n${formLabels.confirmDelete}`)) return;

    setBusy(true);
    setError(null);

    try {
      await deleteEntry(collection, documentId, jwt);
      if (editing === documentId) closeForm();
      onChanged();
    } catch (deleteError) {
      setError(mensagemDeErro(stateLabels.deleteError, deleteError));
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className={bare ? '' : `${CARD_CLASSES} p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {bare ? <span /> : <h3 className="text-base font-bold text-[#101d70]">{formLabels.heading}</h3>}
        {canCreate && (
          <button type="button" onClick={() => openForm('')} className={BUTTON_PRIMARY}>
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
              <path strokeLinecap="round" d="M12 5v14M5 12h14" />
            </svg>
            {formLabels.newLabel}
          </button>
        )}
      </div>

      {scopeHint && <p className="mt-2 text-xs text-[#5a6a92]">{scopeHint}</p>}

      {/* Com o formulário fechado, o erro de uma exclusão não tinha onde aparecer. */}
      {error && (editing === null || collection === 'members') && (
        <p className="mt-4 rounded-lg bg-[#fdeeed] px-4 py-3 text-sm font-medium text-[#a63b32]" role="alert">
          {error}
        </p>
      )}

      <div ref={formRef} className="scroll-mt-28">
      <AnimatePresence initial={false}>
        {editing !== null && collection === 'members' && (
          <motion.div key={`member-${editing}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <MemberProfileForm locale={locale} entity={editing ? entityById.get(editing) : undefined} fields={fields} jwt={jwt} labels={labels} savingLabel={stateLabels.saving} submitLabel={submitLabel} canPublish={decidePublicar} photoRequired={photoRequired}
              onSaved={() => { closeForm(); onChanged(); }} onCancel={closeForm} />
          </motion.div>
        )}
        {editing !== null && collection !== 'members' && (
          <motion.form
            onSubmit={handleSubmit}
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, height: 'auto' }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={{ duration: shouldReduceMotion ? 0.12 : 0.28, ease: 'easeOut' }}
            className="overflow-hidden"
          >
            <div className="mt-5 grid gap-4 rounded-2xl border border-[#202863]/10 bg-white/70 p-5 sm:grid-cols-2">
              {visibleFields.map((field) => (
                // Com o registro na chave, horário e arquivo escolhidos não passam de um para o outro.
                <div key={`${editing}-${field.name}`} className={field.kind === 'textarea' || field.wide ? 'sm:col-span-2' : undefined}>
                  <Field
                    field={field}
                    label={formLabels.fields[field.name] ?? field.name}
                    value={values[field.name] ?? ''}
                    onChange={(next) => setValues((current) => ({ ...current, [field.name]: next }))}
                    labels={labels}
                    locale={locale}
                    currentImage={field.kind === 'image' ? mediaUrl(registro?.[field.name] as StrapiMediaEntity | null) || undefined : undefined}
                  />
                </div>
              ))}

              {translatableFields.length > 0 && (
                <div className="sm:col-span-2">
                  <button
                    type="button"
                    aria-expanded={englishOpen}
                    onClick={() => setEnglishOpen((open) => !open)}
                    className={`inline-flex items-center gap-2 rounded-full px-1 py-1 text-xs font-bold text-[#5a6a92] transition-colors hover:text-[#202863] ${FOCUS_RING}`}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className={`h-3.5 w-3.5 transition-transform duration-200 ${englishOpen ? 'rotate-90' : ''}`}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      aria-hidden="true"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="m9 6 6 6-6 6" />
                    </svg>
                    {labels.englishGroup}
                  </button>
                  <AnimatePresence initial={false}>
                    {englishOpen && (
                      <motion.div
                        initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                        animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, height: 'auto' }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                        transition={{ duration: shouldReduceMotion ? 0.12 : 0.26, ease: 'easeOut' }}
                        className="overflow-hidden"
                      >
                        <div className="mt-3 grid gap-4 border-t border-[#202863]/10 pt-4 sm:grid-cols-2">
                          {translatableFields.map((field) => (
                            <div key={`${field.name}En`} className={field.kind === 'textarea' ? 'sm:col-span-2' : undefined}>
                              <Field
                                field={{ ...field, required: false, translatable: false }}
                                label={`${formLabels.fields[field.name] ?? field.name} ${labels.englishSuffix}`}
                                value={values[`${field.name}En`] ?? ''}
                                onChange={(next) => setValues((current) => ({ ...current, [`${field.name}En`]: next }))}
                                labels={labels}
                                locale={locale}
                              />
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </div>

            {error && (
              <p className="mt-4 rounded-lg bg-[#fdeeed] px-4 py-3 text-sm font-medium text-[#a63b32]" role="alert">
                {error}
              </p>
            )}

            <div className="mt-5 flex flex-wrap gap-3">
              <button type="submit" disabled={busy} className={BUTTON_PRIMARY}>
                {busy && (
                  <span
                    className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                )}
                {busy ? stateLabels.saving : (decidePublicar ? labels.publishLabel : (submitLabel ?? labels.saveLabel))}
              </button>
              {decidePublicar && (
                <button type="submit" value="pending" disabled={busy} className={BUTTON_SECONDARY}>
                  {labels.savePendingLabel}
                </button>
              )}
              <button type="button" onClick={closeForm} className={BUTTON_SECONDARY}>
                {labels.cancelLabel}
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
      </div>

      {rows.length > LINHAS_SEM_BUSCA && (
        <input
          type="search"
          value={busca}
          onChange={(event) => setBusca(event.currentTarget.value)}
          aria-label={`${labels.searchLabel}: ${formLabels.heading}`}
          placeholder={labels.searchLabel}
          className={`${INPUT_CLASSES} mt-4 sm:max-w-sm`}
        />
      )}

      {rows.length === 0 ? (
        <p className="py-6 text-sm text-slate-500">{formLabels.emptyState}</p>
      ) : linhas.length === 0 ? (
        <p className="py-6 text-sm text-slate-500">{labels.searchEmpty}</p>
      ) : (
        <ul className="mt-4">
          {linhas.map((row) => (
            <li key={row.documentId} className={`${ROW} ${editing === row.documentId ? 'bg-white/80' : ''}`}>
              <div className="min-w-0 flex-1 basis-full sm:basis-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-bold leading-snug text-[#101d70]">{row.label}</p>
                  {row.badge}
                </div>
                {row.detail && <p className="mt-0.5 text-xs font-medium text-[#5a6a92]">{row.detail}</p>}
                <p className="mt-1 inline-flex max-w-full items-center gap-1.5 rounded-md bg-[#f4f6fb] px-2 py-0.5 font-mono text-[0.66rem] text-[#5a6a92]">
                  <span className="font-sans font-bold uppercase tracking-wide text-[#8894b4]">{labels.idLabel}</span>
                  <span className="truncate">{row.documentId}</span>
                </p>
                {row.note && (
                  <p className="mt-1.5 rounded-lg bg-[#f4f6fb] px-3 py-2 text-xs leading-snug text-[#40527a]">
                    <span className="font-bold uppercase tracking-wide text-[#8894b4]">{labels.reviewNoteLabel}: </span>
                    {row.note}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => openForm(row.documentId)}
                className={`inline-flex min-h-9 items-center rounded-full bg-[#eaf0fb] px-4 py-1.5 text-xs font-bold text-[#202863] transition duration-200 hover:bg-[#dfe9ff] ${FOCUS_RING}`}
              >
                {formLabels.editLabel}
              </button>
              <button type="button" disabled={busy} onClick={() => handleDelete(row)} className={BUTTON_DANGER}>
                {formLabels.deleteLabel}
              </button>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

export type { EntityRow, FieldDef };
export type { StrapiEventEntity, StrapiMemberEntity, StrapiProjectEntity };
