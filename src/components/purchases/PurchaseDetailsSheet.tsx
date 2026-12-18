import React from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Barcode, CheckCircle2, X } from 'lucide-react-native';
import { PurchaseOrder } from '@/types/purchases';
import { usePurchaseDetails } from '@/hooks/usePurchases';
import { formatCurrency, formatDate } from '@/utils/formatters';
import { AuthenticatedProductImage } from '@/components/common/AuthenticatedProductImage';
import { Badge } from '@/components/ui/Badge';

interface PurchaseDetailsSheetProps {
  order: PurchaseOrder | null;
  onClose: () => void;
}

export const PurchaseDetailsSheet: React.FC<PurchaseDetailsSheetProps> = ({
  order,
  onClose,
}) => {
  const router = useRouter();
  const detailQuery = usePurchaseDetails(order?.id || order?.ordem || null);
  const fullOrder = detailQuery.data || order;

  return (
    <Modal
      visible={Boolean(order)}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView className="flex-1 bg-slate-50">
        <View className="bg-white border-b border-slate-200 px-4 py-3.5 flex-row items-center justify-between">
          <View className="flex-1 pr-3">
            <Text className="text-base font-sans-bold text-slate-900">
              Pedido #{fullOrder?.ordem}
            </Text>
            <Text className="text-xs font-sans text-slate-500 mt-0.5" numberOfLines={1}>
              {fullOrder?.empresaNome || 'PalmasTec'} •{' '}
              {fullOrder?.dataOrdem ? formatDate(fullOrder.dataOrdem) : ''}
            </Text>
          </View>
          <Pressable onPress={onClose} hitSlop={10} className="p-1.5 rounded-lg bg-slate-100">
            <X size={18} color="#475569" />
          </Pressable>
        </View>

        <ScrollView className="flex-1 p-4" contentContainerStyle={{ gap: 12, paddingBottom: 32 }}>
          {fullOrder ? (
            <>
              <View className="bg-white rounded-2xl border border-slate-200 p-4 gap-2">
                <Text className="text-xs font-sans text-slate-500">Cliente</Text>
                <Text className="text-sm font-sans-bold text-slate-900">
                  {fullOrder.clienteNome || 'Cliente'}
                </Text>
                {fullOrder.vendedorNome ? (
                  <Text className="text-xs font-sans text-slate-600">
                    Vendedor: {fullOrder.vendedorNome}
                  </Text>
                ) : null}
                <View className="flex-row items-center justify-between border-t border-slate-100 pt-2.5 mt-1">
                  <Text className="text-xs font-sans text-slate-500">Valor Total</Text>
                  <Text className="text-lg font-numeric-bold text-brand-700">
                    {formatCurrency(fullOrder.valorTotal)}
                  </Text>
                </View>
              </View>

              {detailQuery.isLoading ? (
                <View className="py-6 items-center">
                  <ActivityIndicator size="small" color="#2563eb" />
                </View>
              ) : null}

              <View className="bg-white rounded-2xl border border-slate-200 p-4 gap-3">
                <Text className="text-xs font-sans-bold text-slate-500 uppercase tracking-wider">
                  Itens ({fullOrder.itens?.length ?? 0})
                </Text>
                {!fullOrder.itens || fullOrder.itens.length === 0 ? (
                  <Text className="text-xs font-sans text-slate-500 py-3 text-center">
                    Nenhum item detalhado retornado para este pedido.
                  </Text>
                ) : (
                  fullOrder.itens.map((it, idx) => (
                    <View
                      key={`${it.produtoId}-${idx}`}
                      className="flex-row items-center gap-3 py-2 border-b border-slate-100 last:border-b-0"
                    >
                      <AuthenticatedProductImage imagePath={it.produtoImagemUrl} size={44} />
                      <View className="flex-1">
                        <Text className="text-xs font-sans-semibold text-slate-900" numberOfLines={2}>
                          {it.descricao}
                        </Text>
                        <Text className="text-[11px] font-numeric text-slate-500 mt-0.5">
                          {it.quantidade} {it.unidadeMedida || it.unidade || 'UN'} ×{' '}
                          {formatCurrency(it.precoUnitario)}
                        </Text>
                      </View>
                      <Text className="text-xs font-numeric-bold text-slate-900">
                        {formatCurrency(it.valorTotal)}
                      </Text>
                    </View>
                  ))
                )}
              </View>

              {fullOrder.parcelas && fullOrder.parcelas.length > 0 ? (
                <View className="bg-white rounded-2xl border border-slate-200 p-4 gap-2.5">
                  <Text className="text-xs font-sans-bold text-slate-500 uppercase tracking-wider">
                    Parcelas Vinculadas ({fullOrder.parcelas.length})
                  </Text>
                  {fullOrder.parcelas.map((p) => {
                    const isPaid = p.status === 'Pago';
                    const isOverdue = p.status === 'Vencido';
                    const hasBoleto = Boolean(p.linhaDigitavel || p.codigoBarras);
                    return (
                      <View
                        key={String(p.parcelaId)}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-200 gap-2"
                      >
                        <View className="flex-row items-center justify-between">
                          <Text className="text-xs font-sans-bold text-slate-900">
                            Parcela {p.numeroParcela} • Venc. {formatDate(p.vencimento)}
                          </Text>
                          <Badge
                            variant={isPaid ? 'success' : isOverdue ? 'danger' : 'warning'}
                          >
                            {p.status}
                          </Badge>
                        </View>
                        <View className="flex-row items-center justify-between">
                          <Text className="text-sm font-numeric-bold text-slate-900">
                            {formatCurrency(p.valor)}
                          </Text>
                          {isPaid ? (
                            <Pressable
                              onPress={() => {
                                onClose();
                                router.push(`/documents/receipt/${p.parcelaId}`);
                              }}
                              className="flex-row items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200"
                            >
                              <CheckCircle2 size={13} color="#059669" />
                              <Text className="text-[11px] font-sans-semibold text-emerald-700">
                                Comprovante
                              </Text>
                            </Pressable>
                          ) : hasBoleto ? (
                            <Pressable
                              onPress={() => {
                                onClose();
                                router.push(`/documents/boleto/${p.parcelaId}`);
                              }}
                              className="flex-row items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200"
                            >
                              <Barcode size={13} color="#059669" />
                              <Text className="text-[11px] font-sans-semibold text-emerald-700">
                                Ver Boleto
                              </Text>
                            </Pressable>
                          ) : null}
                        </View>
                      </View>
                    );
                  })}
                </View>
              ) : null}
            </>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};
