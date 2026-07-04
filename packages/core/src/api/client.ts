/**
 * Finsaint API Client
 * Base URL: https://portal-api.on-forge.com/api/v1
 *
 * Handles authentication, request/response lifecycle,
 * token refresh, and error normalization.
 */

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ??
  process.env.EXPO_PUBLIC_API_URL ??
  "https://portal-api.on-forge.com/api/v1";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly errors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export type ApiResponse<T> = {
  data: T;
  message?: string;
};

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  params?: Record<string, string | number | boolean | undefined> | undefined;
  isMultipart?: boolean;
  token?: string | undefined;
};

function buildUrl(
  path: string,
  params?: Record<string, string | number | boolean | undefined>,
): string {
  const url = new URL(`${API_BASE_URL}${path}`);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    });
  }
  return url.toString();
}

async function parseError(res: Response): Promise<ApiError> {
  let body: {
    message?: string;
    error?: string;
    errors?: Record<string, string[]>;
    code?: string;
  } = {};

  try {
    body = (await res.json()) as typeof body;
  } catch {
    // ignore parse error
  }

  return new ApiError(
    res.status,
    body.code ?? String(res.status),
    body.message ?? body.error ?? `Request failed with status ${res.status}`,
    body.errors,
  );
}

/**
 * Core fetch wrapper — use via the typed endpoint functions,
 * not directly.
 */
export async function apiFetch<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = "GET", body, params, isMultipart = false, token } = options;

  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let fetchBody: any = null;

  if (body !== undefined) {
    if (isMultipart && body instanceof FormData) {
      fetchBody = body;
      // Don't set Content-Type — browser sets it with boundary
    } else {
      headers["Content-Type"] = "application/json";
      fetchBody = JSON.stringify(body);
    }
  }

  const url = buildUrl(path, params);

  const res = await fetch(url, {
    method,
    headers,
    body: fetchBody,
  });

  if (!res.ok) {
    throw await parseError(res);
  }

  // Handle 204 No Content
  if (res.status === 204) {
    return undefined as T;
  }

  return res.json() as Promise<T>;
}

/**
 * Create an authenticated API client bound to a token.
 * Use this in components / server actions.
 */
export function createApiClient(token: string | null) {
  const t = token ?? undefined;
  return {
    get: <T>(
      path: string,
      params?: Record<string, string | number | boolean | undefined>,
    ) => apiFetch<T>(path, { method: "GET", params: params ?? undefined, token: t }),

    post: <T>(path: string, body?: unknown, isMultipart = false) =>
      apiFetch<T>(path, { method: "POST", body, isMultipart, token: t }),

    put: <T>(path: string, body?: unknown) =>
      apiFetch<T>(path, { method: "PUT", body, token: t }),

    patch: <T>(path: string, body?: unknown) =>
      apiFetch<T>(path, { method: "PATCH", body, token: t }),

    delete: <T>(path: string) =>
      apiFetch<T>(path, { method: "DELETE", token: t }),
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
