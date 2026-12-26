import {
  type AnalysisResponse,
  type BillInput,
  type BreakdownResponse,
  type PredictResponse,
  type WhatIfResponse,
} from '../types';

export const API_BASE_URL = 'https://aloft-mothproof-mutation.ngrok-free.dev';

const BASE_HEADERS: HeadersInit = {
  'ngrok-skip-browser-warning': 'true',
};

export class ApiError extends Error {
  public readonly status?: number;
  public readonly endpoint: string;

  constructor(message: string, endpoint: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.endpoint = endpoint;
    this.status = status;
  }
}

async function requestJson<T>(
  endpoint: string,
  options: RequestInit = {},
  timeoutMs = 15000
): Promise<T> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  const mergedSignal = options.signal;
  const onExternalAbort = () => controller.abort();
  if (mergedSignal) {
    if (mergedSignal.aborted) {
      window.clearTimeout(timeoutId);
      throw new DOMException('Request aborted', 'AbortError');
    }
    mergedSignal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        ...BASE_HEADERS,
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers || {}),
      },
      signal: controller.signal,
    });

    const contentType = response.headers.get('content-type') || '';

    if (!response.ok) {
      let detail = '';
      if (contentType.includes('application/json')) {
        try {
          const errBody = await response.json();
          detail = errBody?.detail || errBody?.error || errBody?.message || '';
        } catch {
          // ignore JSON parse errors on error response
        }
      }
      throw new ApiError(
        detail
          ? `Server returned ${response.status} on ${endpoint}: ${detail}`
          : `Server returned HTTP ${response.status} for ${endpoint}.`,
        endpoint,
        response.status
      );
    }

    if (!contentType.includes('application/json')) {
      throw new ApiError(
        `Unexpected response format from ${endpoint}. The tunnel may be offline or showing a warning page.`,
        endpoint,
        response.status
      );
    }

    return (await response.json()) as T;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      if (mergedSignal?.aborted) {
        throw err;
      }
      throw new ApiError(
        `Request to ${endpoint} timed out. Please verify the API server is running.`,
        endpoint
      );
    }
    throw new ApiError(
      `Unable to reach the prediction API at ${API_BASE_URL}. Please check that the ngrok tunnel is active, CORS is enabled, and you have an internet connection.`,
      endpoint
    );
  } finally {
    window.clearTimeout(timeoutId);
    if (mergedSignal) {
      mergedSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export function fetchPrediction(
  input: BillInput,
  signal?: AbortSignal
): Promise<PredictResponse> {
  return requestJson<PredictResponse>('/predict', {
    method: 'POST',
    body: JSON.stringify(input),
    signal,
  });
}

export function fetchBreakdown(
  input: BillInput,
  signal?: AbortSignal
): Promise<BreakdownResponse> {
  return requestJson<BreakdownResponse>('/breakdown', {
    method: 'POST',
    body: JSON.stringify(input),
    signal,
  });
}

export function fetchWhatIf(
  input: BillInput,
  newAcHours: number,
  signal?: AbortSignal
): Promise<WhatIfResponse> {
  return requestJson<WhatIfResponse>('/what_if', {
    method: 'POST',
    body: JSON.stringify({
      ...input,
      new_ac_hours: newAcHours,
    }),
    signal,
  });
}

export function fetchAnalysis(signal?: AbortSignal): Promise<AnalysisResponse> {
  return requestJson<AnalysisResponse>('/analysis', {
    method: 'GET',
    signal,
  });
}
