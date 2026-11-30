import { formatDecimal, formatPrice, parseDecimal, productCount } from './format';

describe('format', () => {
  it('formats a price in złoty', () => {
    expect(formatPrice(49).replace(/\s/g, ' ')).toBe('49,00 zł');
  });

  it('formats a decimal with a comma', () => {
    expect(formatDecimal(0.4)).toBe('0,4');
  });

  it('parses numbers typed with a comma or a dot', () => {
    expect(parseDecimal('49,99')).toBe(49.99);
    expect(parseDecimal('0.4')).toBe(0.4);
    expect(parseDecimal('  ')).toBeNull();
    expect(parseDecimal('abc')).toBeNull();
  });

  it('declines the word "produkt"', () => {
    expect(productCount(1)).toBe('1 produkt');
    expect(productCount(3)).toBe('3 produkty');
    expect(productCount(5)).toBe('5 produktów');
    expect(productCount(12)).toBe('12 produktów');
    expect(productCount(22)).toBe('22 produkty');
  });
});
