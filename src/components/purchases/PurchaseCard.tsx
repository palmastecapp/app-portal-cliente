import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Calendar, CreditCard, Eye, Package, User } from 'lucide-react-native';
import { PurchaseOrder } from '@/types/purchases';
import { formatCurrency, formatDate } from '@/utils/formatters';
import { cn } from '@/utils/cn';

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
  const isPago = isFinalizada && !hasPendente;

  let badgeLabel = 'Em Aberto';
  let badgeBg = 'bg-amber-50 border-amber-200';
  let badgeText = 'text-amber-700';

  if (hasAtraso) {
    badgeLabel = 'Atrasado';
    badgeBg = 'bg-red-50 border-red-200';
    badgeText = 'text-red-700';
  } else if (hasPendente) {
    badgeLabel = 'A Pagar';
    badgeBg = 'bg-blue-50 border-blue-200';
    badgeText = 'text-blue-700';
  } else if (isPago) {
    badgeLabel = 'Pago';
    badgeBg = 'bg-emerald-50 border-emerald-200';
    badgeText = 'text-emerald-700';
  }

  const totalItens = item.itens?.length ?? 0;
  const totalUnidades = item.itens?.reduce((acc, i) => acc + (i.quantidade || 0), 0) ?? 0;

  return (
    <Pressable
      onPress={() => onPress(item)}
      className={cn(
        'bg-white rounded-xl border p-3.5 gap-2.5 shadow-xs active:bg-slate-50',
        hasAtraso ? 'border-red-200 bg-red-50/10' : 'border-slate-200'
      )}
    >
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-row items-center gap-1.5 flex-1 min-w-0">
          <Text className="font-numeric-bold text-sm text-slate-900 shrink-0">
            {item.ordem}
          </Text>
          <Text className="text-slate-400 text-xs shrink-0">-</Text>
          <Text
            className="text-xs font-sans-semibold text-slate-700 flex-1"
            numberOfLines={1}
          >
            {item.empresaNome || 'PalmasTec'}
          </Text>
        </View>

        <View className={cn('px-2 py-0.5 rounded border shrink-0', badgeBg)}>
          <Text className={cn('text-[11px] font-sans-semibold', badgeText)}>
            {badgeLabel}
          </Text>
        </View>
      </View>

      <View className="gap-1.5 pt-0.5">
        <View className="flex-row items-center gap-3">
          <View className="flex-row items-center gap-1.5 flex-1 min-w-0">
            <Calendar size={14} color="#94a3b8" />
            <Text className="text-xs font-numeric text-slate-600" numberOfLines={1}>
              {item.dataOrdem ? formatDate(item.dataOrdem) : 'Sem data'}
            </Text>
          </View>

          <View className="flex-row items-center gap-1.5 flex-1 min-w-0">
            <User size={14} color="#94a3b8" />
            <Text className="text-xs font-sans text-slate-600 flex-1" numberOfLines={1}>
              {item.vendedorNome || 'Vendedor'}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center gap-1.5 min-w-0">
          <CreditCard size={14} color="#94a3b8" />
          <Text className="text-[11px] font-sans-medium text-slate-600 flex-1" numberOfLines={1}>
            {item.condicaoPagamentoNome || item.especieNome || 'À vista'}
            {parcelas.length > 0 ? (
              <Text className="text-slate-500 font-numeric">
                {` • ${parcelas.length}x de ${formatCurrency(parcelas[0].valor)}`}
              </Text>
            ) : null}
          </Text>
        </View>
      </View>

      {totalItens > 0 ? (
        <View className="bg-slate-50 rounded-md p-2.5 border border-slate-100 flex-row justify-between items-center">
          <View className="flex-row items-center gap-1.5">
            <Package size={14} color="#64748b" />
            <Text className="font-sans-semibold text-sm text-slate-800">
              {totalItens} {totalItens === 1 ? 'produto' : 'produtos'}
            </Text>
          </View>
          <Text className="text-[11px] text-slate-500 font-numeric">
            {totalUnidades} unidades
          </Text>
        </View>
      ) : null}

      <View className="flex-row items-center justify-between pt-2 border-t border-slate-100">
        <View>
          <Text className="text-[10px] text-slate-400 font-sans-medium uppercase tracking-wider">
            Valor Total
          </Text>
          <Text
            className={cn(
              'text-base font-numeric-bold tracking-tight leading-tight',
              hasAtraso
                ? 'text-red-600'
                : isPago
                ? 'text-emerald-700'
                : 'text-slate-950'
            )}
          >
            {formatCurrency(item.valorTotal)}
          </Text>
        </View>

        <Pressable
          onPress={(e) => {
            e.stopPropagation();
            onPress(item);
          }}
          className="h-8 px-3 flex-row items-center gap-1.5 bg-blue-50 rounded-md active:bg-blue-100"
        >
          <Eye size={14} color="#2563eb" />
          <Text className="text-xs font-sans-semibold text-brand-600">Detalhes</Text>
        </Pressable>
      </View>
    </Pressable>
  );
});
