import {
  formatDigitableLine,
  formatInterNossoNumero,
  generateI25Bars,
  parseFebrabanMetadata,
  resolveBarcode44,
} from '../barcodeUtils';

describe('barcodeUtils', () => {
  const sampleBar44 = '07791100000001250000001112000000012345678901';

  it('formats a 44-digit barcode into a 47-digit FEBRABAN digitable line and resolves back', () => {
    const line = formatDigitableLine(null, sampleBar44);
    expect(line.replace(/\D/g, '')).toHaveLength(47);
    const resolved = resolveBarcode44(null, line);
    expect(resolved).toBe(sampleBar44);
  });

  it('extracts FEBRABAN metadata for Banco Inter 077', () => {
    const meta = parseFebrabanMetadata(sampleBar44, null);
    expect(meta).not.toBeNull();
    expect(meta?.bankCode).toBe('077');
    expect(meta?.dueDateIso).toBe('2025-02-22');
    expect(meta?.nominalAmount).toBe(1250);
    expect(meta?.interWallet).toBe('112');
  });

  it('formats Inter Nosso Numero', () => {
    expect(formatInterNossoNumero('90954025550', '0001', '112')).toBe(
      '00019/112/9095402555-0'
    );
  });

  it('generates I25 bar/space elements for 44 digits', () => {
    const bars = generateI25Bars(sampleBar44);
    expect(bars.length).toBeGreaterThan(200);
    expect(bars[0]).toEqual({ isBar: true, isWide: false });
  });
});
