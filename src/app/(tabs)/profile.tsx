import React, { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import {
  ArrowLeftRight,
  Building2,
  Fingerprint,
  FlaskConical,
  KeyRound,
  LogOut,
  ShieldCheck,
  User,
  X,
} from 'lucide-react-native';
import { PortalHeader } from '@/components/layout/PortalHeader';
import { AccountScopeSheet } from '@/components/layout/AccountScopeSheet';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { useAuthStore } from '@/store/useAuthStore';
import { useEnvironmentStore } from '@/store/useEnvironmentStore';
import { useBiometricAuth } from '@/hooks/useBiometricAuth';
import { authService } from '@/services/authService';
import { API_ENVIRONMENTS } from '@/config/environments';
import { formatCpfCnpj } from '@/utils/masks';
import { toast } from '@/components/ui/ToastHost';

export default function ProfileScreen() {
  const {
    user,
    accounts,
    biometricEnabled,
    setBiometricEnabled,
    setSession,
    logout,
  } = useAuthStore();
  const { environment, isSwitcherUnlocked, switchEnvironment } = useEnvironmentStore();
  const { isSupported, biometryLabel, isExpoGo, authenticate } = useBiometricAuth();

  const [scopeOpen, setScopeOpen] = useState(false);
  const [passModalOpen, setPassModalOpen] = useState(false);
  const [switchingRole, setSwitchingRole] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPass, setSavingPass] = useState(false);

  const isAdminUser =
    user?.activeRole === 'admin' ||
    user?.role === 'admin' ||
    Boolean(user?.availableRoles?.includes('admin'));
  const showEnvSwitcher =
    isAdminUser ||
    isSwitcherUnlocked ||
    (typeof __DEV__ !== 'undefined' && __DEV__);

  const hasMultipleRoles = (user?.availableRoles?.length ?? 0) > 1;
  const currentRole = user?.activeRole || user?.role || 'client';
  const nextRole = currentRole === 'admin' ? 'client' : 'admin';

  const handleToggleBiometric = async (nextValue: boolean) => {
    if (nextValue) {
      const ok = await authenticate(`Ativar desbloqueio via ${biometryLabel}`);
      if (!ok) {
        toast.error('Autenticação biométrica não confirmada.');
        return;
      }
    }
    await setBiometricEnabled(nextValue);
    toast.success(
      nextValue
        ? `${biometryLabel} ativado para desbloqueio.`
        : `${biometryLabel} desativado.`
    );
  };

  const handleSwitchRole = async () => {
    setSwitchingRole(true);
    try {
      const res = await authService.switchRole(nextRole);
      await setSession({ user: res.user, accounts: res.accounts });
      toast.success(
        `Perfil alterado para ${nextRole === 'admin' ? 'Administrador' : 'Cliente'}.`
      );
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Não foi possível alternar o perfil.');
    } finally {
      setSwitchingRole(false);
    }
  };

  const handleSwitchEnvironment = () => {
    const target = environment === 'production' ? 'hml' : 'production';
    const targetMeta = API_ENVIRONMENTS[target];
    Alert.alert(
      `Alternar para ${targetMeta.label}?`,
      'Sua sessão atual será encerrada para você autenticar no ambiente escolhido.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: `Ir para ${targetMeta.shortLabel}`,
          onPress: async () => {
            await switchEnvironment(target);
            toast.info(`API alterada para ${targetMeta.label}.`);
          },
        },
      ]
    );
  };

  const handleChangePassword = async () => {
    if (!currentPassword || newPassword.length < 8) {
      toast.error('Informe a senha atual e uma nova senha de pelo menos 8 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('A confirmação de senha não confere.');
      return;
    }

    setSavingPass(true);
    try {
      await authService.changePassword({ currentPassword, newPassword });
      setPassModalOpen(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Senha alterada com sucesso!');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Não foi possível alterar a senha.');
    } finally {
      setSavingPass(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Sair da conta', 'Deseja realmente encerrar sua sessão?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: logout },
    ]);
  };

  return (
    <View className="flex-1 bg-slate-50">
      <PortalHeader title="Perfil" onOpenScope={() => setScopeOpen(true)} />

      <ScrollView className="flex-1 p-4" contentContainerStyle={{ gap: 14, paddingBottom: 32 }}>
        <View className="bg-white rounded-2xl border border-slate-200 p-4 gap-3">
          <View className="flex-row items-center gap-3">
            <View className="w-12 h-12 rounded-2xl bg-brand-50 border border-brand-100 items-center justify-center">
              <User size={24} color="#2563eb" />
            </View>
            <View className="flex-1">
              <Text className="text-base font-sans-bold text-slate-900" numberOfLines={1}>
                {user?.name || 'Usuário'}
              </Text>
              <Text className="text-xs font-sans text-slate-500" numberOfLines={1}>
                {user?.email || user?.login || '—'}
              </Text>
            </View>
            <Badge variant={currentRole === 'admin' ? 'brand' : 'neutral'}>
              {currentRole === 'admin' ? 'Admin' : 'Cliente'}
            </Badge>
          </View>

          {user?.document ? (
            <View className="border-t border-slate-100 pt-2.5 flex-row justify-between">
              <Text className="text-xs font-sans text-slate-500">Documento</Text>
              <Text className="text-xs font-mono text-slate-800">
                {formatCpfCnpj(user.document)}
              </Text>
            </View>
          ) : null}

          {hasMultipleRoles ? (
            <Button
              variant="outline"
              size="md"
              isLoading={switchingRole}
              leftIcon={<ArrowLeftRight size={16} color="#2563eb" />}
              onPress={handleSwitchRole}
            >
              Alternar para perfil {nextRole === 'admin' ? 'Administrador' : 'Cliente'}
            </Button>
          ) : null}
        </View>

        <View className="bg-white rounded-2xl border border-slate-200 p-4 gap-3">
          <Text className="text-xs font-sans-bold text-slate-500 uppercase tracking-wider">
            Conta & Visualização
          </Text>
          <Pressable
            onPress={() => setScopeOpen(true)}
            className="flex-row items-center justify-between py-1"
          >
            <View className="flex-row items-center gap-2.5 flex-1">
              <Building2 size={18} color="#2563eb" />
              <View className="flex-1">
                <Text className="text-sm font-sans-semibold text-slate-900">
                  {currentRole === 'admin' ? 'Escopo de Clientes' : 'Empresas Vinculadas'}
                </Text>
                <Text className="text-xs font-sans text-slate-500">
                  {currentRole === 'admin'
                    ? 'Filtrar por cliente ou grupo econômico'
                    : `${accounts.length} conta(s) vinculada(s)`}
                </Text>
              </View>
            </View>
            <Text className="text-xs font-sans-semibold text-brand-600">Alterar</Text>
          </Pressable>
        </View>

        <View className="bg-white rounded-2xl border border-slate-200 p-4 gap-3.5">
          <Text className="text-xs font-sans-bold text-slate-500 uppercase tracking-wider">
            Segurança
          </Text>

          {isSupported ? (
            <View className="gap-1.5">
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-2.5 flex-1 pr-3">
                  <Fingerprint size={18} color="#2563eb" />
                  <View className="flex-1">
                    <Text className="text-sm font-sans-semibold text-slate-900">
                      Desbloqueio com {biometryLabel}
                    </Text>
                    <Text className="text-xs font-sans text-slate-500">
                      Solicitar biometria ao abrir o aplicativo
                    </Text>
                  </View>
                </View>
                <Switch
                  value={biometricEnabled}
                  onValueChange={handleToggleBiometric}
                  trackColor={{ false: '#cbd5e1', true: '#93c5fd' }}
                  thumbColor={biometricEnabled ? '#2563eb' : '#f8fafc'}
                />
              </View>
              {isExpoGo ? (
                <Text className="text-[11px] font-sans text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                  No Expo Go a biometria nativa pode não funcionar (use o APK ou Dev Build para validar Face ID / Digital).
                </Text>
              ) : null}
            </View>
          ) : null}

          <Pressable
            onPress={() => setPassModalOpen(true)}
            className="flex-row items-center justify-between py-1"
          >
            <View className="flex-row items-center gap-2.5">
              <KeyRound size={18} color="#475569" />
              <Text className="text-sm font-sans-semibold text-slate-900">
                Alterar minha senha
              </Text>
            </View>
            <Text className="text-xs font-sans-semibold text-brand-600">Editar</Text>
          </Pressable>
        </View>

        {showEnvSwitcher ? (
          <View className="bg-white rounded-2xl border border-amber-200 p-4 gap-3">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <FlaskConical size={16} color="#b45309" />
                <Text className="text-xs font-sans-bold text-amber-900 uppercase tracking-wider">
                  Ambiente da API (Admin)
                </Text>
              </View>
              <Badge variant={environment === 'hml' ? 'warning' : 'brand'}>
                {API_ENVIRONMENTS[environment].shortLabel}
              </Badge>
            </View>

            <Text className="text-xs font-sans text-slate-600">
              Atual: {API_ENVIRONMENTS[environment].description}
            </Text>

            <Button
              variant="outline"
              size="md"
              leftIcon={<ArrowLeftRight size={16} color="#b45309" />}
              onPress={handleSwitchEnvironment}
            >
              Alternar para {environment === 'production' ? 'Homologação (HML)' : 'Produção'}
            </Button>
          </View>
        ) : null}

        <Button
          variant="danger"
          size="lg"
          leftIcon={<LogOut size={18} color="#ffffff" />}
          onPress={handleLogout}
        >
          Sair da Conta
        </Button>

        <View className="flex-row items-center justify-center gap-1.5 pt-2">
          <ShieldCheck size={13} color="#94a3b8" />
          <Text className="text-[11px] font-sans text-slate-400">
            Portal do Cliente v{Constants.expoConfig?.version || '0.1.0'}
          </Text>
        </View>
      </ScrollView>

      <AccountScopeSheet visible={scopeOpen} onClose={() => setScopeOpen(false)} />

      <Modal
        visible={passModalOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setPassModalOpen(false)}
      >
        <SafeAreaView className="flex-1 bg-slate-50">
          <View className="bg-white border-b border-slate-200 px-4 py-3.5 flex-row items-center justify-between">
            <Text className="text-base font-sans-bold text-slate-900">Alterar Senha</Text>
            <Pressable
              onPress={() => setPassModalOpen(false)}
              className="p-1.5 rounded-lg bg-slate-100"
            >
              <X size={18} color="#475569" />
            </Pressable>
          </View>

          <View className="p-4 gap-3.5">
            <Input
              label="Senha Atual"
              placeholder="Digite sua senha atual"
              value={currentPassword}
              onChangeText={setCurrentPassword}
              isPassword
            />
            <Input
              label="Nova Senha"
              placeholder="Mínimo 8 caracteres"
              value={newPassword}
              onChangeText={setNewPassword}
              isPassword
            />
            <Input
              label="Confirmar Nova Senha"
              placeholder="Repita a nova senha"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              isPassword
            />
            <Button
              variant="primary"
              size="lg"
              isLoading={savingPass}
              onPress={handleChangePassword}
              className="mt-2"
            >
              Salvar Nova Senha
            </Button>
          </View>
        </SafeAreaView>
      </Modal>
    </View>
  );
}
