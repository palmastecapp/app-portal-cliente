import { create } from 'zustand';
import { ApiEnvironment, getInitialEnvironment } from '@/config/environments';
import { apiConfig } from '@/services/erpweb/apiConfig';
import { secureTokenStorage } from '@/services/storage/secureTokenStorage';
import { clearReceivableCache } from '@/services/erpweb/receivablesCache';
import { queryClient } from '@/services/queryClient';
import { PortalRole } from '@/types/auth';

let onEnvironmentSwitchReset: (() => void) | null = null;

export function registerEnvironmentResetHandler(handler: () => void): void {
  onEnvironmentSwitchReset = handler;
}

interface EnvironmentState {
  environment: ApiEnvironment;
  isSwitcherUnlocked: boolean;
  isHydrated: boolean;

  hydrateEnvironment: () => Promise<void>;
  unlockIfAdmin: (roles?: PortalRole[] | null, activeRole?: PortalRole | null) => Promise<void>;
  switchEnvironment: (nextEnv: ApiEnvironment) => Promise<void>;
}

export const useEnvironmentStore = create<EnvironmentState>((set, get) => ({
  environment: getInitialEnvironment(),
  isSwitcherUnlocked: typeof __DEV__ !== 'undefined' ? __DEV__ : false,
  isHydrated: false,

  hydrateEnvironment: async () => {
    const { environment, switcherUnlocked } = await secureTokenStorage.loadEnvironmentPrefs();
    const isDev = typeof __DEV__ !== 'undefined' && __DEV__;
    const effectiveUnlocked = isDev || switcherUnlocked;
    const resolvedEnv: ApiEnvironment =
      effectiveUnlocked && environment ? environment : getInitialEnvironment();

    apiConfig.setEnvironment(resolvedEnv);
    set({
      environment: resolvedEnv,
      isSwitcherUnlocked: effectiveUnlocked,
      isHydrated: true,
    });
  },

  unlockIfAdmin: async (roles, activeRole) => {
    const hasAdmin =
      activeRole === 'admin' || (Array.isArray(roles) && roles.includes('admin'));
    if (!hasAdmin) return;
    if (!get().isSwitcherUnlocked) {
      set({ isSwitcherUnlocked: true });
      await secureTokenStorage.saveEnvironmentPrefs(get().environment, true);
    }
  },

  switchEnvironment: async (nextEnv: ApiEnvironment) => {
    const current = get().environment;
    if (current === nextEnv) return;

    await secureTokenStorage.clearTokens();
    clearReceivableCache();
    queryClient.clear();

    apiConfig.setEnvironment(nextEnv);
    set({ environment: nextEnv });
    await secureTokenStorage.saveEnvironmentPrefs(nextEnv, get().isSwitcherUnlocked);

    onEnvironmentSwitchReset?.();
  },
}));
