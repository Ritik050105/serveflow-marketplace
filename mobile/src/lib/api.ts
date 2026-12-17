import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

const TOKEN_KEY = 'serveflow_mobile_token';
const USER_KEY = 'serveflow_mobile_user';

export function resolveApiBaseUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (envUrl) return envUrl.replace(/\/$/, '');

  // When running in Expo Go on a physical phone, derive the dev machine's LAN IP from Expo hostUri.
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const host = hostUri.split(':')[0];
    if (host) return `http://${host}:4000/api`;
  }

  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:4000/api';
  }
  return 'http://localhost:4000/api';
}

export const API_BASE_URL = resolveApiBaseUrl();

export async function saveSession(token: string, user: unknown): Promise<void> {
  await AsyncStorage.multiSet([
    [TOKEN_KEY, token],
    [USER_KEY, JSON.stringify(user)],
  ]);
}

export async function getSession<T>(): Promise<{ token: string; user: T } | null> {
  const entries = await AsyncStorage.multiGet([TOKEN_KEY, USER_KEY]);
  const token = entries[0]?.[1];
  const rawUser = entries[1]?.[1];
  if (!token || !rawUser) return null;
  try {
    return { token, user: JSON.parse(rawUser) as T };
  } catch {
    return null;
  }
}

export async function clearSession(): Promise<void> {
  await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
}

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { token?: string | null } = {},
): Promise<T> {
  const { token, headers, ...rest } = options;
  const resolvedHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(headers as Record<string, string> | undefined),
  };

  if (token) {
    resolvedHeaders.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: resolvedHeaders,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const firstDetail =
      Array.isArray(data.details) && data.details[0]?.message
        ? String(data.details[0].message)
        : null;
    throw new ApiError(response.status, firstDetail ?? data.error ?? 'Something went wrong', data.code);
  }

  return data as T;
}
