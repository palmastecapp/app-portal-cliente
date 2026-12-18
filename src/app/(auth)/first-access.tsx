import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ArrowLeft, CheckCircle2, Mail, AlertCircle } from 'lucide-react-native';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { authService } from '@/services/authService';

export default function FirstAccessScreen() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [loading, setLoading] = useState(false);
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async () => {
    const trimmed = identifier.trim();
    if (!trimmed) {
      setErrorMsg('Informe seu CPF/CNPJ ou e-mail cadastrado.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await authService.requestFirstAccess(trimmed);
      setSentMessage(
        res.message ||
          'Se o cadastro estiver ativo com e-mail válido, enviamos as instruções de primeiro acesso.'
      );
    } catch (err: any) {
      setErrorMsg(
        err?.response?.data?.message ||
          err?.message ||
          'Não foi possível solicitar o primeiro acesso.'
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
          <Pressable
            onPress={() => router.back()}
            className="flex-row items-center gap-1.5 self-start py-2 px-1 mb-4"
          >
            <ArrowLeft size={18} color="#334155" />
            <Text className="text-sm font-sans-semibold text-slate-700">Voltar</Text>
          </Pressable>

          <View className="bg-white rounded-2xl border border-slate-200 p-5 gap-4">
            <View>
              <Text className="text-lg font-sans-bold text-slate-900">
                Primeiro Acesso
              </Text>
              <Text className="text-xs font-sans text-slate-500 mt-1 leading-5">
                Informe o CPF/CNPJ ou e-mail do seu cadastro para receber o link de criação de senha.
              </Text>
            </View>

            {sentMessage ? (
              <View className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 gap-2">
                <View className="flex-row items-center gap-2">
                  <CheckCircle2 size={18} color="#059669" />
                  <Text className="text-sm font-sans-bold text-emerald-900">
                    Solicitação enviada
                  </Text>
                </View>
                <Text className="text-xs font-sans text-emerald-800 leading-5">
                  {sentMessage}
                </Text>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-2"
                  onPress={() => router.push('/(auth)/reset-password')}
                >
                  Já tenho um código/token
                </Button>
              </View>
            ) : (
              <>
                {errorMsg ? (
                  <View className="bg-rose-50 border border-rose-200 rounded-xl p-3 flex-row items-start gap-2">
                    <AlertCircle size={16} color="#e11d48" />
                    <Text className="text-xs font-sans-medium text-rose-800 flex-1">
                      {errorMsg}
                    </Text>
                  </View>
                ) : null}

                <Input
                  label="CPF/CNPJ ou E-mail"
                  placeholder="Digite seu documento ou e-mail"
                  value={identifier}
                  onChangeText={setIdentifier}
                  autoCapitalize="none"
                  autoCorrect={false}
                  leftIcon={<Mail size={18} color="#64748b" />}
                />

                <Button
                  variant="primary"
                  size="lg"
                  isLoading={loading}
                  onPress={handleSubmit}
                >
                  Solicitar Acesso
                </Button>
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
