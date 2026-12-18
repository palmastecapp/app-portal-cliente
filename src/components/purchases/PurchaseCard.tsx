import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Calendar, ChevronRight, Package, User } from 'lucide-react-native';
import { PurchaseOrder } from '@/types/purchases';
import { formatCurrency, formatDate } from '@/utils/formatters';
import { Badge } from '@/components/ui/Badge';

interface PurchaseCardProps {
  item: PurchaseOrder;
  onPress: (item: PurchaseOrder) => void;
}

export const PurchaseCard: React.FC<PurchaseCardProps> = React.memo(({ item, onPress }) => {
  const isFinalizada = item.status === 'F';
  const parcelas = item.parcelas || [];
  const hasAtraso = isFinalizada && parcelas.some((p) => p.status === 'Vencido');
  const hasPendente =
    isFinalizada && parcelas.some((p) => p.status === 'Vencido' || p.status === 'A Vencer');

  let badgeLabel = 'Em Aberto';
  let badgeVariant: 'warning' | 'danger' | 'brand' | 'success' = 'warning';

  if (hasAtraso) {
    badgeLabel = 'Atrasado';
    badgeVariant = 'danger';
  } else if (hasPendente) {
    badgeLabel = 'A Pagar';
    badgeVariant = 'brand';
  } else if (isFinalizada) {
    badgeLabel = 'Finalizado';
    badgeVariant = 'success';
  }

  const totalUnidades = item.itens?.reduce((acc, i) => acc + (i.quantidade || 0), 0) ?? 0;

  return (
    <Pressable
      onPress={() => onPress(item)}
      className="bg-white rounded-2xl border border-slate-200 p-3.5 gap-2.5 active:bg-slate-50"
    >
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-row items-center gap-1.5 flex-1">
          <Text className="text-sm font-mono-medium text-slate-900">
            #{item.ordem}
          </Text>
          {item.empresaNome ? (
            <>
              <Text className="text-slate-300">•</Text>
              <Text className="text-xs font-sans-semibold text-slate-700 flex-1" numberOfLines={1}>
                {item.empresaNome}
              </Text>
            </>
          ) : null}
        </View>
        <Badge variant={badgeVariant}>{badgeLabel}</Badge>
      </View>

      {item.clienteNome ? (
        <Text className="text-xs font-sans text-slate-600" numberOfLines={1}>
          {item.clienteNome}
        </Text>
      ) : null}

      <View className="flex-row items-center gap-4">
        <View className="flex-row items-center gap-1.5">
          <Calendar size={13} color="#64748b" />
          <Text className="text-xs font-numeric text-slate-600">
            {item.dataOrdem ? formatDate(item.dataOrdem) : 'Sem data'}
          </Text>
        </View>
        {item.vendedorNome ? (
          <View className="flex-row items-center gap-1.5 flex-1">
            <User size={13} color="#64748b" />
            <Text className="text-xs font-sans text-slate-600 flex-1" numberOfLines={1}>
              {item.vendedorNome}
            </Text>
          </View>
        ) : null}
      </View>

      <View className="flex-row items-center justify-between pt-2 border-t border-slate-100">
        <View className="flex-row items-center gap-1.5">
          <Package size={14} color="#64748b" />
          <Text className="text-xs font-numeric text-slate-600">
            {item.itens?.length ?? 0} item(ns) • {totalUnidades} un.
          </Text>
        </View>

        <View className="flex-row items-center gap-1">
          <Text className="text-base font-numeric-bold text-slate-900">
            {formatCurrency(item.valorTotal)}
          </Text>
          <ChevronRight size={15} color="#64748b" />
        </View>
      </View>
    </Pressable>
  );
});
