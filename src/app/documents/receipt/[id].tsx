import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  MessageSquare,
  Share2,
  ShieldCheck,
} from 'lucide-react-native';
import { useReceivableDetails } from '@/hooks/useFinance';
import { formatCurrency, formatDate } from '@/utils/formatters';
import { formatCpfCnpj } from '@/utils/masks';
import { buildReceiptShareText, openWhatsAppText, shareTextNative } from '@/utils/shareUtils';
import { Button } from '@/components/ui/Button';
import { toast } from '@/components/ui/ToastHost';

export default function ReceiptDocumentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data: details, isLoading, isError } = useReceivableDetails(id || null);
  const [printing, setPrinting] = useState(false);

  const inst = details?.installment;
  const header = details?.header;

  const cleanId = (id || '').replace(/[^a-zA-Z0-9]/g, '').slice(-8).toUpperCase() || '000001';
  const datePart = (inst?.paymentDate || inst?.dueDate || '').replace(/\D/g, '').slice(0, 8);
  const authCode = `AUT-HSOFT-${cleanId}-${datePart || '2026'}`;

  const docLabel = header?.order.type === 'invoice' ? 'Fatura' : 'Pedido';
  const docNumber = header?.order.orderNumber || id || '';
  const totalPaid =
    inst?.financialSummary.receivedTotal ?? inst?.financialSummary.originalAmount ?? 0;

  const sharePayload = details
    ? buildReceiptShareText({
        authCode,
        companyName: inst?.company.legalName || 'PalmasTec',
        customerName: header?.customer.name || 'Cliente',
        docLabel,
        docNumber,
        installment: inst?.installmentNumber || '1 de 1',
        totalPaid: formatCurrency(totalPaid),
        paymentDate: formatDate(inst?.paymentDate || inst?.dueDate),
        paymentMethod: inst?.paymentMethod,
      })
    : '';

  const handleExportPdf = async () => {
    if (!details || !inst || !header) return;
    setPrinting(true);
    try {
      const html = `
        <html>
          <body style="font-family: -apple-system, sans-serif; padding: 32px; color: #0f172a;">
            <h2 style="margin:0 0 4px;">Comprovante de Quitação</h2>
            <p style="margin:0 0 20px; color:#475569; font-size:13px;">${inst.company.legalName}</p>
            <div style="border:1px solid #cbd5e1; border-radius:12px; padding:16px; margin-bottom:16px;">
              <p style="margin:4px 0; font-size:13px;"><strong>Autenticação:</strong> ${authCode}</p>
              <p style="margin:4px 0; font-size:13px;"><strong>Cliente:</strong> ${header.customer.name} (${formatCpfCnpj(header.customer.document)})</p>
              <p style="margin:4px 0; font-size:13px;"><strong>Documento:</strong> ${docLabel} ${docNumber} • Parcela ${inst.installmentNumber}</p>
              <p style="margin:4px 0; font-size:13px;"><strong>Data do Pagamento:</strong> ${formatDate(inst.paymentDate || inst.dueDate)}</p>
              <p style="margin:4px 0; font-size:13px;"><strong>Meio de Quitação:</strong> ${inst.paymentMethod || inst.species}</p>
            </div>
            <h3 style="margin:0; font-size:18px; color:#047857;">Valor Liquidado: ${formatCurrency(totalPaid)}</h3>
          </body>
        </html>
      `;
      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'application/pdf' });
      }
    } catch {
      toast.error('Não foi possível gerar o PDF do comprovante.');
    } finally {
      setPrinting(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <View className="bg-white border-b border-slate-200 px-4 py-3 flex-row items-center justify-between">
        <Pressable
          onPress={() => router.back()}
          className="flex-row items-center gap-1.5 py-1 pr-3"
          hitSlop={8}
        >
          <ArrowLeft size={20} color="#1e293b" />
          <Text className="text-sm font-sans-bold text-slate-900">Comprovante</Text>
        </Pressable>

        {details ? (
          <Pressable
            onPress={() => shareTextNative('Comprovante de Quitação', sharePayload)}
            className="p-2 rounded-xl bg-slate-100 active:bg-slate-200"
          >
            <Share2 size={18} color="#334155" />
          </Pressable>
        ) : null}
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center gap-2">
          <ActivityIndicator size="large" color="#2563eb" />
          <Text className="text-xs font-sans text-slate-500">Carregando comprovante...</Text>
        </View>
      ) : isError || !details || !inst || !header ? (
        <View className="flex-1 items-center justify-center p-6 gap-3">
          <Text className="text-sm font-sans-semibold text-slate-800 text-center">
            Não foi possível carregar este comprovante.
          </Text>
          <Button variant="outline" size="sm" onPress={() => router.back()}>
            Voltar
          </Button>
        </View>
      ) : (
        <ScrollView className="flex-1 p-4" contentContainerStyle={{ gap: 14, paddingBottom: 32 }}>
          <View className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 items-center gap-2">
            <View className="w-12 h-12 rounded-full bg-emerald-100 items-center justify-center">
              <CheckCircle2 size={28} color="#059669" />
            </View>
            <Text className="text-sm font-sans-bold text-emerald-900">
              Título Liquidado
            </Text>
            <Text className="text-2xl font-numeric-bold text-emerald-700">
              {formatCurrency(totalPaid)}
            </Text>
            <Text className="text-xs font-numeric text-emerald-800">
              Pago em {formatDate(inst.paymentDate || inst.dueDate)}
            </Text>
          </View>

          <View className="bg-white rounded-2xl border border-slate-200 p-4 gap-3">
            <InfoRow label="Empresa Recebedora" value={inst.company.legalName} />
            <InfoRow label="Cliente / Sacado" value={header.customer.name} />
            {header.customer.document ? (
              <InfoRow
                label="CPF/CNPJ"
                value={formatCpfCnpj(header.customer.document)}
                mono
              />
            ) : null}
            <InfoRow
              label="Documento"
              value={`${docLabel} ${docNumber} • Parcela ${inst.installmentNumber}`}
            />
            <InfoRow
              label="Valor Original"
              value={formatCurrency(inst.financialSummary.originalAmount)}
            />
            <InfoRow
              label="Meio de Pagamento"
              value={inst.paymentMethod || inst.species}
            />
          </View>

          <View className="bg-slate-100 border border-slate-200 rounded-2xl p-4 flex-row items-center gap-3">
            <ShieldCheck size={20} color="#475569" />
            <View className="flex-1">
              <Text className="text-[11px] font-sans-semibold text-slate-600">
                Código de Autenticação
              </Text>
              <Text className="text-xs font-mono-medium text-slate-900 mt-0.5">
                {authCode}
              </Text>
            </View>
          </View>

          <View className="gap-2.5">
            <Button
              variant="primary"
              size="lg"
              isLoading={printing}
              leftIcon={<Download size={18} color="#ffffff" />}
              onPress={handleExportPdf}
            >
              Exportar / Compartilhar PDF
            </Button>
            <Button
              variant="outline"
              size="lg"
              leftIcon={<MessageSquare size={18} color="#059669" />}
              onPress={() => openWhatsAppText(sharePayload)}
            >
              Enviar via WhatsApp
            </Button>
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const InfoRow: React.FC<{ label: string; value: string; mono?: boolean }> = ({
  label,
  value,
  mono,
}) => (
  <View className="border-b border-slate-100 pb-2.5 last:border-b-0 last:pb-0">
    <Text className="text-[11px] font-sans text-slate-500">{label}</Text>
    <Text
      className={`text-xs ${mono ? 'font-mono-medium' : 'font-sans-semibold'} text-slate-900 mt-0.5`}
    >
      {value}
    </Text>
  </View>
);
