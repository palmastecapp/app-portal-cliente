import React, { useEffect, useState } from 'react';
import { Image, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Fingerprint, LogOut, ShieldCheck } from 'lucide-react-native';
import { Button } from '@/components/ui/Button';
import { useBiometricAuth } from '@/hooks/useBiometricAuth';
import { useAuthStore } from '@/store/useAuthStore';

export const BiometricLockView: React.FC = () => {
  const { user, unlockBiometric, logout } = useAuthStore();
  const { biometryLabel, authenticate } = useBiometricAuth();
  const [checking, setChecking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleUnlock = async () => {
    setChecking(true);
    setErrorMsg(null);
    const ok = await authenticate(`Use ${biometryLabel} para desbloquear`);
    setChecking(false);
    if (ok) {
      unlockBiometric();
    } else {
      setErrorMsg('Não foi possível validar sua biometria. Tente novamente.');
    }
  };

  useEffect(() => {
    let active = true;
    authenticate(`Use ${biometryLabel} para desbloquear`).then((ok) => {
      if (!active) return;
      if (ok) {
        unlockBiometric();
      } else {
        setErrorMsg('Não foi possível validar sua biometria. Tente novamente.');
      }
    });
    return () => {
      active = false;
    };
  }, [authenticate, biometryLabel, unlockBiometric]);

  return (
    <SafeAreaView className="flex-1 bg-slate-50 justify-between px-6 py-8">
      <View className="items-center mt-8">
        <Image
          source={require('@/assets/images/palmastec-logo-full.png')}
          style={{ width: 190, height: 46 }}
          resizeMode="contain"
        />
      </View>

      <View className="bg-white rounded-2xl border border-slate-200 p-6 items-center gap-4">
        <View className="w-16 h-16 rounded-2xl bg-brand-50 items-center justify-center border border-brand-100">
          <ShieldCheck size={32} color="#2563eb" />
        </View>

        <View className="items-center gap-1">
          <Text className="text-lg font-sans-bold text-slate-900">
            Sessão Protegida
          </Text>
          <Text className="text-xs font-sans text-slate-500 text-center">
            Olá, {user?.name || 'Cliente'}. Desbloqueie com {biometryLabel} para continuar.
          </Text>
        </View>

        {errorMsg ? (
          <Text className="text-xs font-sans text-rose-600 text-center">{errorMsg}</Text>
        ) : null}

        <Button
          variant="primary"
          size="lg"
          className="w-full mt-2"
          isLoading={checking}
          onPress={handleUnlock}
          leftIcon={<Fingerprint size={18} color="#ffffff" />}
        >
          Desbloquear com {biometryLabel}
        </Button>
      </View>

      <Button
        variant="ghost"
        size="md"
        onPress={logout}
        leftIcon={<LogOut size={16} color="#64748b" />}
      >
        Sair e entrar com outra conta
      </Button>
    </SafeAreaView>
  );
};
