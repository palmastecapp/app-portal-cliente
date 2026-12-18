import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { financeService } from '@/services/financeService';
import { useAuthStore } from '@/store/useAuthStore';
import { useFinanceStore } from '@/store/useFinanceStore';
import { useEnvironmentStore } from '@/store/useEnvironmentStore';

export function useFinanceSummary() {
  const { selectedAccountId, accounts, isAuthenticated } = useAuthStore();
  const environment = useEnvironmentStore((s) => s.environment);

  return useQuery({
    queryKey: ['finance-summary', environment, selectedAccountId],
    queryFn: () => financeService.getSummary(selectedAccountId, accounts),
    enabled: isAuthenticated,
    staleTime: 60_000,
  });
}

export function useReceivablesInfinite() {
  const { selectedAccountId, accounts, isAuthenticated } = useAuthStore();
  const environment = useEnvironmentStore((s) => s.environment);
  const { statusFilter, searchQuery, searchType, periodFilter, sortField, sortDirection } =
    useFinanceStore();

  return useInfiniteQuery({
    queryKey: [
      'receivables',
      environment,
      selectedAccountId,
      statusFilter,
      searchQuery,
      searchType,
      periodFilter.preset,
      periodFilter.startDate,
      periodFilter.endDate,
      sortField,
      sortDirection,
    ],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      financeService.getReceivables({
        accountId: selectedAccountId,
        accounts,
        status: statusFilter,
        query: searchQuery,
        searchType,
        periodFilter,
        sortBy: sortField,
        sortOrder: sortDirection,
        page: pageParam,
        limit: 25,
      }),
    getNextPageParam: (lastPage) =>
      lastPage.hasMore && lastPage.nextCursor ? Number(lastPage.nextCursor) : undefined,
    enabled: isAuthenticated,
  });
}

export function useReceivableDetails(id: string | null) {
  const environment = useEnvironmentStore((s) => s.environment);

  return useQuery({
    queryKey: ['receivable-details', environment, id],
    queryFn: () => financeService.getReceivableDetails(id!),
    enabled: Boolean(id),
    staleTime: 60_000,
  });
}

export function useBoleto(id: string | null) {
  const environment = useEnvironmentStore((s) => s.environment);

  return useQuery({
    queryKey: ['boleto-details', environment, id],
    queryFn: () => financeService.getBoleto(id!),
    enabled: Boolean(id),
    staleTime: 120_000,
  });
}
