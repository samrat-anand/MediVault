import { env } from '@/utils/env';

export class ApiClientError extends Error {
  public readonly status?: number;
  public readonly details?: unknown;

  constructor(message: string, status?: number, details?: unknown) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.details = details;
  }
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 10000;
const UPLOAD_TIMEOUT_MS = 60000;
const CSRF_COOKIE_NAME = 'medivault_csrf_token';
const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

let inMemoryCsrfToken: string | null = null;

export function setCsrfToken(token: string | null): void {
  inMemoryCsrfToken = token;
}

function readCsrfCookie(): string | null {
  if (typeof document === 'undefined') {
    return null;
  }
  const prefix = `${CSRF_COOKIE_NAME}=`;
  const parts = document.cookie.split(';');
  for (const rawPart of parts) {
    const part = rawPart.trim();
    if (part.startsWith(prefix)) {
      return decodeURIComponent(part.slice(prefix.length));
    }
  }
  return null;
}

function getCsrfToken(): string | null {
  return inMemoryCsrfToken || readCsrfCookie();
}

function extractErrorMessage(payload: unknown, status: number): string {
  if (typeof payload === 'object' && payload !== null) {
    if ('detail' in payload) {
      const detail = (payload as { detail: unknown }).detail;
      if (typeof detail === 'string') {
        return detail;
      }
      if (Array.isArray(detail) && detail.length > 0) {
        const first = detail[0];
        if (typeof first === 'object' && first !== null && 'msg' in first) {
          return String((first as { msg: unknown }).msg);
        }
      }
    }
    if ('message' in payload) {
      return String((payload as { message: unknown }).message);
    }
  }
  return `Request failed with status ${status}`;
}

function buildUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${env.apiBaseUrl}${normalizedPath}`;
}

/**
 * Centralized HTTP client wrapping fetch with consistent base URL handling,
 * cookie credentials, double-submit CSRF protection, JSON parsing, and timeouts.
 */
async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, headers, timeoutMs = DEFAULT_TIMEOUT_MS, method = 'GET', ...rest } = options;
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  const url = buildUrl(path);
  const upperMethod = method.toUpperCase();
  const csrfToken = STATE_CHANGING_METHODS.has(upperMethod) ? getCsrfToken() : null;

  try {
    const response = await fetch(url, {
      ...rest,
      method: upperMethod,
      credentials: 'include',
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const responseCsrf = response.headers.get('X-CSRF-Token');
    if (responseCsrf) {
      inMemoryCsrfToken = responseCsrf;
    }

    const contentType = response.headers.get('content-type') ?? '';
    const isJson = contentType.includes('application/json');
    const payload = isJson ? await response.json() : await response.text();

    if (!response.ok) {
      throw new ApiClientError(
        extractErrorMessage(payload, response.status),
        response.status,
        payload,
      );
    }

    return payload as T;
  } catch (error: unknown) {
    if (error instanceof ApiClientError) {
      throw error;
    }

    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiClientError('Backend request timed out.');
    }

    if (error instanceof Error) {
      throw new ApiClientError(
        error.message || 'Unable to reach the MediVault AI backend.',
      );
    }

    throw new ApiClientError('An unexpected network error occurred.');
  } finally {
    window.clearTimeout(timeoutId);
  }
}

async function fetchBlob(path: string, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<Blob> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
  const url = buildUrl(path);

  try {
    const response = await fetch(url, {
      method: 'GET',
      credentials: 'include',
      signal: controller.signal,
    });

    if (!response.ok) {
      const contentType = response.headers.get('content-type') ?? '';
      const payload = contentType.includes('application/json')
        ? await response.json()
        : await response.text();
      throw new ApiClientError(
        extractErrorMessage(payload, response.status),
        response.status,
        payload,
      );
    }

    return await response.blob();
  } catch (error: unknown) {
    if (error instanceof ApiClientError) {
      throw error;
    }
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiClientError('File request timed out.');
    }
    if (error instanceof Error) {
      throw new ApiClientError(error.message || 'Unable to load file.');
    }
    throw new ApiClientError('An unexpected network error occurred.');
  } finally {
    window.clearTimeout(timeoutId);
  }
}

function uploadMultipart<T>(
  path: string,
  formData: FormData,
  onProgress?: (percent: number) => void,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', buildUrl(path), true);
    xhr.withCredentials = true;
    xhr.timeout = UPLOAD_TIMEOUT_MS;
    xhr.setRequestHeader('Accept', 'application/json');

    const csrfToken = getCsrfToken();
    if (csrfToken) {
      xhr.setRequestHeader('X-CSRF-Token', csrfToken);
    }

    if (xhr.upload && onProgress) {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && event.total > 0) {
          onProgress(Math.round((event.loaded / event.total) * 100));
        }
      };
    }

    xhr.onload = () => {
      let payload: unknown = null;
      try {
        payload = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        payload = xhr.responseText;
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(payload as T);
      } else {
        reject(
          new ApiClientError(
            extractErrorMessage(payload, xhr.status),
            xhr.status,
            payload,
          ),
        );
      }
    };

    xhr.onerror = () => {
      reject(new ApiClientError('Network error while uploading document.'));
    };

    xhr.ontimeout = () => {
      reject(new ApiClientError('Document upload timed out.'));
    };

    xhr.send(formData);
  });
}

export const apiClient = {
  get: <T>(path: string, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'GET' }),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'POST', body }),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'PATCH', body }),
  delete: <T>(path: string, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'DELETE' }),
  fetchBlob,
  uploadMultipart,
};
