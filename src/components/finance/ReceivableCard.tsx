import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Barcode, Check, CheckCircle2, Eye } from 'lucide-react-native';
import { ReceivableItem } from '@/types/finance';
import { formatCurrency, formatDate } from '@/utils/formatters';
import { hasBoletoAvailable } from '@/utils/documentAvailability';
import { FEATURES } from '@/constants/features';
import { cn } from '@/utils/cn';

interface ReceivableCardProps {
  item: ReceivableItem;
  isSelected?: boolean;
  onToggleSelect?: (id: string) => void;
  onOpenDetails: (id: string) => void;
  onOpenBoleto: (item: ReceivableItem) => void;
  onOpenReceipt: (item: ReceivableItem) => void;
}

export const ReceivableCard: React.FC<ReceivableCardProps> = React.memo(
  ({
    item,
    isSelected = false,
    onToggleSelect,
    onOpenDetails,
    onOpenBoleto,
    onOpenReceipt,
  }) => {
    const isPaid = item.status === 'paid';
    const isOverdue = item.status === 'overdue';
    const isToday = !isPaid && item.daysOverdue === 0;
    const hasBoleto = hasBoletoAvailable(item);
    const docNumber = item.documentNumber || item.orderNumber || item.id;
    const canSelect = item.canPay && !isPaid && Boolean(onToggleSelect);

    return (
      <Pressable
        onPress={() => onOpenDetails(item.id)}
        className={cn(
          'bg-white rounded-xl border p-3 gap-2.5 shadow-xs active:bg-slate-50',
          isSelected ? 'border-brand-500 bg-brand-50/20' : 'border-slate-200'
        )}
      >
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-2 flex-1 min-w-0">
            <Pressable
              disabled={!canSelect}
              onPress={(e) => {
                e.stopPropagation();
                onToggleSelect?.(item.id);
              }}
              hitSlop={6}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: isSelected, disabled: !canSelect }}
              accessibilityLabel={`Selecionar ${item.documentType === 'invoice' ? 'fatura' : 'pedido'} ${docNumber}`}
              className={cn(
                'w-5 h-5 rounded border items-center justify-center shrink-0',
                isSelected
                  ? 'bg-brand-600 border-brand-600'
                  : canSelect
                  ? 'bg-white border-slate-300'
                  : 'bg-slate-100 border-slate-200 opacity-50'
              )}
            >
              {isSelected ? <Check size={12} color="#ffffff" strokeWidth={3} /> : null}
            </Pressable>

            <View className="flex-row items-center gap-1.5 flex-1 min-w-0">
              <Text
                className={cn(
                  'font-numeric-bold text-xs shrink-0',
                  isOverdue
                    ? 'text-red-700'
                    : isToday
                    ? 'text-amber-700'
                    : isPaid
                    ? 'text-slate-600'
                    : 'text-slate-900'
                )}
              >
                {docNumber}
              </Text>

              {item.documentType === 'invoice' ? (
                <View className="w-4 h-4 rounded border border-slate-200 items-center justify-center shrink-0">
                  <Text className="text-[9px] font-sans-bold text-slate-400 leading-none">
                    F
                  </Text>
                </View>
              ) : null}

              <Text className="text-slate-400 text-xs shrink-0">-</Text>
              <Text
                className="text-xs font-sans-semibold text-slate-700 flex-1"
                numberOfLines={1}
              >
                {item.company.name}
              </Text>
            </View>
          </View>

          <View className="flex-row items-center gap-1 shrink-0">
            {!isPaid && hasBoleto ? (
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  onOpenBoleto(item);
                }}
                hitSlop={4}
                accessibilityRole="button"
                accessibilityLabel="Visualizar boleto"
                className="w-7 h-7 rounded-md border border-slate-200 bg-slate-50 items-center justify-center active:bg-emerald-50"
              >
                <Barcode size={14} color="#059669" />
              </Pressable>
            ) : null}

            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onOpenDetails(item.id);
              }}
              hitSlop={4}
              accessibilityRole="button"
              accessibilityLabel="Visualizar detalhes"
              className="w-7 h-7 rounded-md border border-slate-200 bg-slate-50 items-center justify-center active:bg-indigo-50"
            >
              <Eye size={14} color="#4f46e5" />
            </Pressable>
          </View>
        </View>

        <View className="flex-row justify-between py-1.5 px-2.5 bg-slate-50 rounded-md border border-slate-100">
          <View>
            <Text className="text-[10px] uppercase font-sans-semibold text-slate-400 tracking-wider">
              Parcela
            </Text>
            <Text className="text-xs font-sans-semibold text-slate-800 mt-0.5">
              {item.installment}
            </Text>
          </View>

          <View className="items-end">
            <Text className="text-[10px] uppercase font-sans-semibold text-slate-400 tracking-wider">
              {isPaid ? 'Pagamento' : 'Vencimento'}
            </Text>
            <Text
              className={cn(
                'text-xs font-numeric-bold mt-0.5',
                isOverdue
                  ? 'text-red-700'
                  : isToday
                  ? 'text-amber-700'
                  : isPaid
                  ? 'text-emerald-800'
                  : 'text-slate-800'
              )}
            >
              {isPaid && item.paidAt
                ? formatDate(item.paidAt)
                : formatDate(item.dueDate)}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center justify-between gap-3 pt-0.5">
          <View>
            <Text className="text-[10px] uppercase font-sans-semibold text-slate-400 tracking-wider">
              Valor Total
            </Text>
            <Text
              className={cn(
                'text-lg font-numeric-bold tracking-tight leading-tight',
                isOverdue
                  ? 'text-red-600'
                  : isToday
                  ? 'text-amber-600'
                  : isPaid
                  ? 'text-emerald-700'
                  : 'text-slate-950'
              )}
            >
              {formatCurrency(
                isPaid ? item.paidAmount ?? item.totalAmount : item.totalAmount
              )}
            </Text>
          </View>

          {isPaid ? (
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onOpenReceipt(item);
              }}
              className="flex-row items-center justify-center gap-1.5 min-w-[78px] h-8 px-3 rounded-md border border-emerald-300 bg-emerald-50 active:bg-emerald-100"
            >
              <CheckCircle2 size={14} color="#047857" />
              <Text className="text-xs font-sans-semibold text-emerald-700">
                Recibo
              </Text>
            </Pressable>
          ) : (
            <Pressable
              disabled={!FEATURES.PAYMENT_GATEWAY_ENABLED}
              onPress={(e) => e.stopPropagation()}
              className={cn(
                'items-center justify-center min-w-[74px] h-8 px-3.5 rounded-md border',
                FEATURES.PAYMENT_GATEWAY_ENABLED
                  ? isOverdue
                    ? 'border-red-600 bg-transparent'
                    : isToday
                    ? 'border-amber-600 bg-transparent'
                    : 'border-brand-600 bg-transparent'
                  : 'bg-slate-100 border-slate-200 opacity-60'
              )}
            >
              <Text
                className={cn(
                  'text-xs font-sans-semibold',
                  FEATURES.PAYMENT_GATEWAY_ENABLED
                    ? isOverdue
                      ? 'text-red-600'
                      : isToday
                      ? 'text-amber-600'
                      : 'text-brand-600'
                    : 'text-slate-400'
                )}
              >
                Pagar
              </Text>
            </Pressable>
          )}
        </View>
      </Pressable>
    );
  }
);
