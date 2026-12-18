import React from 'react';
import { AlertCircle, CheckCircle2, Clock, CreditCard } from 'lucide-react-native';
import { PurchaseStatusFilter, PurchaseSummary } from '@/types/purchases';
import {
  SummaryMobileCard,
  SummaryMobileTabItem,
} from '@/components/ui/SummaryMobileCard';

interface PurchasesSummaryCardProps {
  summary?: PurchaseSummary;
  isLoading?: boolean;
  isError?: boolean;
  activeStatus: PurchaseStatusFilter;
  onSelectStatus: (status: PurchaseStatusFilter) => void;
}

export const PurchasesSummaryCard: React.FC<PurchasesSummaryCardProps> = ({
  summary,
  isLoading,
  isError,
  activeStatus,
  onSelectStatus,
}) => {
  const pedidosAbertos = summary?.pedidosAbertos ?? 0;
  const valorAbertos = summary?.valorAbertos ?? 0;
  const pedidosAPagar = summary?.pedidosAPagar ?? 0;
  const valorAPagar = summary?.valorAPagar ?? 0;
  const pedidosAtrasados = summary?.pedidosAtrasados ?? 0;
  const valorAtrasados = summary?.valorAtrasados ?? 0;
  const pedidosPagos = summary?.pedidosPagos ?? 0;
  const valorPagos = summary?.valorPagos ?? 0;

  const tabs: SummaryMobileTabItem<PurchaseStatusFilter>[] = [
    {
      id: 'abertos',
      label: 'Compras em Aberto',
      amount: valorAbertos,
      count: pedidosAbertos,
      icon: (
        <Clock
          size={16}
          color={activeStatus === 'abertos' ? '#ffffff' : '#64748b'}
        />
      ),
      variant: 'amber',
      showBadge: true,
      countText: isError
        ? 'Falha ao sincronizar'
        : isLoading
        ? 'Sincronizando...'
        : `${pedidosAbertos} ${pedidosAbertos === 1 ? 'pedido não finalizado' : 'pedidos não finalizados'}`,
    },
    {
      id: 'a_pagar',
      label: 'Compras a Pagar',
      amount: valorAPagar,
      count: pedidosAPagar,
      icon: (
        <CreditCard
          size={16}
          color={activeStatus === 'a_pagar' ? '#ffffff' : '#64748b'}
        />
      ),
      variant: 'blue-filter',
      showBadge: true,
      countText: isError
        ? 'Falha ao sincronizar'
        : isLoading
        ? 'Sincronizando...'
        : `${pedidosAPagar} ${pedidosAPagar === 1 ? 'pedido com parcela pendente' : 'pedidos com parcelas pendentes'}`,
    },
    {
      id: 'atrasados',
      label: 'Compras em Atraso',
      amount: valorAtrasados,
      count: pedidosAtrasados,
      icon: (
        <AlertCircle
          size={16}
          color={activeStatus === 'atrasados' ? '#ffffff' : '#64748b'}
        />
      ),
      variant: 'rose',
      showBadge: true,
      countText: isError
        ? 'Falha ao sincronizar'
        : isLoading
        ? 'Sincronizando...'
        : `${pedidosAtrasados} ${pedidosAtrasados === 1 ? 'pedido com parcela vencida' : 'pedidos com parcelas vencidas'}`,
    },
    {
      id: 'pagos',
      label: 'Compras Pagas',
      amount: valorPagos,
      count: pedidosPagos,
      icon: (
        <CheckCircle2
          size={16}
          color={activeStatus === 'pagos' ? '#ffffff' : '#64748b'}
        />
      ),
      variant: 'emerald',
      showBadge: true,
      countText: isError
        ? 'Falha ao sincronizar'
        : isLoading
        ? 'Sincronizando...'
        : `${pedidosPagos} ${pedidosPagos === 1 ? 'pedido 100% quitado' : 'pedidos 100% quitados'}`,
    },
  ];

  return (
    <SummaryMobileCard
      tabs={tabs}
      activeTabId={activeStatus}
      onTabChange={onSelectStatus}
    />
  );
};
