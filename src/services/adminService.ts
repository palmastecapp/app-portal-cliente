import { erpWebService } from './erpweb/erpWebService';
import {
  ErpWebAdminClientDto,
  ErpWebAdminClientsPagedDto,
  ErpWebAdminClientsSummaryDto,
  ErpWebAdminUserDto,
  ErpWebClientProvisionPayload,
  ErpWebClientProvisionResponse,
  ErpWebAdminResetPasswordResponse,
  ErpWebConflictAnalysisResponse,
  ErpWebUnifyPayload,
} from '@/types/erpWeb';

export type AdminClientItem = ErpWebAdminClientDto;
export type AdminClientsPaged = ErpWebAdminClientsPagedDto;
export type AdminClientsSummary = ErpWebAdminClientsSummaryDto;
export type AdminUserItem = ErpWebAdminUserDto;

export const adminService = {
  async listClients(params: {
    busca?: string;
    status?: 'all' | 'active' | 'inactive' | 'blocked';
    page: number;
    pageSize: number;
  }): Promise<AdminClientsPaged> {
    return erpWebService.adminListClients({
      busca: params.busca || undefined,
      status: params.status || 'all',
      page: params.page,
      pageSize: params.pageSize,
    });
  },

  async getClientsSummary(): Promise<AdminClientsSummary> {
    return erpWebService.adminGetClientsSummary();
  },

  async checkClientConflict(
    clientId: string | number,
    emailOverride?: string
  ): Promise<ErpWebConflictAnalysisResponse> {
    return erpWebService.adminCheckClientConflict(String(clientId), emailOverride);
  },

  async updateClientStatus(
    clientId: string | number,
    ativo: boolean,
    unify?: ErpWebUnifyPayload
  ): Promise<void> {
    await erpWebService.adminUpdateClientStatus(String(clientId), ativo, unify);
  },

  async activateOrResetClient(
    clientId: string | number,
    options?: ErpWebClientProvisionPayload & { action?: 'activate' | 'reset' }
  ): Promise<ErpWebClientProvisionResponse> {
    const payload: ErpWebClientProvisionPayload = {
      ...(options?.mode ? { mode: options.mode } : {}),
      ...(options?.temporaryPassword ? { temporaryPassword: options.temporaryPassword } : {}),
      ...(options?.emailOverride ? { emailOverride: options.emailOverride } : {}),
      ...(options?.unify ? { unify: options.unify } : {}),
    };
    if (options?.action === 'activate') {
      return erpWebService.adminActivateClient(String(clientId), payload);
    }
    return erpWebService.adminResetClientPassword(String(clientId), payload);
  },

  async listAdmins(): Promise<AdminUserItem[]> {
    return erpWebService.adminListUsers();
  },

  async checkAdminConflict(payload: {
    login: string;
    email?: string;
    document?: string;
  }): Promise<ErpWebConflictAnalysisResponse> {
    return erpWebService.adminCheckUserConflict(payload);
  },

  async createAdmin(payload: {
    login: string;
    nome: string;
    email?: string;
    document?: string;
    senha?: string;
    unify?: ErpWebUnifyPayload;
  }): Promise<AdminUserItem> {
    return erpWebService.adminCreateUser(payload);
  },

  async updateAdminStatus(adminId: string | number, ativo: boolean): Promise<void> {
    await erpWebService.adminUpdateUserStatus(String(adminId), ativo);
  },

  async resetAdminPassword(
    adminId: string | number,
    novaSenha?: string
  ): Promise<ErpWebAdminResetPasswordResponse> {
    return erpWebService.adminResetUserPassword(String(adminId), novaSenha);
  },
};

export default adminService;
