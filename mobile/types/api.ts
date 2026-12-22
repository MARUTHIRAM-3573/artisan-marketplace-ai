export type ApiErrorCode = 'configuration' | 'network' | 'request' | 'server' | 'unknown';

export interface ApiError {
  code: ApiErrorCode;
  message: string;
  status?: number;
}
