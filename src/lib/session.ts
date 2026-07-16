import { cookies } from "next/headers";
import { ApiError, apiFetch } from "@/lib/api";
import type { UserRead } from "@/types/api";

export const AUTH_COOKIE_NAME = "inowiki_access_token";

export async function getAuthToken() {
  const cookieStore = await cookies();
  return cookieStore.get(AUTH_COOKIE_NAME)?.value ?? null;
}

export async function setAuthToken(token: string) {
  const cookieStore = await cookies();

  cookieStore.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60,
  });
}

export async function clearAuthToken() {
  const cookieStore = await cookies();
  cookieStore.delete(AUTH_COOKIE_NAME);
}

export async function getSessionUser() {
  const token = await getAuthToken();

  if (!token) {
    return null;
  }

  try {
    return await apiFetch<UserRead>("/users/me", {
      token,
      cache: "no-store",
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return null;
    }

    throw error;
  }
}

export function isAdmin(user: UserRead | null) {
  return user?.role === "system_admin";
}

export function isProfessor(user: UserRead | null) {
  return user?.role === "professor";
}

export function isParticipant(user: UserRead | null) {
  return user?.role === "participant";
}

export function canViewReports(user: UserRead | null) {
  return user?.role === "system_admin" || user?.role === "professor";
}
