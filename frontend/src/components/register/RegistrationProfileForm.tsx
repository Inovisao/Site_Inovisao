import { useImagem } from '../../lib/useImagem';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useId, useRef, useState, type ComponentProps, type CSSProperties, type ReactNode } from 'react';
import type { Locale } from '../../i18n/config';
import { memberFormTranslations } from '../../i18n/memberForm';
import { registrationFormTranslations } from '../../i18n/registrationForm';
import { createEntry, listEntries, mensagemDeErro, updateEntry, uploadImage } from '../../lib/adminApi';
import {
  BIO_MAX_LENGTH,
  birthDateISO,
  categories,
  createMemberDraft,
  fotoAceita,
  localToday,
  memberPayload,
  normalizeResearchArea,
  PHOTO_TYPES,
  stages,
  validateMemberDraft,
  type MemberDraft,
} from '../../lib/memberProfile';
import { STRAPI_URL, type StrapiMemberEntity } from '../../lib/strapi';
import type { MemberLink } from '../../types/content';
import { AreaExamples } from '../dashboard/MemberProfileForm';
import { DateField, INVALID_DATE, MonthField } from '../ui/date-picker';
import { LinkIcon } from '../people/MemberLinkIcon';
import './registrationProfileForm.css';

/*
 * Questionário da etapa 3 da página de cadastro.
 *
 * É a mesma ficha do "Meu cadastro" do painel (MemberProfileForm): o mesmo
 * rascunho, a mesma validação e o mesmo envio (lib/memberProfile.ts) — só a
 * apresentação é própria do cadastro. Começa com o básico e a situação no
 * Inovisão; o resto só aparece depois de escolher entre integrante ativo e
 * ex-integrante, porque os campos mudam com essa escolha.
 */

const MAX_LINKS = 6;
// Um campo de link aberto; a pessoa adiciona os outros, até 6.
const INITIAL_LINKS = 1;
const FOCUS_RING = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202863] focus-visible:ring-offset-2';

type Props = {
  locale: Locale;
  entity?: Record<string, unknown>;
  jwt: string;
  submitLabel: string;
  savingLabel: string;
  onSaved: () => void;
  onCancel?: () => void;
  // Modo de visualização (card Demo): valida tudo normalmente, mas não envia nada.
  preview?: boolean;
};

const icon = (children: ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

const ICONS = {
  briefcase: icon(
    <>
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M8.5 7V5.5A1.5 1.5 0 0 1 10 4h4a1.5 1.5 0 0 1 1.5 1.5V7M3 12.5h18M10.5 12.5v1.5h3v-1.5" />
    </>,
  ),
  layers: icon(<path d="M12 3.5 2.5 8.5 12 13.5l9.5-5Zm-9.5 9L12 17.5l9.5-5M2.5 16.5 12 21.5l9.5-5" />),
  pencil: icon(<path d="M16.6 3.6a2.2 2.2 0 0 1 3.1 3.1L8.2 18.2 3.5 19.5l1.3-4.7ZM14.5 5.7l3.1 3.1" />),
  globe: icon(
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3Z" />
    </>,
  ),
  link: icon(
    <path d="M10 13.5a4.5 4.5 0 0 0 6.6.5l2.9-2.9a4.6 4.6 0 0 0-6.5-6.5l-1.3 1.3M14 10.5a4.5 4.5 0 0 0-6.6-.5l-2.9 2.9a4.6 4.6 0 0 0 6.5 6.5l1.3-1.3" />,
  ),
  calendar: icon(
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M3.5 9.5h17M8 3v4M16 3v4" />
    </>,
  ),
  cap: icon(<path d="M2 9.5 12 4.5l10 5-10 5Zm4 2.2v4.3c0 1.6 2.7 3 6 3s6-1.4 6-3v-4.3M22 9.5v5" />),
  upload: icon(<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15" />),
  camera: icon(
    <>
      <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.2L9.2 5h5.6l1.5 2h2.2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5Z" />
      <circle cx="12" cy="13" r="3.4" />
    </>,
  ),
  trash: icon(<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.9 12.5h9.2L17.5 7M10.2 11v5M13.8 11v5" />),
  chevron: icon(<path d="m6 9 6 6 6-6" />),
  plus: icon(<path d="M12 5v14M5 12h14" />),
  minus: icon(<path d="M5 12h14" />),
};

const photoUrl = (entity?: Record<string, unknown>) => {
  const url = (entity?.photo as { url?: unknown } | null | undefined)?.url;
  if (typeof url !== 'string' || !url) return '';
  return url.startsWith('http') ? url : `${STRAPI_URL}${url}`;
};

/*
 * Rola até o começo dos campos recém-exibidos. A rolagem é animada aqui, quadro
 * a quadro, e não pelo scrollIntoView suave do navegador: aquela é cancelada
 * quando a página muda de altura no meio (a troca de situação faz isso), e aqui
 * o destino é recalculado a cada quadro. Se a pessoa rolar por conta própria,
 * a animação para na hora.
 */
const SCROLL_OFFSET = 24;
function scrollToSection(target: HTMLElement, reduceMotion: boolean): () => void {
  const destination = () => Math.max(0, target.getBoundingClientRect().top + window.scrollY - SCROLL_OFFSET);
  if (reduceMotion) {
    window.scrollTo(0, destination());
    return () => {};
  }
  const start = window.scrollY;
  const startedAt = performance.now();
  const duration = 750;
  let frame = 0;
  const stop = () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('wheel', stop);
    window.removeEventListener('touchstart', stop);
    window.removeEventListener('keydown', stop);
  };
  const step = (now: number) => {
    const progress = Math.min(1, (now - startedAt) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    window.scrollTo(0, start + (destination() - start) * eased);
    if (progress < 1) frame = requestAnimationFrame(step);
    else stop();
  };
  window.addEventListener('wheel', stop, { passive: true });
  window.addEventListener('touchstart', stop, { passive: true });
  window.addEventListener('keydown', stop);
  frame = requestAnimationFrame(step);
  return stop;
}

/*
 * Sexo: só Masculino e Feminino na tela; clicar de novo desmarca. Sem nenhuma
 * marcada, o cadastro é gravado como "não informado" (undisclosed) — o mesmo
 * valor do antigo "Prefiro não informar", então a regra do servidor não muda.
 */
const SEX_NOT_INFORMED = 'undisclosed';
const withSex = (draft: MemberDraft): MemberDraft => (draft.sex ? draft : { ...draft, sex: SEX_NOT_INFORMED });

// Nas descrições das seções, *texto entre asteriscos* vira negrito.
const withEmphasis = (text: string): ReactNode =>
  text.split(/\*([^*]+)\*/).map((part, index) => (index % 2 ? <strong key={index}>{part}</strong> : part));

export default function RegistrationProfileForm({ locale, entity, jwt, submitLabel, savingLabel, onSaved, onCancel, preview = false }: Props) {
  const t = registrationFormTranslations[locale];
  const rules = memberFormTranslations[locale];
  const id = useId();
  const shouldReduceMotion = useReducedMotion();
  const formRef = useRef<HTMLFormElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const revealRef = useRef<HTMLDivElement>(null);

  const [draft, setDraft] = useState(() => createMemberDraft(entity));
  const originalLinks = Array.isArray(entity?.links) ? (entity.links as MemberLink[]) : [];
  const [links, setLinks] = useState<string[]>(() => {
    const saved = originalLinks.map((link) => link.href ?? '').slice(0, MAX_LINKS);
    return [...saved, ...Array(Math.max(0, INITIAL_LINKS - saved.length)).fill('')];
  });
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [photoError, setPhotoError] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [englishOpen, setEnglishOpen] = useState(false);
  // Conta as escolhas de situação feitas agora (não a que já veio salva): cada uma rola até os novos campos.
  const [revealCount, setRevealCount] = useState(0);

  /*
   * Orientadores: é por esta escolha que o coordenador recebe o cadastro na fila
   * dele. Se a lista não vier, o campo some e o cadastro segue para o Host.
   */
  const [advisors, setAdvisors] = useState<Array<{ value: string; label: string }>>([]);
  useEffect(() => {
    if (!jwt || preview) return;
    let active = true;
    const atual = entity?.advisor as { documentId?: string; name?: string } | null | undefined;
    listEntries<StrapiMemberEntity>('members', jwt)
      .then((list) => {
        if (!active) return;
        const options = list
          .filter(
            (member) =>
              member.status === 'current' &&
              member.category === 'coordinator' &&
              member.submissionStatus === 'approved' &&
              member.documentId !== entity?.documentId,
          )
          .map((member) => ({ value: member.documentId, label: member.name }));
        if (atual?.documentId && !options.some((option) => option.value === atual.documentId))
          options.push({ value: atual.documentId, label: atual.name ?? '' });
        setAdvisors(options.sort((a, b) => a.label.localeCompare(b.label, locale)));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [entity, jwt, locale, preview]);

  const existingPhoto = photoUrl(entity);
  const hasExistingPhoto = Boolean(entity?.photo);
  const former = draft.status === 'former';
  const current = draft.status === 'current';
  const researcher = current && draft.category === 'researchers';
  const prefix = researcher && draft.researcherStage === 'postdoc' ? (draft.sex === 'female' ? 'Dra.' : 'Dr.') : '';
  const roleLabels = draft.sex === 'female' ? rules.femaleRoles : rules.roles;
  const transition = { duration: shouldReduceMotion ? 0.12 : 0.4, ease: [0.22, 1, 0.36, 1] as const };

  useEffect(() => {
    if (!photo) {
      setPhotoPreview('');
      return;
    }
    const url = URL.createObjectURL(photo);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  useEffect(() => {
    const target = revealRef.current;
    if (!revealCount || !target) return;
    return scrollToSection(target, Boolean(shouldReduceMotion));
  }, [revealCount, shouldReduceMotion]);

  const revalidate = (nextDraft: MemberDraft, nextLinks: string[], hasPhoto: boolean) => {
    if (attempted) setErrors(validateMemberDraft(withSex(nextDraft), nextLinks, localToday(), hasPhoto));
  };
  const update = (changes: Partial<MemberDraft>) => {
    const next = { ...draft, ...changes };
    setDraft(next);
    revalidate(next, links, hasExistingPhoto || !!photo);
  };
  const changeLinks = (next: string[]) => {
    setLinks(next);
    revalidate(draft, next, hasExistingPhoto || !!photo);
  };
  const changePhoto = (next: File | null) => {
    setPhoto(next);
    revalidate(draft, links, hasExistingPhoto || !!next);
  };
  const chooseStatus = (value: string) => {
    if (value === draft.status) return;
    update({ status: value });
    setRevealCount((count) => count + 1);
  };

  const fieldId = (key: string) => `${id}-${key}`;
  const describedBy = (key: string) => (errors[key] ? `${fieldId(key)}-error` : undefined);
  const errorText = (key: string) => {
    const code = errors[key] as 'invalid' | 'invalidDate' | 'invalidPeriod' | 'invalidLink' | undefined;
    return code ? rules[code] : '';
  };
  const fieldError = (key: string) =>
    errors[key] ? (
      <p id={`${fieldId(key)}-error`} className="register-form__error">
        {errorText(key)}
      </p>
    ) : null;
  const inputProps = (key: string) => ({
    id: fieldId(key),
    'aria-invalid': !!errors[key],
    'aria-describedby': describedBy(key),
  });
  const optionalBadge = <span className="register-form__badge">{t.optional}</span>;
  // Versão discreta, só para Data de nascimento e Sexo.
  const subtleOptionalBadge = <span className="register-form__badge register-form__badge--subtle">{t.optional}</span>;

  const section = (
    key: string,
    sectionIcon: ReactNode,
    title: string,
    help: string | null,
    children: ReactNode,
    options: { optional?: boolean; extra?: ReactNode } = {},
  ) => (
    <section key={key} className="register-form__section" data-member-field={key} aria-labelledby={`${fieldId(key)}-title`}>
      <div className="register-form__section-head">
        <span className="register-form__section-icon">{sectionIcon}</span>
        <div className="min-w-0">
          <div className="register-form__section-title-row">
            <h3 id={`${fieldId(key)}-title`} className="register-form__section-title">
              {title}
            </h3>
            {options.optional && optionalBadge}
            {options.extra}
          </div>
          {help && <p className="register-form__section-help">{withEmphasis(help)}</p>}
        </div>
      </div>
      <div className="register-form__section-body">{children}</div>
    </section>
  );

  const radioCards = (
    key: 'sex' | 'status' | 'category' | 'researcherStage',
    items: { value: string; label: string }[],
    variant: 'sex' | 'status' | 'square',
    onChoose: (value: string) => void = (value) => update({ [key]: value } as Partial<MemberDraft>),
    // Clicar de novo na opção marcada desmarca (só o Sexo usa isso).
    onUnselect?: () => void,
  ) => (
    <div className={`register-form__choices register-form__choices--${variant}`} aria-invalid={!!errors[key]}>
      {items.map((item) => (
        <label key={item.value} className="register-form__choice">
          <input
            type="radio"
            name={fieldId(key)}
            value={item.value}
            checked={draft[key] === item.value}
            onChange={() => onChoose(item.value)}
            onClick={() => {
              if (onUnselect && draft[key] === item.value) onUnselect();
            }}
          />
          {/* A bolinha desenhada: o <input> acima fica invisível, cobrindo o cartão. */}
          <span className="register-form__choice-mark" aria-hidden="true">
            <span className="register-form__choice-dot" />
          </span>
          <span>{item.label}</span>
        </label>
      ))}
    </div>
  );

  const bioField = (key: 'bio' | 'bioEn', placeholder?: string) => {
    const used = draft[key].length;
    return (
      <div className="register-form__textarea-wrap">
        <textarea
          {...inputProps(key)}
          className="register-form__input register-form__textarea"
          rows={7}
          maxLength={BIO_MAX_LENGTH}
          placeholder={placeholder}
          value={draft[key]}
          // Escrever o "Sobre" desfaz o "prefiro não preencher" de um cadastro antigo.
          onChange={(event) => update({ [key]: event.target.value, bioOptOut: false } as Partial<MemberDraft>)}
        />
        <span className="register-form__counter" aria-live="polite">
          {key === 'bio'
            ? t.bio.counter.replace('{count}', String(used)).replace('{max}', String(BIO_MAX_LENGTH))
            : t.english.remaining.replace('{count}', String(Math.max(0, BIO_MAX_LENGTH - used)))}
        </span>
      </div>
    );
  };

  const researchAreaInput = (key: 'researchArea' | 'researchAreaEn', placeholder?: string) => (
    <input
      {...inputProps(key)}
      className="register-form__input"
      maxLength={70}
      placeholder={placeholder}
      aria-required={key === 'researchArea' || undefined}
      value={draft[key]}
      onChange={(event) => update({ [key]: event.target.value } as Partial<MemberDraft>)}
      onBlur={() => update({ [key]: normalizeResearchArea(draft[key]) } as Partial<MemberDraft>)}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          update({ [key]: normalizeResearchArea(draft[key]) } as Partial<MemberDraft>);
        }
      }}
    />
  );

  const submit: NonNullable<ComponentProps<'form'>['onSubmit']> = async (event) => {
    event.preventDefault();
    if (busy) return;
    const nextErrors = validateMemberDraft(withSex(draft), links, localToday(), hasExistingPhoto || !!photo);
    setAttempted(true);
    setErrors(nextErrors);
    setError('');
    if (Object.keys(nextErrors).length) {
      setError(rules.error);
      if (nextErrors.bioEn || nextErrors.researchAreaEn) setEnglishOpen(true);
      requestAnimationFrame(() => {
        const first = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
        if (!first) return;
        const input = first.matches('input,textarea,button') ? first : first.querySelector<HTMLElement>('input,textarea,button');
        input?.focus({ preventScroll: true });
        (first.closest('[data-member-field]') ?? first).scrollIntoView({
          behavior: shouldReduceMotion ? 'auto' : 'smooth',
          block: 'center',
        });
      });
      return;
    }
    if (preview) {
      onSaved();
      return;
    }
    setBusy(true);
    try {
      const payload = memberPayload(withSex(draft), links, originalLinks);
      if (advisors.length) payload.advisor = { set: current && draft.advisor ? [draft.advisor] : [] };
      if (photo) payload.photo = await uploadImage(photo, jwt);
      if (entity?.documentId) await updateEntry('members', String(entity.documentId), payload, jwt);
      else await createEntry('members', payload, jwt);
      onSaved();
    } catch (cause) {
      setError(mensagemDeErro(rules.saveError, cause));
    } finally {
      setBusy(false);
    }
  };

  const foto = useImagem(photoPreview || existingPhoto);

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="register-form" aria-busy={busy}>
      <fieldset disabled={busy} className="register-form__fieldset">
        {/* ============ Parte inicial: igual para todos ============ */}
        {/* Entrada da etapa: os blocos do início sobem em cascata (--enter-order), depois do título. */}
        <div className="register-form__photo register-form__enter" data-member-field="photo" style={{ '--enter-order': 2 } as CSSProperties}>
          <input
            ref={photoInputRef}
            type="file"
            accept={PHOTO_TYPES.join(',')}
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(event) => {
              const file = event.target.files?.[0] ?? null;
              if (file && !fotoAceita(file)) {
                setPhotoError(true);
                event.target.value = '';
                return;
              }
              setPhotoError(false);
              changePhoto(file);
            }}
          />
          <button
            type="button"
            className="register-form__avatar"
            tabIndex={-1}
            aria-hidden="true"
            onClick={() => photoInputRef.current?.click()}
          >
            {foto.src ? (
              <img {...foto} alt="" />
            ) : (
              <svg viewBox="0 0 120 120" className="register-form__silhouette" aria-hidden="true">
                <circle cx="60" cy="46" r="21" />
                <path d="M18 120c0-26 19-42 42-42s42 16 42 42Z" />
              </svg>
            )}
            <span className="register-form__camera">{ICONS.camera}</span>
          </button>
          <div className="register-form__photo-text">
            <p className="register-form__photo-label">{t.photo}</p>
            <button
              id={fieldId('photo')}
              type="button"
              className={`register-form__upload ${FOCUS_RING}`}
              aria-invalid={!!errors.photo || photoError}
              aria-describedby={`${fieldId('photo')}-hint`}
              onClick={() => photoInputRef.current?.click()}
            >
              {ICONS.upload}
              <span>{photo || hasExistingPhoto ? t.changeImage : t.selectImage}</span>
            </button>
            <p id={`${fieldId('photo')}-hint`} className="register-form__hint">
              {photo ? photo.name : t.photoHint}
            </p>
            {photo && (
              <button
                type="button"
                className={`register-form__text-button ${FOCUS_RING}`}
                onClick={() => {
                  changePhoto(null);
                  if (photoInputRef.current) photoInputRef.current.value = '';
                }}
              >
                {t.removeImage}
              </button>
            )}
            {photoError ? (
              <p className="register-form__error" role="alert">
                {t.photoInvalid}
              </p>
            ) : (
              errors.photo && (
                <p id={`${fieldId('photo')}-error`} className="register-form__error">
                  {errorText('photo')}
                </p>
              )
            )}
          </div>
        </div>

        <div className="register-form__field register-form__enter" data-member-field="name" style={{ '--enter-order': 3 } as CSSProperties}>
          <label htmlFor={fieldId('name')} className="register-form__label">
            {t.name}
          </label>
          <div className="register-form__input-wrap">
            {prefix && <span className="register-form__prefix">{prefix}</span>}
            <input
              {...inputProps('name')}
              className={`register-form__input${prefix ? ' register-form__input--prefixed' : ''}`}
              autoComplete="name"
              placeholder={t.namePlaceholder}
              aria-required
              value={draft.name}
              onChange={(event) => update({ name: event.target.value })}
            />
          </div>
          {fieldError('name')}
        </div>

        <div className="register-form__field register-form__enter" data-member-field="birthDate" style={{ '--enter-order': 4 } as CSSProperties}>
          <label htmlFor={fieldId('birthDate')} className="register-form__label">
            {t.birthDate}
            {subtleOptionalBadge}
          </label>
          {/*
           * O rascunho guarda a data como "DD/MM/AAAA" (a validação e o envio
           * esperam isso); o seletor mostra no formato do idioma da página.
           */}
          <DateField
            id={fieldId('birthDate')}
            locale={locale}
            inputClassName="register-form__input"
            autoComplete="bday"
            max={localToday()}
            invalid={!!errors.birthDate}
            describedBy={describedBy('birthDate')}
            value={birthDateISO(draft.birthDate) ?? (draft.birthDate ? INVALID_DATE : '')}
            // Informar a data desfaz o "prefiro não informar" de um cadastro antigo.
            onChange={(value) => {
              const birthDate = value && value !== INVALID_DATE ? `${value.slice(8, 10)}/${value.slice(5, 7)}/${value.slice(0, 4)}` : value;
              update({ birthDate, birthDateHidden: birthDate ? false : draft.birthDateHidden });
            }}
          />
          {fieldError('birthDate')}
        </div>

        <fieldset className="register-form__field register-form__enter" data-member-field="sex" aria-describedby={describedBy('sex')} style={{ '--enter-order': 5 } as CSSProperties}>
          <legend className="register-form__label">
            {t.sex}
            {subtleOptionalBadge}
          </legend>
          {radioCards(
            'sex',
            [
              { value: 'male', label: t.male },
              { value: 'female', label: t.female },
            ],
            'sex',
            undefined,
            () => update({ sex: SEX_NOT_INFORMED }),
          )}
          {fieldError('sex')}
        </fieldset>

        <fieldset className="register-form__field register-form__enter" data-member-field="status" aria-describedby={`${fieldId('status')}-help`} style={{ '--enter-order': 6 } as CSSProperties}>
          <legend className="register-form__label">{t.status}</legend>
          <p id={`${fieldId('status')}-help`} className="register-form__label-help">
            {t.statusHelp}
          </p>
          {radioCards(
            'status',
            [
              { value: 'current', label: t.current },
              { value: 'former', label: t.former },
            ],
            'status',
            chooseStatus,
          )}
          {fieldError('status')}
        </fieldset>

        {/* ============ O resto, conforme a situação escolhida ============ */}
        {/* A linha com a seta fica sempre: antes da escolha, pede para escolher; depois, indica o que vem abaixo. */}
        <div ref={revealRef} className="register-form__continue register-form__enter" style={{ '--enter-order': 7 } as CSSProperties}>
          <span className="register-form__continue-line" aria-hidden="true">
            <span />
            {ICONS.chevron}
            <span />
          </span>
          <p className="register-form__continue-text">{current || former ? t.continueBelow : t.chooseToContinue}</p>
        </div>

        {(current || former) && (
          <>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={draft.status}
                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                transition={transition}
              >
                {current && (
                  <>
                    {section(
                      'category',
                      ICONS.briefcase,
                      t.category.title,
                      t.category.help,
                      <>
                        {radioCards(
                          'category',
                          categories.map((value) => ({ value, label: roleLabels[value] })),
                          'square',
                        )}
                        {fieldError('category')}
                        {researcher && (
                          <fieldset className="register-form__substep" data-member-field="researcherStage">
                            <legend className="register-form__sublabel">{t.researcherStage}</legend>
                            {radioCards(
                              'researcherStage',
                              stages.map((value) => ({ value, label: rules.stages[value] })),
                              'square',
                            )}
                            {fieldError('researcherStage')}
                          </fieldset>
                        )}
                      </>,
                    )}
                    {section(
                      'researchArea',
                      ICONS.layers,
                      t.researchArea.title,
                      t.researchArea.help,
                      <>
                        {researchAreaInput('researchArea', t.researchArea.placeholder)}
                        {fieldError('researchArea')}
                      </>,
                      { extra: <AreaExamples locale={locale} className="register-form__help-button" /> },
                    )}
                    {advisors.length > 0 &&
                      section(
                        'advisor',
                        ICONS.cap,
                        t.advisor.title,
                        t.advisor.help,
                        <select
                          {...inputProps('advisor')}
                          className="register-form__input"
                          aria-labelledby={`${fieldId('advisor')}-title`}
                          value={draft.advisor}
                          onChange={(event) => update({ advisor: event.target.value })}
                        >
                          <option value="">{t.advisor.none}</option>
                          {advisors.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>,
                        { optional: true },
                      )}
                  </>
                )}

                {former && (
                  <>
                    {section(
                      'period',
                      ICONS.calendar,
                      t.period.title,
                      t.period.help,
                      <div className="register-form__period">
                        {(['startDate', 'endDate'] as const).map((key) => (
                          <div key={key} data-member-field={key}>
                            <label htmlFor={fieldId(key)} className="register-form__period-label">
                              {key === 'startDate' ? t.period.from : t.period.to}
                            </label>
                            {/* Guardado por mês ("AAAA-MM"), como no painel. */}
                            <MonthField
                              id={fieldId(key)}
                              locale={locale}
                              inputClassName="register-form__input"
                              required
                              invalid={!!errors[key]}
                              describedBy={describedBy(key)}
                              value={/^\d{4}-\d{2}$/.test(draft[key]) ? draft[key] : draft[key] ? INVALID_DATE : ''}
                              onChange={(value) => update({ [key]: value })}
                            />
                            {errors[key] && (
                              <p id={`${fieldId(key)}-error`} className="register-form__error">
                                {errors[key] === 'invalidPeriod' ? rules.invalidPeriod : rules.invalid}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>,
                    )}
                    {section(
                      'academicBackground',
                      ICONS.cap,
                      t.academicBackground.title,
                      t.academicBackground.help,
                      <input
                        {...inputProps('academicBackground')}
                        className="register-form__input"
                        placeholder={t.academicBackground.placeholder}
                        value={draft.academicBackground}
                        onChange={(event) => update({ academicBackground: event.target.value })}
                      />,
                      { optional: true },
                    )}
                  </>
                )}

                {section(
                  'bio',
                  ICONS.pencil,
                  t.bio.title,
                  former ? t.bio.helpFormer : t.bio.helpCurrent,
                  <>
                    {bioField('bio', t.bio.placeholder)}
                    {fieldError('bio')}
                  </>,
                  { optional: true },
                )}

                {section(
                  'english',
                  ICONS.globe,
                  t.english.title,
                  former ? t.english.helpFormer : t.english.helpCurrent,
                  <div className={`register-form__english${englishOpen ? ' is-open' : ''}`}>
                    <button
                      type="button"
                      className={`register-form__english-toggle ${FOCUS_RING}`}
                      aria-expanded={englishOpen}
                      aria-controls={fieldId('english-body')}
                      onClick={() => setEnglishOpen((open) => !open)}
                    >
                      <span className="register-form__english-sign">{englishOpen ? ICONS.minus : ICONS.plus}</span>
                      <span className="register-form__english-label">{t.english.toggle}</span>
                      <span className="register-form__english-chevron">{ICONS.chevron}</span>
                    </button>
                    <AnimatePresence initial={false}>
                      {englishOpen && (
                        <motion.div
                          id={fieldId('english-body')}
                          initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                          animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, height: 'auto' }}
                          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                          transition={{ duration: shouldReduceMotion ? 0.12 : 0.28, ease: 'easeOut' }}
                          className="overflow-hidden"
                        >
                          <div className="register-form__english-body">
                            {current ? (
                              <div data-member-field="researchAreaEn">
                                <div className="register-form__english-field-head">
                                  <label htmlFor={fieldId('researchAreaEn')}>{t.english.researchArea}</label>
                                  {optionalBadge}
                                </div>
                                {researchAreaInput('researchAreaEn')}
                                {fieldError('researchAreaEn')}
                              </div>
                            ) : (
                              <div data-member-field="academicBackgroundEn">
                                <div className="register-form__english-field-head">
                                  <label htmlFor={fieldId('academicBackgroundEn')}>{t.english.academicBackground}</label>
                                  {optionalBadge}
                                </div>
                                <input
                                  {...inputProps('academicBackgroundEn')}
                                  className="register-form__input"
                                  value={draft.academicBackgroundEn}
                                  onChange={(event) => update({ academicBackgroundEn: event.target.value })}
                                />
                              </div>
                            )}
                            <div data-member-field="bioEn">
                              <div className="register-form__english-field-head">
                                <label htmlFor={fieldId('bioEn')}>{t.english.bio}</label>
                                {optionalBadge}
                              </div>
                              {bioField('bioEn')}
                              {fieldError('bioEn')}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>,
                  { optional: true },
                )}

                {section(
                  'links',
                  ICONS.link,
                  t.links.title,
                  t.links.help,
                  <>
                    <div className="register-form__links">
                      {links.map((link, index) => (
                        <div key={index}>
                          <div className="register-form__link-row">
                            <div className="register-form__input-wrap">
                              <span className="register-form__link-icon">
                                <LinkIcon link={{ href: link, kind: 'other' }} />
                              </span>
                              <input
                                {...inputProps(`link-${index}`)}
                                className="register-form__input register-form__input--link"
                                aria-label={`${t.links.field} ${index + 1}`}
                                type="url"
                                placeholder="https://"
                                value={link}
                                onChange={(event) =>
                                  changeLinks(links.map((item, i) => (i === index ? event.target.value : item)))
                                }
                              />
                            </div>
                            <button
                              type="button"
                              className={`register-form__trash ${FOCUS_RING}`}
                              title={t.links.remove}
                              aria-label={`${t.links.remove} ${index + 1}`}
                              onClick={() => changeLinks(links.length > 1 ? links.filter((_, i) => i !== index) : [''])}
                            >
                              {ICONS.trash}
                            </button>
                          </div>
                          {errors[`link-${index}`] && (
                            <p id={`${fieldId(`link-${index}`)}-error`} className="register-form__error">
                              {rules.invalidLink}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                    {links.length < MAX_LINKS && (
                      <button
                        type="button"
                        className={`register-form__add-link ${FOCUS_RING}`}
                        onClick={() => {
                          changeLinks([...links, '']);
                          requestAnimationFrame(() => document.getElementById(fieldId(`link-${links.length}`))?.focus());
                        }}
                      >
                        <span className="register-form__add-link-sign">{ICONS.plus}</span>
                        {t.links.add}
                      </button>
                    )}
                    {fieldError('links')}
                  </>,
                  { optional: true },
                )}

                <div className="register-form__actions">
                  {error && (
                    <p role="alert" className="register-form__alert">
                      {error}
                    </p>
                  )}
                  <button type="submit" className={`register-form__submit ${FOCUS_RING}`}>
                    {busy ? savingLabel : submitLabel}
                  </button>
                  {onCancel && (
                    <button type="button" onClick={onCancel} className={`register-form__cancel ${FOCUS_RING}`}>
                      {t.cancel}
                    </button>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          </>
        )}
      </fieldset>
    </form>
  );
}
