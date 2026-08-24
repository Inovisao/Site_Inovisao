import { NextResponse } from "next/server";
import { ApiError, apiFetch } from "@/lib/api";
import { setAuthToken } from "@/lib/session";
import type { RegisterRequest, TokenResponse, UserRead } from "@/types/api";

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as RegisterRequest;

    const token = await apiFetch<TokenResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
      cache: "no-store",
    });

    await setAuthToken(token.access_token);

    const user = await apiFetch<UserRead>("/users/me", {
      token: token.access_token,
      cache: "no-store",
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json(
        { message: error.message, detail: error.detail },
        { status: error.status },
      );
    }

    return NextResponse.json(
      { message: "Nao foi possivel criar a conta. Verifique se a API esta online." },
      { status: 500 },
    );
  }
}
