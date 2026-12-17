import { useId, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { Locale } from '../../i18n/config';
import type { DashboardTranslations } from '../../i18n/translations';
import { memberFormTranslations } from '../../i18n/memberForm';
import { createEntry, mensagemDeErro, updateEntry, uploadImage } from '../../lib/adminApi';
import {
  BIO_MAX_LENGTH,
  birthDateISO,
  categories,
  createMemberDraft,
  fotoAceita,
  localToday,
  maskDate,
  memberPayload,
  normalizeResearchArea,
  PHOTO_TYPES,
  stages,
  validateMemberDraft,
  type MemberDraft,
} from '../../lib/memberProfile';
import type { MemberLink } from '../../types/content';
import { LinkIcon } from '../people/MemberLinkIcon';
import { INVALID_DATE, MonthField } from '../ui/date-picker';
import type { FieldDef } from './DashboardManage';
import { BUTTON_PRIMARY, BUTTON_SECONDARY, FOCUS_RING, INPUT_CLASSES } from './dashboardUi';
import './memberProfileForm.css';

type Props = {
  locale: Locale;
  entity?: Record<string, unknown>;
  fields: FieldDef[];
  jwt: string;
  labels: DashboardTranslations['manage'];
  savingLabel: string;
  submitLabel?: string;
  onSaved: () => void;
  // Sem onCancel, o botão Cancelar não aparece (etapa 3 do cadastro, primeiro envio).
  onCancel?: () => void;
  // Modo de visualização (card Demo): valida tudo normalmente, mas não envia nada.
  preview?: boolean;
  // Host: oferece publicar na hora ou deixar na fila.
  canPublish?: boolean;
  // Falso para o Host, que cadastra gente de quem ainda não tem a foto.
  photoRequired?: boolean;
};

export function AreaExamples({ locale, className = 'member-help' }: { locale: Locale; className?: string }) {
  const labels = memberFormTranslations[locale];
  const id = useId();
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null);
  const positionAt = (x: number, y: number) =>
    setPosition({
      left: Math.max(12, Math.min(x + 16, window.innerWidth - 332)),
      top: Math.max(12, Math.min(y + 12, window.innerHeight - Math.min(560, window.innerHeight - 24) - 12)),
    });
  return (
    <>
      <button
        type="button"
        className={`${className} ${FOCUS_RING}`}
        aria-label={labels.examples}
        aria-describedby={position ? id : undefined}
        onMouseEnter={(event) => positionAt(event.clientX, event.clientY)}
        onMouseMove={(event) => positionAt(event.clientX, event.clientY)}
        onMouseLeave={() => setPosition(null)}
        onFocus={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          positionAt(rect.right, rect.top);
        }}
        onBlur={() => setPosition(null)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setPosition(null);
        }}
        onClick={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          positionAt(rect.right, rect.top);
        }}
      >
        ?
      </button>
      {position &&
        createPortal(
          <div id={id} role="tooltip" className="member-examples" style={position}>
            <strong>{labels.examples}</strong>
            <ul>
              {labels.areaExamples.map((example) => (
                <li key={example}>{example}</li>
              ))}
            </ul>
          </div>,
          document.body,
        )}
    </>
  );
}

export default function MemberProfileForm({
  locale,
  entity,
  fields,
  jwt,
  labels,
  savingLabel,
  submitLabel,
  onSaved,
  onCancel,
  preview = false,
  canPublish = false,
  photoRequired = true,
}: Props) {
  const t = memberFormTranslations[locale];
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState(() => createMemberDraft(entity));
  const originalLinks = Array.isArray(entity?.links) ? (entity.links as MemberLink[]) : [];
  const [links, setLinks] = useState<string[]>(() =>
    originalLinks.length ? originalLinks.map((link) => link.href ?? '') : [''],
  );
  const [photo, setPhoto] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [englishOpen, setEnglishOpen] = useState(false);
  const former = draft.status === 'former';
  const researcher = !former && draft.category === 'researchers';
  const hasExistingPhoto = !photoRequired || Boolean(entity?.photo);
  // É pelo orientador que o coordenador recebe a equipe dele na auditoria.
  const advisorOptions = fields
    .find((item) => item.name === 'advisor')
    ?.options?.filter((option) => option.value !== entity?.documentId);
  const prefix = researcher && draft.researcherStage === 'postdoc' ? (draft.sex === 'female' ? 'Dra.' : 'Dr.') : '';
  const roleLabels = draft.sex === 'female' ? t.femaleRoles : t.roles;
  const invalidBirth =
    !draft.birthDateHidden &&
    !!draft.birthDate &&
    (!birthDateISO(draft.birthDate) || birthDateISO(draft.birthDate)! > localToday());
  const set = <K extends keyof MemberDraft>(key: K, value: MemberDraft[K]) => {
    const next = { ...draft, [key]: value };
    setDraft(next);
    if (attempted) setErrors(validateMemberDraft(next, links, localToday(), hasExistingPhoto || !!photo));
  };
  const changeLinks = (next: string[]) => {
    setLinks(next);
    if (attempted) setErrors(validateMemberDraft(draft, next, localToday(), hasExistingPhoto || !!photo));
  };
  const changePhoto = (next: File | null) => {
    setPhoto(next);
    if (attempted) setErrors(validateMemberDraft(draft, links, localToday(), hasExistingPhoto || !!next));
  };
  const fieldId = (key: string) => `${id}-${key}`;
  const inputProps = (key: string) => ({
    id: fieldId(key),
    className: INPUT_CLASSES,
    'aria-invalid': !!errors[key],
    'aria-describedby': errors[key] ? `${fieldId(key)}-error` : undefined,
  });
  const field = (
    key: string,
    label: string,
    children: ReactNode,
    options: { optional?: boolean; disabled?: boolean; wide?: boolean } = {},
  ) => (
    <fieldset
      key={key}
      data-member-field={key}
      disabled={busy || options.disabled}
      className={`member-field ${options.wide ? 'member-wide' : ''} ${options.disabled ? 'member-disabled' : ''}`}
    >
      <legend>
        <label htmlFor={fieldId(key)}>
          {label}
          {options.optional ? ` ${t.optional}` : ''}
        </label>
      </legend>
      {children}
      {errors[key] && (
        <p id={`${fieldId(key)}-error`} className="member-field-error">
          {t[errors[key] as 'invalid' | 'invalidDate' | 'invalidPeriod' | 'invalidLink' | 'photoInvalid']}
        </p>
      )}
    </fieldset>
  );
  const choices = (
    key: 'sex' | 'status' | 'category' | 'researcherStage',
    items: { value: string; label: string; symbol?: string }[],
  ) => (
    <div
      className="member-choices"
      role="radiogroup"
      aria-label={t[key]}
      aria-required={key !== 'category' || !former}
      aria-invalid={!!errors[key]}
    >
      {items.map((item) => (
        <label className="member-choice" key={item.value}>
          <input
            type="radio"
            name={fieldId(key)}
            value={item.value}
            checked={draft[key] === item.value}
            onChange={() => set(key, item.value)}
          />
          {item.symbol && (
            <span aria-hidden="true" className="member-sex-symbol">
              {item.symbol}
            </span>
          )}
          <span>{item.label}</span>
        </label>
      ))}
    </div>
  );
  const sexChoices = (
    <div
      className="member-sex-group"
      role="radiogroup"
      aria-label={t.sex}
      aria-required
      aria-invalid={!!errors.sex}
    >
      <div className={`member-sex-options ${draft.sex === 'undisclosed' ? 'member-sex-muted' : ''}`}>
        {[
          { value: 'male', label: t.male, symbol: '♂' },
          { value: 'female', label: t.female, symbol: '♀' },
        ].map((item) => (
          <label className="member-choice" key={item.value}>
            <input
              type="radio"
              name={fieldId('sex')}
              value={item.value}
              checked={draft.sex === item.value}
              onChange={() => set('sex', item.value)}
            />
            <span aria-hidden="true" className="member-sex-symbol">
              {item.symbol}
            </span>
            <span>{item.label}</span>
          </label>
        ))}
      </div>
      <label className="member-opt-out">
        <input
          type="checkbox"
          checked={draft.sex === 'undisclosed'}
          onChange={(event) => set('sex', event.target.checked ? 'undisclosed' : '')}
        />
        {t.undisclosed}
      </label>
    </div>
  );
  const submit: NonNullable<ComponentProps<'form'>['onSubmit']> = async (event) => {
    event.preventDefault();
    if (busy) return;
    const nextErrors = validateMemberDraft(draft, links, localToday(), hasExistingPhoto || !!photo);
    setAttempted(true);
    setErrors(nextErrors);
    setError('');
    if (Object.keys(nextErrors).length) {
      setError(t.error);
      if (nextErrors.bioEn || nextErrors.researchAreaEn) setEnglishOpen(true);
      requestAnimationFrame(() => {
        const first = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
        if (!first) return;
        const input = first.matches('input,textarea,select,button')
          ? first
          : first.querySelector<HTMLElement>('input,textarea,select,button');
        input?.focus({ preventScroll: true });
        (first.closest('[data-member-field]') ?? first).scrollIntoView({
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
          block: 'center',
        });
      });
      return;
    }
    const botao = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    if (preview) {
      onSaved();
      return;
    }
    setBusy(true);
    try {
      const payload = memberPayload(draft, links, originalLinks);
      if (fields.some((field) => field.name === 'displayOrder'))
        payload.displayOrder = draft.displayOrder === '' ? null : Number(draft.displayOrder);
      if (advisorOptions && !former) payload.advisor = { set: draft.advisor ? [draft.advisor] : [] };
      if (canPublish) payload.submissionStatus = botao?.value === 'pending' ? 'pending' : 'approved';
      if (photo) payload.photo = await uploadImage(photo, jwt);
      if (entity?.documentId) await updateEntry('members', String(entity.documentId), payload, jwt);
      else await createEntry('members', payload, jwt);
      onSaved();
    } catch (cause) {
      setError(mensagemDeErro(t.saveError, cause));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="member-profile-form mt-5" aria-busy={busy}>
      <div className="member-form-grid">
        {field(
          'name',
          t.name,
          <div className="flex items-center gap-2">
            {prefix && <span className="font-semibold text-[#202863]">{prefix}</span>}
            <input
              {...inputProps('name')}
              autoComplete="name"
              value={draft.name}
              onChange={(e) => set('name', e.target.value)}
              aria-required
            />
          </div>,
        )}
        {field(
          'birthDate',
          t.birthDate,
          <>
            <input
              {...inputProps('birthDate')}
              placeholder="__/__/____"
              inputMode="numeric"
              maxLength={10}
              value={draft.birthDate}
              disabled={draft.birthDateHidden}
              onChange={(e) => set('birthDate', maskDate(e.target.value))}
            />
            {invalidBirth && !errors.birthDate && (
              <p className="member-field-error" role="status">
                {t.invalidDate}
              </p>
            )}
            <label className="member-opt-out">
              <input
                type="checkbox"
                checked={draft.birthDateHidden}
                onChange={(e) => set('birthDateHidden', e.target.checked)}
              />
              {t.undisclosed}
            </label>
          </>,
          { optional: true },
        )}
        {field(
          'sex',
          t.sex,
          sexChoices,
          { wide: true },
        )}
        {field(
          'status',
          t.status,
          choices('status', [
            { value: 'former', label: t.former },
            { value: 'current', label: t.current },
          ]),
          { wide: !former },
        )}
        {former &&
          field(
            'period',
            t.period,
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(['startDate', 'endDate'] as const).map((key) => (
                <div key={key}>
                  <label htmlFor={fieldId(key)}>{t[key]}:</label>
                  {/* Mesmo seletor de mês do cadastro; guardado como "AAAA-MM". */}
                  <MonthField
                    id={fieldId(key)}
                    locale={locale}
                    inputClassName={INPUT_CLASSES}
                    required
                    invalid={!!errors[key]}
                    describedBy={errors[key] ? `${fieldId(key)}-error` : undefined}
                    value={/^\d{4}-\d{2}$/.test(draft[key]) ? draft[key] : draft[key] ? INVALID_DATE : ''}
                    onChange={(value) => set(key, value)}
                  />
                  {errors[key] && (
                    <p id={`${fieldId(key)}-error`} className="member-field-error">
                      {errors[key] === 'invalidPeriod' ? t.invalidPeriod : t.invalid}
                    </p>
                  )}
                </div>
              ))}
            </div>,
          )}
        {field(
          'category',
          t.category,
          choices(
            'category',
            categories.map((value) => ({ value, label: roleLabels[value] })),
          ),
          { disabled: former },
        )}
        {researcher &&
          field(
            'researcherStage',
            t.researcherStage,
            choices(
              'researcherStage',
              stages.map((value) => ({ value, label: t.stages[value] })),
            ),
          )}
        {field(
          'researchArea',
          t.researchArea,
          <>
            <p className="member-help-text member-help-text--compact">{t.areasHelp}</p>
            <div className="member-research-row">
              <div className="member-research-input-wrap">
                <input
                  {...inputProps('researchArea')}
                  value={draft.researchArea}
                  maxLength={70}
                  aria-required={!former}
                  onChange={(e) => set('researchArea', e.target.value)}
                  onBlur={() => set('researchArea', normalizeResearchArea(draft.researchArea))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      set('researchArea', normalizeResearchArea(draft.researchArea));
                    }
                  }}
                  className={`${INPUT_CLASSES} member-research-input`}
                />
                <span className="member-counter member-counter--input">
                  {Math.max(0, 70 - draft.researchArea.length)} {t.remaining}
                </span>
              </div>
              <AreaExamples locale={locale} />
            </div>
          </>,
          { disabled: former, wide: true },
        )}
        {!former &&
          advisorOptions &&
          field(
            'advisor',
            t.advisor,
            <select {...inputProps('advisor')} value={draft.advisor} onChange={(e) => set('advisor', e.target.value)}>
              <option value="">{labels.noneLabel}</option>
              {advisorOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>,
            { optional: true, wide: true },
          )}
        {former &&
          field(
            'academicBackground',
            t.academicBackground,
            <input
              {...inputProps('academicBackground')}
              value={draft.academicBackground}
              onChange={(e) => set('academicBackground', e.target.value)}
            />,
            { optional: true, wide: true },
          )}
        {field(
          'bio',
          t.bio,
          <>
            <p className="member-help-text">{t.bioHelp}</p>
            <div className="relative">
              <textarea
                {...inputProps('bio')}
                rows={7}
                maxLength={BIO_MAX_LENGTH}
                value={draft.bio}
                disabled={draft.bioOptOut}
                onChange={(e) => set('bio', e.target.value)}
                className={`${INPUT_CLASSES} pb-10`}
              />
              <span className="member-counter">
                {Math.max(0, BIO_MAX_LENGTH - draft.bio.length)} {t.remaining}
              </span>
            </div>
            <label className="member-opt-out">
              <input type="checkbox" checked={draft.bioOptOut} onChange={(e) => set('bioOptOut', e.target.checked)} />
              {t.skipBio}
            </label>
          </>,
          { optional: true, wide: true },
        )}
        {field(
          'links',
          t.links,
          <>
            <p className="member-help-text member-help-text--compact">{t.linksHelp}</p>
            <div className="member-links">
              {links.map((link, index) => (
                <div key={index} className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="shrink-0 text-[#40527a]">
                      <LinkIcon link={{ href: link, kind: 'other' }} />
                    </span>
                    <input
                      {...inputProps(`link-${index}`)}
                      aria-label={`${t.links} ${index + 1}`}
                      type="url"
                      placeholder="https://"
                      value={link}
                      onChange={(e) => changeLinks(links.map((item, i) => (i === index ? e.target.value : item)))}
                    />
                    {links.length > 1 && (
                      <button
                        type="button"
                        className={`member-icon-button ${FOCUS_RING}`}
                        title={t.removeLink}
                        aria-label={`${t.removeLink} ${index + 1}`}
                        onClick={() => changeLinks(links.filter((_, i) => i !== index))}
                      >
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="m6 6 12 12M6 18 18 6" />
                        </svg>
                      </button>
                    )}
                    {index === links.length - 1 && links.length < 6 && (
                      <button
                        type="button"
                        className={`member-icon-button ${FOCUS_RING}`}
                        title={t.addLink}
                        aria-label={t.addLink}
                        onClick={() => {
                          changeLinks([...links, '']);
                          requestAnimationFrame(() =>
                            document.getElementById(fieldId(`link-${links.length}`))?.focus(),
                          );
                        }}
                      >
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M12 5v14M5 12h14" />
                        </svg>
                      </button>
                    )}
                  </div>
                  {errors[`link-${index}`] && (
                    <p id={`${fieldId(`link-${index}`)}-error`} className="member-field-error">
                      {t.invalidLink}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </>,
          { optional: true, wide: true },
        )}
        {field(
          'photo',
          t.photo,
          <>
            <input
              ref={photoInputRef}
              type="file"
              accept={PHOTO_TYPES.join(',')}
              className="sr-only"
              tabIndex={-1}
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                if (file && !fotoAceita(file)) {
                  e.target.value = '';
                  setErrors((current) => ({ ...current, photo: 'photoInvalid' }));
                  return;
                }
                setErrors(({ photo: _resolvido, ...outros }) => outros);
                changePhoto(file);
              }}
            />
            <div className="member-upload-card" aria-invalid={!!errors.photo}>
              <button
                id={fieldId('photo')}
                type="button"
                className={`member-upload-trigger ${FOCUS_RING}`}
                aria-describedby={errors.photo ? `${fieldId('photo')}-error` : undefined}
                onClick={() => photoInputRef.current?.click()}
              >
                <span className="member-upload-text">
                  {photo?.name ?? (hasExistingPhoto ? t.currentPhoto : t.sendImage)}
                </span>
              </button>
              {photo && (
                <button
                  type="button"
                  className={`member-upload-remove ${FOCUS_RING}`}
                  aria-label={t.removeImage}
                  onClick={(event) => {
                    event.stopPropagation();
                    changePhoto(null);
                    if (photoInputRef.current) photoInputRef.current.value = '';
                  }}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="m6 6 12 12M6 18 18 6" />
                  </svg>
                </button>
              )}
            </div>
          </>,
        )}
        {fields.some((field) => field.name === 'displayOrder') &&
          field(
            'displayOrder',
            t.displayOrder,
            <input
              {...inputProps('displayOrder')}
              type="number"
              step="1"
              value={draft.displayOrder}
              onChange={(e) => set('displayOrder', e.target.value)}
            />,
            { optional: true },
          )}
        <div className="member-wide">
          <button
            type="button"
            className={`text-sm font-semibold text-[#40527a] ${FOCUS_RING}`}
            aria-expanded={englishOpen}
            onClick={() => setEnglishOpen(!englishOpen)}
          >
            {labels.englishGroup}
          </button>
          {englishOpen && (
            <div className="member-form-grid mt-4">
              {field(
                'researchAreaEn',
                `${t.researchArea} ${labels.englishSuffix}`,
                <input
                  {...inputProps('researchAreaEn')}
                  maxLength={70}
                  value={draft.researchAreaEn}
                  onChange={(e) => set('researchAreaEn', e.target.value)}
                  onBlur={() => set('researchAreaEn', normalizeResearchArea(draft.researchAreaEn))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      set('researchAreaEn', normalizeResearchArea(draft.researchAreaEn));
                    }
                  }}
                />,
                { optional: true, disabled: former, wide: true },
              )}
              {former &&
                field(
                  'academicBackgroundEn',
                  `${t.academicBackground} ${labels.englishSuffix}`,
                  <input
                    {...inputProps('academicBackgroundEn')}
                    value={draft.academicBackgroundEn}
                    onChange={(e) => set('academicBackgroundEn', e.target.value)}
                  />,
                  { optional: true, wide: true },
                )}
              {field(
                'bioEn',
                `${t.bio} ${labels.englishSuffix}`,
                <div className="relative">
                  <textarea
                    {...inputProps('bioEn')}
                    rows={7}
                    maxLength={BIO_MAX_LENGTH}
                    value={draft.bioEn}
                    onChange={(e) => set('bioEn', e.target.value)}
                    className={`${INPUT_CLASSES} pb-10`}
                  />
                  <span className="member-counter">
                    {Math.max(0, BIO_MAX_LENGTH - draft.bioEn.length)} {t.remaining}
                  </span>
                </div>,
                { optional: true, disabled: draft.bioOptOut, wide: true },
              )}
            </div>
          )}
        </div>
      </div>
      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-[#fdeeed] p-3 text-sm text-[#a63b32]">
          {error}
        </p>
      )}
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="submit" disabled={busy} className={BUTTON_PRIMARY}>
          {busy ? savingLabel : canPublish ? labels.publishLabel : (submitLabel ?? labels.saveLabel)}
        </button>
        {canPublish && (
          <button type="submit" value="pending" disabled={busy} className={BUTTON_SECONDARY}>
            {labels.savePendingLabel}
          </button>
        )}
        {onCancel && (
          <button type="button" disabled={busy} onClick={onCancel} className={BUTTON_SECONDARY}>
            {labels.cancelLabel}
          </button>
        )}
      </div>
    </form>
  );
}
