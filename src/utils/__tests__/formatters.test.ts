import {
  formatCurrency,
  formatDate,
  formatDocument,
  formatDaysOverdue,
  formatClientMenuDocument,
} from '../formatters';

describe('formatters', () => {
  it('formats BRL currency values safely', () => {
    expect(formatCurrency(1250.5)).toContain('1.250,50');
    expect(formatCurrency(null)).toContain('0,00');
  });

  it('formats ISO dates to DD/MM/YYYY', () => {
    expect(formatDate('2026-12-18')).toBe('18/12/2026');
    expect(formatDate('2026-01-05T14:30:00Z')).toBe('05/01/2026');
    expect(formatDate(null)).toBe('--/--/----');
  });

  it('formats CPF and CNPJ properly', () => {
    expect(formatDocument('12345678901')).toBe('123.456.789-01');
    expect(formatDocument('11882936000100')).toBe('11.882.936/0001-00');
  });

  it('formats days overdue badges', () => {
    expect(formatDaysOverdue(5)).toEqual({ label: '+5d', status: 'overdue' });
    expect(formatDaysOverdue(-10)).toEqual({ label: '-10d', status: 'upcoming' });
    expect(formatDaysOverdue(0)).toEqual({ label: 'Hoje', status: 'today' });
  });

  it('formats client menu document label', () => {
    expect(formatClientMenuDocument('20', '11882936000100')).toBe(
      'Cód. 20 • CNPJ: 11.882.936/0001-00'
    );
  });
});
