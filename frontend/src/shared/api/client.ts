import i18n, { normalizeLanguage } from "../i18n";
export class ApiError extends Error {
  status: number;
  fields?: Record<string, unknown>;

  constructor(message: string, status: number, fields?: Record<string, unknown>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fields = fields;
  }
}

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "/api").replace(/\/$/, "");

function readCookie(name: string): string | null {
  const prefix = `${name}=`;
  const entry = document.cookie.split(";").map((part) => part.trim()).find((part) => part.startsWith(prefix));
  if (!entry) return null;
  return decodeURIComponent(entry.slice(prefix.length));
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method ?? "GET").toUpperCase();
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  const language = normalizeLanguage(i18n.resolvedLanguage ?? i18n.language);
  headers.set("Accept-Language", language);
  headers.set("X-Language", language);

  // Do not set Content-Type for FormData: the browser must add its multipart boundary.
  if (typeof options.body === "string" && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (!["GET", "HEAD", "OPTIONS", "TRACE"].includes(method)) {
    const csrfToken = readCookie("csrftoken");
    if (csrfToken) headers.set("X-CSRFToken", csrfToken);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      method,
      headers,
      credentials: "include",
    });
  } catch {
    throw new ApiError(i18n.t("apiErrors.network"), 0);
  }

  if (response.status === 204) return undefined as T;

  const contentType = response.headers.get("content-type") ?? "";
  const payload: unknown = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const errorPayload = typeof payload === "object" && payload !== null
      ? payload as { detail?: string; errors?: Record<string, unknown>;[key: string]: unknown }
      : undefined;
    const message = errorPayload?.detail ?? i18n.t("apiErrors.request", { status: response.status });
    throw new ApiError(message, response.status, errorPayload?.errors ?? errorPayload);
  }

  return payload as T;
}

export const api = {
  get: <T>(path: string) => apiRequest<T>(path),
  post: <T>(path: string, body?: unknown) => apiRequest<T>(path, {
    method: "POST",
    body: body === undefined ? undefined : JSON.stringify(body),
  }),
  patch: <T>(path: string, body: unknown) => apiRequest<T>(path, {
    method: "PATCH",
    body: JSON.stringify(body),
  }),
  postForm: <T>(path: string, body: FormData) => apiRequest<T>(path, { method: "POST", body }),
  patchForm: <T>(path: string, body: FormData) => apiRequest<T>(path, { method: "PATCH", body }),
  delete: <T>(path: string) => apiRequest<T>(path, { method: "DELETE" }),
};

export async function ensureCsrfCookie(): Promise<void> {
  await api.get<{ csrfToken: string }>("/auth/csrf/");
}

export function readableApiError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.fields) {
      const firstError = Object.values(error.fields).flatMap((value) => {
        if (Array.isArray(value)) return value.map(String);
        if (typeof value === "string") return [value];
        if (typeof value === "object" && value !== null) {
          return Object.values(value).flatMap((item) => Array.isArray(item) ? item.map(String) : [String(item)]);
        }
        return [String(value)];
      }).find(Boolean);
      if (firstError) return firstError;
    }
    return error.message;
  }
  return i18n.t("apiErrors.generic");
}
