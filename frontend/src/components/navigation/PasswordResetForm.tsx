import { useEffect, useId, useState } from 'react';
import type { ComponentProps } from 'react';
import { m, useReducedMotion } from 'motion/react';
import type { Locale } from '../../i18n/config';
import { ROUTES } from '../../i18n/routes';
import type { Translations } from '../../i18n/translations';
import { resetPassword } from '../../lib/auth';
import { servidorIndisponivel } from '../../lib/strapi';
import { isStrongPassword, MIN_PASSWORD_LENGTH } from '../../lib/passwordPolicy';
import { comMovimento } from '../motion/ComMovimento';

/**
 * Página aberta pelo link de "esqueci a senha" ou pelo convite do Host. O código
 * vem na URL (?code=…), vale uma vez e tem prazo; trocá-lo pela senha nova já
 * abre a sessão, então a pessoa cai direto no portal, sem um segundo login.
 *
 * Quem chega aqui sem código (digitou o endereço, ou o link veio cortado pelo
 * programa de e-mail) recebe a explicação, não um formulário que falharia no
 * envio.
 */

interface PasswordResetFormProps {
  content: Translations['passwordReset'];
  locale: Locale;
}

const INPUT =
  'w-full rounded-xl border border-[#202863]/15 bg-white px-3.5 py-2.5 text-sm text-[#101d70] transition duration-200 placeholder:text-[#8894b4] hover:border-[#202863]/30 focus:border-[#2f6be6] focus:outline-none focus:ring-2 focus:ring-[#2f6be6]/25';
const FOCUS_RING = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2f6be6] focus-visible:ring-offset-2';

function PasswordResetForm({ content, locale }: PasswordResetFormProps) {
  const ids = { password: useId(), confirm: useId() };
  const [code, setCode] = useState<string | null>(null);
  const [invited, setInvited] = useState(false);
  const [checked, setChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setCode(params.get('code'));
    setInvited(params.get('convite') === '1');
    setChecked(true);
  }, []);

  const handleSubmit: NonNullable<ComponentProps<'form'>['onSubmit']> = async (event) => {
    event.preventDefault();
    if (submitting || !code) return;

    const form = new FormData(event.currentTarget);
    const password = String(form.get('password') ?? '');
    const confirm = String(form.get('confirm') ?? '');

    if (password !== confirm) {
      setError(content.mismatch);
      return;
    }

    // As mesmas regras do cadastro; o servidor recusaria uma senha fraca.
    if (!isStrongPassword(password)) {
      setError(content.weak);
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await resetPassword(code, password);
      setDone(true);
      window.location.assign(ROUTES.dashboard[locale]);
    } catch (erro) {
      // Sem servidor o link continua valendo: mandar pedir outro seria errado.
      setError(servidorIndisponivel(erro) ? content.connectionError : content.error);
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto flex min-h-[70vh] w-full max-w-md items-center px-5 py-28">
      <m.div
        initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: shouldReduceMotion ? 0.12 : 0.32, ease: [0.22, 1, 0.36, 1] }}
        className="w-full overflow-hidden rounded-2xl border border-[#202863]/10 bg-white shadow-[0_20px_50px_-30px_rgba(32,40,99,0.45)]"
      >
        <div className="bg-gradient-to-br from-[#101d70] to-[#070d2b] px-6 py-6 text-white">
          <span aria-hidden="true" className="logo-icon block h-9 w-12 text-white/90" />
          <h1 className="mt-4 text-xl font-bold leading-tight">{invited ? content.inviteHeading : content.heading}</h1>
          <p className="mt-1.5 text-sm text-blue-100/80">{invited ? content.inviteParagraph : content.paragraph}</p>
        </div>
        <div aria-hidden="true" className="h-1 bg-[#FEB13F]" />

        <div className="px-6 py-6">
          {/* Enquanto a URL não foi lida, nada é afirmado: dizer "link inválido"
              por um instante e voltar atrás seria pior que esperar. */}
          {!checked ? null : !code ? (
            <p className="text-sm text-[#5a6a92]" role="status">
              {content.missingCode}
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="grid gap-4">
              <div>
                <label htmlFor={ids.password} className="text-xs font-bold uppercase tracking-wide text-[#5a6a92]">
                  {content.passwordLabel}
                </label>
                <input
                  id={ids.password}
                  name="password"
                  type="password"
                  required
                  minLength={MIN_PASSWORD_LENGTH}
                  autoComplete="new-password"
                  className={`${INPUT} mt-1.5`}
                />
              </div>
              <div>
                <label htmlFor={ids.confirm} className="text-xs font-bold uppercase tracking-wide text-[#5a6a92]">
                  {content.confirmLabel}
                </label>
                <input
                  id={ids.confirm}
                  name="confirm"
                  type="password"
                  required
                  minLength={MIN_PASSWORD_LENGTH}
                  autoComplete="new-password"
                  className={`${INPUT} mt-1.5`}
                />
              </div>

              {error && (
                <p className="rounded-xl border border-[#a63b32]/25 bg-[#fdeeed] px-3.5 py-2.5 text-sm text-[#a63b32]" role="alert">
                  {error}
                </p>
              )}
              {done && (
                <p className="rounded-xl border border-[#2f6be6]/20 bg-[#eaf1ff] px-3.5 py-2.5 text-sm text-[#1e3f8f]" role="status">
                  {content.success}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting || done}
                className={`mt-1 rounded-full bg-[#FEB13F] py-3 text-sm font-bold text-[#3d2a06] transition duration-200 hover:brightness-105 disabled:opacity-60 ${FOCUS_RING}`}
              >
                {submitting ? content.submitting : content.submit}
              </button>
            </form>
          )}

          <p className="mt-6 text-center text-sm">
            <a href={ROUTES.home[locale]} className={`rounded-sm font-bold text-[#2f6be6] hover:underline ${FOCUS_RING}`}>
              {content.backToSite}
            </a>
          </p>
        </div>
      </m.div>
    </section>
  );
}

export default comMovimento(PasswordResetForm);
