const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

let csrfTokenMemory = "";

export function setCsrfToken(token) {
  csrfTokenMemory = token || "";
}

export function getCsrfToken() {
  return csrfTokenMemory;
}

export function apiUrl(path) {
  return `${API_BASE}${path}`;
}

export class ApiError extends Error {
  constructor(status, code, message, details = undefined) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function apiRequest(path, options = {}) {
  const {
    method = "GET",
    body,
    headers = {},
    isFormData = false,
    signal,
  } = options;

  const finalHeaders = { ...headers };
  if (!isFormData && body !== undefined) {
    finalHeaders["Content-Type"] = "application/json";
  }
  if (!["GET", "HEAD", "OPTIONS"].includes(method.toUpperCase()) && csrfTokenMemory) {
    finalHeaders["X-CSRF-Token"] = csrfTokenMemory;
  }

  let response;
  try {
    response = await fetch(apiUrl(path), {
      method,
      credentials: "include",
      headers: finalHeaders,
      body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err?.name === "AbortError") throw err;
    throw new ApiError(
      0,
      "NETWORK_ERROR",
      "Cannot reach the server. Check your internet connection or try again.",
    );
  }

  const contentType = response.headers.get("content-type") || "";
  if (response.ok && !contentType.includes("application/json")) {
    return response;
  }

  let data = null;
  if (contentType.includes("application/json")) {
    data = await response.json();
  }

  if (!response.ok) {
    const errObj = data?.error || {};
    const fallbackMessage =
      response.status === 405 && !API_BASE && path.startsWith("/api/")
        ? "API request hit the frontend host instead of the backend (HTTP 405). Set VITE_API_BASE_URL in Vercel or configure /api proxy rewrite in vercel.json."
        : `Request failed (HTTP ${response.status}).`;
    throw new ApiError(
      response.status,
      errObj.code || "HTTP_ERROR",
      errObj.message || fallbackMessage,
      errObj.details,
    );
  }

  return data;
}

export function createIdempotencyKey(prefix = "op") {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return `${prefix}:${crypto.randomUUID()}`;
  }
  return `${prefix}:${Date.now()}:${Math.random().toString(36).slice(2, 10)}`;
}
