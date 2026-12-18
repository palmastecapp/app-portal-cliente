import React, { useState } from 'react';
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
import {
  Barcode,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  QrCode,
  X,
} from 'lucide-react-native';
import { useReceivableDetails } from '@/hooks/useFinance';
import { formatCurrency, formatDate } from '@/utils/formatters';
import { formatCpfCnpj } from '@/utils/masks';
import { formatDigitableLine } from '@/utils/barcodeUtils';
import { copyWithHaptic } from '@/utils/shareUtils';
import { downloadAndShareAuthFile } from '@/utils/platformFile';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { AuthenticatedProductImage } from '@/components/common/AuthenticatedProductImage';
import { toast } from '@/components/ui/ToastHost';
import { cn } from '@/utils/cn';

interface ReceivableDetailsSheetProps {
  receivableId: string | null;
  onClose: () => void;
}

export const ReceivableDetailsSheet: React.FC<ReceivableDetailsSheetProps> = ({
  receivableId,
  onClose,
}) => {
  const router = useRouter();
  const { data: details, isLoading, isError } = useReceivableDetails(receivableId);
  const [tab, setTab] = useState<'parcela' | 'vinculadas' | 'anexos'>('parcela');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const handleDownloadAttachment = async (att: { id: string; url: string; name: string; type: string }) => {
    setDownloadingId(att.id);
    try {
      const mime =
        att.type === 'pdf'
          ? 'application/pdf'
          : att.type === 'xml'
          ? 'application/xml'
          : att.type === 'image'
          ? 'image/jpeg'
          : 'application/octet-stream';
      await downloadAndShareAuthFile(att.url, att.name, mime);
    } catch {
      toast.error('Não foi possível baixar o anexo.');
    } finally {
      setDownloadingId(null);
    }
  };

  const inst = details?.installment;
  const isPaid = inst?.situation === 'PAGA';
  const digitableLine = inst?.barcode ? formatDigitableLine(inst.barcode, inst.barcode) : '';

  return (
    <Modal
      visible={Boolean(receivableId)}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView className="flex-1 bg-slate-50">
        <View className="bg-white border-b border-slate-200 px-4 py-3.5 flex-row items-center justify-between">
          <View className="flex-1 pr-3">
            <Text className="text-base font-sans-bold text-slate-900" numberOfLines={1}>
              Detalhes do Título
            </Text>
            {details ? (
              <Text className="text-xs font-sans text-slate-500 mt-0.5" numberOfLines={1}>
                {details.header.order.type === 'invoice' ? 'Fatura' : 'Pedido'}{' '}
                {details.header.order.orderNumber} • Parcela {details.installment.installmentNumber}
              </Text>
            ) : null}
          </View>
          <Pressable onPress={onClose} hitSlop={10} className="p-1.5 rounded-lg bg-slate-100">
            <X size={18} color="#475569" />
          </Pressable>
        </View>

        {isLoading ? (
          <View className="flex-1 items-center justify-center gap-2">
            <ActivityIndicator size="large" color="#2563eb" />
            <Text className="text-xs font-sans text-slate-500">Carregando dados do ERP...</Text>
          </View>
        ) : isError || !details ? (
          <View className="flex-1 items-center justify-center p-6 gap-3">
            <Text className="text-sm font-sans-semibold text-slate-800 text-center">
              Não foi possível carregar os detalhes deste título.
            </Text>
            <Button variant="outline" size="sm" onPress={onClose}>
              Fechar
            </Button>
          </View>
        ) : (
          <>
            <View className="bg-white px-4 py-2.5 border-b border-slate-200 flex-row gap-2">
              {(
                [
                  { id: 'parcela', label: 'Parcela' },
                  {
                    id: 'vinculadas',
                    label: `Pedido (${details.linkedInstallments.length})`,
                  },
                  { id: 'anexos', label: `Anexos (${details.attachments.length})` },
                ] as const
              ).map((t) => (
                <Pressable
                  key={t.id}
                  onPress={() => setTab(t.id)}
                  className={cn(
                    'flex-1 py-2 rounded-xl items-center',
                    tab === t.id ? 'bg-brand-50 border border-brand-200' : 'bg-slate-50'
                  )}
                >
                  <Text
                    className={cn(
                      'text-xs font-sans-semibold',
                      tab === t.id ? 'text-brand-700' : 'text-slate-600'
                    )}
                  >
                    {t.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <ScrollView className="flex-1 p-4" contentContainerStyle={{ gap: 12, paddingBottom: 32 }}>
              {tab === 'parcela' ? (
                <>
                  <View className="bg-white rounded-2xl border border-slate-200 p-4 gap-3">
                    <View className="flex-row items-center justify-between">
                      <View className="flex-1">
                        <Text className="text-xs font-sans text-slate-500">Empresa Credora</Text>
                        <Text className="text-sm font-sans-bold text-slate-900 mt-0.5">
                          {details.installment.company.legalName}
                        </Text>
                      </View>
                      <Badge
                        variant={
                          isPaid
                            ? 'success'
                            : inst?.situation === 'VENCIDA'
                            ? 'danger'
                            : 'warning'
                        }
                      >
                        {inst?.situation || 'ABERTA'}
                      </Badge>
                    </View>

                    <View className="border-t border-slate-100 pt-3 gap-1">
                      <Text className="text-xs font-sans text-slate-500">Cliente / Sacado</Text>
                      <Text className="text-sm font-sans-semibold text-slate-900">
                        {details.header.customer.name}
                      </Text>
                      {details.header.customer.document ? (
                        <Text className="text-xs font-mono text-slate-500">
                          {formatCpfCnpj(details.header.customer.document)}
                        </Text>
                      ) : null}
                    </View>

                    <View className="border-t border-slate-100 pt-3 flex-row justify-between">
                      <View>
                        <Text className="text-xs font-sans text-slate-500">Vencimento</Text>
                        <Text className="text-sm font-numeric-bold text-slate-900 mt-0.5">
                          {formatDate(details.installment.dueDate)}
                        </Text>
                      </View>
                      <View className="items-end">
                        <Text className="text-xs font-sans text-slate-500">
                          {isPaid ? 'Valor Pago' : 'Valor Atualizado'}
                        </Text>
                        <Text className="text-base font-numeric-bold text-brand-700 mt-0.5">
                          {formatCurrency(
                            isPaid
                              ? details.installment.financialSummary.receivedTotal ??
                                  details.installment.financialSummary.originalAmount
                              : details.installment.financialSummary.originalAmount +
                                  (details.installment.financialSummary.penaltyAmount || 0) +
                                  (details.installment.financialSummary.interestAmount || 0) +
                                  (details.installment.financialSummary.additionalAmount || 0) -
                                  (details.installment.financialSummary.discountAmount || 0)
                          )}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View className="bg-white rounded-2xl border border-slate-200 p-4 gap-2.5">
                    <Text className="text-xs font-sans-bold text-slate-500 uppercase tracking-wider">
                      Composição Financeira
                    </Text>
                    <Row label="Valor Original" value={formatCurrency(details.installment.financialSummary.originalAmount)} />
                    {(details.installment.financialSummary.penaltyAmount || 0) > 0 ? (
                      <Row
                        label="Multa"
                        value={`+ ${formatCurrency(details.installment.financialSummary.penaltyAmount)}`}
                        danger
                      />
                    ) : null}
                    {(details.installment.financialSummary.interestAmount || 0) > 0 ? (
                      <Row
                        label="Juros"
                        value={`+ ${formatCurrency(details.installment.financialSummary.interestAmount)}`}
                        danger
                      />
                    ) : null}
                    {(details.installment.financialSummary.discountAmount || 0) > 0 ? (
                      <Row
                        label="Desconto"
                        value={`- ${formatCurrency(details.installment.financialSummary.discountAmount)}`}
                        success
                      />
                    ) : null}
                    <Row label="Banco / Espécie" value={`${details.installment.bank} (${details.installment.species})`} />
                    {details.installment.ourNumber ? (
                      <Row label="Nosso Número" value={details.installment.ourNumber} mono />
                    ) : null}
                  </View>

                  {!isPaid && digitableLine ? (
                    <View className="bg-white rounded-2xl border border-slate-200 p-4 gap-2.5">
                      <Text className="text-xs font-sans-bold text-slate-700">
                        Linha Digitável do Boleto
                      </Text>
                      <Text className="text-xs font-mono text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200">
                        {digitableLine}
                      </Text>
                      <Button
                        variant="outline"
                        size="sm"
                        leftIcon={<Copy size={14} color="#2563eb" />}
                        onPress={async () => {
                          await copyWithHaptic(digitableLine);
                          toast.success('Linha digitável copiada!');
                        }}
                      >
                        Copiar Linha Digitável
                      </Button>
                    </View>
                  ) : null}

                  {!isPaid && details.installment.pixCopyPaste ? (
                    <View className="bg-white rounded-2xl border border-emerald-200 p-4 gap-2.5">
                      <View className="flex-row items-center gap-2">
                        <QrCode size={16} color="#059669" />
                        <Text className="text-xs font-sans-bold text-emerald-900">
                          PIX Copia e Cola do Boleto
                        </Text>
                      </View>
                      <Button
                        variant="primary"
                        size="sm"
                        leftIcon={<Copy size={14} color="#ffffff" />}
                        onPress={async () => {
                          await copyWithHaptic(details.installment.pixCopyPaste);
                          toast.success('Código PIX copiado!');
                        }}
                      >
                        Copiar Código PIX
                      </Button>
                    </View>
                  ) : null}

                  <View className="gap-2 pt-1">
                    {!isPaid && (details.installment.barcode || details.installment.ourNumber) ? (
                      <Button
                        variant="primary"
                        size="lg"
                        leftIcon={<Barcode size={18} color="#ffffff" />}
                        onPress={() => {
                          const targetId = details.installment.id;
                          onClose();
                          router.push(`/documents/boleto/${targetId}`);
                        }}
                      >
                        Abrir Boleto Completo
                      </Button>
                    ) : null}

                    {isPaid ? (
                      <Button
                        variant="primary"
                        size="lg"
                        leftIcon={<CheckCircle2 size={18} color="#ffffff" />}
                        onPress={() => {
                          const targetId = details.installment.id;
                          onClose();
                          router.push(`/documents/receipt/${targetId}`);
                        }}
                      >
                        Ver Comprovante de Quitação
                      </Button>
                    ) : null}
                  </View>
                </>
              ) : null}

              {tab === 'vinculadas' ? (
                <>
                  <View className="bg-white rounded-2xl border border-slate-200 p-4 gap-2">
                    <Text className="text-xs font-sans-bold text-slate-500 uppercase tracking-wider">
                      Parcelas do Pedido ({details.linkedInstallments.length})
                    </Text>
                    {details.linkedInstallments.map((lk) => (
                      <View
                        key={lk.id}
                        className={cn(
                          'flex-row items-center justify-between py-2.5 border-b border-slate-100 last:border-b-0',
                          lk.isCurrent && 'bg-brand-50/50 -mx-2 px-2 rounded-lg'
                        )}
                      >
                        <View className="flex-1">
                          <Text className="text-xs font-sans-semibold text-slate-900">
                            Parcela {lk.installment} • {lk.company?.name}
                          </Text>
                          <Text className="text-[11px] font-numeric text-slate-500 mt-0.5">
                            Venc. {formatDate(lk.dueDate)}
                          </Text>
                        </View>
                        <View className="items-end gap-1">
                          <Text className="text-xs font-numeric-bold text-slate-900">
                            {formatCurrency(lk.totalAmount ?? lk.amount)}
                          </Text>
                          <Badge
                            variant={
                              lk.status === 'paid'
                                ? 'success'
                                : lk.status === 'overdue'
                                ? 'danger'
                                : 'warning'
                            }
                          >
                            {lk.status === 'paid'
                              ? 'Pago'
                              : lk.status === 'overdue'
                              ? 'Vencido'
                              : 'A Vencer'}
                          </Badge>
                        </View>
                      </View>
                    ))}
                  </View>

                  {details.orderItems && details.orderItems.length > 0 ? (
                    <View className="bg-white rounded-2xl border border-slate-200 p-4 gap-3">
                      <Text className="text-xs font-sans-bold text-slate-500 uppercase tracking-wider">
                        Itens da Compra ({details.orderItems.length})
                      </Text>
                      {details.orderItems.map((it, idx) => (
                        <View
                          key={`${it.produtoId}-${idx}`}
                          className="flex-row items-center gap-3 py-2 border-b border-slate-100 last:border-b-0"
                        >
                          <AuthenticatedProductImage imagePath={it.produtoImagemUrl} size={42} />
                          <View className="flex-1">
                            <Text className="text-xs font-sans-semibold text-slate-900" numberOfLines={2}>
                              {it.descricao}
                            </Text>
                            <Text className="text-[11px] font-numeric text-slate-500 mt-0.5">
                              {it.quantidade} {it.unidade || it.unidadeMedida || 'UN'} ×{' '}
                              {formatCurrency(it.precoUnitario)}
                            </Text>
                          </View>
                          <Text className="text-xs font-numeric-bold text-slate-900">
                            {formatCurrency(it.valorTotal)}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                </>
              ) : null}

              {tab === 'anexos' ? (
                <View className="bg-white rounded-2xl border border-slate-200 p-4 gap-2.5">
                  {details.attachments.length === 0 ? (
                    <Text className="text-xs font-sans text-slate-500 text-center py-6">
                      Nenhum anexo disponível para este título.
                    </Text>
                  ) : (
                    details.attachments.map((att) => (
                      <View
                        key={att.id}
                        className="flex-row items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200"
                      >
                        <View className="flex-row items-center gap-2.5 flex-1">
                          <FileText size={18} color="#2563eb" />
                          <View className="flex-1">
                            <Text className="text-xs font-sans-semibold text-slate-900" numberOfLines={1}>
                              {att.name}
                            </Text>
                            <Text className="text-[11px] font-sans text-slate-500">{att.size}</Text>
                          </View>
                        </View>
                        <Button
                          variant="outline"
                          size="sm"
                          isLoading={downloadingId === att.id}
                          leftIcon={<Download size={14} color="#2563eb" />}
                          onPress={() => handleDownloadAttachment(att)}
                        >
                          Abrir
                        </Button>
                      </View>
                    ))
                  )}
                </View>
              ) : null}
            </ScrollView>
          </>
        )}
      </SafeAreaView>
    </Modal>
  );
};

const Row: React.FC<{
  label: string;
  value: string;
  danger?: boolean;
  success?: boolean;
  mono?: boolean;
}> = ({ label, value, danger, success, mono }) => (
  <View className="flex-row items-center justify-between gap-3 py-1">
    <Text className="text-xs font-sans text-slate-500">{label}</Text>
    <Text
      className={cn(
        'text-xs font-numeric-bold text-right flex-1',
        mono && 'font-mono-medium',
        danger ? 'text-rose-600' : success ? 'text-emerald-600' : 'text-slate-900'
      )}
      numberOfLines={1}
    >
      {value}
    </Text>
  </View>
);
