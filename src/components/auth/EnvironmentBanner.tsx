import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { FlaskConical, ArrowLeftRight } from 'lucide-react-native';
import { useEnvironmentStore } from '@/store/useEnvironmentStore';
import { toast } from '@/components/ui/ToastHost';

export const EnvironmentBanner: React.FC = () => {
  const { environment, switchEnvironment } = useEnvironmentStore();
  const isDev = typeof __DEV__ !== 'undefined' && __DEV__;

  if (environment !== 'hml' && !isDev) {
    return null;
  }

  const handleToggle = async (target: 'production' | 'hml') => {
    await switchEnvironment(target);
    toast.info(
      target === 'hml'
        ? 'API alterada para Homologação (HML).'
        : 'API restaurada para Produção.'
    );
  };

  if (environment === 'hml') {
    return (
      <View className="bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5 flex-row items-center justify-between gap-2 mb-4">
        <View className="flex-row items-center gap-2 flex-1">
          <FlaskConical size={16} color="#b45309" />
          <View className="flex-1">
            <Text className="text-xs font-sans-bold text-amber-900">
              Homologação (HML)
            </Text>
            <Text className="text-[11px] font-sans text-amber-700">
              Conectado ao servidor de testes
            </Text>
          </View>
        </View>
        <Pressable
          onPress={() => handleToggle('production')}
          className="bg-amber-900/10 active:bg-amber-900/20 px-2.5 py-1.5 rounded-lg flex-row items-center gap-1"
        >
          <ArrowLeftRight size={12} color="#78350f" />
          <Text className="text-[11px] font-sans-semibold text-amber-950">
            Voltar p/ Prod
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View className="bg-slate-100 border border-slate-200 rounded-xl px-3 py-2 flex-row items-center justify-between mb-4">
      <Text className="text-[11px] font-sans-medium text-slate-600">
        Modo Dev • API Produção
      </Text>
      <Pressable
        onPress={() => handleToggle('hml')}
        className="bg-white border border-slate-300 px-2.5 py-1 rounded-lg"
      >
        <Text className="text-[11px] font-sans-semibold text-slate-700">
          Usar HML
        </Text>
      </Pressable>
    </View>
  );
};
