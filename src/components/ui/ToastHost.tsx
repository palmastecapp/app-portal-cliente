import React, { useEffect } from 'react';
import { Text, View } from 'react-native';
import { create } from 'zustand';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cn } from '@/utils/cn';

type ToastType = 'success' | 'error' | 'info';

interface ToastState {
  message: string | null;
  type: ToastType;
  show: (message: string, type?: ToastType) => void;
  hide: () => void;
}

export const useToastStore = create<ToastState>((set) => ({
  message: null,
  type: 'info',
  show: (message, type = 'info') => set({ message, type }),
  hide: () => set({ message: null }),
}));

export const toast = {
  success: (msg: string) => useToastStore.getState().show(msg, 'success'),
  error: (msg: string) => useToastStore.getState().show(msg, 'error'),
  info: (msg: string) => useToastStore.getState().show(msg, 'info'),
};

export const ToastHost: React.FC = () => {
  const { message, type, hide } = useToastStore();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(hide, 3200);
    return () => clearTimeout(timer);
  }, [message, hide]);

  if (!message) return null;

  const Icon =
    type === 'success' ? CheckCircle2 : type === 'error' ? AlertCircle : Info;
  const iconColor =
    type === 'success' ? '#10b981' : type === 'error' ? '#f43f5e' : '#3b82f6';

  return (
    <View
      pointerEvents="none"
      style={{ top: insets.top + 8 }}
      className="absolute left-4 right-4 z-50 items-center"
    >
      <View
        className={cn(
          'flex-row items-center gap-2.5 px-4 py-3 rounded-xl border shadow-sm max-w-md w-full bg-slate-900 border-slate-800'
        )}
      >
        <Icon size={18} color={iconColor} />
        <Text className="text-xs font-sans-medium text-white flex-1">{message}</Text>
      </View>
    </View>
  );
};
