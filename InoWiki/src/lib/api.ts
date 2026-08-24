import type { ApiErrorResponse } from "@/types/api";

const DEFAULT_API_URL = "http://localhost:8000";

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly detail?: ApiErrorResponse["detail"],
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function getApiUrl() {
  return (process.env.API_URL ?? DEFAULT_API_URL).replace(/\/$/, "");
}

function buildHeaders(headers: HeadersInit | undefined, token?: string) {
  const requestHeaders = new Headers(headers);

  if (!requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }

  if (token) {
    requestHeaders.set("Authorization", `Bearer ${token}`);
  }

  return requestHeaders;
}

async function readError(response: Response): Promise<ApiErrorResponse | null> {
  try {
    return (await response.json()) as ApiErrorResponse;
  } catch {
    return null;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { token?: string } = {},
): Promise<T> {
  const { token, headers, ...fetchOptions } = options;
  const response = await fetch(`${getApiUrl()}${path}`, {
    ...fetchOptions,
    headers: buildHeaders(headers, token),
  });

  if (!response.ok) {
    const errorBody = await readError(response);
    const detail = errorBody?.detail;
    const message = typeof detail === "string" ? detail : `Erro na API: ${response.status}`;

    throw new ApiError(message, response.status, detail);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}
