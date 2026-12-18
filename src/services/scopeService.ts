import { erpWebService } from './erpweb/erpWebService';
import {
  mapErpWebCustomerToScopeClient,
  mapErpWebGroupToScopeGroup,
} from './erpweb/erpWebMappers';
import { ScopeClientItem, ScopeGroupItem } from '@/types/scope';
import { ClientAccount } from '@/types/auth';
import { formatCpfCnpj } from '@/utils/masks';

export const scopeService = {
  async listCustomers(params: {
    query?: string;
    page?: number;
    pageSize?: number;
  }): Promise<{
    items: ScopeClientItem[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const resp = await erpWebService.getCustomers(params);
    return {
      items: (resp.items || []).map(mapErpWebCustomerToScopeClient),
      total: resp.total || 0,
      page: resp.pagina || 1,
      totalPages: resp.paginas || 1,
    };
  },

  async listGroups(params: {
    query?: string;
    page?: number;
    pageSize?: number;
  }): Promise<{
    items: ScopeGroupItem[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const resp = await erpWebService.getGroups(params);
    return {
      items: (resp.items || []).map(mapErpWebGroupToScopeGroup),
      total: resp.total || 0,
      page: resp.pagina || 1,
      totalPages: resp.paginas || 1,
    };
  },

  toClientAccount(client: ScopeClientItem): ClientAccount {
    const doc = client.cpfCnpj || client.cnpjCpf || '';
    const cleanName = (client.nome || client.fantasia || `Cliente #${client.codigo}`).trim();
    const effectiveId = client.id ? String(client.id) : String(client.codigo);
    return {
      id: effectiveId,
      code: client.codigo,
      tradeName: (client.fantasia || cleanName).trim(),
      legalName: cleanName,
      document: doc ? formatCpfCnpj(doc) : undefined,
      type: 'client',
      groupCode: client.grupoId || undefined,
      groupName: client.grupoNome || undefined,
    };
  },

  toGroupAccount(group: ScopeGroupItem): ClientAccount {
    const codeNum =
      typeof group.codigo === 'number' ? group.codigo : parseInt(String(group.codigo), 10);
    return {
      id: `group:${group.codigo}`,
      code: group.codigo,
      tradeName: `Grupo ${group.nome}`,
      legalName: `Grupo Econômico: ${group.nome}`,
      type: 'group',
      groupCode: !isNaN(codeNum) ? codeNum : undefined,
      groupName: group.nome,
      totalMembers: group.totalClientes || group.clientes?.length || 0,
    };
  },
};

export default scopeService;
