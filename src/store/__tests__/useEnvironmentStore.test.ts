import { useEnvironmentStore } from '../useEnvironmentStore';
import { secureTokenStorage } from '@/services/storage/secureTokenStorage';
import { apiConfig } from '@/services/erpweb/apiConfig';

describe('useEnvironmentStore', () => {
  beforeEach(async () => {
    useEnvironmentStore.setState({
      environment: 'production',
      isSwitcherUnlocked: false,
      isHydrated: false,
    });
    apiConfig.setEnvironment('production');
    await secureTokenStorage.clearTokens();
  });

  it('only unlocks environment switcher for admin roles', async () => {
    await useEnvironmentStore.getState().unlockIfAdmin(['client'], 'client');
    expect(useEnvironmentStore.getState().isSwitcherUnlocked).toBe(false);

    await useEnvironmentStore.getState().unlockIfAdmin(['client', 'admin'], 'client');
    expect(useEnvironmentStore.getState().isSwitcherUnlocked).toBe(true);
  });

  it('clears tokens and updates apiConfig when switching between production and hml', async () => {
    await secureTokenStorage.setTokens('prod-token', 'prod-refresh');
    expect(secureTokenStorage.getAccessTokenSync()).toBe('prod-token');

    await useEnvironmentStore.getState().switchEnvironment('hml');

    expect(useEnvironmentStore.getState().environment).toBe('hml');
    expect(apiConfig.getBaseUrl()).toContain('hml.200.141.16.4.sslip.io');
    expect(secureTokenStorage.getAccessTokenSync()).toBeNull();
    expect(secureTokenStorage.getRefreshTokenSync()).toBeNull();

    await useEnvironmentStore.getState().switchEnvironment('production');
    expect(apiConfig.getBaseUrl()).toContain('cliente.palmastec.com.br');
  });
});
