import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Building2, Check, Globe, Layers, Search, X } from 'lucide-react-native';
import { useAuthStore } from '@/store/useAuthStore';
import { scopeService } from '@/services/scopeService';
import { ScopeClientItem, ScopeGroupItem } from '@/types/scope';
import { Input } from '@/components/ui/Input';
import { formatCpfCnpj } from '@/utils/masks';
import { cn } from '@/utils/cn';

interface AccountScopeSheetProps {
  visible: boolean;
  onClose: () => void;
}

export const AccountScopeSheet: React.FC<AccountScopeSheetProps> = ({
  visible,
  onClose,
}) => {
  const { user, accounts, selectedAccountId, setSelectedAccountId, setAdminScopeAccounts } =
    useAuthStore();
  const isAdmin = user?.activeRole === 'admin' || user?.role === 'admin';

  const [tab, setTab] = useState<'clients' | 'groups'>('clients');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [clients, setClients] = useState<ScopeClientItem[]>([]);
  const [groups, setGroups] = useState<ScopeGroupItem[]>([]);

  useEffect(() => {
    if (!visible || !isAdmin) return;
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        if (tab === 'clients') {
          const res = await scopeService.listCustomers({
            query: search.trim() || undefined,
            page: 1,
            pageSize: 30,
          });
          if (active) setClients(res.items);
        } else {
          const res = await scopeService.listGroups({
            query: search.trim() || undefined,
            page: 1,
            pageSize: 30,
          });
          if (active) setGroups(res.items);
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 280);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [visible, isAdmin, tab, search]);

  const handleSelectAll = () => {
    setSelectedAccountId('all');
    onClose();
  };

  const handleSelectClient = (client: ScopeClientItem) => {
    const acc = scopeService.toClientAccount(client);
    setAdminScopeAccounts([acc], acc.id);
    onClose();
  };

  const handleSelectGroup = (group: ScopeGroupItem) => {
    const acc = scopeService.toGroupAccount(group);
    const memberIds = (group.clientes || [])
      .map((m) => String(m.codigo))
      .filter(Boolean);
    const memberAccounts = (group.clientes || []).map((m) => ({
      id: String(m.codigo),
      code: m.codigo,
      legalName: m.nome,
      tradeName: m.fantasia || m.nome,
      document: m.cpfCnpj ? formatCpfCnpj(m.cpfCnpj) : undefined,
      type: 'client' as const,
    }));
    const compositeId = memberIds.length > 0 ? memberIds.join(',') : acc.id;
    setAdminScopeAccounts(
      memberAccounts.length > 0 ? memberAccounts : [acc],
      compositeId
    );
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView className="flex-1 bg-slate-50">
        <View className="bg-white border-b border-slate-200 px-4 py-3.5 flex-row items-center justify-between">
          <View className="flex-1">
            <Text className="text-base font-sans-bold text-slate-900">
              {isAdmin ? 'Escopo de Visualização' : 'Selecionar Conta'}
            </Text>
            <Text className="text-xs font-sans text-slate-500">
              {isAdmin
                ? 'Filtre títulos e compras por cliente ou grupo econômico'
                : 'Escolha qual empresa deseja visualizar'}
            </Text>
          </View>
          <Pressable onPress={onClose} hitSlop={10} className="p-1.5 rounded-lg bg-slate-100">
            <X size={18} color="#475569" />
          </Pressable>
        </View>

        <View className="p-4 gap-3 flex-1">
          <Pressable
            onPress={handleSelectAll}
            className={cn(
              'p-3.5 rounded-xl border flex-row items-center justify-between',
              selectedAccountId === 'all'
                ? 'bg-brand-50 border-brand-300'
                : 'bg-white border-slate-200'
            )}
          >
            <View className="flex-row items-center gap-3 flex-1">
              <View className="w-9 h-9 rounded-lg bg-brand-100 items-center justify-center">
                <Globe size={18} color="#2563eb" />
              </View>
              <View className="flex-1">
                <Text className="text-sm font-sans-bold text-slate-900">
                  {isAdmin ? 'Todos os Cadastros' : 'Visão Consolidada'}
                </Text>
                <Text className="text-xs font-sans text-slate-500">
                  {isAdmin
                    ? 'Exibir títulos e pedidos de todos os clientes'
                    : 'Todas as empresas vinculadas ao seu acesso'}
                </Text>
              </View>
            </View>
            {selectedAccountId === 'all' ? <Check size={18} color="#2563eb" /> : null}
          </Pressable>

          {isAdmin ? (
            <>
              <View className="flex-row gap-2 bg-slate-200/70 p-1 rounded-xl">
                <Pressable
                  onPress={() => setTab('clients')}
                  className={cn(
                    'flex-1 py-2 rounded-lg items-center flex-row justify-center gap-1.5',
                    tab === 'clients' ? 'bg-white shadow-sm' : ''
                  )}
                >
                  <Building2 size={14} color={tab === 'clients' ? '#2563eb' : '#64748b'} />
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
                  onPress={() => setTab('groups')}
                  className={cn(
                    'flex-1 py-2 rounded-lg items-center flex-row justify-center gap-1.5',
                    tab === 'groups' ? 'bg-white shadow-sm' : ''
                  )}
                >
                  <Layers size={14} color={tab === 'groups' ? '#2563eb' : '#64748b'} />
                  <Text
                    className={cn(
                      'text-xs font-sans-semibold',
                      tab === 'groups' ? 'text-brand-700' : 'text-slate-600'
                    )}
                  >
                    Grupos Econômicos
                  </Text>
                </Pressable>
              </View>

              <Input
                placeholder={
                  tab === 'clients'
                    ? 'Buscar por Razão Social, Fantasia ou CNPJ...'
                    : 'Buscar grupo econômico...'
                }
                value={search}
                onChangeText={setSearch}
                leftIcon={<Search size={17} color="#64748b" />}
              />

              {loading ? (
                <View className="py-10 items-center">
                  <ActivityIndicator size="small" color="#2563eb" />
                </View>
              ) : tab === 'clients' ? (
                <FlatList
                  data={clients}
                  keyExtractor={(item) => String(item.id || item.codigo)}
                  ItemSeparatorComponent={() => <View className="h-2" />}
                  renderItem={({ item }) => {
                    const id = String(item.id || item.codigo);
                    const active = selectedAccountId === id;
                    return (
                      <Pressable
                        onPress={() => handleSelectClient(item)}
                        className={cn(
                          'p-3.5 rounded-xl border flex-row items-center justify-between',
                          active ? 'bg-brand-50 border-brand-300' : 'bg-white border-slate-200'
                        )}
                      >
                        <View className="flex-1 pr-2">
                          <Text className="text-sm font-sans-semibold text-slate-900" numberOfLines={1}>
                            {item.nome}
                          </Text>
                          <Text className="text-xs font-mono text-slate-500 mt-0.5">
                            Cód. {item.codigo}
                            {item.cpfCnpj ? ` • ${formatCpfCnpj(item.cpfCnpj)}` : ''}
                          </Text>
                        </View>
                        {active ? <Check size={18} color="#2563eb" /> : null}
                      </Pressable>
                    );
                  }}
                />
              ) : (
                <FlatList
                  data={groups}
                  keyExtractor={(item) => String(item.codigo)}
                  ItemSeparatorComponent={() => <View className="h-2" />}
                  renderItem={({ item }) => (
                    <Pressable
                      onPress={() => handleSelectGroup(item)}
                      className="p-3.5 rounded-xl border bg-white border-slate-200 flex-row items-center justify-between"
                    >
                      <View className="flex-1 pr-2">
                        <Text className="text-sm font-sans-semibold text-slate-900" numberOfLines={1}>
                          {item.nome}
                        </Text>
                        <Text className="text-xs font-sans text-slate-500 mt-0.5">
                          {item.totalClientes || item.clientes?.length || 0} empresa(s) vinculada(s)
                        </Text>
                      </View>
                    </Pressable>
                  )}
                />
              )}
            </>
          ) : (
            <FlatList
              data={accounts}
              keyExtractor={(item) => item.id}
              ItemSeparatorComponent={() => <View className="h-2" />}
              renderItem={({ item }) => {
                const active = selectedAccountId === item.id;
                return (
                  <Pressable
                    onPress={() => {
                      setSelectedAccountId(item.id);
                      onClose();
                    }}
                    className={cn(
                      'p-3.5 rounded-xl border flex-row items-center justify-between',
                      active ? 'bg-brand-50 border-brand-300' : 'bg-white border-slate-200'
                    )}
                  >
                    <View className="flex-1 pr-2">
                      <Text className="text-sm font-sans-semibold text-slate-900" numberOfLines={1}>
                        {item.legalName}
                      </Text>
                      {item.document ? (
                        <Text className="text-xs font-mono text-slate-500 mt-0.5">
                          {formatCpfCnpj(item.document)}
                        </Text>
                      ) : null}
                    </View>
                    {active ? <Check size={18} color="#2563eb" /> : null}
                  </Pressable>
                );
              }}
            />
          )}
        </View>
      </SafeAreaView>
    </Modal>
  );
};
