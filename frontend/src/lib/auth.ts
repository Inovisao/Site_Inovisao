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

/** Cria a conta (papel Candidato) e já abre a sessão. */
export async function register(username: string, email: string, password: string): Promise<Session> {
  const response = await fetch(`${STRAPI_URL}/api/auth/local/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ username, email, password }),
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
