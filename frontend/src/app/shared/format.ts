const priceFormat = new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' });

/** Cena w złotych, np. `49,00 zł`. */
export function formatPrice(value: number): string {
  return priceFormat.format(value);
}

/** Liczba z przecinkiem zamiast kropki, bez zbędnych zer, np. `0,4`. */
export function formatDecimal(value: number): string {
  return String(value).replace('.', ',');
}

/** Czyta liczbę wpisaną z przecinkiem albo kropką. Pusty tekst daje `null`. */
export function parseDecimal(value: string): number | null {
  const normalized = value.trim().replace(/\s/g, '').replace(',', '.');
  if (normalized === '') {
    return null;
  }
  const number = Number(normalized);
  return Number.isFinite(number) ? number : null;
}

/** Odmiana słowa „produkt” po liczbie, np. `1 produkt`, `3 produkty`, `5 produktów`. */
export function productCount(count: number): string {
  const lastTwo = count % 100;
  const last = count % 10;
  if (count === 1) {
    return '1 produkt';
  }
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) {
    return `${count} produkty`;
  }
  return `${count} produktów`;
}
