import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { Building2, Check, Globe, Layers, Search, X } from 'lucide-react-native';
import { useAuthStore } from '@/store/useAuthStore';
import { scopeService } from '@/services/scopeService';
import { ScopeClientItem, ScopeGroupItem } from '@/types/scope';
import { ClientAccount } from '@/types/auth';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { BottomSheet } from '@/components/ui/BottomSheet';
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

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={isAdmin ? 'Visão do Administrador' : 'Selecionar Conta'}
      subtitle={
        isAdmin
          ? 'Selecione um ou mais clientes ou grupos econômicos'
          : 'Escolha qual empresa deseja visualizar'
      }
      fullHeight={isAdmin}
    >
      {visible ? (
        isAdmin ? (
          <AdminScopeMultiSelect
            accounts={accounts}
            selectedAccountId={selectedAccountId}
            onApply={(nextAccounts, compositeId) => {
              setAdminScopeAccounts(nextAccounts, compositeId);
              onClose();
            }}
            onCancel={onClose}
          />
        ) : (
          <ClientScopeList
            accounts={accounts}
            selectedAccountId={selectedAccountId}
            onSelect={(id) => {
              setSelectedAccountId(id);
              onClose();
            }}
          />
        )
      ) : null}
    </BottomSheet>
  );
};

const ClientScopeList: React.FC<{
  accounts: ClientAccount[];
  selectedAccountId: string;
  onSelect: (id: string) => void;
}> = ({ accounts, selectedAccountId, onSelect }) => (
  <View className="p-4 gap-3">
    <Pressable
      onPress={() => onSelect('all')}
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
          <Text className="text-sm font-sans-bold text-slate-900">Visão Consolidada</Text>
          <Text className="text-xs font-sans text-slate-500">
            Todas as empresas vinculadas ao seu acesso
          </Text>
        </View>
      </View>
      {selectedAccountId === 'all' ? <Check size={18} color="#2563eb" /> : null}
    </Pressable>

    <FlatList
      data={accounts}
      keyExtractor={(item) => item.id}
      ItemSeparatorComponent={() => <View className="h-2" />}
      renderItem={({ item }) => {
        const active = selectedAccountId === item.id;
        return (
          <Pressable
            onPress={() => onSelect(item.id)}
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
  </View>
);

const AdminScopeMultiSelect: React.FC<{
  accounts: ClientAccount[];
  selectedAccountId: string;
  onApply: (accounts: ClientAccount[], selectedId: string) => void;
  onCancel: () => void;
}> = ({ accounts, selectedAccountId, onApply, onCancel }) => {
  const [tab, setTab] = useState<'clients' | 'groups'>('clients');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [clients, setClients] = useState<ScopeClientItem[]>([]);
  const [groups, setGroups] = useState<ScopeGroupItem[]>([]);

  const [selectedMap, setSelectedMap] = useState<Record<string, ClientAccount>>(() => {
    const initial: Record<string, ClientAccount> = {};
    if (selectedAccountId && selectedAccountId !== 'all') {
      const ids = selectedAccountId
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      for (const id of ids) {
        const found = accounts.find((a) => a.id === id);
        if (found) initial[id] = found;
      }
    }
    return initial;
  });

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        if (tab === 'clients') {
          const res = await scopeService.listCustomers({
            query: search.trim() || undefined,
            page: 1,
            pageSize: 40,
          });
          if (active) setClients(res.items);
        } else {
          const res = await scopeService.listGroups({
            query: search.trim() || undefined,
            page: 1,
            pageSize: 40,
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
  }, [tab, search]);

  const selectedEntries = Object.values(selectedMap);
  const selectedIds = Object.keys(selectedMap);

  const toggleClient = (client: ScopeClientItem) => {
    const acc = scopeService.toClientAccount(client);
    setSelectedMap((prev) => {
      const next = { ...prev };
      if (next[acc.id]) {
        delete next[acc.id];
      } else {
        next[acc.id] = acc;
      }
      return next;
    });
  };

  const toggleGroup = (group: ScopeGroupItem) => {
    const groupAcc = scopeService.toGroupAccount(group);
    const members = (group.clientes || []).map((m) => ({
      id: String(m.codigo),
      code: m.codigo,
      legalName: m.nome,
      tradeName: m.fantasia || m.nome,
      document: m.cpfCnpj ? formatCpfCnpj(m.cpfCnpj) : undefined,
      type: 'client' as const,
      groupName: group.nome,
    }));

    setSelectedMap((prev) => {
      const next = { ...prev };
      if (members.length > 0) {
        const allSelected = members.every((m) => Boolean(next[m.id]));
        if (allSelected) {
          members.forEach((m) => delete next[m.id]);
        } else {
          members.forEach((m) => {
            next[m.id] = m;
          });
        }
      } else if (next[groupAcc.id]) {
        delete next[groupAcc.id];
      } else {
        next[groupAcc.id] = groupAcc;
      }
      return next;
    });
  };

  const removeSelected = (id: string) => {
    setSelectedMap((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const handleConfirm = () => {
    if (selectedIds.length === 0) {
      onApply([], 'all');
      return;
    }
    onApply(selectedEntries, selectedIds.join(','));
  };

  return (
    <View className="flex-1 bg-slate-50">
      <View className="bg-white px-4 pt-3 pb-3 gap-2.5 border-b border-slate-200">
        {selectedEntries.length > 0 ? (
          <View className="gap-1.5">
            <View className="flex-row items-center justify-between">
              <Text className="text-[11px] font-sans-bold text-slate-500 uppercase tracking-wider">
                Selecionados ({selectedEntries.length})
              </Text>
              <Pressable onPress={() => setSelectedMap({})} hitSlop={8}>
                <Text className="text-[11px] font-sans-semibold text-rose-600">
                  Limpar todos
                </Text>
              </Pressable>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 6 }}
            >
              {selectedEntries.map((acc) => (
                <View
                  key={acc.id}
                  className="flex-row items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full bg-brand-50 border border-brand-200 max-w-[200px]"
                >
                  <Text
                    className="text-[11px] font-sans-semibold text-brand-800"
                    numberOfLines={1}
                  >
                    {acc.legalName}
                  </Text>
                  <Pressable
                    onPress={() => removeSelected(acc.id)}
                    hitSlop={6}
                    className="p-0.5 rounded-full bg-brand-100"
                  >
                    <X size={11} color="#1d4ed8" />
                  </Pressable>
                </View>
              ))}
            </ScrollView>
          </View>
        ) : null}

        <View className="flex-row gap-2 bg-slate-200/70 p-1 rounded-xl">
          <Pressable
            onPress={() => setTab('clients')}
            className={cn(
              'flex-1 py-2 rounded-lg items-center flex-row justify-center gap-1.5',
              tab === 'clients' ? 'bg-white shadow-xs' : ''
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
              tab === 'groups' ? 'bg-white shadow-xs' : ''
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
      </View>

      <View className="flex-1 px-4 pt-3">
        {loading ? (
          <View className="py-10 items-center">
            <ActivityIndicator size="small" color="#2563eb" />
          </View>
        ) : tab === 'clients' ? (
          <FlatList
            data={clients}
            keyExtractor={(item) => String(item.id || item.codigo)}
            contentContainerStyle={{ paddingBottom: 16 }}
            ItemSeparatorComponent={() => <View className="h-2" />}
            renderItem={({ item }) => {
              const id = String(item.id || item.codigo);
              const checked = Boolean(selectedMap[id]);
              return (
                <Pressable
                  onPress={() => toggleClient(item)}
                  className={cn(
                    'p-3.5 rounded-xl border flex-row items-center gap-3',
                    checked ? 'bg-brand-50 border-brand-300' : 'bg-white border-slate-200'
                  )}
                >
                  <CheckboxBox checked={checked} />
                  <View className="flex-1">
                    <Text className="text-sm font-sans-semibold text-slate-900" numberOfLines={1}>
                      {item.nome}
                    </Text>
                    <Text className="text-xs font-mono text-slate-500 mt-0.5">
                      Cód. {item.codigo}
                      {item.cpfCnpj ? ` • ${formatCpfCnpj(item.cpfCnpj)}` : ''}
                    </Text>
                  </View>
                </Pressable>
              );
            }}
          />
        ) : (
          <FlatList
            data={groups}
            keyExtractor={(item) => String(item.codigo)}
            contentContainerStyle={{ paddingBottom: 16 }}
            ItemSeparatorComponent={() => <View className="h-2" />}
            renderItem={({ item }) => {
              const members = item.clientes || [];
              const checked =
                members.length > 0
                  ? members.every((m) => Boolean(selectedMap[String(m.codigo)]))
                  : Boolean(selectedMap[`group:${item.codigo}`]);
              return (
                <Pressable
                  onPress={() => toggleGroup(item)}
                  className={cn(
                    'p-3.5 rounded-xl border flex-row items-center gap-3',
                    checked ? 'bg-brand-50 border-brand-300' : 'bg-white border-slate-200'
                  )}
                >
                  <CheckboxBox checked={checked} />
                  <View className="flex-1">
                    <Text className="text-sm font-sans-semibold text-slate-900" numberOfLines={1}>
                      {item.nome}
                    </Text>
                    <Text className="text-xs font-sans text-slate-500 mt-0.5">
                      {item.totalClientes || members.length || 0} empresa(s) vinculada(s)
                    </Text>
                  </View>
                </Pressable>
              );
            }}
          />
        )}
      </View>

      <View className="bg-white border-t border-slate-200 px-4 pt-3 pb-2 flex-row items-center gap-2.5">
        <Button variant="outline" size="md" className="flex-1" onPress={onCancel}>
          Cancelar
        </Button>
        <Button variant="primary" size="md" className="flex-1" onPress={handleConfirm}>
          {selectedIds.length > 0
            ? `Aplicar (${selectedIds.length})`
            : 'Todos os Cadastros'}
        </Button>
      </View>
    </View>
  );
};

const CheckboxBox: React.FC<{ checked: boolean }> = ({ checked }) => (
  <View
    className={cn(
      'w-5 h-5 rounded-md border items-center justify-center',
      checked ? 'bg-brand-600 border-brand-600' : 'bg-white border-slate-300'
    )}
  >
    {checked ? <Check size={13} color="#ffffff" strokeWidth={3} /> : null}
  </View>
);
