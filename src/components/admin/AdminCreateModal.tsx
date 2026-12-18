import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AlertCircle, ShieldPlus, X } from 'lucide-react-native';
import { adminService } from '@/services/adminService';
import { useAdminMutations } from '@/hooks/useAdminClients';
import { ErpWebConflictAnalysisResponse, ErpWebUnifyPayload } from '@/types/erpWeb';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { toast } from '@/components/ui/ToastHost';

interface AdminCreateModalProps {
  visible: boolean;
  onClose: () => void;
}

export const AdminCreateModal: React.FC<AdminCreateModalProps> = ({
  visible,
  onClose,
}) => {
  const { createAdmin } = useAdminMutations();
  const [nome, setNome] = useState('');
  const [login, setLogin] = useState('');
  const [email, setEmail] = useState('');
  const [document, setDocument] = useState('');
  const [senha, setSenha] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [conflict, setConflict] = useState<ErpWebConflictAnalysisResponse | null>(null);
  const [checking, setChecking] = useState(false);

  const resetForm = () => {
    setNome('');
    setLogin('');
    setEmail('');
    setDocument('');
    setSenha('');
    setErrorMsg(null);
    setConflict(null);
  };

  const executeCreate = async (unify?: ErpWebUnifyPayload) => {
    try {
      await createAdmin.mutateAsync({
        login: login.trim(),
        nome: nome.trim(),
        email: email.trim() || undefined,
        document: document.trim() || undefined,
        senha: senha.trim() || undefined,
        unify,
      });
      toast.success('Administrador cadastrado!');
      resetForm();
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'Não foi possível criar o administrador.');
    }
  };

  const handleSubmit = async () => {
    if (!nome.trim() || !login.trim()) {
      setErrorMsg('Informe Nome completo e Login de acesso.');
      return;
    }

    setChecking(true);
    setErrorMsg(null);
    try {
      const res = await adminService.checkAdminConflict({
        login: login.trim(),
        email: email.trim() || undefined,
        document: document.trim() || undefined,
      });
      if (res.status === 'none') {
        await executeCreate();
      } else {
        setConflict(res);
      }
    } catch {
      await executeCreate();
    } finally {
      setChecking(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView className="flex-1 bg-slate-50">
        <View className="bg-white border-b border-slate-200 px-4 py-3.5 flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <ShieldPlus size={18} color="#2563eb" />
            <Text className="text-base font-sans-bold text-slate-900">
              Novo Administrador
            </Text>
          </View>
          <Pressable
            onPress={() => {
              resetForm();
              onClose();
            }}
            hitSlop={10}
            className="p-1.5 rounded-lg bg-slate-100"
          >
            <X size={18} color="#475569" />
          </Pressable>
        </View>

        <ScrollView className="flex-1 p-4" contentContainerStyle={{ gap: 12, paddingBottom: 32 }}>
          <View className="bg-white rounded-2xl border border-slate-200 p-4 gap-3.5">
            {errorMsg ? (
              <View className="bg-rose-50 border border-rose-200 rounded-xl p-3 flex-row items-start gap-2">
                <AlertCircle size={16} color="#e11d48" />
                <Text className="text-xs font-sans-medium text-rose-800 flex-1">
                  {errorMsg}
                </Text>
              </View>
            ) : null}

            <Input label="Nome Completo *" placeholder="Ex.: Maria Silva" value={nome} onChangeText={setNome} />
            <Input
              label="Login *"
              placeholder="Ex.: maria.admin"
              value={login}
              onChangeText={setLogin}
              autoCapitalize="none"
            />
            <Input
              label="E-mail"
              placeholder="maria@palmastec.com.br"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />
            <Input
              label="CPF/CNPJ (opcional)"
              placeholder="000.000.000-00"
              value={document}
              onChangeText={setDocument}
              keyboardType="numeric"
            />
            <Input
              label="Senha Inicial (opcional)"
              placeholder="Deixe vazio se unificar ou gerar"
              value={senha}
              onChangeText={setSenha}
              isPassword
            />

            {conflict && conflict.status === 'blocking' ? (
              <View className="bg-rose-50 border border-rose-200 rounded-xl p-3">
                <Text className="text-xs font-sans-bold text-rose-900">Conflito Bloqueante</Text>
                <Text className="text-xs font-sans text-rose-800 mt-1">{conflict.message}</Text>
              </View>
            ) : null}

            {conflict && conflict.status === 'requires_confirmation' ? (
              <View className="bg-amber-50 border border-amber-200 rounded-xl p-3 gap-2">
                <Text className="text-xs font-sans-bold text-amber-900">
                  Vincular perfil Admin à conta existente?
                </Text>
                <Text className="text-xs font-sans text-amber-800">{conflict.message}</Text>
                <Button
                  variant="primary"
                  size="sm"
                  isLoading={createAdmin.isPending}
                  onPress={() =>
                    executeCreate({
                      targetUserId: conflict.existingAccount.id,
                      confirm: true,
                      emailResolution: 'keep_existing',
                    })
                  }
                >
                  Confirmar Vinculação
                </Button>
              </View>
            ) : null}

            <Button
              variant="primary"
              size="lg"
              isLoading={checking || createAdmin.isPending}
              onPress={handleSubmit}
            >
              Cadastrar Administrador
            </Button>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};
