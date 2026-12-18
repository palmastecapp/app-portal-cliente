import React, { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bell, Building2, ChevronDown, FlaskConical } from 'lucide-react-native';
import { useAuthStore } from '@/store/useAuthStore';
import { useEnvironmentStore } from '@/store/useEnvironmentStore';
import { useNotifications } from '@/hooks/useNotifications';
import { NotificationsSheet } from './NotificationsSheet';

interface PortalHeaderProps {
  title: string;
  onOpenScope?: () => void;
  showScopeSelector?: boolean;
}

export const PortalHeader: React.FC<PortalHeaderProps> = ({
  title,
  onOpenScope,
  showScopeSelector = true,
}) => {
  const insets = useSafeAreaInsets();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const { user, accounts, selectedAccountId } = useAuthStore();
  const environment = useEnvironmentStore((s) => s.environment);
  const { unreadCount } = useNotifications();

  const isAdmin = user?.activeRole === 'admin' || user?.role === 'admin';
  const selectedIds =
    selectedAccountId && selectedAccountId !== 'all'
      ? selectedAccountId
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
  const selectedAccount =
    selectedIds.length === 1
      ? accounts.find((a) => a.id === selectedIds[0])
      : undefined;

  const scopeLabel =
    selectedIds.length === 0
      ? isAdmin
        ? 'Todos os Cadastros'
        : accounts.length > 1
        ? `Todas (${accounts.length} contas)`
        : accounts[0]?.legalName || user?.name || 'Minha Conta'
      : selectedIds.length > 1
      ? `${selectedIds.length} clientes selecionados`
      : selectedAccount?.legalName || selectedAccount?.tradeName || 'Conta Selecionada';

  const canSwitchScope = isAdmin || accounts.length > 1;

  return (
    <View
      style={{ paddingTop: insets.top + 8 }}
      className="bg-white border-b border-slate-200 px-4 pb-3"
    >
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-row items-center gap-2.5 flex-1">
          <Image
            source={require('@/assets/images/palmastec-logo.png')}
            style={{ width: 28, height: 28 }}
            resizeMode="contain"
          />
          <View className="flex-1">
            <View className="flex-row items-center gap-2">
              <Text className="text-lg font-sans-bold text-slate-900" numberOfLines={1}>
                {title}
              </Text>
              {environment === 'hml' ? (
                <View className="bg-amber-100 border border-amber-300 px-1.5 py-0.5 rounded flex-row items-center gap-1">
                  <FlaskConical size={10} color="#b45309" />
                  <Text className="text-[10px] font-sans-bold text-amber-900">HML</Text>
                </View>
              ) : null}
            </View>

            {showScopeSelector ? (
              <Pressable
                disabled={!canSwitchScope || !onOpenScope}
                onPress={onOpenScope}
                className="flex-row items-center gap-1 mt-0.5 self-start"
                hitSlop={6}
              >
                <Building2 size={12} color="#2563eb" />
                <Text
                  className="text-xs font-sans-medium text-slate-600 max-w-[210px]"
                  numberOfLines={1}
                >
                  {scopeLabel}
                </Text>
                {canSwitchScope && onOpenScope ? (
                  <ChevronDown size={13} color="#64748b" />
                ) : null}
              </Pressable>
            ) : null}
          </View>
        </View>

        <Pressable
          onPress={() => setNotificationsOpen(true)}
          className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 items-center justify-center relative active:bg-slate-100"
          accessibilityLabel="Notificações"
        >
          <Bell size={19} color="#334155" />
          {unreadCount > 0 ? (
            <View className="absolute -top-1 -right-1 min-w-[18px] h-[18px] rounded-full bg-rose-600 items-center justify-center px-1">
              <Text className="text-[10px] font-numeric-bold text-white">
                {unreadCount > 99 ? '99+' : unreadCount}
              </Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      <NotificationsSheet
        visible={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
      />
    </View>
  );
};
