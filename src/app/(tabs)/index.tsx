import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  View,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { ArrowUpDown, Calendar, Search, Wallet, X } from 'lucide-react-native';
import { PortalHeader } from '@/components/layout/PortalHeader';
import { AccountScopeSheet } from '@/components/layout/AccountScopeSheet';
import { PeriodFilterSheet } from '@/components/common/PeriodFilterSheet';
import { FinanceSummaryRow } from '@/components/finance/FinanceSummaryRow';
import { ReceivableCard } from '@/components/finance/ReceivableCard';
import { ReceivableDetailsSheet } from '@/components/finance/ReceivableDetailsSheet';
import { EmptyState } from '@/components/ui/EmptyState';
import { useFinanceSummary, useReceivablesInfinite } from '@/hooks/useFinance';
import { useFinanceStore } from '@/store/useFinanceStore';
import { ReceivableStatus } from '@/types/finance';
import { cn } from '@/utils/cn';

const STATUS_TABS: { id: ReceivableStatus; label: string }[] = [
  { id: 'all_open', label: 'Em Aberto' },
  { id: 'overdue', label: 'Vencidos' },
  { id: 'paid', label: 'Pagos' },
];

export default function FinanceDashboardScreen() {
  const router = useRouter();
  const [scopeOpen, setScopeOpen] = useState(false);
  const [periodOpen, setPeriodOpen] = useState(false);

  const {
    statusFilter,
    searchQuery,
    periodFilter,
    sortField,
    sortDirection,
    activeDetailsId,
    setStatusFilter,
    setSearchQuery,
    setPeriodFilter,
    setSorting,
    openDetailsModal,
    closeDetailsModal,
    resetFilters,
  } = useFinanceStore();

  const summaryQuery = useFinanceSummary();
  const listQuery = useReceivablesInfinite();

  const items = useMemo(
    () => listQuery.data?.pages.flatMap((p) => p.items) ?? [],
    [listQuery.data]
  );

  const totalCount = listQuery.data?.pages[0]?.totalCount ?? items.length;
  const hasActiveFilters =
    Boolean(searchQuery.trim()) || periodFilter.preset !== 'all';

  const handleRefresh = async () => {
    await Promise.all([summaryQuery.refetch(), listQuery.refetch()]);
  };

  const toggleSortDirection = () => {
    setSorting(sortField, sortDirection === 'asc' ? 'desc' : 'asc');
  };

  return (
    <View className="flex-1 bg-slate-50">
      <PortalHeader title="Financeiro" onOpenScope={() => setScopeOpen(true)} />

      <FlashList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: 24 }}
        refreshControl={
          <RefreshControl
            refreshing={listQuery.isRefetching && !listQuery.isFetchingNextPage}
            onRefresh={handleRefresh}
            tintColor="#2563eb"
          />
        }
        onEndReached={() => {
          if (listQuery.hasNextPage && !listQuery.isFetchingNextPage) {
            listQuery.fetchNextPage();
          }
        }}
        onEndReachedThreshold={0.4}
        ListHeaderComponent={
          <View className="pt-3 pb-2 gap-3">
            <FinanceSummaryRow
              summary={summaryQuery.data}
              isLoading={summaryQuery.isLoading}
              activeStatus={statusFilter}
              onSelectStatus={setStatusFilter}
            />

            <View className="px-4 gap-2.5">
              <View className="flex-row bg-slate-200/70 p-1 rounded-xl gap-1">
                {STATUS_TABS.map((t) => {
                  const active = statusFilter === t.id;
                  return (
                    <Pressable
                      key={t.id}
                      onPress={() => setStatusFilter(t.id)}
                      className={cn(
                        'flex-1 py-2 rounded-lg items-center',
                        active ? 'bg-white shadow-xs' : ''
                      )}
                    >
                      <Text
                        className={cn(
                          'text-xs font-sans-semibold',
                          active ? 'text-brand-700' : 'text-slate-600'
                        )}
                      >
                        {t.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View className="flex-row items-center gap-2">
                <View className="flex-1 h-11 bg-white rounded-xl border border-slate-200 px-3 flex-row items-center gap-2">
                  <Search size={16} color="#64748b" />
                  <TextInput
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholder="Buscar pedido, fatura ou nosso nº..."
                    placeholderTextColor="#94a3b8"
                    className="flex-1 text-xs font-sans text-slate-900 py-0"
                    returnKeyType="search"
                  />
                  {searchQuery ? (
                    <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
                      <X size={15} color="#94a3b8" />
                    </Pressable>
                  ) : null}
                </View>

                <Pressable
                  onPress={() => setPeriodOpen(true)}
                  className={cn(
                    'h-11 px-3 rounded-xl border items-center justify-center flex-row gap-1.5',
                    periodFilter.preset !== 'all'
                      ? 'bg-brand-50 border-brand-300'
                      : 'bg-white border-slate-200'
                  )}
                >
                  <Calendar
                    size={16}
                    color={periodFilter.preset !== 'all' ? '#2563eb' : '#475569'}
                  />
                </Pressable>

                <Pressable
                  onPress={toggleSortDirection}
                  className="h-11 px-3 rounded-xl border bg-white border-slate-200 items-center justify-center flex-row gap-1"
                >
                  <ArrowUpDown size={15} color="#475569" />
                  <Text className="text-[11px] font-sans-semibold text-slate-700">
                    {sortDirection === 'asc' ? '↑' : '↓'}
                  </Text>
                </Pressable>
              </View>

              <View className="flex-row items-center justify-between px-0.5">
                <Text className="text-[11px] font-numeric text-slate-500">
                  {listQuery.isLoading
                    ? 'Carregando títulos...'
                    : `Exibindo ${items.length} de ${totalCount} título(s)`}
                </Text>
                {hasActiveFilters ? (
                  <Pressable onPress={resetFilters} hitSlop={6}>
                    <Text className="text-[11px] font-sans-semibold text-brand-600">
                      Limpar filtros
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          </View>
        }
        ItemSeparatorComponent={() => <View className="h-2.5" />}
        renderItem={({ item }) => (
          <View className="px-4">
            <ReceivableCard
              item={item}
              onOpenDetails={openDetailsModal}
              onOpenBoleto={(r) => router.push(`/documents/boleto/${r.id}`)}
              onOpenReceipt={(r) => router.push(`/documents/receipt/${r.id}`)}
            />
          </View>
        )}
        ListEmptyComponent={
          listQuery.isLoading ? (
            <View className="py-12 items-center gap-2">
              <ActivityIndicator size="large" color="#2563eb" />
              <Text className="text-xs font-sans text-slate-500">
                Consultando títulos...
              </Text>
            </View>
          ) : (
            <View className="px-4 pt-2">
              <EmptyState
                icon={<Wallet size={24} color="#64748b" />}
                title="Nenhum título encontrado"
                description={
                  hasActiveFilters
                    ? 'Tente ajustar a busca ou o filtro de período selecionado.'
                    : 'Não há títulos nesta situação para a conta selecionada.'
                }
                actionLabel={hasActiveFilters ? 'Limpar Filtros' : undefined}
                onAction={hasActiveFilters ? resetFilters : undefined}
              />
            </View>
          )
        }
        ListFooterComponent={
          listQuery.isFetchingNextPage ? (
            <View className="py-4 items-center">
              <ActivityIndicator size="small" color="#2563eb" />
            </View>
          ) : null
        }
      />

      <AccountScopeSheet visible={scopeOpen} onClose={() => setScopeOpen(false)} />
      <PeriodFilterSheet
        visible={periodOpen}
        value={periodFilter}
        onApply={setPeriodFilter}
        onClose={() => setPeriodOpen(false)}
      />
      <ReceivableDetailsSheet
        receivableId={activeDetailsId}
        onClose={closeDetailsModal}
      />
    </View>
  );
}
