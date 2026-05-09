const rawApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();

export const API_BASE_URL = (rawApiBaseUrl && rawApiBaseUrl.length > 0
  ? rawApiBaseUrl
  : "http://localhost:8080").replace(/\/$/, "");

export function apiUrl(path: string): string {
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }

  return `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export function getAuthToken(): string | null {
  return localStorage.getItem("token");
}

export function buildAuthHeaders(headers: HeadersInit = {}, token = getAuthToken()): HeadersInit {
  if (!token) {
    return headers;
  }

  return {
    ...headers,
    Authorization: `Bearer ${token}`,
  };
}

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(apiUrl(path), init);
}

export async function readErrorMessage(response: Response, fallback: string): Promise<string> {
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    const body = await response.json().catch(() => null);
    if (body && typeof body === "object") {
      const error = "error" in body ? body.error : undefined;
      const message = "message" in body ? body.message : undefined;

      if (typeof error === "string" && error.trim()) {
        return error;
      }

      if (typeof message === "string" && message.trim()) {
        return message;
      }
    }
  }

  const text = await response.text().catch(() => "");
  return text.trim() || fallback;
}

export function resolveAssetUrl(url?: string | null, bustCache = false): string | undefined {
  if (!url) {
    return undefined;
  }

  const absoluteUrl = apiUrl(url);
  if (!bustCache) {
    return absoluteUrl;
  }

  const separator = absoluteUrl.includes("?") ? "&" : "?";
  return `${absoluteUrl}${separator}t=${Date.now()}`;
}

export function createEventStreamUrl(path: string, params: URLSearchParams): string {
  return `${apiUrl(path)}?${params.toString()}`;
}