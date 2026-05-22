import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import * as Keychain from 'react-native-keychain';
import { API_BASE_URL } from '../../constants/config';

const KEYCHAIN_ACCESS_KEY = 'tiffinbd_access_token';
const KEYCHAIN_REFRESH_KEY = 'tiffinbd_refresh_token';

export async function storeTokens(accessToken: string, refreshToken: string): Promise<void> {
  await Keychain.setGenericPassword(KEYCHAIN_ACCESS_KEY, accessToken, {
    service: KEYCHAIN_ACCESS_KEY,
  });
  await Keychain.setGenericPassword(KEYCHAIN_REFRESH_KEY, refreshToken, {
    service: KEYCHAIN_REFRESH_KEY,
  });
}

export async function getAccessToken(): Promise<string | null> {
  const result = await Keychain.getGenericPassword({ service: KEYCHAIN_ACCESS_KEY });
  return result ? result.password : null;
}

export async function getRefreshToken(): Promise<string | null> {
  const result = await Keychain.getGenericPassword({ service: KEYCHAIN_REFRESH_KEY });
  return result ? result.password : null;
}

export async function clearTokens(): Promise<void> {
  await Keychain.resetGenericPassword({ service: KEYCHAIN_ACCESS_KEY });
  await Keychain.resetGenericPassword({ service: KEYCHAIN_REFRESH_KEY });
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

let isRefreshing = false;
let refreshQueue: Array<{
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
}> = [];

function processQueue(error: unknown, token: string | null) {
  refreshQueue.forEach((item) => {
    if (error) {
      item.reject(error);
    } else {
      item.resolve(token as string);
    }
  });
  refreshQueue = [];
}

let onUnauthenticated: (() => void) | null = null;

export function setUnauthenticatedHandler(handler: () => void) {
  onUnauthenticated = handler;
}

export function triggerUnauthenticated() {
  onUnauthenticated?.();
}

apiClient.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  const token = await getAccessToken();
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// These endpoints either have no token (login) or are the token source (refresh).
// Intercepting their 401s would cause an infinite refresh loop or a misleading error.
const NO_RETRY_URLS = ['/api/v1/auth/login', '/api/v1/auth/refresh'];

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    const requestUrl = originalRequest.url ?? '';

    if (
      error.response?.status !== 401 ||
      originalRequest._retry ||
      NO_RETRY_URLS.some((u) => requestUrl.includes(u))
    ) {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise<string>((resolve, reject) => {
        refreshQueue.push({ resolve, reject });
      })
        .then((newToken) => {
          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
          }
          return apiClient(originalRequest);
        })
        .catch((err) => Promise.reject(err));
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      const refreshToken = await getRefreshToken();
      if (!refreshToken) {
        throw new Error('No refresh token');
      }

      const { data } = await axios.post<{ accessToken: string }>(
        `${API_BASE_URL}/api/v1/auth/refresh`,
        { refreshToken },
        { headers: { 'Content-Type': 'application/json' } },
      );

      await storeTokens(data.accessToken, refreshToken);
      processQueue(null, data.accessToken);

      if (originalRequest.headers) {
        originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
      }
      return apiClient(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError, null);
      await clearTokens();
      onUnauthenticated?.();
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  },
);
