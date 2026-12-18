import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { financeService } from '@/services/financeService';
import { useAuthStore } from '@/store/useAuthStore';
import { useEnvironmentStore } from '@/store/useEnvironmentStore';
import { useNotificationStore } from '@/store/useNotificationStore';
import { NotificationItem } from '@/types/notification';
import { formatCurrency, formatDate } from '@/utils/formatters';

export function useNotifications() {
  const { selectedAccountId, accounts, isAuthenticated } = useAuthStore();
  const environment = useEnvironmentStore((s) => s.environment);
  const { readIds, dismissedIds, markAsRead, markAllAsRead, dismiss, clearAll } =
    useNotificationStore();

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['notifications-feed', environment, selectedAccountId],
    queryFn: () =>
      financeService.getReceivables({
        accountId: selectedAccountId,
        accounts,
        status: 'all_open',
        page: 1,
        limit: 50,
      }),
    enabled: isAuthenticated,
    staleTime: 60_000,
  });

  const notifications = useMemo<NotificationItem[]>(() => {
    const items = data?.items || [];
    const list: NotificationItem[] = [];

    for (const item of items) {
      if (item.status === 'paid') continue;
      const docLabel = item.documentType === 'invoice' ? 'Fatura' : 'Pedido';
      const docNum = item.documentNumber || item.orderNumber;

      if (item.status === 'overdue' || item.daysOverdue > 0) {
        const id = `overdue-${item.id}`;
        if (dismissedIds.includes(id)) continue;
        list.push({
          id,
          type: 'overdue',
          title: `Título vencido (${docLabel} ${docNum})`,
          description: `${item.company.name} • Venceu em ${formatDate(item.dueDate)} (${item.daysOverdue}d em atraso)`,
          amount: item.totalAmount,
          timestamp: item.dueDate,
          read: readIds.includes(id),
          orderNumber: item.orderNumber,
          receivableIds: [item.id],
          dueDate: item.dueDate,
        });
      } else if (item.daysOverdue === 0) {
        const id = `today-${item.id}`;
        if (dismissedIds.includes(id)) continue;
        list.push({
          id,
          type: 'due_soon',
          title: `Vence hoje (${docLabel} ${docNum})`,
          description: `${item.company.name} • Valor de ${formatCurrency(item.totalAmount)}`,
          amount: item.totalAmount,
          timestamp: item.dueDate,
          read: readIds.includes(id),
          orderNumber: item.orderNumber,
          receivableIds: [item.id],
          dueDate: item.dueDate,
        });
      } else if (item.daysOverdue >= -7) {
        const id = `soon-${item.id}`;
        if (dismissedIds.includes(id)) continue;
        list.push({
          id,
          type: 'due_soon',
          title: `Vence em ${Math.abs(item.daysOverdue)} dia(s)`,
          description: `${docLabel} ${docNum} • ${item.company.name} (${formatDate(item.dueDate)})`,
          amount: item.totalAmount,
          timestamp: item.dueDate,
          read: readIds.includes(id),
          orderNumber: item.orderNumber,
          receivableIds: [item.id],
          dueDate: item.dueDate,
        });
      }
    }

    return list;
  }, [data?.items, readIds, dismissedIds]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  return {
    notifications,
    unreadCount,
    isLoading,
    refetch,
    markAsRead,
    markAllAsRead: () => markAllAsRead(notifications.map((n) => n.id)),
    dismiss,
    clearAll: () => clearAll(notifications.map((n) => n.id)),
  };
}
