import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  Text,
  View,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { Calendar, ShoppingBag } from 'lucide-react-native';
import { PortalHeader } from '@/components/layout/PortalHeader';
import { AccountScopeSheet } from '@/components/layout/AccountScopeSheet';
import { PeriodFilterSheet } from '@/components/common/PeriodFilterSheet';
import {
  SearchFilterInput,
  SearchFilterOption,
} from '@/components/common/SearchFilterInput';
import { PurchasesSummaryCard } from '@/components/purchases/PurchasesSummaryCard';
import { PurchaseCard } from '@/components/purchases/PurchaseCard';
import { PurchaseDetailsSheet } from '@/components/purchases/PurchaseDetailsSheet';
import { EmptyState } from '@/components/ui/EmptyState';
import { usePurchasesInfinite, usePurchasesSummary } from '@/hooks/usePurchases';
import { usePurchasesStore } from '@/store/usePurchasesStore';
import { PurchaseSearchType, PurchaseStatusFilter } from '@/types/purchases';
import { PeriodFilter } from '@/types/finance';
import { cn } from '@/utils/cn';

const PURCHASE_TABS: { id: PurchaseStatusFilter; label: string }[] = [
  { id: 'abertos', label: 'Abertos' },
  { id: 'a_pagar', label: 'A Pagar' },
  { id: 'atrasados', label: 'Atrasados' },
  { id: 'pagos', label: 'Pagos' },
];

const PURCHASE_SEARCH_OPTIONS: SearchFilterOption<PurchaseSearchType>[] = [
  {
    value: 'all',
    label: 'Todos (Inteligente)',
    placeholder: 'Pesquisa inteligente',
  },
  {
    value: 'order_number',
    label: 'Número do Pedido',
    placeholder: 'Pesquisar por pedido',
  },
  {
    value: 'product',
    label: 'Produto',
    placeholder: 'Pesquisar por produto ou código',
  },
  {
    value: 'seller',
    label: 'Vendedor',
    placeholder: 'Pesquisar por vendedor',
  },
  {
    value: 'client',
    label: 'Cliente',
    placeholder: 'Pesquisar por cliente',
  },
];

export default function PurchasesScreen() {
  const [scopeOpen, setScopeOpen] = useState(false);
  const [periodOpen, setPeriodOpen] = useState(false);

  const {
    statusFilter,
    searchQuery,
    searchType,
    periodFilter,
    activeDetailsOrder,
    setStatusFilter,
    setSearchQuery,
    setSearchType,
    setPeriodFilter,
    openDetailsModal,
    closeDetailsModal,
    resetFilters,
  } = usePurchasesStore();

  const summaryQuery = usePurchasesSummary();
  const listQuery = usePurchasesInfinite();

  const items = useMemo(
    () => listQuery.data?.pages.flatMap((p) => p.items) ?? [],
    [listQuery.data]
  );

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    searchType !== 'all' ||
    Boolean(periodFilter.preset && periodFilter.preset !== 'all');

  const handleRefresh = async () => {
    await Promise.all([summaryQuery.refetch(), listQuery.refetch()]);
  };

  return (
    <View className="flex-1 bg-slate-50">
      <PortalHeader title="Compras" onOpenScope={() => setScopeOpen(true)} />

      <FlashList
        data={items}
        keyExtractor={(item, idx) => String(item.id || `${item.ordem}-${idx}`)}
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
          <View className="px-4 pt-3 pb-2 gap-3">
            <PurchasesSummaryCard
              summary={summaryQuery.data}
              isLoading={summaryQuery.isLoading}
              isError={summaryQuery.isError}
              activeStatus={statusFilter}
              onSelectStatus={setStatusFilter}
            />

            <View className="flex-row bg-slate-200/70 p-1 rounded-xl gap-1">
              {PURCHASE_TABS.map((t) => {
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
              <SearchFilterInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                selectedType={searchType}
                onSelectType={setSearchType}
                options={PURCHASE_SEARCH_OPTIONS}
              />

              <Pressable
                onPress={() => setPeriodOpen(true)}
                className={cn(
                  'h-11 px-3 rounded-xl border items-center justify-center',
                  periodFilter.preset && periodFilter.preset !== 'all'
                    ? 'bg-brand-50 border-brand-300'
                    : 'bg-white border-slate-200'
                )}
              >
                <Calendar
                  size={16}
                  color={
                    periodFilter.preset && periodFilter.preset !== 'all'
                      ? '#2563eb'
                      : '#475569'
                  }
                />
              </Pressable>
            </View>
          </View>
        }
        ItemSeparatorComponent={() => <View className="h-2.5" />}
        renderItem={({ item }) => (
          <View className="px-4">
            <PurchaseCard item={item} onPress={openDetailsModal} />
          </View>
        )}
        ListEmptyComponent={
          listQuery.isLoading ? (
            <View className="py-12 items-center gap-2">
              <ActivityIndicator size="large" color="#2563eb" />
              <Text className="text-xs font-sans text-slate-500">
                Carregando pedidos...
              </Text>
            </View>
          ) : (
            <View className="px-4 pt-2">
              <EmptyState
                icon={<ShoppingBag size={24} color="#64748b" />}
                title="Nenhum pedido encontrado"
                description={
                  hasActiveFilters
                    ? 'Tente limpar ou ajustar os filtros aplicados.'
                    : 'Não há pedidos registrados nesta categoria.'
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
        title="Filtrar por Período"
        value={{
          preset: periodFilter.preset || 'all',
          startDate: periodFilter.startDate || undefined,
          endDate: periodFilter.endDate || undefined,
        }}
        onApply={(p: PeriodFilter) =>
          setPeriodFilter({
            preset: p.preset,
            startDate: p.startDate,
            endDate: p.endDate,
          })
        }
        onClose={() => setPeriodOpen(false)}
      />
      <PurchaseDetailsSheet order={activeDetailsOrder} onClose={closeDetailsModal} />
    </View>
  );
}
