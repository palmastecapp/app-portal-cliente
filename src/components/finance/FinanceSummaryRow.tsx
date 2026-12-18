import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { AlertCircle, Calendar, CreditCard, Layers } from 'lucide-react-native';
import { FinanceSummary } from '@/types/finance';
import { useAuthStore } from '@/store/useAuthStore';
import { useFinanceStore } from '@/store/useFinanceStore';
import { getAllCachedReceivables } from '@/services/erpweb/receivablesCache';
import {
  SummaryMobileCard,
  SummaryMobileTabItem,
} from '@/components/ui/SummaryMobileCard';
import { FEATURES } from '@/constants/features';

type FinanceMobileTab = 'selected' | 'overdue' | 'upcoming' | 'total';

interface FinanceSummaryRowProps {
  summary?: FinanceSummary;
  isLoading?: boolean;
  isError?: boolean;
}

export const FinanceSummaryRow: React.FC<FinanceSummaryRowProps> = ({
  summary,
  isLoading,
  isError,
}) => {
  const selectedAccountId = useAuthStore((s) => s.selectedAccountId);
  const selectedIds = useFinanceStore((s) => s.selectedIds);
  const clearSelection = useFinanceStore((s) => s.clearSelection);

  useEffect(() => {
    clearSelection();
  }, [selectedAccountId, clearSelection]);

  const { selectedCount, selectedTotal } = useMemo(() => {
    if (selectedIds.length === 0) {
      return { selectedCount: 0, selectedTotal: 0 };
    }
    const idSet = new Set(selectedIds);
    const items = getAllCachedReceivables().filter((item) => idSet.has(item.id));
    const total = items.reduce((acc, curr) => acc + curr.totalAmount, 0);
    return { selectedCount: items.length, selectedTotal: total };
  }, [selectedIds]);

  const overdueAmount = summary?.overdueAmount ?? 0;
  const overdueCount = summary?.overdueCount ?? 0;
  const upcomingAmount = summary?.upcomingAmount ?? 0;
  const upcomingCount = summary?.upcomingCount ?? 0;
  const totalDebtAmount = summary?.totalDebtAmount ?? 0;
  const totalDebtCount = summary?.totalDebtCount ?? 0;

  const [activeTab, setActiveTab] = useState<FinanceMobileTab>(
    selectedCount > 0 ? 'selected' : overdueCount > 0 ? 'overdue' : 'upcoming'
  );
  const [prevSelectedCount, setPrevSelectedCount] = useState(selectedCount);

  if (selectedCount !== prevSelectedCount) {
    setPrevSelectedCount(selectedCount);
    if (selectedCount > prevSelectedCount && selectedCount > 0) {
      setActiveTab('selected');
    }
  }

  const tabs: SummaryMobileTabItem<FinanceMobileTab>[] = [
    {
      id: 'selected',
      label: 'Parcelas Selecionadas',
      amount: selectedTotal,
      count: selectedCount,
      icon: (
        <Layers
          size={16}
          color={activeTab === 'selected' ? '#ffffff' : '#64748b'}
        />
      ),
      variant: 'blue-selected',
      showBadge: true,
      countText:
        selectedCount > 0
          ? `${selectedCount} ${selectedCount === 1 ? 'parcela marcada' : 'parcelas marcadas'}`
          : 'Nenhuma parcela marcada',
      canAction: selectedCount > 0,
      actionText: selectedCount > 0 ? 'Pagar selecionados' : null,
      actionDisabled: !FEATURES.PAYMENT_GATEWAY_ENABLED,
    },
    {
      id: 'overdue',
      label: 'Parcelas Vencidas',
      amount: overdueAmount,
      count: overdueCount,
      icon: (
        <AlertCircle
          size={16}
          color={activeTab === 'overdue' ? '#ffffff' : '#64748b'}
        />
      ),
      variant: 'red',
      showBadge: true,
      countText: isError
        ? 'Falha ao sincronizar'
        : isLoading
        ? 'Sincronizando...'
        : `${overdueCount} ${overdueCount === 1 ? 'título vencido' : 'títulos vencidos'}`,
      canAction: overdueCount > 0,
      actionText: overdueCount > 0 ? 'Pagar vencidos' : null,
      actionDisabled: !FEATURES.PAYMENT_GATEWAY_ENABLED,
      isLoading,
    },
    {
      id: 'upcoming',
      label: 'Parcelas A Vencer',
      amount: upcomingAmount,
      count: upcomingCount,
      icon: (
        <Calendar
          size={16}
          color={activeTab === 'upcoming' ? '#ffffff' : '#64748b'}
        />
      ),
      variant: 'blue',
      showBadge: false,
      countText: isError
        ? 'Falha ao sincronizar'
        : isLoading
        ? 'Sincronizando...'
        : `${upcomingCount} ${upcomingCount === 1 ? 'título futuro' : 'títulos futuros'}`,
      canAction: upcomingCount > 0,
      actionText: upcomingCount > 0 ? 'Pagar agora' : null,
      actionDisabled: !FEATURES.PAYMENT_GATEWAY_ENABLED,
      isLoading,
    },
    {
      id: 'total',
      label: 'Dívida Total',
      amount: totalDebtAmount,
      count: totalDebtCount,
      icon: (
        <CreditCard
          size={16}
          color={activeTab === 'total' ? '#ffffff' : '#64748b'}
        />
      ),
      variant: 'slate',
      showBadge: false,
      countText: isError
        ? 'Falha ao sincronizar'
        : isLoading
        ? 'Sincronizando...'
        : `${totalDebtCount} ${totalDebtCount === 1 ? 'título em aberto' : 'títulos em aberto'}`,
      canAction: totalDebtCount > 0,
      actionText: totalDebtCount > 0 ? 'Pagar tudo' : null,
      actionDisabled: !FEATURES.PAYMENT_GATEWAY_ENABLED,
      isLoading,
    },
  ];

  return (
    <View className="px-4">
      <SummaryMobileCard
        tabs={tabs}
        activeTabId={activeTab}
        onTabChange={setActiveTab}
      />
    </View>
  );
};
