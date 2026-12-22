import type { ApiError } from '@/types/api';

export class ApiClientError extends Error implements ApiError {
  constructor(
    public readonly code: ApiError['code'],
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

export async function toApiClientError(response: Response): Promise<ApiClientError> {
  let message = 'Something went wrong. Please try again.';

  try {
    const body: unknown = await response.json();
    if (body && typeof body === 'object') {
      if ('message' in body && typeof body.message === 'string' && body.message.trim().length > 0) {
        message = body.message;
      } else if ('error' in body) {
        if (typeof body.error === 'string' && body.error.trim().length > 0) {
          message = body.error;
        } else if (
          body.error &&
          typeof body.error === 'object' &&
          'message' in body.error &&
          typeof (body.error as { message: unknown }).message === 'string'
        ) {
          message = (body.error as { message: string }).message;
        }
      }
    }
  } catch {
    // A non-JSON response uses the safe fallback message.
  }

  const code: ApiError['code'] = response.status == null ? 'network' : response.status >= 500 ? 'server' : 'request';
  return new ApiClientError(code, message, response.status);
}
