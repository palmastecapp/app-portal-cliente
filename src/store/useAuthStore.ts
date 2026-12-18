import { create } from 'zustand';
import { UserProfile, ClientAccount, RoleSelectionPending } from '@/types/auth';
import { authService } from '@/services/authService';
import { secureTokenStorage } from '@/services/storage/secureTokenStorage';
import { apiConfig } from '@/services/erpweb/apiConfig';
import { clearReceivableCache } from '@/services/erpweb/receivablesCache';
import { queryClient } from '@/services/queryClient';
import {
  useEnvironmentStore,
  registerEnvironmentResetHandler,
} from './useEnvironmentStore';

interface AuthState {
  user: UserProfile | null;
  accounts: ClientAccount[];
  selectedAccountId: string;
  isAuthenticated: boolean;
  isBootstrapping: boolean;
  biometricEnabled: boolean;
  isBiometricLocked: boolean;
  pendingRoleSelection: RoleSelectionPending | null;

  hydrateSession: () => Promise<void>;
  setSession: (payload: { user: UserProfile; accounts: ClientAccount[] }) => Promise<void>;
  setPendingRoleSelection: (pending: RoleSelectionPending | null) => void;
  setSelectedAccountId: (accountId: string) => void;
  setAdminScopeAccounts: (accounts: ClientAccount[], selectedId: string) => void;
  setBiometricEnabled: (enabled: boolean) => Promise<void>;
  unlockBiometric: () => void;
  lockBiometric: () => void;
  logout: () => Promise<void>;
  forceClearSession: () => void;
}

function resolveDefaultSelectedAccountId(
  user: UserProfile,
  accounts: ClientAccount[]
): string {
  if (user.activeRole === 'admin' || user.role === 'admin') {
    return 'all';
  }
  const mainAcc = accounts.find((a) => a.isMain || a.isDefault) || accounts[0];
  return mainAcc ? mainAcc.id : 'all';
}

export const useAuthStore = create<AuthState>((set, get) => {
  const forceClearSession = () => {
    clearReceivableCache();
    queryClient.clear();
    set({
      user: null,
      accounts: [],
      selectedAccountId: 'all',
      isAuthenticated: false,
      isBiometricLocked: false,
      pendingRoleSelection: null,
    });
  };

  apiConfig.setUnauthorizedListener(forceClearSession);
  registerEnvironmentResetHandler(forceClearSession);

  return {
    user: null,
    accounts: [],
    selectedAccountId: 'all',
    isAuthenticated: false,
    isBootstrapping: true,
    biometricEnabled: false,
    isBiometricLocked: false,
    pendingRoleSelection: null,

    hydrateSession: async () => {
      set({ isBootstrapping: true });
      try {
        await useEnvironmentStore.getState().hydrateEnvironment();
        const [{ accessToken, refreshToken }, biometricEnabled] = await Promise.all([
          secureTokenStorage.loadTokens(),
          secureTokenStorage.getBiometricEnabled(),
        ]);

        if (!accessToken && !refreshToken) {
          set({
            isAuthenticated: false,
            biometricEnabled,
            isBiometricLocked: false,
            isBootstrapping: false,
          });
          return;
        }

        const { user, accounts } = await authService.getCurrentSession();
        await useEnvironmentStore
          .getState()
          .unlockIfAdmin(user.availableRoles, user.activeRole || user.role);

        set({
          user,
          accounts,
          selectedAccountId: resolveDefaultSelectedAccountId(user, accounts),
          isAuthenticated: true,
          biometricEnabled,
          isBiometricLocked: biometricEnabled,
          isBootstrapping: false,
        });
      } catch {
        await secureTokenStorage.clearTokens();
        set({
          user: null,
          accounts: [],
          selectedAccountId: 'all',
          isAuthenticated: false,
          isBiometricLocked: false,
          isBootstrapping: false,
        });
      }
    },

    setSession: async ({ user, accounts }) => {
      await useEnvironmentStore
        .getState()
        .unlockIfAdmin(user.availableRoles, user.activeRole || user.role);
      const currentSelected = get().selectedAccountId;
      const keepCurrent =
        currentSelected !== 'all' && accounts.some((a) => a.id === currentSelected);

      set({
        user,
        accounts,
        selectedAccountId: keepCurrent
          ? currentSelected
          : resolveDefaultSelectedAccountId(user, accounts),
        isAuthenticated: true,
        isBiometricLocked: false,
        pendingRoleSelection: null,
      });
    },

    setPendingRoleSelection: (pending) => set({ pendingRoleSelection: pending }),

    setSelectedAccountId: (accountId) => set({ selectedAccountId: accountId }),

    setAdminScopeAccounts: (accounts, selectedId) =>
      set({
        accounts,
        selectedAccountId: selectedId,
      }),

    setBiometricEnabled: async (enabled) => {
      await secureTokenStorage.setBiometricEnabled(enabled);
      set({ biometricEnabled: enabled });
    },

    unlockBiometric: () => set({ isBiometricLocked: false }),

    lockBiometric: () => {
      if (get().biometricEnabled && get().isAuthenticated) {
        set({ isBiometricLocked: true });
      }
    },

    logout: async () => {
      await authService.logout();
      forceClearSession();
    },

    forceClearSession,
  };
});
