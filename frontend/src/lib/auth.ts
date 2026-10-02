import { STRAPI_URL, StrapiError } from './strapi';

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

export function clearSession() {
  window.localStorage.removeItem(SESSION_KEY);
}

export async function login(identifier: string, password: string): Promise<Session> {
  const response = await fetch(`${STRAPI_URL}/api/auth/local`, {
    method: 'POST',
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
    { headers: { Accept: 'application/json' } },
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
 * JWT: a conta existe, mas só vale depois do clique no link enviado. Por isso o
 * retorno diz qual dos dois aconteceu, em vez de tratar a ausência de sessão
 * como erro — que era o que acontecia antes, fazendo a pessoa achar que o
 * cadastro tinha falhado.
 */
export type RegisterResult = { session: Session } | { session: null; confirmationRequired: true };

export async function register(username: string, email: string, password: string): Promise<RegisterResult> {
  const response = await fetch(`${STRAPI_URL}/api/auth/local/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ username, email, password }),
  });

  const body = (await response.json().catch(() => null)) as
    | (Session & { error?: { message?: string } })
    | null;

  if (!response.ok) {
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
