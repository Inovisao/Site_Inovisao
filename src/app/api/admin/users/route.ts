import { NextResponse } from "next/server";
import { ApiError, apiFetch } from "@/lib/api";
import { getAuthToken, getSessionUser, isAdmin } from "@/lib/session";
import type { UserRead, UserRole, UserUpdate } from "@/types/api";

async function requireAdminToken() {
  const [token, user] = await Promise.all([getAuthToken(), getSessionUser()]);

  if (!token || !user) {
    return {
      error: NextResponse.json({ message: "Nao autenticado." }, { status: 401 }),
    };
  }

  if (!isAdmin(user)) {
    return {
      error: NextResponse.json({ message: "Acesso restrito a administradores." }, { status: 403 }),
    };
  }

  return { token, user };
}

export async function GET() {
  const auth = await requireAdminToken();

  if ("error" in auth) {
    return auth.error;
  }

  try {
    const users = await apiFetch<UserRead[]>("/users", {
      token: auth.token,
      cache: "no-store",
    });

    return NextResponse.json({ users, currentUserId: auth.user.id });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json(
        { message: error.message, detail: error.detail },
        { status: error.status },
      );
    }

    return NextResponse.json(
      { message: "Nao foi possivel carregar os usuarios." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await requireAdminToken();

  if ("error" in auth) {
    return auth.error;
  }

  try {
    const payload = (await request.json()) as { userId?: string; role?: UserRole };

    if (!payload.userId || !payload.role) {
      return NextResponse.json(
        { message: "Usuario e perfil sao obrigatorios." },
        { status: 400 },
      );
    }

    const update: UserUpdate = { role: payload.role };
    const user = await apiFetch<UserRead>(`/users/${payload.userId}`, {
      method: "PATCH",
      token: auth.token,
      body: JSON.stringify(update),
      cache: "no-store",
    });

    return NextResponse.json({ user });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json(
        { message: error.message, detail: error.detail },
        { status: error.status },
      );
    }

    return NextResponse.json(
      { message: "Nao foi possivel atualizar o perfil." },
      { status: 500 },
    );
  }
}
