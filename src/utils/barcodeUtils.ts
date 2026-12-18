export interface FebrabanBarcodeMetadata {
  bankCode: string;
  currencyCode: string;
  dueDateIso: string | null;
  nominalAmount: number | null;
  freeField: string;
  interAgency: string | null;
  interWallet: string | null;
  interOurNumber: string | null;
}

function calcMod10(digits: string): string {
  let sum = 0;
  let weight = 2;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    const prod = Number(digits[i]) * weight;
    sum += prod > 9 ? Math.floor(prod / 10) + (prod % 10) : prod;
    weight = weight === 2 ? 1 : 2;
  }
  const mod = sum % 10;
  return mod === 0 ? '0' : String(10 - mod);
}

export function resolveBarcode44(
  codigoBarras?: string | null,
  linhaDigitavel?: string | null
): string {
  const cleanBar = (codigoBarras || '').replace(/\D/g, '');
  if (cleanBar.length === 44) return cleanBar;

  const cleanLine = (linhaDigitavel || '').replace(/\D/g, '');
  if (cleanLine.length === 44) return cleanLine;

  if (cleanLine.length === 47) {
    return (
      cleanLine.slice(0, 4) +
      cleanLine.slice(32, 33) +
      cleanLine.slice(33, 47) +
      cleanLine.slice(4, 9) +
      cleanLine.slice(10, 20) +
      cleanLine.slice(21, 31)
    );
  }

  return cleanBar || cleanLine;
}

export function formatDigitableLine(
  linhaDigitavel?: string | null,
  codigoBarras?: string | null
): string {
  const rawLine = (linhaDigitavel || '').trim();
  const digits = rawLine.replace(/\D/g, '');

  if (digits.length === 47) {
    return `${digits.slice(0, 5)}.${digits.slice(5, 10)} ${digits.slice(10, 15)}.${digits.slice(15, 21)} ${digits.slice(21, 26)}.${digits.slice(26, 32)} ${digits.slice(32, 33)} ${digits.slice(33, 47)}`;
  }

  const bar44 = resolveBarcode44(codigoBarras, linhaDigitavel);
  if (bar44.length === 44) {
    const c1Base = `${bar44.slice(0, 4)}${bar44.slice(19, 24)}`;
    const c1 = `${c1Base}${calcMod10(c1Base)}`;
    const c2Base = bar44.slice(24, 34);
    const c2 = `${c2Base}${calcMod10(c2Base)}`;
    const c3Base = bar44.slice(34, 44);
    const c3 = `${c3Base}${calcMod10(c3Base)}`;
    const dv = bar44.slice(4, 5);
    const fatorValor = bar44.slice(5, 19);
    return `${c1.slice(0, 5)}.${c1.slice(5, 10)} ${c2.slice(0, 5)}.${c2.slice(5, 11)} ${c3.slice(0, 5)}.${c3.slice(5, 11)} ${dv} ${fatorValor}`;
  }

  return rawLine;
}

export function febrabanFactorToIsoDate(factorStr: string): string | null {
  const factor = Number(factorStr);
  if (!Number.isFinite(factor) || factor < 1000) return null;

  const baseUtcMs = Date.UTC(2025, 1, 22);
  const target = new Date(baseUtcMs + (factor - 1000) * 86_400_000);
  if (Number.isNaN(target.getTime())) return null;

  const year = target.getUTCFullYear();
  const month = String(target.getUTCMonth() + 1).padStart(2, '0');
  const day = String(target.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseFebrabanMetadata(
  codigoBarras?: string | null,
  linhaDigitavel?: string | null
): FebrabanBarcodeMetadata | null {
  const bar44 = resolveBarcode44(codigoBarras, linhaDigitavel);
  if (bar44.length !== 44) return null;

  const bankCode = bar44.slice(0, 3);
  const currencyCode = bar44.slice(3, 4);
  const factorStr = bar44.slice(5, 9);
  const amountCents = Number(bar44.slice(9, 19));
  const freeField = bar44.slice(19, 44);

  const isInter = bankCode === '077';
  const interAgency = isInter ? freeField.slice(0, 4) : null;
  const interWallet = isInter ? freeField.slice(4, 7) : null;
  const interOurNumber = isInter ? freeField.slice(14, 25) : null;

  return {
    bankCode,
    currencyCode,
    dueDateIso: febrabanFactorToIsoDate(factorStr),
    nominalAmount: Number.isFinite(amountCents) && amountCents > 0 ? amountCents / 100 : null,
    freeField,
    interAgency,
    interWallet,
    interOurNumber,
  };
}

export function formatInterNossoNumero(
  nossoNumero?: string | null,
  agencia?: string | null,
  carteira?: string | null
): string {
  const raw = (nossoNumero || '').trim();
  if (!raw) return '';
  if (raw.includes('/')) return raw;

  const digits = raw.replace(/\D/g, '');
  if (digits.length !== 11) return raw;

  const cleanAgency = (agencia || '00019').replace(/\D/g, '');
  const agency5 =
    cleanAgency.length === 5
      ? cleanAgency
      : cleanAgency === '0001' || cleanAgency === '1'
      ? '00019'
      : cleanAgency.padStart(5, '0');
  const wallet3 = (carteira || '112').replace(/\D/g, '').padStart(3, '0').slice(0, 3);

  return `${agency5}/${wallet3}/${digits.slice(0, 10)}-${digits.slice(10)}`;
}

export function generateI25Bars(digits: string): { isBar: boolean; isWide: boolean }[] {
  const clean = digits.replace(/\D/g, '');
  if (clean.length < 2 || clean.length % 2 !== 0) return [];

  const PATTERNS: Record<string, string> = {
    '0': '00110',
    '1': '10001',
    '2': '01001',
    '3': '11000',
    '4': '00101',
    '5': '10100',
    '6': '01100',
    '7': '00011',
    '8': '10010',
    '9': '01010',
  };

  const elements: { isBar: boolean; isWide: boolean }[] = [];

  elements.push({ isBar: true, isWide: false });
  elements.push({ isBar: false, isWide: false });
  elements.push({ isBar: true, isWide: false });
  elements.push({ isBar: false, isWide: false });

  for (let i = 0; i < clean.length; i += 2) {
    const p1 = PATTERNS[clean[i]] || '00110';
    const p2 = PATTERNS[clean[i + 1]] || '00110';
    for (let j = 0; j < 5; j++) {
      elements.push({ isBar: true, isWide: p1[j] === '1' });
      elements.push({ isBar: false, isWide: p2[j] === '1' });
    }
  }

  elements.push({ isBar: true, isWide: true });
  elements.push({ isBar: false, isWide: false });
  elements.push({ isBar: true, isWide: false });

  return elements;
}
