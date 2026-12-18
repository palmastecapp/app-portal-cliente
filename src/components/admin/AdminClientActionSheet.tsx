import React, { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Copy, KeyRound, Mail, ShieldAlert, X } from 'lucide-react-native';
import { AdminClientItem, adminService } from '@/services/adminService';
import { useAdminMutations } from '@/hooks/useAdminClients';
import { ErpWebConflictAnalysisResponse, ErpWebUnifyPayload } from '@/types/erpWeb';
import { formatCpfCnpj } from '@/utils/masks';
import { copyWithHaptic } from '@/utils/shareUtils';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { toast } from '@/components/ui/ToastHost';
import { cn } from '@/utils/cn';

interface AdminClientActionSheetProps {
  client: AdminClientItem | null;
  onClose: () => void;
}

export const AdminClientActionSheet: React.FC<AdminClientActionSheetProps> = ({
  client,
  onClose,
}) => {
  if (!client) return null;
  return <AdminClientActionContent key={String(client.id)} client={client} onClose={onClose} />;
};

const AdminClientActionContent: React.FC<{
  client: AdminClientItem;
  onClose: () => void;
}> = ({ client, onClose }) => {
  const { toggleClientStatus, provisionClient } = useAdminMutations();
  const [mode, setMode] = useState<'temp_password' | 'invite_email'>(
    client.email ? 'invite_email' : 'temp_password'
  );
  const [emailOverride, setEmailOverride] = useState(client.email || '');
  const [tempPassword, setTempPassword] = useState('');
  const [conflict, setConflict] = useState<ErpWebConflictAnalysisResponse | null>(null);
  const [generatedPassword, setGeneratedPassword] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const isActive = client.portalAtivo && !client.portalBloqueado;
  const actionType: 'activate' | 'reset' = client.portalAtivo ? 'reset' : 'activate';

  const runProvision = async (unify?: ErpWebUnifyPayload) => {
    try {
      const res = await provisionClient.mutateAsync({
        clientId: client.id,
        action: actionType,
        mode,
        emailOverride: emailOverride.trim() || undefined,
        temporaryPassword:
          mode === 'temp_password' && tempPassword.trim()
            ? tempPassword.trim()
            : undefined,
        unify,
      });

      if (res.temporaryPassword) {
        setGeneratedPassword(res.temporaryPassword);
        toast.success('Senha provisória aplicada!');
      } else if (res.inviteSentTo) {
        toast.success(`Convite enviado para ${res.inviteSentTo}`);
        onClose();
      } else {
        toast.success('Acesso atualizado com sucesso!');
        onClose();
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Erro ao provisionar acesso.');
    }
  };

  const handleProvisionClick = async () => {
    setChecking(true);
    try {
      const analysis = await adminService.checkClientConflict(
        client.id,
        emailOverride.trim() || undefined
      );
      if (analysis.status === 'none') {
        await runProvision();
      } else {
        setConflict(analysis);
      }
    } catch {
      await runProvision();
    } finally {
      setChecking(false);
    }
  };

  const handleToggleStatus = () => {
    const nextActive = !isActive;
    Alert.alert(
      nextActive ? 'Desbloquear / Ativar Cliente' : 'Bloquear Acesso',
      `Deseja ${nextActive ? 'ativar' : 'bloquear'} o acesso de ${client.nome}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: nextActive ? 'Ativar' : 'Bloquear',
          style: nextActive ? 'default' : 'destructive',
          onPress: async () => {
            try {
              await toggleClientStatus.mutateAsync({
                clientId: client.id,
                ativo: nextActive,
              });
              toast.success(nextActive ? 'Acesso ativado!' : 'Acesso bloqueado!');
              onClose();
            } catch (err: any) {
              toast.error(err?.response?.data?.message || 'Falha ao atualizar status.');
            }
          },
        },
      ]
    );
  };

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView className="flex-1 bg-slate-50">
        <View className="bg-white border-b border-slate-200 px-4 py-3.5 flex-row items-center justify-between">
          <View className="flex-1 pr-2">
            <Text className="text-base font-sans-bold text-slate-900" numberOfLines={1}>
              {client.nome}
            </Text>
            <Text className="text-xs font-mono text-slate-500 mt-0.5">
              Cód. {client.codigo}
              {client.cpfCnpj || client.cnpjCpf
                ? ` • ${formatCpfCnpj(client.cpfCnpj || client.cnpjCpf)}`
                : ''}
            </Text>
          </View>
          <Pressable onPress={onClose} hitSlop={10} className="p-1.5 rounded-lg bg-slate-100">
            <X size={18} color="#475569" />
          </Pressable>
        </View>

        <ScrollView className="flex-1 p-4" contentContainerStyle={{ gap: 14, paddingBottom: 32 }}>
          <View className="bg-white rounded-2xl border border-slate-200 p-4 flex-row items-center justify-between">
            <View className="gap-1">
              <Text className="text-xs font-sans text-slate-500">Status no Portal</Text>
              <Badge
                variant={
                  client.portalBloqueado
                    ? 'danger'
                    : client.portalAtivo
                    ? 'success'
                    : 'warning'
                }
              >
                {client.portalBloqueado
                  ? 'Bloqueado'
                  : client.portalAtivo
                  ? 'Ativo'
                  : 'Pendente'}
              </Badge>
            </View>
            <Button
              variant={isActive ? 'danger' : 'outline'}
              size="sm"
              isLoading={toggleClientStatus.isPending}
              onPress={handleToggleStatus}
            >
              {isActive ? 'Bloquear Acesso' : 'Ativar Acesso'}
            </Button>
          </View>

          {generatedPassword ? (
            <View className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 gap-3">
              <Text className="text-sm font-sans-bold text-emerald-900">
                Senha Provisória Gerada
              </Text>
              <Text className="text-xs font-sans text-emerald-800">
                Envie esta senha ao cliente. Ele será solicitado a alterá-la no primeiro login.
              </Text>
              <View className="bg-white border border-emerald-300 rounded-xl p-3 flex-row items-center justify-between">
                <Text className="text-base font-mono-medium text-slate-900">
                  {generatedPassword}
                </Text>
                <Pressable
                  onPress={async () => {
                    await copyWithHaptic(generatedPassword);
                    toast.success('Senha copiada!');
                  }}
                  className="p-2 rounded-lg bg-emerald-100"
                >
                  <Copy size={16} color="#047857" />
                </Pressable>
              </View>
              <Button variant="primary" size="md" onPress={onClose}>
                Concluir
              </Button>
            </View>
          ) : (
            <View className="bg-white rounded-2xl border border-slate-200 p-4 gap-3">
              <Text className="text-sm font-sans-bold text-slate-900">
                {actionType === 'activate' ? 'Provisionar Acesso' : 'Redefinir Senha do Cliente'}
              </Text>

              <View className="flex-row gap-2 bg-slate-100 p-1 rounded-xl">
                <Pressable
                  onPress={() => setMode('temp_password')}
                  className={cn(
                    'flex-1 py-2 rounded-lg items-center flex-row justify-center gap-1.5',
                    mode === 'temp_password' ? 'bg-white shadow-xs' : ''
                  )}
                >
                  <KeyRound size={14} color={mode === 'temp_password' ? '#2563eb' : '#64748b'} />
                  <Text
                    className={cn(
                      'text-xs font-sans-semibold',
                      mode === 'temp_password' ? 'text-brand-700' : 'text-slate-600'
                    )}
                  >
                    Senha Provisória
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setMode('invite_email')}
                  className={cn(
                    'flex-1 py-2 rounded-lg items-center flex-row justify-center gap-1.5',
                    mode === 'invite_email' ? 'bg-white shadow-xs' : ''
                  )}
                >
                  <Mail size={14} color={mode === 'invite_email' ? '#2563eb' : '#64748b'} />
                  <Text
                    className={cn(
                      'text-xs font-sans-semibold',
                      mode === 'invite_email' ? 'text-brand-700' : 'text-slate-600'
                    )}
                  >
                    Convite E-mail
                  </Text>
                </Pressable>
              </View>

              <Input
                label="E-mail de acesso (opcional para senha provisória)"
                placeholder="cliente@empresa.com.br"
                value={emailOverride}
                onChangeText={setEmailOverride}
                autoCapitalize="none"
                keyboardType="email-address"
              />

              {mode === 'temp_password' ? (
                <Input
                  label="Senha provisória personalizada (opcional)"
                  placeholder="Deixe vazio para gerar automaticamente"
                  value={tempPassword}
                  onChangeText={setTempPassword}
                  autoCapitalize="none"
                />
              ) : null}

              {conflict && conflict.status === 'blocking' ? (
                <View className="bg-rose-50 border border-rose-200 rounded-xl p-3 gap-1">
                  <View className="flex-row items-center gap-1.5">
                    <ShieldAlert size={16} color="#e11d48" />
                    <Text className="text-xs font-sans-bold text-rose-900">
                      Conflito Bloqueante
                    </Text>
                  </View>
                  <Text className="text-xs font-sans text-rose-800">{conflict.message}</Text>
                </View>
              ) : null}

              {conflict && conflict.status === 'requires_confirmation' ? (
                <View className="bg-amber-50 border border-amber-200 rounded-xl p-3 gap-2">
                  <Text className="text-xs font-sans-bold text-amber-900">
                    Conta existente detectada
                  </Text>
                  <Text className="text-xs font-sans text-amber-800">{conflict.message}</Text>
                  <Button
                    variant="primary"
                    size="sm"
                    isLoading={provisionClient.isPending}
                    onPress={() =>
                      runProvision({
                        targetUserId: conflict.existingAccount.id,
                        confirm: true,
                        emailResolution: 'keep_existing',
                      })
                    }
                  >
                    Confirmar Unificação de Conta
                  </Button>
                </View>
              ) : null}

              <Button
                variant="primary"
                size="lg"
                isLoading={checking || provisionClient.isPending}
                onPress={handleProvisionClick}
              >
                {actionType === 'activate' ? 'Ativar e Provisionar' : 'Aplicar Redefinição'}
              </Button>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};
