import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { formatCurrency } from '@/utils/formatters';
import { cn } from '@/utils/cn';

export type KpiCardVariant =
  | 'blue-selected'
  | 'blue'
  | 'red'
  | 'amber'
  | 'blue-filter'
  | 'rose'
  | 'emerald'
  | 'slate';

export interface SummaryMobileTabItem<T extends string = string> {
  id: T;
  label: string;
  amount?: number;
  displayValue?: string | number;
  count: number;
  icon: React.ReactNode;
  variant: KpiCardVariant;
  showBadge?: boolean;
  countText?: string;
  actionText?: string | null;
  canAction?: boolean;
  actionDisabled?: boolean;
  onAction?: () => void;
  isLoading?: boolean;
  emptyStateBadge?: string;
}

export interface SummaryMobileCardProps<T extends string = string> {
  tabs: SummaryMobileTabItem<T>[];
  activeTabId: T;
  onTabChange: (tabId: T) => void;
  onCardPress?: () => void;
}

const VARIANT_STYLES: Record<
  KpiCardVariant,
  {
    borderActive: string;
    highlightBar: string;
    tabActiveBg: string;
    tabBadgeActiveBg: string;
    tabBadgeActiveText: string;
    tabBadgeDefaultBg: string;
    amountColor: string;
    actionBorder: string;
    actionText: string;
  }
> = {
  'blue-selected': {
    borderActive: 'border-brand-500',
    highlightBar: 'bg-brand-500/70',
    tabActiveBg: 'bg-brand-600',
    tabBadgeActiveBg: 'bg-white',
    tabBadgeActiveText: 'text-brand-700',
    tabBadgeDefaultBg: 'bg-brand-600',
    amountColor: 'text-brand-700',
    actionBorder: 'border-brand-600',
    actionText: 'text-brand-600',
  },
  blue: {
    borderActive: 'border-slate-300',
    highlightBar: 'bg-brand-500/35',
    tabActiveBg: 'bg-brand-600',
    tabBadgeActiveBg: 'bg-white',
    tabBadgeActiveText: 'text-brand-700',
    tabBadgeDefaultBg: 'bg-brand-600',
    amountColor: 'text-slate-900',
    actionBorder: 'border-brand-600',
    actionText: 'text-brand-600',
  },
  red: {
    borderActive: 'border-red-300',
    highlightBar: 'bg-red-500/70',
    tabActiveBg: 'bg-red-600',
    tabBadgeActiveBg: 'bg-white',
    tabBadgeActiveText: 'text-red-700',
    tabBadgeDefaultBg: 'bg-red-600',
    amountColor: 'text-red-600',
    actionBorder: 'border-red-600',
    actionText: 'text-red-600',
  },
  amber: {
    borderActive: 'border-amber-400',
    highlightBar: 'bg-amber-500/80',
    tabActiveBg: 'bg-amber-600',
    tabBadgeActiveBg: 'bg-white',
    tabBadgeActiveText: 'text-amber-700',
    tabBadgeDefaultBg: 'bg-amber-600',
    amountColor: 'text-amber-700',
    actionBorder: 'border-amber-600',
    actionText: 'text-amber-700',
  },
  'blue-filter': {
    borderActive: 'border-blue-400',
    highlightBar: 'bg-blue-500/80',
    tabActiveBg: 'bg-blue-600',
    tabBadgeActiveBg: 'bg-white',
    tabBadgeActiveText: 'text-blue-700',
    tabBadgeDefaultBg: 'bg-blue-600',
    amountColor: 'text-blue-700',
    actionBorder: 'border-blue-600',
    actionText: 'text-blue-700',
  },
  rose: {
    borderActive: 'border-rose-400',
    highlightBar: 'bg-rose-500/80',
    tabActiveBg: 'bg-rose-600',
    tabBadgeActiveBg: 'bg-white',
    tabBadgeActiveText: 'text-rose-700',
    tabBadgeDefaultBg: 'bg-rose-600',
    amountColor: 'text-rose-700',
    actionBorder: 'border-rose-600',
    actionText: 'text-rose-700',
  },
  emerald: {
    borderActive: 'border-emerald-400',
    highlightBar: 'bg-emerald-500/80',
    tabActiveBg: 'bg-emerald-600',
    tabBadgeActiveBg: 'bg-white',
    tabBadgeActiveText: 'text-emerald-700',
    tabBadgeDefaultBg: 'bg-emerald-600',
    amountColor: 'text-emerald-700',
    actionBorder: 'border-emerald-600',
    actionText: 'text-emerald-700',
  },
  slate: {
    borderActive: 'border-slate-300',
    highlightBar: 'bg-slate-400/50',
    tabActiveBg: 'bg-slate-900',
    tabBadgeActiveBg: 'bg-white',
    tabBadgeActiveText: 'text-slate-800',
    tabBadgeDefaultBg: 'bg-slate-800',
    amountColor: 'text-slate-900',
    actionBorder: 'border-slate-700',
    actionText: 'text-slate-800',
  },
};

export function SummaryMobileCard<T extends string = string>({
  tabs,
  activeTabId,
  onTabChange,
  onCardPress,
}: SummaryMobileCardProps<T>) {
  const currentTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];
  if (!currentTab) return null;

  const variantStyle = VARIANT_STYLES[currentTab.variant];
  const hasCount = currentTab.count > 0;

  return (
    <Pressable
      onPress={onCardPress}
      disabled={!onCardPress}
      className={cn(
        'bg-white rounded-xl p-4 border shadow-xs relative overflow-hidden',
        hasCount ? variantStyle.borderActive : 'border-slate-300'
      )}
    >
      <View
        className={cn(
          'absolute top-0 left-0 right-0 h-[2px]',
          variantStyle.highlightBar
        )}
      />

      <View className="flex-row items-center justify-between gap-2">
        <Text
          className="text-[11px] font-sans-bold text-slate-500 uppercase tracking-wider flex-1"
          numberOfLines={1}
        >
          {currentTab.label}
        </Text>

        <View className="flex-row items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200/80">
          {tabs.map((tab) => {
            const isActive = tab.id === activeTabId;
            const tabStyle = VARIANT_STYLES[tab.variant];
            const shouldShowBadge =
              tab.showBadge !== undefined ? tab.showBadge : tab.count > 0;

            return (
              <Pressable
                key={tab.id}
                onPress={(e) => {
                  e.stopPropagation();
                  onTabChange(tab.id);
                }}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={tab.label}
                className={cn(
                  'relative w-8 h-8 rounded-md items-center justify-center',
                  isActive ? tabStyle.tabActiveBg : 'bg-transparent'
                )}
              >
                {tab.icon}
                {shouldShowBadge && tab.count > 0 ? (
                  <View
                    className={cn(
                      'absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full items-center justify-center border border-white',
                      isActive
                        ? tabStyle.tabBadgeActiveBg
                        : tabStyle.tabBadgeDefaultBg
                    )}
                  >
                    <Text
                      className={cn(
                        'text-[9px] font-numeric-bold leading-none',
                        isActive ? tabStyle.tabBadgeActiveText : 'text-white'
                      )}
                    >
                      {tab.count > 99 ? '99+' : tab.count}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </View>

      <View className="mt-3">
        <Text
          className={cn(
            'text-2xl font-numeric-bold tracking-tight',
            hasCount ? variantStyle.amountColor : 'text-slate-900'
          )}
          numberOfLines={1}
        >
          {currentTab.displayValue !== undefined
            ? String(currentTab.displayValue)
            : formatCurrency(currentTab.amount ?? 0)}
        </Text>
      </View>

      <View className="mt-2.5 pt-2 border-t border-slate-100 flex-row items-center justify-between gap-2">
        <Text
          className="text-xs font-sans-medium text-slate-600 flex-1"
          numberOfLines={1}
        >
          {currentTab.countText ?? ''}
        </Text>

        {currentTab.canAction && currentTab.actionText ? (
          <Pressable
            disabled={currentTab.isLoading || currentTab.actionDisabled}
            onPress={(e) => {
              e.stopPropagation();
              if (!currentTab.actionDisabled && currentTab.onAction) {
                currentTab.onAction();
              }
            }}
            className={cn(
              'h-7 px-3 rounded-md border flex-row items-center justify-center gap-1',
              currentTab.actionDisabled
                ? 'bg-slate-100 border-slate-200 opacity-60'
                : cn('bg-transparent', variantStyle.actionBorder)
            )}
          >
            {currentTab.isLoading ? (
              <ActivityIndicator size="small" color="#64748b" />
            ) : (
              <Text
                className={cn(
                  'text-xs font-sans-semibold',
                  currentTab.actionDisabled
                    ? 'text-slate-400'
                    : variantStyle.actionText
                )}
              >
                {currentTab.actionText} →
              </Text>
            )}
          </Pressable>
        ) : currentTab.emptyStateBadge ? (
          <View className="h-7 px-2.5 rounded-md border border-slate-200 bg-slate-50 items-center justify-center">
            <Text className="text-[11px] font-sans-semibold text-slate-700">
              {currentTab.emptyStateBadge}
            </Text>
          </View>
        ) : activeTabId === 'selected' ? (
          <View className="h-7 px-2.5 rounded-md border border-slate-200 bg-slate-50 items-center justify-center">
            <Text className="text-[11px] font-sans-medium text-slate-400">
              Marque na lista
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}
