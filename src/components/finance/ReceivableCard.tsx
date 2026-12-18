import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Barcode, CheckCircle2, ChevronRight, FileText } from 'lucide-react-native';
import { ReceivableItem } from '@/types/finance';
import { formatCurrency, formatDate, formatDaysOverdue } from '@/utils/formatters';
import { hasBoletoAvailable } from '@/utils/documentAvailability';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/utils/cn';

interface ReceivableCardProps {
  item: ReceivableItem;
  onOpenDetails: (id: string) => void;
  onOpenBoleto: (item: ReceivableItem) => void;
  onOpenReceipt: (item: ReceivableItem) => void;
}

export const ReceivableCard: React.FC<ReceivableCardProps> = React.memo(
  ({ item, onOpenDetails, onOpenBoleto, onOpenReceipt }) => {
    const isPaid = item.status === 'paid';
    const isOverdue = item.status === 'overdue';
    const isToday = !isPaid && item.daysOverdue === 0;
    const hasBoleto = hasBoletoAvailable(item);
    const delayBadge = formatDaysOverdue(item.daysOverdue);
    const docLabel = item.documentType === 'invoice' ? 'Fat.' : 'Ped.';
    const docNumber = item.documentNumber || item.orderNumber || item.id;

    return (
      <Pressable
        onPress={() => onOpenDetails(item.id)}
        className={cn(
          'bg-white rounded-2xl border p-3.5 gap-2.5 active:bg-slate-50',
          isOverdue
            ? 'border-rose-200 bg-rose-50/15'
            : isToday
            ? 'border-amber-200 bg-amber-50/15'
            : 'border-slate-200'
        )}
      >
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-1.5 flex-1">
            <Text className="text-xs font-mono-medium text-slate-900">
              {docLabel} {docNumber}
            </Text>
            <Text className="text-slate-300">•</Text>
            <Text className="text-xs font-sans-semibold text-slate-700 flex-1" numberOfLines={1}>
              {item.company.name}
            </Text>
          </View>

          {isPaid ? (
            <Badge variant="success">Pago</Badge>
          ) : isOverdue ? (
            <Badge variant="danger">{delayBadge.label}</Badge>
          ) : isToday ? (
            <Badge variant="warning">Hoje</Badge>
          ) : (
            <Badge variant="neutral">A Vencer</Badge>
          )}
        </View>

        {item.clientName ? (
          <Text className="text-xs font-sans text-slate-500" numberOfLines={1}>
            {item.clientName}
          </Text>
        ) : null}

        <View className="flex-row items-end justify-between pt-0.5">
          <View className="gap-0.5">
            <Text className="text-[11px] font-sans text-slate-500">
              {isPaid ? 'Pago em' : 'Vencimento'}{' '}
              <Text className="font-numeric text-slate-700">
                {formatDate(isPaid && item.paidAt ? item.paidAt : item.dueDate)}
              </Text>
              {' • '}Parc. <Text className="font-numeric text-slate-700">{item.installment}</Text>
            </Text>

            {!isPaid && (item.penaltyAmount > 0 || item.interestAmount > 0) ? (
              <Text className="text-[11px] font-numeric text-rose-600">
                Multa/Juros: {formatCurrency((item.penaltyAmount || 0) + (item.interestAmount || 0))}
              </Text>
            ) : null}
          </View>

          <Text
            className={cn(
              'text-base font-numeric-bold',
              isPaid ? 'text-emerald-700' : isOverdue ? 'text-rose-700' : 'text-slate-900'
            )}
          >
            {formatCurrency(isPaid ? item.paidAmount ?? item.totalAmount : item.totalAmount)}
          </Text>
        </View>

        <View className="flex-row items-center justify-end gap-2 pt-2 border-t border-slate-100">
          {!isPaid && hasBoleto ? (
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onOpenBoleto(item);
              }}
              className="flex-row items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 active:bg-emerald-100"
            >
              <Barcode size={15} color="#059669" />
              <Text className="text-xs font-sans-semibold text-emerald-700">
                Ver Boleto
              </Text>
            </Pressable>
          ) : null}

          {isPaid ? (
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onOpenReceipt(item);
              }}
              className="flex-row items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 active:bg-emerald-100"
            >
              <CheckCircle2 size={15} color="#059669" />
              <Text className="text-xs font-sans-semibold text-emerald-700">
                Comprovante
              </Text>
            </Pressable>
          ) : null}

          <Pressable
            onPress={() => onOpenDetails(item.id)}
            className="flex-row items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 active:bg-slate-200"
          >
            <FileText size={14} color="#334155" />
            <Text className="text-xs font-sans-semibold text-slate-700">Detalhes</Text>
            <ChevronRight size={13} color="#64748b" />
          </Pressable>
        </View>
      </Pressable>
    );
  }
);
