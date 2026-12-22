import { Platform } from 'react-native';

const envBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL?.trim().replace(/\/$/, '');

function getDefaultBaseUrl(): string {
  if (envBaseUrl) {
    return envBaseUrl;
  }
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:8080';
  }
  return 'http://localhost:8080';
}

export const appConfig = {
  apiBaseUrl: getDefaultBaseUrl(),
} as const;
