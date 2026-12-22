import { appConfig } from '@/constants/config';
import { getAccessToken } from '@/services/storage/secureStorage';
import { ApiClientError, toApiClientError } from './errors';

export interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  timeoutMs?: number;
  unwrap?: boolean;
}

export async function apiClient<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  if (!appConfig.apiBaseUrl) {
    throw new ApiClientError('configuration', 'The API base URL has not been configured.');
  }

  const { body, headers, timeoutMs = 45000, unwrap = true, ...requestOptions } = options;
  const requestHeaders = new Headers(headers);
  requestHeaders.set('Accept', 'application/json');

  const accessToken = await getAccessToken();
  if (accessToken) {
    requestHeaders.set('Authorization', `Bearer ${accessToken}`);
  }

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  let requestBody: BodyInit | undefined;

  if (isFormData) {
    // Let fetch automatically construct the multipart boundary header
    requestBody = body as FormData;
  } else if (body !== undefined) {
    requestHeaders.set('Content-Type', 'application/json');
    requestBody = JSON.stringify(body);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${appConfig.apiBaseUrl}${path}`, {
      ...requestOptions,
      headers: requestHeaders,
      body: requestBody,
      signal: requestOptions.signal ?? controller.signal,
    });

    if (!response.ok) {
      throw await toApiClientError(response);
    }

    // Handle empty 204 response
    if (response.status === 204) {
      return undefined as T;
    }

    const json: unknown = await response.json();
    if (unwrap && json && typeof json === 'object' && 'data' in json) {
      return (json as { data: T }).data;
    }

    return json as T;
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error;
    }
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiClientError('network', 'Request timed out. Please check your connection and try again.');
    }
    throw new ApiClientError('network', 'Unable to reach the service. Check your connection and try again.');
  } finally {
    clearTimeout(timeoutId);
  }
}

export function getFullMediaUrl(url?: string | null): string | undefined {
  if (!url) return undefined;
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('file://') || url.startsWith('content://')) {
    return url;
  }
  const base = appConfig.apiBaseUrl.replace(/\/$/, '');
  const path = url.startsWith('/') ? url : `/${url}`;
  return `${base}${path}`;
}
