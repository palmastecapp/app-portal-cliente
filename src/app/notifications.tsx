import React from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { AlertTriangle, Bell, CheckCheck, Clock, Trash2, X } from 'lucide-react-native';
import { useNotifications } from '@/hooks/useNotifications';
import { useFinanceStore } from '@/store/useFinanceStore';
import { EmptyState } from '@/components/ui/EmptyState';
import { cn } from '@/utils/cn';

export default function NotificationsScreen() {
  const router = useRouter();
  const { notifications, isLoading, markAsRead, markAllAsRead, dismiss, clearAll } =
    useNotifications();
  const openDetailsModal = useFinanceStore((s) => s.openDetailsModal);

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <View className="bg-white border-b border-slate-200 px-4 py-3.5 flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <Bell size={18} color="#2563eb" />
          <Text className="text-base font-sans-bold text-slate-900">Notificações</Text>
        </View>
        <View className="flex-row items-center gap-2">
          {notifications.length > 0 ? (
            <>
              <Pressable
                onPress={markAllAsRead}
                className="p-2 rounded-lg bg-slate-100 active:bg-slate-200"
                accessibilityLabel="Marcar todas como lidas"
              >
                <CheckCheck size={16} color="#2563eb" />
              </Pressable>
              <Pressable
                onPress={clearAll}
                className="p-2 rounded-lg bg-slate-100 active:bg-slate-200"
                accessibilityLabel="Limpar notificações"
              >
                <Trash2 size={16} color="#64748b" />
              </Pressable>
            </>
          ) : null}
          <Pressable
            onPress={() => router.back()}
            className="p-2 rounded-lg bg-slate-100 active:bg-slate-200"
            accessibilityLabel="Fechar"
          >
            <X size={18} color="#334155" />
          </Pressable>
        </View>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#2563eb" />
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 16, gap: 10 }}
          renderItem={({ item }) => {
            const isOverdue = item.type === 'overdue';
            return (
              <Pressable
                onPress={() => {
                  markAsRead(item.id);
                  const targetId = item.receivableIds?.[0];
                  if (targetId) {
                    router.back();
                    openDetailsModal(targetId);
                  }
                }}
                className={cn(
                  'bg-white rounded-2xl border p-3.5 flex-row items-start gap-3',
                  item.read ? 'border-slate-200 opacity-80' : 'border-brand-200 bg-brand-50/20'
                )}
              >
                <View
                  className={cn(
                    'w-9 h-9 rounded-xl items-center justify-center mt-0.5',
                    isOverdue ? 'bg-rose-50' : 'bg-amber-50'
                  )}
                >
                  {isOverdue ? (
                    <AlertTriangle size={18} color="#e11d48" />
                  ) : (
                    <Clock size={18} color="#d97706" />
                  )}
                </View>

                <View className="flex-1">
                  <View className="flex-row items-center gap-2">
                    <Text className="text-xs font-sans-bold text-slate-900 flex-1">
                      {item.title}
                    </Text>
                    {!item.read ? <View className="w-2 h-2 rounded-full bg-brand-600" /> : null}
                  </View>
                  <Text className="text-xs font-sans text-slate-600 mt-1 leading-4">
                    {item.description}
                  </Text>
                </View>

                <Pressable
                  onPress={() => dismiss(item.id)}
                  hitSlop={10}
                  className="p-1"
                  accessibilityLabel="Dispensar"
                >
                  <X size={14} color="#94a3b8" />
                </Pressable>
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon={<Bell size={24} color="#64748b" />}
              title="Tudo em dia"
              description="Não há alertas de vencimento ou atraso no momento."
            />
          }
        />
      )}
    </SafeAreaView>
  );
}
