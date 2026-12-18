import { CURRENCY_OPTIONS, type SupportedCurrency } from './theme.js';

export function formatArtworkPrice(
  price: number | null,
  priceOnRequest: boolean,
  currency: SupportedCurrency = 'INR',
): string {
  if (priceOnRequest || price === null || price === undefined) {
    return 'Price on Request';
  }
  const meta = CURRENCY_OPTIONS.find((item) => item.code === currency) ?? CURRENCY_OPTIONS[0];
  return new Intl.NumberFormat(meta.locale, {
    style: 'currency',
    currency: meta.code,
    maximumFractionDigits: 0,
  }).format(price);
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function formatStudioDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}
