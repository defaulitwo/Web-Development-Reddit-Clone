// Thin fetch wrapper around the Express API.
// - Keeps the short-lived access token in memory (never in localStorage).
// - Restores/rotates the session through the httpOnly refresh cookie.
// - Normalises the backend's response shapes (see unwrap()).

const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

let accessToken = null;
let refreshPromise = null;
const sessionExpiredListeners = new Set();

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export function getAccessToken() {
  return accessToken;
}

export function setAccessToken(token) {
  accessToken = token || null;
}

export function onSessionExpired(listener) {
  sessionExpiredListeners.add(listener);
  return () => sessionExpiredListeners.delete(listener);
}

const isIndexKey = (key) => /^\d+$/.test(key);

function capitalize(text) {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

// The backend's sendResponse() spreads `data` into the JSON body:
//  - a Mongoose document becomes { message, $__, $isNew, _doc: {...fields} }
//  - an array becomes { message, "0": {...}, "1": {...} }
//  - a plain object becomes { message, ...fields }
// unwrap() turns all of these back into the actual payload, and also supports
// clean JSON payloads if sendResponse() is updated later.
export function unwrap(body) {
  if (body == null || typeof body !== "object") return body;
  if (body._doc && typeof body._doc === "object") return body._doc;

  const indexKeys = Object.keys(body).filter(isIndexKey);
  if (indexKeys.length > 0) {
    return indexKeys.sort((a, b) => Number(a) - Number(b)).map((key) => body[key]);
  }

  // eslint-disable-next-line no-unused-vars
  const { message, ...rest } = body;
  return rest;
}

function extractMessage(json, status) {
  if (json && typeof json === "object") {
    const issues = Array.isArray(json.errors)
      ? json.errors
      : Object.keys(json)
          .filter(isIndexKey)
          .map((key) => json[key]);
    const readable = issues.filter((issue) => issue && issue.message);
    if (readable.length > 0) {
      return readable
        .map((issue) =>
          capitalize(
            `${Array.isArray(issue.path) && issue.path.length ? `${issue.path.join(".")}: ` : ""}${issue.message}`,
          ),
        )
        .join(" · ");
    }
    if (typeof json.message === "string" && json.message) return capitalize(json.message);
  }
  if (status === 0) return "Unable to reach the server. Is the backend running?";
  return `Request failed (${status})`;
}

async function rawRequest(path, { method = "GET", body, auth = true, signal } = {}) {
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth && accessToken) headers.Authorization = `Bearer ${accessToken}`;

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      credentials: "include",
      signal,
    });
  } catch (error) {
    if (error?.name === "AbortError") throw error;
    throw new ApiError(extractMessage(null, 0), 0, null);
  }

  let json = null;
  const text = await response.text();
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = { message: response.ok ? text : "" };
    }
  }
  return { response, json };
}

// De-duplicated: concurrent callers (e.g. React StrictMode double effects)
// share one request, so the rotating refresh token is only used once.
export function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = rawRequest("/auth/refresh", { method: "POST", auth: false })
      .then(({ response, json }) => {
        if (!response.ok || !json?.accessToken) {
          accessToken = null;
          return null;
        }
        accessToken = json.accessToken;
        return accessToken;
      })
      .catch(() => {
        accessToken = null;
        return null;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export async function apiRequest(path, options = {}) {
  const sentWithToken = options.auth !== false && Boolean(accessToken);
  let { response, json } = await rawRequest(path, options);

  // The auth middleware answers 401 (no token) or 403 (invalid/expired token).
  if (sentWithToken && (response.status === 401 || response.status === 403)) {
    const token = await refreshSession();
    if (token) {
      ({ response, json } = await rawRequest(path, options));
    } else {
      sessionExpiredListeners.forEach((listener) => listener());
    }
  }

  if (!response.ok) {
    throw new ApiError(extractMessage(json, response.status), response.status, json);
  }
  return unwrap(json);
}