import type {
  Alert,
  AlertType,
  ApiEnvelope,
  ApiErrorBody,
  AuthData,
  MonitoredValue,
  Role,
  Threshold,
  ThresholdInput,
  User,
} from "./types";

export const API_BASE: string =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/+$/, "") ||
  "http://localhost:8080";

const STORAGE_KEY = "threshold-alert.session";

export class ApiError extends Error {
  status: number;
  /** Field-level validation messages, keyed by request field name. */
  errors: Record<string, string>;
  constructor(message: string, status: number, errors: Record<string, string> = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

export interface Session {
  accessToken: string;
  refreshToken: string;
  user: User;
}

export function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export function saveSession(session: Session | null): void {
  try {
    if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* storage unavailable: the session just won't survive a reload */
  }
}

let onSessionExpired: () => void = () => {};
export function setSessionExpiredHandler(fn: () => void): void {
  onSessionExpired = fn;
}

const toSession = (a: AuthData): Session => ({
  accessToken: a.accessToken,
  refreshToken: a.refreshToken,
  user: a.user,
});

// A single in-flight refresh is shared by every request that gets a 401 at the same time.
let refreshing: Promise<boolean> | null = null;

function refreshTokens(): Promise<boolean> {
  if (refreshing) return refreshing;
  refreshing = (async () => {
    const session = loadSession();
    if (!session) return false;
    try {
      const res = await fetch(`${API_BASE}/api/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: session.refreshToken }),
      });
      if (!res.ok) return false;
      const body = (await res.json()) as ApiEnvelope<AuthData>;
      saveSession(toSession(body.data));
      return true;
    } catch {
      return false;
    }
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  query?: Record<string, string | boolean | undefined>;
  /** Public endpoints (login, register) skip the Bearer header and the refresh retry. */
  auth?: boolean;
}

async function request<T>(path: string, opts: RequestOptions = {}, canRetry = true): Promise<T> {
  const { method = "GET", body, query, auth = true } = opts;

  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query ?? {})) {
    if (v !== undefined && v !== "") params.set(k, String(v));
  }
  const url = `${API_BASE}${path}${params.size ? `?${params}` : ""}`;

  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth) {
    const session = loadSession();
    if (session) headers.Authorization = `Bearer ${session.accessToken}`;
  }

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      `Can't reach the server at ${API_BASE}. Check that the backend is running and that its FRONTEND_URL setting matches ${window.location.origin}.`,
      0,
    );
  }

  if (res.status === 401 && auth && canRetry && (await refreshTokens())) {
    return request<T>(path, opts, false);
  }

  let payload: unknown = null;
  try {
    payload = await res.json();
  } catch {
    /* empty or non-JSON body */
  }

  if (!res.ok) {
    const err = payload as Partial<ApiErrorBody> | null;
    if (res.status === 401 && auth) {
      saveSession(null);
      onSessionExpired();
    }
    throw new ApiError(
      err?.message || `Request failed (${res.status})`,
      res.status,
      err?.errors ?? {},
    );
  }

  return (payload as ApiEnvelope<T>).data;
}

export const api = {
  login: (email: string, password: string) =>
    request<AuthData>("/api/auth/login", { method: "POST", body: { email, password }, auth: false }),

  register: (input: { name: string; email: string; password: string; role: Role; adminKey?: string }) =>
    request<AuthData>("/api/auth/register", {
      method: "POST",
      auth: false,
      body: {
        name: input.name,
        email: input.email,
        password: input.password,
        role: input.role,
        adminKey: input.role === "ADMIN" ? input.adminKey : undefined,
      },
    }),

  thresholds: {
    list: (active?: boolean) => request<Threshold[]>("/api/thresholds", { query: { active } }),
    create: (input: ThresholdInput) =>
      request<Threshold>("/api/thresholds", { method: "POST", body: input }),
    update: (id: string, input: ThresholdInput & { active: boolean }) =>
      request<Threshold>(`/api/thresholds/${id}`, { method: "PUT", body: input }),
    deactivate: (id: string) => request<Threshold>(`/api/thresholds/${id}`, { method: "DELETE" }),
  },

  values: {
    submit: (metricName: string, value: number) =>
      request<MonitoredValue>("/api/values", { method: "POST", body: { metricName, value } }),
    mine: () => request<MonitoredValue[]>("/api/values/my"),
  },

  alerts: {
    mine: (alertType?: AlertType) => request<Alert[]>("/api/alerts/my", { query: { alertType } }),
    all: (filters: { alertType?: AlertType; metricName?: string } = {}) =>
      request<Alert[]>("/api/alerts", { query: filters }),
  },
};
