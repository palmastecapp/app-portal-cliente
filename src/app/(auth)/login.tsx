import React, { useEffect, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Lock, User, AlertCircle, ShieldCheck } from 'lucide-react-native';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { EnvironmentBanner } from '@/components/auth/EnvironmentBanner';
import { RoleSelectionModal } from '@/components/auth/RoleSelectionModal';
import { authService } from '@/services/authService';
import { useAuthStore } from '@/store/useAuthStore';
import { PortalRole } from '@/types/auth';
import { toast } from '@/components/ui/ToastHost';

export default function LoginScreen() {
  const router = useRouter();
  const { setSession, pendingRoleSelection, setPendingRoleSelection } = useAuthStore();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [emailRecoveryEnabled, setEmailRecoveryEnabled] = useState(true);

  useEffect(() => {
    authService.getAuthConfig().then((cfg) => {
      setEmailRecoveryEnabled(cfg.emailRecoveryEnabled);
    });
  }, []);

  const handleLogin = async () => {
    const trimmedId = identifier.trim();
    if (!trimmedId || !password) {
      setErrorMsg('Informe seu e-mail, usuário ou CPF/CNPJ e sua senha.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await authService.login(trimmedId, password);
      if ('requiresRoleSelection' in res && res.requiresRoleSelection) {
        setPendingRoleSelection(res);
        return;
      }
      await setSession({ user: res.user, accounts: res.accounts });
      toast.success(`Bem-vindo(a), ${res.user.name.split(' ')[0]}!`);
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Não foi possível entrar. Verifique suas credenciais.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectRole = async (role: PortalRole) => {
    if (!pendingRoleSelection) return;
    try {
      const res = await authService.selectRole(pendingRoleSelection.roleSelectionToken, role);
      await setSession({ user: res.user, accounts: res.accounts });
      toast.success(`Sessão iniciada como ${role === 'admin' ? 'Administrador' : 'Cliente'}.`);
    } catch (err: any) {
      setPendingRoleSelection(null);
      setErrorMsg(
        err?.response?.data?.message || 'Sessão de seleção expirada. Entre novamente.'
      );
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 20 }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="w-full max-w-md self-center">
            <EnvironmentBanner />

            <View className="items-center mb-7">
              <Image
                source={require('@/assets/images/palmastec-logo-full.png')}
                style={{ width: 210, height: 50 }}
                resizeMode="contain"
              />
              <Text className="text-sm font-sans-medium text-slate-500 mt-2">
                Portal Financeiro e de Compras
              </Text>
            </View>

            <View className="bg-white rounded-2xl border border-slate-200 p-5 gap-4 shadow-sm">
              <View>
                <Text className="text-lg font-sans-bold text-slate-900">
                  Acessar minha conta
                </Text>
                <Text className="text-xs font-sans text-slate-500 mt-0.5">
                  Entre com seu CPF/CNPJ, e-mail ou usuário cadastrado.
                </Text>
              </View>

              {errorMsg ? (
                <View className="bg-rose-50 border border-rose-200 rounded-xl p-3 flex-row items-start gap-2.5">
                  <AlertCircle size={16} color="#e11d48" style={{ marginTop: 1 }} />
                  <Text className="text-xs font-sans-medium text-rose-800 flex-1">
                    {errorMsg}
                  </Text>
                </View>
              ) : null}

              <Input
                label="E-mail, Usuário ou CPF/CNPJ"
                placeholder="Digite seu identificador"
                value={identifier}
                onChangeText={setIdentifier}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                returnKeyType="next"
                leftIcon={<User size={18} color="#64748b" />}
              />

              <Input
                label="Senha"
                placeholder="Digite sua senha"
                value={password}
                onChangeText={setPassword}
                isPassword
                returnKeyType="done"
                onSubmitEditing={handleLogin}
                leftIcon={<Lock size={18} color="#64748b" />}
              />

              <View className="flex-row items-center justify-between pt-0.5">
                <Pressable
                  onPress={() => router.push('/(auth)/first-access')}
                  hitSlop={8}
                >
                  <Text className="text-xs font-sans-semibold text-brand-600">
                    Primeiro acesso
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => router.push('/(auth)/forgot-password')}
                  hitSlop={8}
                >
                  <Text className="text-xs font-sans-semibold text-slate-600">
                    Esqueci minha senha
                  </Text>
                </Pressable>
              </View>

              <Button
                variant="primary"
                size="lg"
                isLoading={loading}
                onPress={handleLogin}
                className="mt-1"
              >
                Entrar no Portal
              </Button>
            </View>

            <View className="flex-row items-center justify-center gap-1.5 mt-6">
              <ShieldCheck size={14} color="#64748b" />
              <Text className="text-[11px] font-sans text-slate-500">
                Conexão criptografada com ERP PalmasTec
                {!emailRecoveryEnabled ? ' • Suporte via atendimento' : ''}
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <RoleSelectionModal
        pending={pendingRoleSelection}
        onSelect={handleSelectRole}
        onCancel={() => setPendingRoleSelection(null)}
      />
    </SafeAreaView>
  );
}
