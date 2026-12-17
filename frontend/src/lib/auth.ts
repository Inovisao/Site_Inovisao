import { apagarRascunhos } from './rascunhos';
import { STRAPI_URL, StrapiError, TEMPO_LIMITE_MS } from './strapi';

/**
 * Sessão da área de integrantes. Usa o users-permissions do Strapi: o login
 * troca usuário e senha por um JWT, que autoriza os cadastros feitos no painel.
 * O usuário é criado pelo admin do Strapi (Content Manager → Users).
 */

const SESSION_KEY = 'inovisao.session';

export interface Session {
  jwt: string;
  user: {
    id: number;
    username: string;
    email: string;
  };
}

export function getSession(): Session | null {
  if (typeof window === 'undefined') return null;

  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Session;
    return parsed?.jwt ? parsed : null;
  } catch {
    return null;
  }
}

export function setSession(session: Session) {
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

/*
 * A sessão morreu no meio do caminho.
 *
 * O token tem prazo, e uma aba aberta desde ontem continua tentando gravar com
 * ele. Antes, isso só aparecia como "não foi possível salvar" e a pessoa
 * repetia o clique sem entender. Agora quem recebe 401 avisa o painel, que
 * volta para a entrada em vez de insistir com uma credencial vencida.
 */
export const SESSION_EXPIRED_EVENT = 'inovisao:sessao-expirada';

export function announceExpiredSession() {
  clearSession();
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT));
}

export function clearSession() {
  window.localStorage.removeItem(SESSION_KEY);
  apagarRascunhos();
}

export async function login(identifier: string, password: string): Promise<Session> {
  const response = await fetch(`${STRAPI_URL}/api/auth/local`, {
    method: 'POST',
    signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ identifier, password }),
  });

  const body = (await response.json().catch(() => null)) as
    | (Session & { error?: { message?: string } })
    | null;

  if (!response.ok || !body?.jwt) {
    throw new StrapiError(body?.error?.message ?? `Strapi respondeu ${response.status}`, response.status);
  }

  const session: Session = { jwt: body.jwt, user: body.user };
  setSession(session);
  return session;
}

export const authHeaders = (jwt: string) => ({ Authorization: `Bearer ${jwt}` });

/*
 * Entrada pela conta Google.
 *
 * Quem conversa com o Google é o Strapi (users-permissions): o botão só manda a
 * pessoa para /api/connect/google. No fim do caminho o Strapi devolve o
 * navegador à URL cadastrada no painel do provedor, com um access_token na barra
 * de endereço — é esse token que trocamos aqui pelo JWT da sessão, o mesmo que o
 * login por usuário e senha produz.
 */
export const GOOGLE_TOKEN_PARAM = 'access_token';

export const googleLoginUrl = (): string => `${STRAPI_URL}/api/connect/google`;

/**
 * Fecha o login do Google quando a pessoa volta com o token na URL. Devolve null
 * quando não há token (o caso comum: a página foi aberta normalmente).
 */
export async function completeGoogleLogin(search: string = window.location.search): Promise<Session | null> {
  const token = new URLSearchParams(search).get(GOOGLE_TOKEN_PARAM);
  if (!token) return null;

  const response = await fetch(
    `${STRAPI_URL}/api/auth/google/callback?${GOOGLE_TOKEN_PARAM}=${encodeURIComponent(token)}`,
    { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(TEMPO_LIMITE_MS) },
  );

  const body = (await response.json().catch(() => null)) as (Session & { error?: { message?: string } }) | null;

  if (!response.ok || !body?.jwt) {
    throw new StrapiError(body?.error?.message ?? `Strapi respondeu ${response.status}`, response.status);
  }

  const session: Session = { jwt: body.jwt, user: body.user };
  setSession(session);
  return session;
}

/*
 * Cria a conta (papel Candidato).
 *
 * Com a confirmação de e-mail ligada no servidor, o Strapi responde 200 sem
 * JWT: a conta existe, mas só vale depois do código enviado por e-mail. Por isso o
 * retorno diz qual dos dois aconteceu, em vez de tratar a ausência de sessão
 * como erro — que era o que acontecia antes, fazendo a pessoa achar que o
 * cadastro tinha falhado.
 */
export type RegisterResult =
  | { session: Session }
  | { session: null; confirmationRequired: true }
  // A conta foi criada, mas o e-mail não saiu. Importa distinguir: tentar de
  // novo responderia "e-mail já usado" e a pessoa ficaria sem entender nada.
  | { session: null; confirmationRequired: true; emailFailed: true };

/*
 * Quem tenta entrar com a conta ainda sem confirmar vai para a página de
 * cadastro com ?confirmar=<e-mail> e cai direto no passo do código.
 */
export const CONFIRM_EMAIL_PARAM = 'confirmar';

export const isUnconfirmedError = (error: unknown) =>
  error instanceof StrapiError && /not confirmed/i.test(error.message);

/*
 * Confirma o e-mail com o código de 6 dígitos que chegou por e-mail e já abre a
 * sessão (ver backend/src/extensions/users-permissions). Os erros chegam como
 * "Invalid code", "Code expired" ou "Too many attempts".
 */
export async function confirmEmailCode(email: string, code: string): Promise<Session> {
  const response = await fetch(`${STRAPI_URL}/api/auth/email-confirmation-code`, {
    method: 'POST',
    signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ email, code }),
  });

  const body = (await response.json().catch(() => null)) as (Session & { error?: { message?: string } }) | null;

  if (!response.ok || !body?.jwt) {
    throw new StrapiError(body?.error?.message ?? `Strapi respondeu ${response.status}`, response.status);
  }

  const session: Session = { jwt: body.jwt, user: body.user };
  setSession(session);
  return session;
}

/** Reenvia o código de confirmação de uma conta que já existe (gera um código novo). */
export async function resendConfirmation(email: string): Promise<void> {
  const response = await fetch(`${STRAPI_URL}/api/auth/send-email-confirmation`, {
    method: 'POST',
    signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ email }),
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
    throw new StrapiError(body?.error?.message ?? `Strapi respondeu ${response.status}`, response.status);
  }
}

export async function register(username: string, email: string, password: string): Promise<RegisterResult> {
  const response = await fetch(`${STRAPI_URL}/api/auth/local/register`, {
    method: 'POST',
    signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ username, email, password }),
  });

  const body = (await response.json().catch(() => null)) as
    | (Session & { error?: { message?: string } })
    | null;

  if (!response.ok) {
    // O Strapi cria a conta e só depois tenta enviar: quando o envio falha, a
    // conta existe e a confirmação pode ser reenviada (ver resendConfirmation).
    if (/confirmation email/i.test(body?.error?.message ?? '')) {
      return { session: null, confirmationRequired: true, emailFailed: true };
    }
    throw new StrapiError(body?.error?.message ?? `Strapi respondeu ${response.status}`, response.status);
  }

  // Sem JWT e sem erro: a conta nasceu esperando a confirmação por e-mail.
  if (!body?.jwt) return { session: null, confirmationRequired: true };

  const session: Session = { jwt: body.jwt, user: body.user };
  setSession(session);
  return { session };
}

/*
 * Esqueci a senha.
 *
 * O Strapi responde 200 mesmo quando o e-mail não existe — de propósito: senão a
 * tela viraria um jeito de descobrir quem tem conta. Por isso a mensagem na tela
 * fala em "se existir uma conta", em vez de confirmar.
 */
export async function requestPasswordReset(email: string): Promise<void> {
  const response = await fetch(`${STRAPI_URL}/api/auth/forgot-password`, {
    method: 'POST',
    signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ email }),
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
    throw new StrapiError(body?.error?.message ?? `Strapi respondeu ${response.status}`, response.status);
  }
}

/** Troca o código do e-mail por uma senha nova e já abre a sessão. */
export async function resetPassword(code: string, password: string): Promise<Session> {
  const response = await fetch(`${STRAPI_URL}/api/auth/reset-password`, {
    method: 'POST',
    signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ code, password, passwordConfirmation: password }),
  });

  const body = (await response.json().catch(() => null)) as (Session & { error?: { message?: string } }) | null;

  if (!response.ok || !body?.jwt) {
    throw new StrapiError(body?.error?.message ?? `Strapi respondeu ${response.status}`, response.status);
  }

  const session: Session = { jwt: body.jwt, user: body.user };
  setSession(session);
  return session;
}

export interface LoginOptions {
  // Entrada pelo Google configurada no servidor.
  google: boolean;
  // Há provedor de e-mail: "esqueci a senha" e os avisos chegam a alguém.
  email: boolean;
  // O cadastro pede o código enviado por e-mail.
  confirmation: boolean;
}

/**
 * O que o servidor sabe fazer hoje. A tela só oferece o que funciona: um botão
 * do Google sem credenciais levava a pessoa para uma página de erro da API.
 * Sem resposta, devolve null, e a tela mostra só o caminho de sempre.
 */
export async function fetchLoginOptions(): Promise<LoginOptions | null> {
  try {
    const response = await fetch(`${STRAPI_URL}/api/session/options`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    });
    return response.ok ? ((await response.json()) as LoginOptions) : null;
  } catch {
    return null;
  }
}
