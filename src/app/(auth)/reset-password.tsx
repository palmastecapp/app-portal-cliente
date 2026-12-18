import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, AlertCircle, KeyRound, Lock } from 'lucide-react-native';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { authService } from '@/services/authService';
import { useAuthStore } from '@/store/useAuthStore';
import { toast } from '@/components/ui/ToastHost';

export default function ResetPasswordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ token?: string; mode?: string }>();
  const isMandatory = params.mode === 'mandatory';
  const { setSession, setPendingRoleSelection, logout } = useAuthStore();

  const [token, setToken] = useState(params.token || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (newPassword.length < 8) {
      setErrorMsg('A nova senha deve possuir pelo menos 8 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('A confirmação de senha não confere.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      if (isMandatory) {
        if (!currentPassword) {
          setErrorMsg('Informe a senha atual/provisória.');
          setLoading(false);
          return;
        }
        const res = await authService.changePassword({ currentPassword, newPassword });
        if (res.requiresRoleSelection && res.roleSelectionToken && res.availableRoles && res.userPreview) {
          setPendingRoleSelection({
            requiresRoleSelection: true,
            roleSelectionToken: res.roleSelectionToken,
            availableRoles: res.availableRoles,
            userPreview: res.userPreview,
          });
          toast.success('Senha atualizada! Escolha o perfil para continuar.');
          router.replace('/(auth)/login');
          return;
        }
        const session = await authService.getCurrentSession();
        await setSession(session);
        toast.success('Senha definida com sucesso!');
        router.replace('/(tabs)');
      } else {
        if (!token.trim()) {
          setErrorMsg('Informe o token recebido por e-mail.');
          setLoading(false);
          return;
        }
        await authService.resetPassword(token.trim(), newPassword);
        toast.success('Senha redefinida! Entre com sua nova senha.');
        router.replace('/(auth)/login');
      }
    } catch (err: any) {
      setErrorMsg(
        err?.response?.data?.message || err?.message || 'Não foi possível redefinir a senha.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, padding: 20 }}
          keyboardShouldPersistTaps="handled"
        >
          {!isMandatory ? (
            <Pressable
              onPress={() => router.back()}
              className="flex-row items-center gap-1.5 self-start py-2 px-1 mb-4"
            >
              <ArrowLeft size={18} color="#334155" />
              <Text className="text-sm font-sans-semibold text-slate-700">Voltar</Text>
            </Pressable>
          ) : null}

          <View className="bg-white rounded-2xl border border-slate-200 p-5 gap-4">
            <View>
              <Text className="text-lg font-sans-bold text-slate-900">
                {isMandatory ? 'Definir Nova Senha' : 'Redefinir Senha'}
              </Text>
              <Text className="text-xs font-sans text-slate-500 mt-1 leading-5">
                {isMandatory
                  ? 'Por segurança, substitua sua senha provisória por uma senha pessoal forte.'
                  : 'Cole o token de recuperação e informe sua nova senha.'}
              </Text>
            </View>

            {errorMsg ? (
              <View className="bg-rose-50 border border-rose-200 rounded-xl p-3 flex-row items-start gap-2">
                <AlertCircle size={16} color="#e11d48" />
                <Text className="text-xs font-sans-medium text-rose-800 flex-1">
                  {errorMsg}
                </Text>
              </View>
            ) : null}

            {isMandatory ? (
              <Input
                label="Senha Atual / Provisória"
                placeholder="Digite a senha provisória"
                value={currentPassword}
                onChangeText={setCurrentPassword}
                isPassword
                leftIcon={<Lock size={18} color="#64748b" />}
              />
            ) : (
              <Input
                label="Token de Recuperação"
                placeholder="Cole o código recebido no e-mail"
                value={token}
                onChangeText={setToken}
                autoCapitalize="none"
                leftIcon={<KeyRound size={18} color="#64748b" />}
              />
            )}

            <Input
              label="Nova Senha"
              placeholder="Mínimo 8 caracteres (letras e números)"
              value={newPassword}
              onChangeText={setNewPassword}
              isPassword
              leftIcon={<Lock size={18} color="#64748b" />}
            />

            <Input
              label="Confirmar Nova Senha"
              placeholder="Repita a nova senha"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              isPassword
              leftIcon={<Lock size={18} color="#64748b" />}
            />

            <Button
              variant="primary"
              size="lg"
              isLoading={loading}
              onPress={handleSubmit}
            >
              Salvar Nova Senha
            </Button>

            {isMandatory ? (
              <Button variant="ghost" size="sm" onPress={logout}>
                Sair da conta
              </Button>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
