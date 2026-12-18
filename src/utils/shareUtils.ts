import { Linking, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';

export async function copyWithHaptic(text: string): Promise<boolean> {
  if (!text) return false;
  await Clipboard.setStringAsync(text);
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {
    // Ignora caso dispositivo não suporte háptico
  }
  return true;
}

export async function shareTextNative(title: string, message: string): Promise<boolean> {
  try {
    await Share.share({ title, message });
    return true;
  } catch {
    return false;
  }
}

export async function openWhatsAppText(message: string): Promise<void> {
  const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
  const canOpen = await Linking.canOpenURL(url);
  if (canOpen) {
    await Linking.openURL(url);
  } else {
    await shareTextNative('Compartilhar', message);
  }
}

export function buildReceiptShareText(params: {
  authCode: string;
  companyName: string;
  customerName: string;
  docLabel: string;
  docNumber: string;
  installment: string;
  totalPaid: string;
  paymentDate: string;
  paymentMethod?: string | null;
}): string {
  const lines: string[] = [
    `🧾 *Comprovante de Quitação* • ${params.companyName}`,
    `🔒 *Autenticação:* ${params.authCode}`,
    '',
    `👤 *Cliente:* ${params.customerName}`,
    `📄 *Documento:* ${params.docLabel} ${params.docNumber} (Parcela ${params.installment})`,
    `💰 *Valor Liquidado:* ${params.totalPaid}`,
    `🗓️ *Data do Pagamento:* ${params.paymentDate}`,
  ];

  if (params.paymentMethod) {
    lines.push(`💳 *Forma de Quitação:* ${params.paymentMethod}`);
  }

  return lines.join('\n');
}
