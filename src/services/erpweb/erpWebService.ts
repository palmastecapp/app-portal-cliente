import { erpWebClient } from './erpWebClient';
import { secureTokenStorage } from '@/services/storage/secureTokenStorage';
import {
  ErpWebLoginResponse,
  ErpWebRoleSelectionRequiredResponse,
  ErpWebRoleSelectionPreviewDto,
  ErpWebPortalRole,
  ErpWebAccountsReceivableResponse,
  ErpWebReceivableItemDto,
  ErpWebReceivablesQueryParams,
  ErpWebChargeDto,
  ErpWebOrdersResponse,
  ErpWebOrderDto,
  ErpWebOrdersQueryParams,
  ErpWebSalesResponse,
  ErpWebSaleDto,
  ErpWebSalesQueryParams,
  ErpWebCustomerDto,
  ErpWebCustomersResponse,
  ErpWebGroupDto,
  ErpWebGroupsResponse,
  ErpWebAdminClientsPagedDto,
  ErpWebAdminClientsSummaryDto,
  ErpWebAdminUserDto,
  ErpWebClientProvisionPayload,
  ErpWebClientProvisionResponse,
  ErpWebAuthConfigResponse,
  ErpWebAdminResetPasswordResponse,
  ErpWebConflictAnalysisResponse,
  ErpWebUnifyPayload,
} from '@/types/erpWeb';

function decodeBase64Utf8(base64: string): string {
  if (typeof atob === 'function') {
    return atob(base64);
  }
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let output = '';
  const clean = base64.replace(/=+$/, '');
  for (let i = 0; i < clean.length; i += 4) {
    const b1 = chars.indexOf(clean[i]);
    const b2 = chars.indexOf(clean[i + 1]);
    const b3 = chars.indexOf(clean[i + 2]);
    const b4 = chars.indexOf(clean[i + 3]);
    const triplet = (b1 << 18) | (b2 << 12) | ((b3 < 0 ? 0 : b3) << 6) | (b4 < 0 ? 0 : b4);
    output += String.fromCharCode((triplet >> 16) & 255);
    if (b3 >= 0) output += String.fromCharCode((triplet >> 8) & 255);
    if (b4 >= 0) output += String.fromCharCode(triplet & 255);
  }
  return output;
}

function decodeJwtPayload(token: string): Record<string, any> | null {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    return JSON.parse(decodeBase64Utf8(padded));
  } catch {
    return null;
  }
}

export const erpWebService = {
  async getAuthConfig(): Promise<ErpWebAuthConfigResponse> {
    const response = await erpWebClient.get<ErpWebAuthConfigResponse>('/api/auth/config');
    return response.data;
  },

  async login(
    identifier: string,
    password: string
  ): Promise<ErpWebLoginResponse | ErpWebRoleSelectionRequiredResponse> {
    const response = await erpWebClient.post<
      ErpWebLoginResponse | ErpWebRoleSelectionRequiredResponse
    >('/api/auth/login', {
      identifier,
      email: identifier,
      password,
    });
    return response.data;
  },

  async selectRole(
    roleSelectionToken: string,
    role: ErpWebPortalRole
  ): Promise<ErpWebLoginResponse> {
    const response = await erpWebClient.post<ErpWebLoginResponse>('/api/auth/select-role', {
      roleSelectionToken,
      role,
    });
    return response.data;
  },

  async switchRole(
    role: ErpWebPortalRole,
    refreshToken?: string | null
  ): Promise<ErpWebLoginResponse> {
    const response = await erpWebClient.post<ErpWebLoginResponse>('/api/auth/switch-role', {
      role,
      refreshToken: refreshToken || undefined,
    });
    return response.data;
  },

  async logout(refreshToken?: string | null): Promise<void> {
    await erpWebClient.post('/api/auth/logout', {
      refreshToken: refreshToken || undefined,
    });
  },

  async getMe(): Promise<ErpWebLoginResponse> {
    const response = await erpWebClient.get<ErpWebLoginResponse>('/api/auth/me');
    return response.data;
  },

  async changePassword(
    currentPassword: string,
    newPassword: string
  ): Promise<{
    success: boolean;
    message: string;
    accessToken?: string;
    refreshToken?: string;
    requiresRoleSelection?: boolean;
    roleSelectionToken?: string;
    availableRoles?: ErpWebPortalRole[];
    userPreview?: ErpWebRoleSelectionPreviewDto;
  }> {
    const response = await erpWebClient.post('/api/auth/change-password', {
      currentPassword,
      newPassword,
    });
    return response.data;
  },

  async requestFirstAccess(identifier: string): Promise<{ success: boolean; message: string }> {
    const response = await erpWebClient.post<{ success: boolean; message: string }>(
      '/api/auth/first-access/request',
      { identifier }
    );
    return response.data;
  },

  async forgotPassword(identifier: string): Promise<{ success: boolean; message: string }> {
    const response = await erpWebClient.post<{ success: boolean; message: string }>(
      '/api/auth/forgot-password',
      { identifier, email: identifier }
    );
    return response.data;
  },

  async resetPassword(
    token: string,
    newPassword: string
  ): Promise<{ success: boolean; message: string }> {
    const response = await erpWebClient.post<{ success: boolean; message: string }>(
      '/api/auth/reset-password',
      { token, newPassword }
    );
    return response.data;
  },

  async getAccountsReceivable(
    params: ErpWebReceivablesQueryParams = {}
  ): Promise<ErpWebAccountsReceivableResponse> {
    const response = await erpWebClient.get<ErpWebAccountsReceivableResponse>(
      '/api/finance/accounts-receivable',
      { params }
    );
    return response.data;
  },

  async getAccountsReceivableById(id: string): Promise<ErpWebReceivableItemDto> {
    const response = await erpWebClient.get<ErpWebReceivableItemDto>(
      `/api/finance/accounts-receivable/${id}`
    );
    return response.data;
  },

  getJwtTenantId(): string | null {
    const token = secureTokenStorage.getAccessTokenSync();
    if (!token) return null;
    const claims = decodeJwtPayload(token);
    return claims?.tenant_id || claims?.tenantId || null;
  },

  async getCharge(companyId: string, receivableId: string): Promise<ErpWebChargeDto | null> {
    const tenantId = this.getJwtTenantId() || 'current';
    if (!companyId || !receivableId) return null;
    try {
      const response = await erpWebClient.get<ErpWebChargeDto>(
        `/api/finance/charges/${tenantId}/${companyId}/${receivableId}`
      );
      return response.data;
    } catch {
      return null;
    }
  },

  getBoletoReportPath(id: string): string {
    return `/api/reports/boleto/${id}`;
  },

  getCommercialInvoiceReportPath(id: string): string {
    return `/api/reports/commercial-invoice/${id}`;
  },

  async getOrders(params: ErpWebOrdersQueryParams = {}): Promise<ErpWebOrdersResponse> {
    const response = await erpWebClient.get<ErpWebOrdersResponse>('/api/orders', { params });
    return response.data;
  },

  async getOrderById(id: string): Promise<ErpWebOrderDto> {
    const response = await erpWebClient.get<ErpWebOrderDto>(`/api/orders/${id}`);
    return response.data;
  },

  async getSales(params: ErpWebSalesQueryParams = {}): Promise<ErpWebSalesResponse> {
    const response = await erpWebClient.get<ErpWebSalesResponse>('/api/sales', { params });
    return response.data;
  },

  async getSaleById(id: string): Promise<ErpWebSaleDto> {
    const response = await erpWebClient.get<ErpWebSaleDto>(`/api/sales/${id}`);
    return response.data;
  },

  async getCustomers(
    params?: string | { query?: string; page?: number; pageSize?: number }
  ): Promise<ErpWebCustomersResponse> {
    const query = typeof params === 'string' ? params : params?.query;
    const page = typeof params === 'object' ? params?.page ?? 1 : 1;
    const pageSize = typeof params === 'object' ? params?.pageSize ?? 50 : 50;

    const queryParams: Record<string, any> = {};
    if (query) {
      queryParams.q = query;
      queryParams.busca = query;
    }
    if (page) {
      queryParams.pagina = page;
      queryParams.page = page;
    }
    if (pageSize) {
      queryParams.porPagina = pageSize;
      queryParams.pageSize = pageSize;
    }

    try {
      const response = await erpWebClient.get<any>('/api/customers', {
        params: Object.keys(queryParams).length > 0 ? queryParams : undefined,
      });
      const data = response.data;
      if (Array.isArray(data)) {
        return { pagina: page, porPagina: pageSize, total: data.length, paginas: 1, items: data };
      }
      if (data && Array.isArray(data.items)) {
        return {
          pagina: data.pagina || page,
          porPagina: data.porPagina || pageSize,
          total: data.total ?? data.items.length,
          paginas: data.paginas ?? 1,
          items: data.items,
        };
      }
      if (data && Array.isArray(data.data)) {
        return {
          pagina: data.pagina || page,
          porPagina: data.porPagina || pageSize,
          total: data.total ?? data.data.length,
          paginas: data.paginas ?? 1,
          items: data.data,
        };
      }
      return { pagina: page, porPagina: pageSize, total: 0, paginas: 1, items: [] };
    } catch {
      return { pagina: page, porPagina: pageSize, total: 0, paginas: 1, items: [] };
    }
  },

  async getCustomerById(id: string): Promise<ErpWebCustomerDto | null> {
    try {
      const response = await erpWebClient.get<ErpWebCustomerDto>(`/api/customers/${id}`);
      return response.data;
    } catch {
      return null;
    }
  },

  async getGroups(
    params?: string | { query?: string; page?: number; pageSize?: number }
  ): Promise<ErpWebGroupsResponse> {
    const query = typeof params === 'string' ? params : params?.query;
    const page = typeof params === 'object' ? params?.page ?? 1 : 1;
    const pageSize = typeof params === 'object' ? params?.pageSize ?? 50 : 50;

    const queryParams: Record<string, any> = {};
    if (query) {
      queryParams.q = query;
      queryParams.busca = query;
    }
    if (page) {
      queryParams.pagina = page;
      queryParams.page = page;
    }
    if (pageSize) {
      queryParams.porPagina = pageSize;
      queryParams.pageSize = pageSize;
    }

    try {
      const response = await erpWebClient.get<any>('/api/groups', {
        params: Object.keys(queryParams).length > 0 ? queryParams : undefined,
      });
      const data = response.data;
      if (Array.isArray(data)) {
        return { pagina: page, porPagina: pageSize, total: data.length, paginas: 1, items: data };
      }
      if (data && Array.isArray(data.items)) {
        return {
          pagina: data.pagina || page,
          porPagina: data.porPagina || pageSize,
          total: data.total ?? data.items.length,
          paginas: data.paginas ?? 1,
          items: data.items,
        };
      }
      if (data && Array.isArray(data.data)) {
        return {
          pagina: data.pagina || page,
          porPagina: data.porPagina || pageSize,
          total: data.total ?? data.data.length,
          paginas: data.paginas ?? 1,
          items: data.data,
        };
      }
      return { pagina: page, porPagina: pageSize, total: 0, paginas: 1, items: [] };
    } catch {
      return { pagina: page, porPagina: pageSize, total: 0, paginas: 1, items: [] };
    }
  },

  async getGroupById(id: string | number): Promise<ErpWebGroupDto | null> {
    try {
      const response = await erpWebClient.get<ErpWebGroupDto>(`/api/groups/${id}`);
      return response.data;
    } catch {
      return null;
    }
  },

  async adminListClients(params: {
    busca?: string;
    status?: 'all' | 'active' | 'inactive' | 'blocked';
    page?: number;
    pageSize?: number;
  }): Promise<ErpWebAdminClientsPagedDto> {
    const response = await erpWebClient.get<ErpWebAdminClientsPagedDto>('/api/admin/clients', {
      params,
    });
    return response.data;
  },

  async adminGetClientsSummary(): Promise<ErpWebAdminClientsSummaryDto> {
    const response = await erpWebClient.get<ErpWebAdminClientsSummaryDto>(
      '/api/admin/clients/summary'
    );
    return response.data;
  },

  async adminCheckClientConflict(
    customerId: string,
    emailOverride?: string
  ): Promise<ErpWebConflictAnalysisResponse> {
    const response = await erpWebClient.post<ErpWebConflictAnalysisResponse>(
      `/api/admin/clients/${customerId}/check-conflict`,
      { emailOverride: emailOverride || undefined }
    );
    return response.data;
  },

  async adminActivateClient(
    customerId: string,
    payload: ErpWebClientProvisionPayload
  ): Promise<ErpWebClientProvisionResponse> {
    const response = await erpWebClient.post<ErpWebClientProvisionResponse>(
      `/api/admin/clients/${customerId}/activate`,
      payload
    );
    return response.data;
  },

  async adminUpdateClientStatus(
    customerId: string,
    ativo: boolean,
    unify?: ErpWebUnifyPayload
  ): Promise<void> {
    await erpWebClient.patch(`/api/admin/clients/${customerId}/status`, {
      ativo,
      ...(unify ? { unify } : {}),
    });
  },

  async adminResetClientPassword(
    customerId: string,
    payload: ErpWebClientProvisionPayload
  ): Promise<ErpWebClientProvisionResponse> {
    const response = await erpWebClient.post<ErpWebClientProvisionResponse>(
      `/api/admin/clients/${customerId}/reset-password`,
      payload
    );
    return response.data;
  },

  async adminListUsers(): Promise<ErpWebAdminUserDto[]> {
    const response = await erpWebClient.get<ErpWebAdminUserDto[]>('/api/admin/users');
    return response.data;
  },

  async adminCheckUserConflict(payload: {
    login: string;
    email?: string;
    document?: string;
  }): Promise<ErpWebConflictAnalysisResponse> {
    const response = await erpWebClient.post<ErpWebConflictAnalysisResponse>(
      '/api/admin/users/check-conflict',
      payload
    );
    return response.data;
  },

  async adminCreateUser(payload: {
    login: string;
    nome: string;
    email?: string;
    document?: string;
    senha?: string;
    unify?: ErpWebUnifyPayload;
  }): Promise<ErpWebAdminUserDto> {
    const response = await erpWebClient.post<ErpWebAdminUserDto>('/api/admin/users', payload);
    return response.data;
  },

  async adminUpdateUserStatus(adminId: string, ativo: boolean): Promise<void> {
    await erpWebClient.patch(`/api/admin/users/${adminId}/status`, { ativo });
  },

  async adminResetUserPassword(
    adminId: string,
    novaSenha?: string
  ): Promise<ErpWebAdminResetPasswordResponse> {
    const body = novaSenha?.trim() ? { novaSenha: novaSenha.trim() } : {};
    const response = await erpWebClient.post<ErpWebAdminResetPasswordResponse>(
      `/api/admin/users/${adminId}/reset-password`,
      body
    );
    return response.data;
  },
};

export default erpWebService;
