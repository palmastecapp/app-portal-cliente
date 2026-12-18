import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminService } from '@/services/adminService';
import { useAuthStore } from '@/store/useAuthStore';
import { useEnvironmentStore } from '@/store/useEnvironmentStore';
import {
  ErpWebClientProvisionPayload,
  ErpWebUnifyPayload,
} from '@/types/erpWeb';

export function useAdminClientsSummary() {
  const { user, isAuthenticated } = useAuthStore();
  const environment = useEnvironmentStore((s) => s.environment);
  const isAdmin = user?.activeRole === 'admin' || user?.role === 'admin';

  return useQuery({
    queryKey: ['admin-clients-summary', environment],
    queryFn: () => adminService.getClientsSummary(),
    enabled: isAuthenticated && isAdmin,
    staleTime: 30_000,
  });
}

export function useAdminClientsList(params: {
  busca: string;
  status: 'all' | 'active' | 'inactive' | 'blocked';
  page: number;
  pageSize: number;
}) {
  const { user, isAuthenticated } = useAuthStore();
  const environment = useEnvironmentStore((s) => s.environment);
  const isAdmin = user?.activeRole === 'admin' || user?.role === 'admin';

  return useQuery({
    queryKey: ['admin-clients', environment, params.busca, params.status, params.page, params.pageSize],
    queryFn: () => adminService.listClients(params),
    enabled: isAuthenticated && isAdmin,
    staleTime: 15_000,
  });
}

export function useAdminUsersList() {
  const { user, isAuthenticated } = useAuthStore();
  const environment = useEnvironmentStore((s) => s.environment);
  const isAdmin = user?.activeRole === 'admin' || user?.role === 'admin';

  return useQuery({
    queryKey: ['admin-users', environment],
    queryFn: () => adminService.listAdmins(),
    enabled: isAuthenticated && isAdmin,
    staleTime: 30_000,
  });
}

export function useAdminMutations() {
  const qc = useQueryClient();

  const invalidateAll = () => {
    qc.invalidateQueries({ queryKey: ['admin-clients'] });
    qc.invalidateQueries({ queryKey: ['admin-clients-summary'] });
    qc.invalidateQueries({ queryKey: ['admin-users'] });
  };

  const toggleClientStatus = useMutation({
    mutationFn: (vars: { clientId: string | number; ativo: boolean; unify?: ErpWebUnifyPayload }) =>
      adminService.updateClientStatus(vars.clientId, vars.ativo, vars.unify),
    onSuccess: invalidateAll,
  });

  const provisionClient = useMutation({
    mutationFn: (
      vars: {
        clientId: string | number;
      } & ErpWebClientProvisionPayload & { action?: 'activate' | 'reset' }
    ) => adminService.activateOrResetClient(vars.clientId, vars),
    onSuccess: invalidateAll,
  });

  const createAdmin = useMutation({
    mutationFn: (payload: {
      login: string;
      nome: string;
      email?: string;
      document?: string;
      senha?: string;
      unify?: ErpWebUnifyPayload;
    }) => adminService.createAdmin(payload),
    onSuccess: invalidateAll,
  });

  const toggleAdminStatus = useMutation({
    mutationFn: (vars: { adminId: string | number; ativo: boolean }) =>
      adminService.updateAdminStatus(vars.adminId, vars.ativo),
    onSuccess: invalidateAll,
  });

  const resetAdminPassword = useMutation({
    mutationFn: (vars: { adminId: string | number; novaSenha?: string }) =>
      adminService.resetAdminPassword(vars.adminId, vars.novaSenha),
    onSuccess: invalidateAll,
  });

  return {
    toggleClientStatus,
    provisionClient,
    createAdmin,
    toggleAdminStatus,
    resetAdminPassword,
  };
}
