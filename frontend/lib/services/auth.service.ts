import type {
  ApiErrorDetail,
  AuthUser,
  LoginInput,
  LoginResult,
  RegisterInput,
} from "@/lib/types/auth";

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3333").replace(
  /\/+$/,
  "",
);

interface ApiErrorBody {
  code: string;
  message: string;
  details?: ApiErrorDetail[];
}

type ApiEnvelope<T> = { success: true; data: T } | { success: false; error: ApiErrorBody };

export class AuthApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
    readonly details?: ApiErrorDetail[],
  ) {
    super(message);
    this.name = "AuthApiError";
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}/api/v1${path}`, {
      ...init,
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        ...init.headers,
      },
    });
  } catch {
    throw new AuthApiError(
      "Unable to connect to the authentication server. Check your connection and try again.",
      0,
      "NETWORK_ERROR",
    );
  }

  const body = (await response.json().catch(() => null)) as ApiEnvelope<T> | null;

  if (!response.ok || !body || body.success === false) {
    const error = body && body.success === false ? body.error : undefined;
    throw new AuthApiError(
      error?.message ?? "Unexpected server error. Please try again.",
      response.status,
      error?.code,
      error?.details,
    );
  }

  return body.data;
}

export function loginUser(input: LoginInput): Promise<LoginResult> {
  return request<LoginResult>("/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function registerUser(input: RegisterInput): Promise<AuthUser> {
  return request<AuthUser>("/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function getAuthenticatedUser(accessToken: string): Promise<AuthUser> {
  return request<AuthUser>("/auth/me", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
}
