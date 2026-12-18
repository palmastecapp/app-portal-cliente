export function formatCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined || isNaN(value)) {
    return 'R$ 0,00';
  }
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '--/--/----';
  try {
    const parts = dateStr.split('T')[0].split('-');
    if (parts.length === 3) {
      const [year, month, day] = parts;
      return `${day.padStart(2, '0')}/${month.padStart(2, '0')}/${year}`;
    }
    const d = new Date(dateStr);
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(d);
  } catch {
    return dateStr;
  }
}

export function formatDocument(doc: string | null | undefined): string {
  if (!doc) return '';
  const clean = doc.replace(/\D/g, '');
  if (clean.length === 11) {
    return clean.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  }
  if (clean.length === 14) {
    return clean.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
  }
  return doc;
}

export function formatDaysOverdue(days: number): {
  label: string;
  status: 'overdue' | 'upcoming' | 'today';
} {
  if (days > 0) {
    return { label: `+${days}d`, status: 'overdue' };
  }
  if (days < 0) {
    return { label: `${days}d`, status: 'upcoming' };
  }
  return { label: 'Hoje', status: 'today' };
}

export function formatClientMenuDocument(
  code: string | number | null | undefined,
  doc: string | null | undefined
): string {
  const cleanCode = code
    ? String(code)
        .replace(/^acc-?0*/i, '')
        .replace(/^usr-?0*/i, '')
        .replace(/^CLI-?/i, '')
        .trim()
    : '';
  const formattedDoc = formatDocument(doc);
  const cleanDoc = (doc || '').replace(/\D/g, '');
  const docLabel = cleanDoc.length === 11 ? 'CPF' : 'CNPJ';

  if (!formattedDoc) {
    return cleanCode ? `Cód. ${cleanCode}` : '';
  }

  if (cleanCode) {
    return `Cód. ${cleanCode} • ${docLabel}: ${formattedDoc}`;
  }

  return `${docLabel}: ${formattedDoc}`;
}

export function formatDateTime(dateStr: string | null | undefined): string {
  if (!dateStr) return 'Nunca acessou';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch {
    return dateStr;
  }
}
