import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { AlertTriangle, Clock, Wallet } from 'lucide-react-native';
import { FinanceSummary, ReceivableStatus } from '@/types/finance';
import { formatCurrency } from '@/utils/formatters';
import { cn } from '@/utils/cn';

interface FinanceSummaryRowProps {
  summary?: FinanceSummary;
  isLoading?: boolean;
  activeStatus: ReceivableStatus;
  onSelectStatus: (status: ReceivableStatus) => void;
}

export const FinanceSummaryRow: React.FC<FinanceSummaryRowProps> = ({
  summary,
  isLoading,
  activeStatus,
  onSelectStatus,
}) => {
  const cards = [
    {
      key: 'total',
      title: 'Total em Aberto',
      amount: summary?.totalDebtAmount ?? 0,
      count: summary?.totalDebtCount ?? 0,
      icon: Wallet,
      iconColor: '#2563eb',
      iconBg: 'bg-brand-50',
      accent: activeStatus === 'all_open' ? 'border-brand-400 bg-brand-50/40' : 'border-slate-200 bg-white',
      onPress: () => onSelectStatus('all_open'),
    },
    {
      key: 'overdue',
      title: 'Vencidos',
      amount: summary?.overdueAmount ?? 0,
      count: summary?.overdueCount ?? 0,
      icon: AlertTriangle,
      iconColor: '#e11d48',
      iconBg: 'bg-rose-50',
      accent: activeStatus === 'overdue' ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 bg-white',
      onPress: () => onSelectStatus('overdue'),
    },
    {
      key: 'upcoming',
      title: 'A Vencer',
      amount: summary?.upcomingAmount ?? 0,
      count: summary?.upcomingCount ?? 0,
      icon: Clock,
      iconColor: '#d97706',
      iconBg: 'bg-amber-50',
      accent: 'border-slate-200 bg-white',
      onPress: () => onSelectStatus('all_open'),
    },
  ];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}
      className="grow-0"
    >
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <Pressable
            key={c.key}
            onPress={c.onPress}
            className={cn(
              'w-[162px] rounded-2xl border p-3.5 gap-2 shadow-xs',
              c.accent
            )}
          >
            <View className="flex-row items-center justify-between">
              <View className={cn('w-7 h-7 rounded-lg items-center justify-center', c.iconBg)}>
                <Icon size={15} color={c.iconColor} />
              </View>
              <Text className="text-[11px] font-numeric text-slate-500">
                {isLoading ? '...' : `${c.count} título(s)`}
              </Text>
            </View>
            <View>
              <Text className="text-[11px] font-sans-medium text-slate-500">
                {c.title}
              </Text>
              <Text
                className="text-base font-numeric-bold text-slate-900 mt-0.5"
                numberOfLines={1}
              >
                {isLoading ? 'R$ --' : formatCurrency(c.amount)}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
};
