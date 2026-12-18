import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Search, Shield, ShieldPlus, Users, X } from 'lucide-react-native';
import { PortalHeader } from '@/components/layout/PortalHeader';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { AdminClientActionSheet } from '@/components/admin/AdminClientActionSheet';
import { AdminCreateModal } from '@/components/admin/AdminCreateModal';
import {
  useAdminClientsList,
  useAdminClientsSummary,
  useAdminMutations,
  useAdminUsersList,
} from '@/hooks/useAdminClients';
import { AdminClientItem, AdminUserItem } from '@/services/adminService';
import { useAuthStore } from '@/store/useAuthStore';
import { formatCpfCnpj } from '@/utils/masks';
import { formatDateTime } from '@/utils/formatters';
import { toast } from '@/components/ui/ToastHost';
import { cn } from '@/utils/cn';

type ClientStatusFilter = 'all' | 'active' | 'inactive' | 'blocked';

export default function AdminAccessScreen() {
  const currentUser = useAuthStore((s) => s.user);
  const [tab, setTab] = useState<'clients' | 'admins'>('clients');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<ClientStatusFilter>('all');
  const [page, setPage] = useState(1);
  const [selectedClient, setSelectedClient] = useState<AdminClientItem | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const summaryQuery = useAdminClientsSummary();
  const clientsQuery = useAdminClientsList({
    busca: search,
    status,
    page,
    pageSize: 25,
  });
  const adminsQuery = useAdminUsersList();
  const { toggleAdminStatus, resetAdminPassword } = useAdminMutations();

  const handleToggleAdmin = (adm: AdminUserItem) => {
    if (String(adm.id) === String(currentUser?.id)) {
      toast.error('Você não pode bloquear sua própria conta.');
      return;
    }
    const nextActive = !adm.ativo;
    Alert.alert(
      nextActive ? 'Ativar Administrador' : 'Bloquear Administrador',
      `Deseja ${nextActive ? 'ativar' : 'bloquear'} ${adm.nome}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar',
          onPress: async () => {
            try {
              await toggleAdminStatus.mutateAsync({ adminId: adm.id, ativo: nextActive });
              toast.success('Status atualizado!');
            } catch (err: any) {
              toast.error(err?.response?.data?.message || 'Erro ao atualizar status.');
            }
          },
        },
      ]
    );
  };

  const handleResetAdminPass = (adm: AdminUserItem) => {
    Alert.alert(
      'Resetar Senha',
      `Gerar nova senha provisória para ${adm.nome}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Gerar Senha',
          onPress: async () => {
            try {
              const res = await resetAdminPassword.mutateAsync({ adminId: adm.id });
              Alert.alert(
                'Senha Provisória Gerada',
                res.temporaryPassword
                  ? `Nova senha: ${res.temporaryPassword}`
                  : 'Senha redefinida com sucesso.'
              );
            } catch (err: any) {
              toast.error(err?.response?.data?.message || 'Erro ao resetar senha.');
            }
          },
        },
      ]
    );
  };

  return (
    <View className="flex-1 bg-slate-50">
      <PortalHeader title="Acessos Admin" showScopeSelector={false} />

      <View className="px-4 pt-3 pb-2 gap-3">
        <View className="flex-row gap-2">
          <StatPill label="Total" value={summaryQuery.data?.total ?? 0} />
          <StatPill label="Ativos" value={summaryQuery.data?.active ?? 0} tone="emerald" />
          <StatPill label="Pendentes" value={summaryQuery.data?.inactive ?? 0} tone="amber" />
          <StatPill label="Bloqueados" value={summaryQuery.data?.blocked ?? 0} tone="rose" />
        </View>

        <View className="flex-row bg-slate-200/70 p-1 rounded-xl gap-1">
          <Pressable
            onPress={() => setTab('clients')}
            className={cn(
              'flex-1 py-2 rounded-lg items-center flex-row justify-center gap-1.5',
              tab === 'clients' ? 'bg-white shadow-xs' : ''
            )}
          >
            <Users size={14} color={tab === 'clients' ? '#2563eb' : '#64748b'} />
            <Text
              className={cn(
                'text-xs font-sans-semibold',
                tab === 'clients' ? 'text-brand-700' : 'text-slate-600'
              )}
            >
              Clientes
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setTab('admins')}
            className={cn(
              'flex-1 py-2 rounded-lg items-center flex-row justify-center gap-1.5',
              tab === 'admins' ? 'bg-white shadow-xs' : ''
            )}
          >
            <Shield size={14} color={tab === 'admins' ? '#2563eb' : '#64748b'} />
            <Text
              className={cn(
                'text-xs font-sans-semibold',
                tab === 'admins' ? 'text-brand-700' : 'text-slate-600'
              )}
            >
              Administradores
            </Text>
          </Pressable>
        </View>
      </View>

      {tab === 'clients' ? (
        <>
          <View className="px-4 pb-2 gap-2">
            <View className="h-11 bg-white rounded-xl border border-slate-200 px-3 flex-row items-center gap-2">
              <Search size={16} color="#64748b" />
              <TextInput
                value={search}
                onChangeText={(txt) => {
                  setSearch(txt);
                  setPage(1);
                }}
                placeholder="Buscar cliente por nome ou CPF/CNPJ..."
                placeholderTextColor="#94a3b8"
                className="flex-1 text-xs font-sans text-slate-900 py-0"
              />
              {search ? (
                <Pressable onPress={() => setSearch('')} hitSlop={8}>
                  <X size={15} color="#94a3b8" />
                </Pressable>
              ) : null}
            </View>

            <View className="flex-row gap-1.5">
              {(
                [
                  { id: 'all', label: 'Todos' },
                  { id: 'active', label: 'Ativos' },
                  { id: 'inactive', label: 'Pendentes' },
                  { id: 'blocked', label: 'Bloqueados' },
                ] as const
              ).map((st) => (
                <Pressable
                  key={st.id}
                  onPress={() => {
                    setStatus(st.id);
                    setPage(1);
                  }}
                  className={cn(
                    'px-3 py-1.5 rounded-lg border',
                    status === st.id
                      ? 'bg-brand-600 border-brand-600'
                      : 'bg-white border-slate-200'
                  )}
                >
                  <Text
                    className={cn(
                      'text-[11px] font-sans-semibold',
                      status === st.id ? 'text-white' : 'text-slate-600'
                    )}
                  >
                    {st.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <FlatList
            data={clientsQuery.data?.items || []}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={{ padding: 16, gap: 10 }}
            refreshControl={
              <RefreshControl
                refreshing={clientsQuery.isRefetching}
                onRefresh={() => {
                  summaryQuery.refetch();
                  clientsQuery.refetch();
                }}
                tintColor="#2563eb"
              />
            }
            renderItem={({ item }) => (
              <Pressable
                onPress={() => setSelectedClient(item)}
                className="bg-white rounded-2xl border border-slate-200 p-3.5 gap-1.5 active:bg-slate-50"
              >
                <View className="flex-row items-center justify-between gap-2">
                  <Text className="text-sm font-sans-bold text-slate-900 flex-1" numberOfLines={1}>
                    {item.nome}
                  </Text>
                  <Badge
                    variant={
                      item.portalBloqueado
                        ? 'danger'
                        : item.portalAtivo
                        ? 'success'
                        : 'warning'
                    }
                  >
                    {item.portalBloqueado
                      ? 'Bloqueado'
                      : item.portalAtivo
                      ? 'Ativo'
                      : 'Pendente'}
                  </Badge>
                </View>

                <Text className="text-xs font-mono text-slate-500">
                  Cód. {item.codigo}
                  {item.cpfCnpj || item.cnpjCpf
                    ? ` • ${formatCpfCnpj(item.cpfCnpj || item.cnpjCpf)}`
                    : ''}
                </Text>

                <Text className="text-[11px] font-sans text-slate-500">
                  {item.email || 'Sem e-mail'} • Último acesso:{' '}
                  {formatDateTime(item.portalUltimoAcesso)}
                </Text>
              </Pressable>
            )}
            ListEmptyComponent={
              clientsQuery.isLoading ? (
                <View className="py-10 items-center">
                  <ActivityIndicator size="large" color="#2563eb" />
                </View>
              ) : (
                <EmptyState
                  icon={<Users size={24} color="#64748b" />}
                  title="Nenhum cliente encontrado"
                  description="Tente outro termo de busca ou filtro."
                />
              )
            }
            ListFooterComponent={
              clientsQuery.data && clientsQuery.data.totalPages > 1 ? (
                <View className="flex-row items-center justify-between pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onPress={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Anterior
                  </Button>
                  <Text className="text-xs font-numeric text-slate-600">
                    Página {page} de {clientsQuery.data.totalPages}
                  </Text>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= clientsQuery.data.totalPages}
                    onPress={() => setPage((p) => p + 1)}
                  >
                    Próxima
                  </Button>
                </View>
              ) : undefined
            }
          />
        </>
      ) : (
        <FlatList
          data={adminsQuery.data || []}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 16, gap: 10 }}
          refreshControl={
              <RefreshControl
                refreshing={adminsQuery.isRefetching}
                onRefresh={() => {
                  adminsQuery.refetch();
                }}
                tintColor="#2563eb"
              />
          }
          ListHeaderComponent={
            <Button
              variant="primary"
              size="md"
              leftIcon={<ShieldPlus size={17} color="#ffffff" />}
              onPress={() => setCreateOpen(true)}
              className="mb-1"
            >
              Novo Administrador
            </Button>
          }
          renderItem={({ item }) => (
            <View className="bg-white rounded-2xl border border-slate-200 p-3.5 gap-2">
              <View className="flex-row items-center justify-between gap-2">
                <View className="flex-1">
                  <Text className="text-sm font-sans-bold text-slate-900" numberOfLines={1}>
                    {item.nome}
                  </Text>
                  <Text className="text-xs font-mono text-slate-500">
                    @{item.login} {item.email ? `• ${item.email}` : ''}
                  </Text>
                </View>
                <Badge variant={item.ativo ? 'success' : 'danger'}>
                  {item.ativo ? 'Ativo' : 'Bloqueado'}
                </Badge>
              </View>

              <View className="flex-row gap-2 pt-1 border-t border-slate-100">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onPress={() => handleResetAdminPass(item)}
                >
                  Resetar Senha
                </Button>
                <Button
                  variant={item.ativo ? 'danger' : 'secondary'}
                  size="sm"
                  className="flex-1"
                  onPress={() => handleToggleAdmin(item)}
                >
                  {item.ativo ? 'Bloquear' : 'Ativar'}
                </Button>
              </View>
            </View>
          )}
        />
      )}

      <AdminClientActionSheet
        client={selectedClient}
        onClose={() => setSelectedClient(null)}
      />
      <AdminCreateModal visible={createOpen} onClose={() => setCreateOpen(false)} />
    </View>
  );
}

const StatPill: React.FC<{
  label: string;
  value: number;
  tone?: 'emerald' | 'amber' | 'rose';
}> = ({ label, value, tone }) => (
  <View className="flex-1 bg-white rounded-xl border border-slate-200 p-2.5 items-center">
    <Text
      className={cn(
        'text-sm font-numeric-bold',
        tone === 'emerald'
          ? 'text-emerald-700'
          : tone === 'amber'
          ? 'text-amber-700'
          : tone === 'rose'
          ? 'text-rose-700'
          : 'text-slate-900'
      )}
    >
      {value}
    </Text>
    <Text className="text-[10px] font-sans text-slate-500 mt-0.5">{label}</Text>
  </View>
);
