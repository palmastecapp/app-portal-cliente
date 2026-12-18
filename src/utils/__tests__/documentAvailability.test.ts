import { getBoletoLabel, hasBoletoAvailable } from '../documentAvailability';
import { ReceivableItem } from '@/types/finance';

const baseItem: ReceivableItem = {
  id: '1',
  accountId: 'acc-1',
  orderNumber: '100',
  company: { id: 'c1', name: 'PalmasTec' },
  invoice: { status: 'pending' },
  boleto: { ourNumber: '', barcode: '' },
  dueDate: '2026-12-30',
  installment: '1 de 1',
  originalAmount: 100,
  daysOverdue: -5,
  penaltyAmount: 0,
  interestAmount: 0,
  totalAmount: 100,
  status: 'upcoming',
  canPay: true,
};

describe('documentAvailability', () => {
  it('returns false when boleto fields are empty', () => {
    expect(hasBoletoAvailable(baseItem)).toBe(false);
    expect(getBoletoLabel(baseItem)).toBe('Boleto indisponível');
  });

  it('returns true when barcode or ourNumber is present', () => {
    const withBoleto: ReceivableItem = {
      ...baseItem,
      boleto: { ourNumber: '12345', barcode: '' },
    };
    expect(hasBoletoAvailable(withBoleto)).toBe(true);
    expect(getBoletoLabel(withBoleto)).toBe('Boleto');
  });

  it('returns Comprovante for paid items', () => {
    const paidItem: ReceivableItem = { ...baseItem, status: 'paid', canPay: false };
    expect(getBoletoLabel(paidItem)).toBe('Comprovante');
  });
});
