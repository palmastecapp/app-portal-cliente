import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { ApiEnvironment } from '@/config/environments';

const TOKEN_KEY = 'palmastec_auth_token';
const REFRESH_TOKEN_KEY = 'palmastec_refresh_token';
const BIOMETRIC_ENABLED_KEY = 'palmastec_biometric_enabled';
const ENV_KEY = '@palmastec:api_env';
const ENV_SWITCHER_UNLOCKED_KEY = '@palmastec:env_switcher_unlocked';

let memoryAccessToken: string | null = null;
let memoryRefreshToken: string | null = null;

export const secureTokenStorage = {
  getAccessTokenSync(): string | null {
    return memoryAccessToken;
  },

  getRefreshTokenSync(): string | null {
    return memoryRefreshToken;
  },

  async loadTokens(): Promise<{ accessToken: string | null; refreshToken: string | null }> {
    try {
      if (Platform.OS === 'web') {
        memoryAccessToken = typeof localStorage !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null;
        memoryRefreshToken =
          typeof localStorage !== 'undefined' ? localStorage.getItem(REFRESH_TOKEN_KEY) : null;
      } else {
        const [access, refresh] = await Promise.all([
          SecureStore.getItemAsync(TOKEN_KEY),
          SecureStore.getItemAsync(REFRESH_TOKEN_KEY),
        ]);
        memoryAccessToken = access || null;
        memoryRefreshToken = refresh || null;
      }
    } catch {
      memoryAccessToken = null;
      memoryRefreshToken = null;
    }
    return { accessToken: memoryAccessToken, refreshToken: memoryRefreshToken };
  },

  async setTokens(accessToken: string | null, refreshToken?: string | null): Promise<void> {
    memoryAccessToken = accessToken || null;
    if (refreshToken !== undefined) {
      memoryRefreshToken = refreshToken || null;
    }

    try {
      if (Platform.OS === 'web') {
        if (typeof localStorage !== 'undefined') {
          if (accessToken) localStorage.setItem(TOKEN_KEY, accessToken);
          else localStorage.removeItem(TOKEN_KEY);
          if (refreshToken !== undefined) {
            if (refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
            else localStorage.removeItem(REFRESH_TOKEN_KEY);
          }
        }
        return;
      }

      if (accessToken) {
        await SecureStore.setItemAsync(TOKEN_KEY, accessToken);
      } else {
        await SecureStore.deleteItemAsync(TOKEN_KEY);
      }

      if (refreshToken !== undefined) {
        if (refreshToken) {
          await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken);
        } else {
          await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
        }
      }
    } catch (err) {
      console.warn('[secureTokenStorage] Erro ao persistir tokens:', err);
    }
  },

  async clearTokens(): Promise<void> {
    memoryAccessToken = null;
    memoryRefreshToken = null;
    try {
      if (Platform.OS === 'web') {
        if (typeof localStorage !== 'undefined') {
          localStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem(REFRESH_TOKEN_KEY);
        }
        return;
      }
      await Promise.all([
        SecureStore.deleteItemAsync(TOKEN_KEY),
        SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
      ]);
    } catch (err) {
      console.warn('[secureTokenStorage] Erro ao limpar tokens:', err);
    }
  },

  async getBiometricEnabled(): Promise<boolean> {
    try {
      if (Platform.OS === 'web') return false;
      const val = await SecureStore.getItemAsync(BIOMETRIC_ENABLED_KEY);
      return val === 'true';
    } catch {
      return false;
    }
  },

  async setBiometricEnabled(enabled: boolean): Promise<void> {
    try {
      if (Platform.OS === 'web') return;
      if (enabled) {
        await SecureStore.setItemAsync(BIOMETRIC_ENABLED_KEY, 'true');
      } else {
        await SecureStore.deleteItemAsync(BIOMETRIC_ENABLED_KEY);
      }
    } catch (err) {
      console.warn('[secureTokenStorage] Erro ao salvar biometria:', err);
    }
  },

  async loadEnvironmentPrefs(): Promise<{
    environment: ApiEnvironment | null;
    switcherUnlocked: boolean;
  }> {
    try {
      const [envVal, unlockedVal] = await Promise.all([
        AsyncStorage.getItem(ENV_KEY),
        AsyncStorage.getItem(ENV_SWITCHER_UNLOCKED_KEY),
      ]);
      const environment = envVal === 'hml' || envVal === 'production' ? envVal : null;
      return {
        environment,
        switcherUnlocked: unlockedVal === 'true',
      };
    } catch {
      return { environment: null, switcherUnlocked: false };
    }
  },

  async saveEnvironmentPrefs(environment: ApiEnvironment, switcherUnlocked: boolean): Promise<void> {
    try {
      await Promise.all([
        AsyncStorage.setItem(ENV_KEY, environment),
        AsyncStorage.setItem(ENV_SWITCHER_UNLOCKED_KEY, switcherUnlocked ? 'true' : 'false'),
      ]);
    } catch (err) {
      console.warn('[secureTokenStorage] Erro ao salvar ambiente:', err);
    }
  },
};
