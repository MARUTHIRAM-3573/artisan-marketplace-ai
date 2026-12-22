import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import type { AuthSession } from '@/types/user';

const AUTH_SESSION_KEY = 'artisan-marketplace.auth-session';

function getWebStorage(): Storage | null {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

export async function saveAuthSession(session: AuthSession): Promise<void> {
  if (Platform.OS === 'web') {
    getWebStorage()?.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
    return;
  }
  await SecureStore.setItemAsync(AUTH_SESSION_KEY, JSON.stringify(session));
}

export async function loadAuthSession(): Promise<AuthSession | null> {
  let storedSession: string | null = null;
  if (Platform.OS === 'web') {
    storedSession = getWebStorage()?.getItem(AUTH_SESSION_KEY) ?? null;
  } else {
    storedSession = await SecureStore.getItemAsync(AUTH_SESSION_KEY);
  }

  if (!storedSession) {
    return null;
  }

  try {
    return JSON.parse(storedSession) as AuthSession;
  } catch {
    await clearAuthSession();
    return null;
  }
}

export async function clearAuthSession(): Promise<void> {
  if (Platform.OS === 'web') {
    getWebStorage()?.removeItem(AUTH_SESSION_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(AUTH_SESSION_KEY);
}

export async function getAccessToken(): Promise<string | null> {
  return (await loadAuthSession())?.accessToken ?? null;
}

