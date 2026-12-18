import { ReceivableItem } from '@/types/finance';

export function hasBoletoAvailable(item?: ReceivableItem | null): boolean {
  if (!item || !item.boleto) return false;
  return Boolean(
    item.boleto.barcode ||
      item.boleto.ourNumber ||
      item.boleto.pdfUrl ||
      item.boleto.urlBoleto
  );
}

export function getBoletoLabel(item: ReceivableItem): string {
  if (item.status === 'paid') {
    return 'Comprovante';
  }
  if (hasBoletoAvailable(item)) {
    return 'Boleto';
  }
  return 'Boleto indisponível';
}
