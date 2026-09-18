import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import type { ComponentProps, ReactNode } from 'react';
import type { DashboardFormTranslations, DashboardTranslations } from '../../i18n/translations';
import type { Locale } from '../../i18n/config';
import MemberProfileForm from './MemberProfileForm';
import type { Collection } from '../../lib/adminApi';
import { createEntry, deleteEntry, updateEntry, uploadImage } from '../../lib/adminApi';
import type { StrapiEventEntity, StrapiMemberEntity, StrapiProjectEntity } from '../../lib/strapi';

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
}

type FieldValue = string | boolean | string[] | File | null;
type FormValues = Record<string, FieldValue>;

const INPUT_CLASSES =
  'w-full rounded-lg border border-[#202863]/15 bg-white px-3 py-2 text-sm text-[#101d70] shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] transition focus:border-[#2f6be6] focus:outline-none focus:ring-2 focus:ring-[#2f6be6]/25';

const CARD_CLASSES = 'rounded-2xl border border-[#202863]/10 bg-white shadow-[0_6px_18px_rgba(32,40,99,0.05)]';

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202863] focus-visible:ring-offset-2';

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
  // Selo de situação da submissão (pendente/aprovado/recusado).
  badge?: ReactNode;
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
<<<<<<< Updated upstream
=======
  // Aviso exibido acima da lista (ex.: "você vê apenas o que enviou").
  scopeHint?: string;
  // Sem caixa nem título próprio: usado dentro das abas de Cadastros.
  bare?: boolean;
  submitLabel?: string;
>>>>>>> Stashed changes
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

function Field({
  field,
  label,
  value,
  onChange,
  labels,
}: {
  field: FieldDef;
  label: string;
  value: FieldValue;
  onChange: (next: FieldValue) => void;
  labels: DashboardTranslations['manage'];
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

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-bold uppercase tracking-wide text-[#8894b4]">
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

      {field.kind === 'relationMany' && (
        <select
          id={id}
          multiple
          size={Math.min(6, Math.max(3, field.options?.length ?? 3))}
          value={Array.isArray(value) ? value : []}
          onChange={(event) =>
            onChange(Array.from(event.currentTarget.selectedOptions).map((option) => option.value))
          }
          className={INPUT_CLASSES}
        >
          {field.options?.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}

      {field.kind === 'image' && (
        <input
          id={id}
          type="file"
          accept="image/*"
          onChange={(event) => onChange(event.currentTarget.files?.[0] ?? null)}
          className="text-sm text-[#40527a] file:mr-3 file:rounded-full file:border-0 file:bg-[#dfe9ff] file:px-4 file:py-2 file:text-sm file:font-semibold file:text-[#202863]"
        />
      )}

      {(field.kind === 'text' || field.kind === 'number' || field.kind === 'date' || field.kind === 'datetime') && (
        <input
          id={id}
          type={field.kind === 'number' ? 'number' : field.kind === 'text' ? 'text' : field.kind}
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
<<<<<<< Updated upstream
=======
  scopeHint,
  bare = false,
  submitLabel,
>>>>>>> Stashed changes
}: ManagePanelProps) {
  // null = formulário fechado; '' = criando; documentId = editando aquele registro.
  const [editing, setEditing] = useState<string | null>(null);
  const [values, setValues] = useState<FormValues>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const shouldReduceMotion = useReducedMotion();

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

    setBusy(true);
    setError(null);

    try {
      const payload = await buildPayload(fields, values, jwt);
      if (editing === '') {
        await createEntry(collection, payload, jwt);
      } else {
        await updateEntry(collection, editing, payload, jwt);
      }
      closeForm();
      onChanged();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : String(submitError));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (documentId: string) => {
    if (!window.confirm(formLabels.confirmDelete)) return;

    setBusy(true);
    setError(null);

    try {
      await deleteEntry(collection, documentId, jwt);
      if (editing === documentId) closeForm();
      onChanged();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : String(deleteError));
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className={`${CARD_CLASSES} p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-base font-bold text-[#101d70]">{formLabels.heading}</h3>
        {canCreate && (
          <button
            type="button"
            onClick={() => openForm('')}
            className={`min-h-10 rounded-full bg-[#202863] px-5 py-2 text-sm font-semibold text-white transition duration-200 ease-out hover:bg-[#2f6be6] ${FOCUS_RING}`}
          >
            {formLabels.newLabel}
          </button>
        )}
      </div>

      {rows.length === 0 ? (
        <p className="py-6 text-sm text-slate-500">{formLabels.emptyState}</p>
      ) : (
        <ul className="mt-4">
          {rows.map((row) => (
            <li
              key={row.documentId}
              className="flex flex-wrap items-center gap-3 border-b border-[#202863]/8 py-3 last:border-b-0"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-sm font-bold text-[#101d70]">{row.label}</p>
                  {row.badge}
                </div>
                <p className="mt-0.5 truncate font-mono text-[0.7rem] text-[#8894b4]">
                  {labels.idLabel}: {row.documentId}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openForm(row.documentId)}
                className={`rounded-full bg-[#f4f6fb] px-4 py-1.5 text-xs font-bold text-[#202863] transition hover:bg-[#eaf0fb] ${FOCUS_RING}`}
              >
                {formLabels.editLabel}
              </button>
              <button
                type="button"
                onClick={() => handleDelete(row.documentId)}
                className={`rounded-full bg-[#fdeeed] px-4 py-1.5 text-xs font-bold text-[#a63b32] transition hover:bg-[#fbdedb] ${FOCUS_RING}`}
              >
                {formLabels.deleteLabel}
              </button>
            </li>
          ))}
        </ul>
      )}

      <AnimatePresence initial={false}>
        {editing !== null && collection === 'members' && (
          <motion.div key={`member-${editing}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <MemberProfileForm locale={locale} entity={editing ? entityById.get(editing) : undefined} fields={fields} jwt={jwt} labels={labels} savingLabel={stateLabels.saving} submitLabel={submitLabel}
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
            <div className="mt-5 grid gap-4 border-t border-[#202863]/10 pt-5 sm:grid-cols-2">
              {fields.map((field) => (
                <div key={field.name} className={field.kind === 'textarea' ? 'sm:col-span-2' : undefined}>
                  <Field
                    field={field}
                    label={formLabels.fields[field.name] ?? field.name}
                    value={values[field.name] ?? ''}
                    onChange={(next) => setValues((current) => ({ ...current, [field.name]: next }))}
                    labels={labels}
                  />
                  {field.translatable && (
                    <div className="mt-3">
                      <Field
                        field={{ ...field, required: false, translatable: false }}
                        label={`${formLabels.fields[field.name] ?? field.name} ${labels.englishSuffix}`}
                        value={values[`${field.name}En`] ?? ''}
                        onChange={(next) => setValues((current) => ({ ...current, [`${field.name}En`]: next }))}
                        labels={labels}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>

            {error && (
              <p className="mt-4 rounded-lg bg-[#fdeeed] px-4 py-3 text-sm font-medium text-[#a63b32]" role="alert">
                {error}
              </p>
            )}

            <div className="mt-5 flex flex-wrap gap-3">
<<<<<<< Updated upstream
              <button
                type="submit"
                disabled={busy}
                className={`min-h-10 rounded-full bg-[#202863] px-6 py-2 text-sm font-semibold text-white transition duration-200 ease-out hover:bg-[#2f6be6] disabled:opacity-60 ${FOCUS_RING}`}
              >
                {busy ? stateLabels.saving : labels.saveLabel}
=======
              <button type="submit" disabled={busy} className={BUTTON_PRIMARY}>
                {busy && (
                  <span
                    className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                )}
                {busy ? stateLabels.saving : (submitLabel ?? labels.saveLabel)}
>>>>>>> Stashed changes
              </button>
              <button
                type="button"
                onClick={closeForm}
                className={`min-h-10 rounded-full bg-[#f4f6fb] px-6 py-2 text-sm font-semibold text-[#202863] transition hover:bg-[#eaf0fb] ${FOCUS_RING}`}
              >
                {labels.cancelLabel}
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </article>
  );
}

export type { EntityRow, FieldDef };
export type { StrapiEventEntity, StrapiMemberEntity, StrapiProjectEntity };
