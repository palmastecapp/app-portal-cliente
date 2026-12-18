import React, { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { ShieldCheck, Building2, X } from 'lucide-react-native';
import { PortalRole, RoleSelectionPending } from '@/types/auth';
import { formatCpfCnpj } from '@/utils/masks';
import { Button } from '@/components/ui/Button';

interface RoleSelectionModalProps {
  pending: RoleSelectionPending | null;
  onSelect: (role: PortalRole) => Promise<void>;
  onCancel: () => void;
}

export const RoleSelectionModal: React.FC<RoleSelectionModalProps> = ({
  pending,
  onSelect,
  onCancel,
}) => {
  const [loadingRole, setLoadingRole] = useState<PortalRole | null>(null);

  if (!pending) return null;

  const handleChoose = async (role: PortalRole) => {
    setLoadingRole(role);
    try {
      await onSelect(role);
    } finally {
      setLoadingRole(null);
    }
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onCancel}>
      <View className="flex-1 bg-slate-900/50 justify-center px-5">
        <View className="bg-white rounded-2xl border border-slate-200 p-5 gap-4">
          <View className="flex-row items-start justify-between gap-3">
            <View className="flex-1">
              <Text className="text-lg font-sans-bold text-slate-900">
                Escolha como acessar
              </Text>
              <Text className="text-xs font-sans text-slate-500 mt-1">
                Sua conta possui múltiplos perfis vinculados neste portal.
              </Text>
            </View>
            <Pressable onPress={onCancel} hitSlop={10} className="p-1">
              <X size={20} color="#64748b" />
            </Pressable>
          </View>

          <View className="bg-slate-50 rounded-xl p-3 border border-slate-200">
            <Text className="text-sm font-sans-semibold text-slate-900">
              {pending.userPreview.fullName}
            </Text>
            {pending.userPreview.email ? (
              <Text className="text-xs font-sans text-slate-500 mt-0.5">
                {pending.userPreview.email}
              </Text>
            ) : null}
            {pending.userPreview.customerName ? (
              <Text className="text-xs font-sans text-slate-600 mt-1">
                Empresa: {pending.userPreview.customerName}
                {pending.userPreview.customerDocument
                  ? ` (${formatCpfCnpj(pending.userPreview.customerDocument)})`
                  : ''}
              </Text>
            ) : null}
          </View>

          <View className="gap-2.5">
            {pending.availableRoles.includes('client') ? (
              <Pressable
                disabled={loadingRole !== null}
                onPress={() => handleChoose('client')}
                className="flex-row items-center gap-3 p-3.5 rounded-xl border border-slate-200 bg-white active:bg-brand-50"
              >
                <View className="w-10 h-10 rounded-xl bg-brand-50 items-center justify-center">
                  <Building2 size={20} color="#2563eb" />
                </View>
                <View className="flex-1">
                  <Text className="text-sm font-sans-bold text-slate-900">
                    Portal do Cliente
                  </Text>
                  <Text className="text-xs font-sans text-slate-500">
                    Títulos, boletos, comprovantes e compras da empresa
                  </Text>
                </View>
              </Pressable>
            ) : null}

            {pending.availableRoles.includes('admin') ? (
              <Pressable
                disabled={loadingRole !== null}
                onPress={() => handleChoose('admin')}
                className="flex-row items-center gap-3 p-3.5 rounded-xl border border-slate-200 bg-white active:bg-slate-50"
              >
                <View className="w-10 h-10 rounded-xl bg-slate-100 items-center justify-center">
                  <ShieldCheck size={20} color="#1e293b" />
                </View>
                <View className="flex-1">
                  <Text className="text-sm font-sans-bold text-slate-900">
                    Painel Administrativo
                  </Text>
                  <Text className="text-xs font-sans text-slate-500">
                    Visão global de clientes, grupos e controle de acessos
                  </Text>
                </View>
              </Pressable>
            ) : null}
          </View>

          {loadingRole ? (
            <Button isLoading variant="primary" size="md">
              Entrando...
            </Button>
          ) : null}
        </View>
      </View>
    </Modal>
  );
};
