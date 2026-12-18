import { API_ENVIRONMENTS, ApiEnvironment, getInitialEnvironment } from '@/config/environments';

let currentEnvironment: ApiEnvironment = getInitialEnvironment();
let unauthorizedListener: (() => void) | null = null;

export const apiConfig = {
  getEnvironment(): ApiEnvironment {
    return currentEnvironment;
  },

  setEnvironment(env: ApiEnvironment): void {
    currentEnvironment = env;
  },

  getBaseUrl(): string {
    return API_ENVIRONMENTS[currentEnvironment].baseUrl;
  },

  setUnauthorizedListener(listener: (() => void) | null): void {
    unauthorizedListener = listener;
  },

  notifyUnauthorized(): void {
    unauthorizedListener?.();
  },
};
