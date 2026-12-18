import { erpWebService } from './erpweb/erpWebService';
import { mapErpWebLoginToSession } from './erpweb/erpWebMappers';
import { secureTokenStorage } from './storage/secureTokenStorage';
import {
  UserProfile,
  ClientAccount,
  LoginResponse,
  LoginResult,
  PortalRole,
  ChangePasswordRequest,
  ChangePasswordResponse,
} from '@/types/auth';

export const authService = {
  async login(identifier: string, password: string): Promise<LoginResult> {
    const loginData = await erpWebService.login(identifier, password);
    if ('requiresRoleSelection' in loginData && loginData.requiresRoleSelection) {
      return loginData;
    }

    if (loginData.accessToken) {
      await secureTokenStorage.setTokens(loginData.accessToken, loginData.refreshToken);
    }

    const session = mapErpWebLoginToSession(loginData);
    return {
      accessToken: session.token,
      refreshToken: loginData.refreshToken,
      tokenType: 'Bearer',
      expiresIn: 86400,
      user: session.user,
      accounts: session.accounts,
    };
  },

  async selectRole(roleSelectionToken: string, role: PortalRole): Promise<LoginResponse> {
    const loginData = await erpWebService.selectRole(roleSelectionToken, role);
    if (loginData.accessToken) {
      await secureTokenStorage.setTokens(loginData.accessToken, loginData.refreshToken);
    }
    const session = mapErpWebLoginToSession(loginData);
    return {
      accessToken: session.token,
      refreshToken: loginData.refreshToken,
      tokenType: 'Bearer',
      expiresIn: 86400,
      user: session.user,
      accounts: session.accounts,
    };
  },

  async switchRole(role: PortalRole): Promise<LoginResponse> {
    const currentRefresh = secureTokenStorage.getRefreshTokenSync();
    const loginData = await erpWebService.switchRole(role, currentRefresh);
    if (loginData.accessToken) {
      await secureTokenStorage.setTokens(loginData.accessToken, loginData.refreshToken);
    }
    const session = mapErpWebLoginToSession(loginData);
    return {
      accessToken: session.token,
      refreshToken: loginData.refreshToken,
      tokenType: 'Bearer',
      expiresIn: 86400,
      user: session.user,
      accounts: session.accounts,
    };
  },

  async changePassword(data: ChangePasswordRequest): Promise<ChangePasswordResponse> {
    const res = await erpWebService.changePassword(data.currentPassword, data.newPassword);
    if (res.accessToken || res.refreshToken) {
      await secureTokenStorage.setTokens(
        res.accessToken ?? secureTokenStorage.getAccessTokenSync(),
        res.refreshToken ?? secureTokenStorage.getRefreshTokenSync()
      );
    }
    return {
      success: res.success ?? true,
      message: res.message || 'Senha alterada com sucesso.',
      requiresRoleSelection: res.requiresRoleSelection,
      roleSelectionToken: res.roleSelectionToken,
      availableRoles: res.availableRoles,
      userPreview: res.userPreview,
    };
  },

  async getCurrentSession(): Promise<{ user: UserProfile; accounts: ClientAccount[] }> {
    const meData = await erpWebService.getMe();
    const session = mapErpWebLoginToSession(meData);
    return {
      user: session.user,
      accounts: session.accounts,
    };
  },

  async logout(): Promise<void> {
    const refreshToken = secureTokenStorage.getRefreshTokenSync();
    try {
      if (refreshToken) {
        await erpWebService.logout(refreshToken);
      }
    } catch {
      // Limpeza local segue mesmo em erro de rede
    } finally {
      await secureTokenStorage.clearTokens();
    }
  },

  async requestFirstAccess(identifier: string): Promise<{ success: boolean; message: string }> {
    return erpWebService.requestFirstAccess(identifier);
  },

  async forgotPassword(identifier: string): Promise<{ success: boolean; message: string }> {
    return erpWebService.forgotPassword(identifier);
  },

  async resetPassword(
    token: string,
    newPassword: string
  ): Promise<{ success: boolean; message: string }> {
    return erpWebService.resetPassword(token, newPassword);
  },

  async getAuthConfig(): Promise<{ emailRecoveryEnabled: boolean }> {
    try {
      return await erpWebService.getAuthConfig();
    } catch {
      return { emailRecoveryEnabled: false };
    }
  },
};

export default authService;
