export type ApiEnvironment = 'production' | 'hml';

export interface EnvironmentMeta {
  id: ApiEnvironment;
  label: string;
  shortLabel: string;
  description: string;
  baseUrl: string;
}

export const API_ENVIRONMENTS: Record<ApiEnvironment, EnvironmentMeta> = {
  production: {
    id: 'production',
    label: 'Produção',
    shortLabel: 'PROD',
    description: 'cliente.palmastec.com.br (Dados reais)',
    baseUrl:
      process.env.EXPO_PUBLIC_PROD_API_URL || 'https://cliente.palmastec.com.br/erpweb-api',
  },
  hml: {
    id: 'hml',
    label: 'Homologação (HML)',
    shortLabel: 'HML',
    description: 'hml.200.141.16.4.sslip.io (Ambiente de testes)',
    baseUrl:
      process.env.EXPO_PUBLIC_HML_API_URL || 'https://hml.200.141.16.4.sslip.io/erpweb-api',
  },
};

export function getInitialEnvironment(): ApiEnvironment {
  const envOverride = process.env.EXPO_PUBLIC_DEFAULT_ENV?.trim().toLowerCase();
  if (__DEV__ && envOverride === 'hml') {
    return 'hml';
  }
  return 'production';
}
