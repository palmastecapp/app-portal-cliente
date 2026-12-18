import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { purchasesService } from '@/services/purchasesService';
import { useAuthStore } from '@/store/useAuthStore';
import { usePurchasesStore } from '@/store/usePurchasesStore';
import { useEnvironmentStore } from '@/store/useEnvironmentStore';

export function usePurchasesSummary() {
  const { selectedAccountId, accounts, isAuthenticated } = useAuthStore();
  const environment = useEnvironmentStore((s) => s.environment);

  return useQuery({
    queryKey: ['purchases-summary', environment, selectedAccountId],
    queryFn: () => purchasesService.getSummary(selectedAccountId, accounts),
    enabled: isAuthenticated,
    staleTime: 60_000,
  });
}

export function usePurchasesInfinite() {
  const { selectedAccountId, accounts, isAuthenticated } = useAuthStore();
  const environment = useEnvironmentStore((s) => s.environment);
  const { statusFilter, searchQuery, searchType, periodFilter } = usePurchasesStore();

  return useInfiniteQuery({
    queryKey: [
      'purchases',
      environment,
      selectedAccountId,
      statusFilter,
      searchQuery,
      searchType,
      periodFilter.preset,
      periodFilter.startDate,
      periodFilter.endDate,
    ],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      purchasesService.getPurchases(
        {
          accountId: selectedAccountId,
          statusFilter,
          searchQuery,
          searchType,
          periodFilter,
          page: pageParam,
          pageSize: 20,
        },
        accounts
      ),
    getNextPageParam: (lastPage) =>
      lastPage.page < lastPage.totalPages ? lastPage.page + 1 : undefined,
    enabled: isAuthenticated,
  });
}

export function usePurchaseDetails(id: string | number | null) {
  const environment = useEnvironmentStore((s) => s.environment);

  return useQuery({
    queryKey: ['purchase-details', environment, id],
    queryFn: () => purchasesService.getPurchaseDetails(id!),
    enabled: Boolean(id),
    staleTime: 60_000,
  });
}
