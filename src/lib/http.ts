export class ApiError extends Error {
  status: number;
  code: string;
  params?: Record<string, string | number>;
  data: unknown;

  constructor(
    status: number,
    code: string,
    options: { params?: Record<string, string | number>; data?: unknown } = {},
  ) {
    super(code);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.params = options.params;
    this.data = options.data;
  }
}

type ErrorBody = {
  error?: string;
  params?: Record<string, string | number>;
  code?: string;
};

function isErrorBody(value: unknown): value is ErrorBody {
  return typeof value === "object" && value !== null && "error" in value;
}

export async function toApiError(res: Response): Promise<ApiError> {
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  if (isErrorBody(body) && typeof body.error === "string" && body.error) {
    return new ApiError(res.status, body.code ?? body.error, {
      params: body.params,
      data: body,
    });
  }
  return new ApiError(res.status, `http_${res.status}`, { data: body });
}

type RequestOptions = {
  method?: string;
  body?: unknown;
  signal?: AbortSignal;
  query?: Record<string, string | number | boolean | undefined | null>;
};

export function buildQuery(
  query?: Record<string, string | number | boolean | undefined | null>,
): string {
  if (!query) return "";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `?${text}` : "";
}

export type ApiClientOptions = {
  onInvalidSession?: () => void;
  baseUrl?: string;
};

const SESSION_INVALID_CODES = new Set([
  "unauthorized",
  "session_expired",
  "http_401",
]);

export function createHttpClient(options: ApiClientOptions = {}) {
  const { onInvalidSession, baseUrl = "/api" } = options;

  async function request<T>(
    path: string,
    init: RequestOptions = {},
  ): Promise<T> {
    const res = await fetch(`${baseUrl}${path}${buildQuery(init.query)}`, {
      method: init.method ?? "GET",
      credentials: "include",
      signal: init.signal,
      headers:
        init.body === undefined
          ? undefined
          : { "Content-Type": "application/json" },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });

    if (!res.ok) {
      const error = await toApiError(res);
      if (res.status === 401 && SESSION_INVALID_CODES.has(error.code)) {
        onInvalidSession?.();
      }
      throw error;
    }

    if (res.status === 204) return undefined as T;
    const contentType = res.headers.get("Content-Type") ?? "";
    if (!contentType.includes("application/json"))
      return (await res.text()) as T;
    return (await res.json()) as T;
  }

  return { request };
}

export type HttpClient = ReturnType<typeof createHttpClient>;
