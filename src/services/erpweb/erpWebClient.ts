import { create, AxiosRequestConfig } from 'axios';
import { apiConfig } from './apiConfig';
import { secureTokenStorage } from '@/services/storage/secureTokenStorage';

export const erpWebClient = create({
  baseURL: apiConfig.getBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

let isRefreshing = false;
let refreshSubscribers: ((token: string | null) => void)[] = [];

function onRefreshed(token: string | null) {
  refreshSubscribers.forEach((cb) => cb(token));
  refreshSubscribers = [];
}

function addRefreshSubscriber(cb: (token: string | null) => void) {
  refreshSubscribers.push(cb);
}

erpWebClient.interceptors.request.use((config) => {
  config.baseURL = apiConfig.getBaseUrl();
  const token = secureTokenStorage.getAccessTokenSync();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

erpWebClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as (AxiosRequestConfig & { _retry?: boolean }) | undefined;
    const url = originalRequest?.url || '';
    const isAuthPublicEndpoint =
      url.includes('/auth/login') ||
      url.includes('/auth/refresh') ||
      url.includes('/auth/select-role') ||
      url.includes('/auth/first-access/request') ||
      url.includes('/auth/forgot-password') ||
      url.includes('/auth/reset-password');

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthPublicEndpoint
    ) {
      let storedRefresh = secureTokenStorage.getRefreshTokenSync();
      if (!storedRefresh) {
        const loaded = await secureTokenStorage.loadTokens();
        storedRefresh = loaded.refreshToken;
      }

      if (storedRefresh) {
        if (isRefreshing) {
          return new Promise((resolve, reject) => {
            addRefreshSubscriber((newToken) => {
              if (!newToken) {
                reject(error);
                return;
              }
              originalRequest.headers = {
                ...originalRequest.headers,
                Authorization: `Bearer ${newToken}`,
              };
              resolve(erpWebClient(originalRequest));
            });
          });
        }

        originalRequest._retry = true;
        isRefreshing = true;
        const activeBaseUrl = apiConfig.getBaseUrl();

        try {
          const refreshResp = await create().post<{ accessToken?: string; refreshToken?: string }>(
            `${activeBaseUrl}/api/auth/refresh`,
            { refreshToken: storedRefresh },
            { headers: { 'Content-Type': 'application/json' }, timeout: 15000 }
          );

          const newAccessToken = refreshResp.data?.accessToken;
          if (newAccessToken) {
            await secureTokenStorage.setTokens(
              newAccessToken,
              refreshResp.data?.refreshToken ?? storedRefresh
            );
            isRefreshing = false;
            onRefreshed(newAccessToken);
            originalRequest.headers = {
              ...originalRequest.headers,
              Authorization: `Bearer ${newAccessToken}`,
            };
            return erpWebClient(originalRequest);
          }
        } catch {
          // Segue para limpeza de sessão
        }

        isRefreshing = false;
        onRefreshed(null);
      }

      await secureTokenStorage.clearTokens();
      apiConfig.notifyUnauthorized();
    }

    return Promise.reject(error);
  }
);

export default erpWebClient;
