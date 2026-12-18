import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Svg, { Rect } from 'react-native-svg';
import QRCode from 'react-native-qrcode-svg';
import {
  ArrowLeft,
  Barcode,
  Copy,
  Download,
  QrCode,
  Share2,
} from 'lucide-react-native';
import { useBoleto } from '@/hooks/useFinance';
import { formatCurrency, formatDate } from '@/utils/formatters';
import { formatCpfCnpj } from '@/utils/masks';
import {
  formatDigitableLine,
  generateI25Bars,
  resolveBarcode44,
} from '@/utils/barcodeUtils';
import { copyWithHaptic, shareTextNative } from '@/utils/shareUtils';
import { downloadAndShareAuthFile } from '@/utils/platformFile';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { toast } from '@/components/ui/ToastHost';

export default function BoletoDocumentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data: boleto, isLoading, isError } = useBoleto(id || null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const digitableLine = useMemo(
    () => formatDigitableLine(boleto?.linhaDigitavel, boleto?.codigoBarras),
    [boleto?.linhaDigitavel, boleto?.codigoBarras]
  );

  const numericBarcode = useMemo(
    () => resolveBarcode44(boleto?.codigoBarras, boleto?.linhaDigitavel),
    [boleto?.codigoBarras, boleto?.linhaDigitavel]
  );

  const i25Bars = useMemo(
    () => (numericBarcode ? generateI25Bars(numericBarcode) : []),
    [numericBarcode]
  );

  const i25Layout = useMemo(() => {
    if (i25Bars.length === 0) return { width: 0, rects: [] as { x: number; w: number }[] };
    let x = 0;
    const rects: { x: number; w: number }[] = [];
    const narrow = 1.6;
    const wide = 3.8;
    for (const el of i25Bars) {
      const w = el.isWide ? wide : narrow;
      if (el.isBar) {
        rects.push({ x, w });
      }
      x += w;
    }
    return { width: x, rects };
  }, [i25Bars]);

  const handleOpenPdf = async () => {
    if (!boleto?.urlBoleto) {
      toast.error('PDF oficial indisponível para este boleto.');
      return;
    }
    setDownloadingPdf(true);
    try {
      const fileName = `Boleto_${boleto.numeroDocumento || boleto.parcelaId}_Parc_${boleto.numeroParcela}.pdf`;
      await downloadAndShareAuthFile(boleto.urlBoleto, fileName, 'application/pdf');
    } catch {
      toast.error('Não foi possível baixar o PDF do boleto.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleShareText = async () => {
    if (!boleto) return;
    const lines = [
      `📄 *Boleto Bancário* • ${boleto.beneficiarioNome}`,
      `💰 *Valor:* ${formatCurrency(boleto.valorTotal)}`,
      `📅 *Vencimento:* ${formatDate(boleto.vencimento)}`,
      boleto.nossoNumero ? `🏦 *Nosso Número:* ${boleto.nossoNumero}` : '',
      digitableLine ? `\n🔢 *Linha Digitável:*\n${digitableLine}` : '',
      boleto.pixCopyPaste ? `\n💠 *PIX Copia e Cola:*\n${boleto.pixCopyPaste}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    await shareTextNative('Boleto Bancário', lines);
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
          <Text className="text-sm font-sans-bold text-slate-900">Boleto</Text>
        </Pressable>

        {boleto ? (
          <Pressable
            onPress={handleShareText}
            className="p-2 rounded-xl bg-slate-100 active:bg-slate-200"
            accessibilityLabel="Compartilhar boleto"
          >
            <Share2 size={18} color="#334155" />
          </Pressable>
        ) : null}
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center gap-2">
          <ActivityIndicator size="large" color="#2563eb" />
          <Text className="text-xs font-sans text-slate-500">Carregando boleto...</Text>
        </View>
      ) : isError || !boleto ? (
        <View className="flex-1 items-center justify-center p-6 gap-3">
          <Text className="text-sm font-sans-semibold text-slate-800 text-center">
            Não foi possível carregar os dados do boleto.
          </Text>
          <Button variant="outline" size="sm" onPress={() => router.back()}>
            Voltar
          </Button>
        </View>
      ) : (
        <ScrollView className="flex-1 p-4" contentContainerStyle={{ gap: 14, paddingBottom: 32 }}>
          <View className="bg-white rounded-2xl border border-slate-200 p-4 gap-3">
            <View className="flex-row items-start justify-between gap-2">
              <View className="flex-1">
                <Text className="text-[11px] font-sans-bold text-brand-700 uppercase">
                  {boleto.bancoNome || 'Banco Inter'}
                  {boleto.bancoCodigoFebraban ? ` (${String(boleto.bancoCodigoFebraban).padStart(3, '0')})` : ''}
                </Text>
                <Text className="text-sm font-sans-bold text-slate-900 mt-0.5">
                  {boleto.beneficiarioNome}
                </Text>
                <Text className="text-xs font-mono text-slate-500">
                  CNPJ: {formatCpfCnpj(boleto.beneficiarioCnpj)}
                </Text>
              </View>
              <Badge variant="brand">Parc. {boleto.numeroParcela}</Badge>
            </View>

            <View className="border-t border-slate-100 pt-3 flex-row justify-between items-end">
              <View>
                <Text className="text-xs font-sans text-slate-500">Vencimento</Text>
                <Text className="text-base font-numeric-bold text-slate-900 mt-0.5">
                  {formatDate(boleto.vencimento)}
                </Text>
              </View>
              <View className="items-end">
                <Text className="text-xs font-sans text-slate-500">Valor do Documento</Text>
                <Text className="text-xl font-numeric-bold text-brand-700 mt-0.5">
                  {formatCurrency(boleto.valorTotal)}
                </Text>
              </View>
            </View>

            <View className="border-t border-slate-100 pt-2.5 flex-row justify-between">
              <View className="flex-1">
                <Text className="text-[11px] font-sans text-slate-500">Nosso Número</Text>
                <Text className="text-xs font-mono-medium text-slate-800 mt-0.5">
                  {boleto.nossoNumero || '—'}
                </Text>
              </View>
              <View className="items-end flex-1">
                <Text className="text-[11px] font-sans text-slate-500">Nº Documento</Text>
                <Text className="text-xs font-mono-medium text-slate-800 mt-0.5">
                  {boleto.numeroDocumento || '—'}
                </Text>
              </View>
            </View>
          </View>

          {digitableLine ? (
            <View className="bg-white rounded-2xl border border-slate-200 p-4 gap-3">
              <View className="flex-row items-center gap-2">
                <Barcode size={18} color="#2563eb" />
                <Text className="text-xs font-sans-bold text-slate-800 uppercase tracking-wider">
                  Linha Digitável
                </Text>
              </View>

              <Text
                selectable
                className="text-xs font-mono-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-xl p-3 leading-5"
              >
                {digitableLine}
              </Text>

              <Button
                variant="primary"
                size="lg"
                leftIcon={<Copy size={17} color="#ffffff" />}
                onPress={async () => {
                  await copyWithHaptic(digitableLine);
                  toast.success('Linha digitável copiada!');
                }}
              >
                Copiar Linha Digitável
              </Button>
            </View>
          ) : null}

          {boleto.pixCopyPaste ? (
            <View className="bg-white rounded-2xl border border-emerald-200 p-4 gap-3 items-center">
              <View className="flex-row items-center gap-2 self-start">
                <QrCode size={18} color="#059669" />
                <Text className="text-xs font-sans-bold text-emerald-900 uppercase tracking-wider">
                  Pagar com PIX
                </Text>
              </View>

              <View className="bg-white p-3 rounded-2xl border border-slate-200">
                <QRCode value={boleto.pixCopyPaste} size={170} />
              </View>

              <Button
                variant="primary"
                size="md"
                className="w-full bg-emerald-600 active:bg-emerald-700"
                leftIcon={<Copy size={16} color="#ffffff" />}
                onPress={async () => {
                  await copyWithHaptic(boleto.pixCopyPaste!);
                  toast.success('Código PIX copiado!');
                }}
              >
                Copiar PIX Copia e Cola
              </Button>
            </View>
          ) : null}

          {i25Layout.rects.length > 0 ? (
            <View className="bg-white rounded-2xl border border-slate-200 p-4 gap-2 items-center">
              <Text className="text-[11px] font-sans-semibold text-slate-500 self-start">
                Código de Barras FEBRABAN (I25)
              </Text>
              <View className="w-full overflow-hidden items-center py-2 bg-white">
                <Svg
                  width="100%"
                  height={62}
                  viewBox={`0 0 ${i25Layout.width} 62`}
                  preserveAspectRatio="none"
                >
                  {i25Layout.rects.map((r, idx) => (
                    <Rect key={idx} x={r.x} y={0} width={r.w} height={62} fill="#0f172a" />
                  ))}
                </Svg>
              </View>
              <Text className="text-[10px] font-mono text-slate-500 text-center">
                {numericBarcode}
              </Text>
            </View>
          ) : null}

          <View className="bg-white rounded-2xl border border-slate-200 p-4 gap-2">
            <Text className="text-xs font-sans-bold text-slate-700">Pagador / Sacado</Text>
            <Text className="text-xs font-sans-semibold text-slate-900">
              {boleto.clienteNome}
            </Text>
            {boleto.clienteCpfCnpj ? (
              <Text className="text-xs font-mono text-slate-500">
                {formatCpfCnpj(boleto.clienteCpfCnpj)}
              </Text>
            ) : null}
            {boleto.instrucoes ? (
              <View className="border-t border-slate-100 pt-2.5 mt-1">
                <Text className="text-[11px] font-sans-bold text-slate-600 mb-1">
                  Instruções
                </Text>
                <Text className="text-[11px] font-sans text-slate-600 leading-4">
                  {boleto.instrucoes}
                </Text>
              </View>
            ) : null}
          </View>

          {boleto.urlBoleto ? (
            <Button
              variant="outline"
              size="lg"
              isLoading={downloadingPdf}
              leftIcon={<Download size={18} color="#2563eb" />}
              onPress={handleOpenPdf}
            >
              Baixar / Compartilhar PDF Oficial
            </Button>
          ) : null}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
