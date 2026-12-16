import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { readSavedSession, writeSavedSession } from './session-storage';

export type AppUser = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
  role?: 'user' | 'admin';
};

export type AppSession = { token: string; user: AppUser };

function hostFromUri(hostUri: string | null | undefined) {
  if (!hostUri) return '';
  try {
    return new URL(`http://${hostUri}`).hostname;
  } catch {
    return '';
  }
}

function isExpoTunnelHost(host: string) {
  return /\.(?:exp\.direct|expo\.dev)$/i.test(host);
}

function getDevelopmentHost() {
  if (Platform.OS === 'web') {
    const host = typeof window === 'undefined' ? '' : window.location.hostname;
    return isExpoTunnelHost(host) ? '' : host;
  }

  const hostUri =
    Constants.expoConfig?.hostUri ||
    Constants.manifest?.debuggerHost ||
    Constants.manifest2?.extra?.expoClient?.hostUri;
  const host = hostFromUri(hostUri);
  return isExpoTunnelHost(host) ? '' : host;
}

const developmentHost = __DEV__ ? getDevelopmentHost() : '';
const developmentApiUrl = developmentHost
  ? `http://${developmentHost}:4000`
  : '';
const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
const defaultApiUrl =
  Platform.OS === 'android' ? 'http://10.0.2.2:4000' : 'http://localhost:4000';
export const API_BASE_URL = (
  developmentApiUrl ||
  configuredApiUrl ||
  defaultApiUrl
).replace(/\/$/, '');

export function resolveApiAssetUrl(value: string) {
  return value.startsWith('/uploads/') || value.startsWith('/api/images/') ? `${API_BASE_URL}${value}` : value;
}

export function normalizeApiAssetPath(value: string) {
  const apiPath = value.startsWith(`${API_BASE_URL}/`) ? value.slice(API_BASE_URL.length) : value;
  return apiPath.startsWith('/uploads/') || apiPath.startsWith('/api/images/') ? apiPath : value;
}

let currentSession: AppSession | null = null;
let sessionReady = false;
const sessionListeners = new Set<() => void>();
const readyListeners = new Set<() => void>();

function publishSession(session: AppSession | null) {
  currentSession = session;
  sessionListeners.forEach((listener) => listener());
}

export function getAppSession() {
  return currentSession;
}

export function useAppSession() {
  return useSyncExternalStore(
    (listener) => { sessionListeners.add(listener); return () => sessionListeners.delete(listener); },
    () => currentSession,
    () => currentSession,
  );
}

export function useSessionReady() {
  return useSyncExternalStore(
    (listener) => { readyListeners.add(listener); return () => readyListeners.delete(listener); },
    () => sessionReady,
    () => sessionReady,
  );
}

export async function setSession(session: AppSession | null) {
  publishSession(session);
  try { await writeSavedSession(session ? JSON.stringify(session) : null); } catch { /* Keep the active session available for this app session. */ }
}

export async function restoreSavedSession() {
  try {
    const saved = await readSavedSession();
    if (!saved) return;
    const session = JSON.parse(saved) as AppSession;
    if (session.token && session.user?.id) publishSession(session);
  } catch {
    try { await writeSavedSession(null); } catch { /* The next login replaces an unreadable saved value. */ }
  } finally {
    sessionReady = true;
    readyListeners.forEach((listener) => listener());
  }
}

type ApiOptions = Omit<RequestInit, 'body' | 'headers'> & {
  body?: unknown;
  headers?: Record<string, string>;
  timeoutMs?: number;
};

export class ApiRequestError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
  }
}

export async function apiRequest<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { body, headers: extraHeaders, signal: callerSignal, timeoutMs = 10_000, ...requestOptions } = options;
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  const headers: Record<string, string> = { Accept: 'application/json', ...extraHeaders };
  if (body !== undefined && !isFormData) headers['Content-Type'] = 'application/json';
  if (currentSession?.token) headers.Authorization = `Bearer ${currentSession.token}`;

  const controller = new AbortController();
  const abortFromCaller = () => controller.abort();
  if (callerSignal?.aborted) controller.abort();
  else callerSignal?.addEventListener('abort', abortFromCaller, { once: true });
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...requestOptions,
      signal: controller.signal,
      headers,
      body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
    });
    const payload = await response.json().catch(() => ({})) as { error?: string };
    if (!response.ok) throw new ApiRequestError(payload.error || 'Không thể hoàn tất yêu cầu.', response.status);
    return payload as T;
  } catch (error) {
    if (callerSignal?.aborted) throw error;
    if (controller.signal.aborted) {
      throw new Error(`Máy chủ không phản hồi sau ${Math.ceil(timeoutMs / 1000)} giây. Kiểm tra API tại ${API_BASE_URL}/api/health.`);
    }
    if (error instanceof TypeError) {
      throw new Error(`Không kết nối được API tại ${API_BASE_URL}. Hãy kiểm tra máy chủ, địa chỉ API và cấu hình CORS.`);
    }
    throw error;
  } finally {
    clearTimeout(timeout);
    callerSignal?.removeEventListener('abort', abortFromCaller);
  }
}
