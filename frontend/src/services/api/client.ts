/**
 * Single configurable HTTP client for the planner backend.
 *
 * Every network call in the app goes through `request()` so the FastAPI base
 * URL, JWT header, JSON handling and error shape are configured in one place.
 * No feature data is defined here — responses are whatever the backend returns.
 */

import { isDemoToken } from "@/lib/demo-auth";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000"
).replace(/\/$/, "");

export const WS_BASE_URL = (
  process.env.NEXT_PUBLIC_WS_BASE_URL ||
  API_BASE_URL.replace(/^http/, "ws")
).replace(/\/$/, "");

const TOKEN_KEY = "ai1-travel-planner.access_token";
const TOKEN_EVENT = "ai1-travel-planner:token";

export function readToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function writeToken(token: string | null) {
  if (typeof window === "undefined") return;
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage disabled — session stays in memory only */
  }
  window.dispatchEvent(new CustomEvent(TOKEN_EVENT, { detail: token }));
}

export function onTokenChange(handler: (token: string | null) => void) {
  if (typeof window === "undefined") return () => {};
  const listener = (event: Event) => {
    handler((event as CustomEvent<string | null>).detail ?? readToken());
  };
  window.addEventListener(TOKEN_EVENT, listener);
  return () => window.removeEventListener(TOKEN_EVENT, listener);
}

export class ApiError extends Error {
  readonly status: number;
  readonly detail: unknown;
  readonly url: string;

  constructor(status: number, message: string, detail: unknown, url: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
    this.url = url;
  }

  /** 409 — the solver could not satisfy the requested constraints. */
  get isConflict() {
    return this.status === 409;
  }

  get isAuthError() {
    return this.status === 401 || this.status === 403;
  }

  /** status 0 means fetch itself failed: backend down or CORS. */
  get isUnreachable() {
    return this.status === 0;
  }

  /** Best-effort human sentence from FastAPI's `detail` field. */
  get reason(): string {
    const detail = this.detail as
      | { detail?: unknown; message?: unknown; conflicts?: unknown }
      | string
      | null;
    if (typeof detail === "string") return detail;
    if (detail && typeof detail === "object") {
      const record = detail as Record<string, unknown>;
      for (const key of ["detail", "message", "error"]) {
        if (typeof record[key] === "string") return record[key] as string;
      }
      if (record.detail && typeof record.detail === "object") {
        const nested = record.detail as Record<string, unknown>;
        if (typeof nested.message === "string") return nested.message;
      }
    }
    return this.message;
  }
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (error instanceof DOMException && error.name === "AbortError") {
    return new ApiError(0, "Request cancelled", null, API_BASE_URL);
  }
  return new ApiError(
    0,
    error instanceof Error ? error.message : "Unexpected request failure",
    null,
    API_BASE_URL,
  );
}

function buildUrl(path: string, query?: Record<string, unknown>) {
  const url = new URL(
    path.startsWith("http") ? path : `${API_BASE_URL}${path}`,
  );
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === "") continue;
      url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Record<string, unknown>;
  signal?: AbortSignal;
  /** Skip the Authorization header (auth endpoints issue the token). */
  anonymous?: boolean;
}

async function parseBody(response: Response): Promise<unknown> {
  if (response.status === 204) return null;
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export async function request<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = "GET", body, query, signal, anonymous = false } = options;
  const url = buildUrl(path, query);

  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (!anonymous) {
    const token = readToken();
    if (token && !isDemoToken(token)) headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      cache: "no-store",
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw toApiError(error);
    }
    throw new ApiError(
      0,
      `Can't reach the planner API at ${API_BASE_URL}. Start FastAPI or set NEXT_PUBLIC_API_BASE_URL.`,
      null,
      url,
    );
  }

  const payload = await parseBody(response);

  if (!response.ok) {
    const detail =
      payload && typeof payload === "object" && "detail" in payload
        ? (payload as { detail: unknown }).detail
        : payload;
    const message =
      typeof detail === "string"
        ? detail
        : response.status === 401
          ? "Your session expired. Sign in again to continue."
          : response.status === 404
            ? "The backend has no record for that request."
            : response.status === 409
              ? "The plan conflicts with your constraints."
              : `Request failed (${response.status} ${response.statusText}).`;
    throw new ApiError(response.status, message, detail, url);
  }

  return payload as T;
}

export const api = {
  get: <T>(path: string, options?: Omit<RequestOptions, "method">) =>
    request<T>(path, { ...options, method: "GET" }),
  post: <T>(
    path: string,
    body?: unknown,
    options?: Omit<RequestOptions, "method" | "body">,
  ) => request<T>(path, { ...options, method: "POST", body }),
  put: <T>(
    path: string,
    body?: unknown,
    options?: Omit<RequestOptions, "method" | "body">,
  ) => request<T>(path, { ...options, method: "PUT", body }),
  delete: <T>(path: string, options?: Omit<RequestOptions, "method">) =>
    request<T>(path, { ...options, method: "DELETE" }),
};

export function websocketUrl(path: string) {
  return `${WS_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
