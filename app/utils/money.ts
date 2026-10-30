const ZERO_DECIMAL = new Set(['JPY', 'KRW', 'VND', 'IDR', 'TWD'])

/** Minor-unit integer → major-unit number (e.g. 1999 → 19.99). */
export function toMajor(minor: number | string | undefined | null, currency = 'USD'): number {
  const n = Number(minor ?? 0)
  if (!Number.isFinite(n)) return 0
  return ZERO_DECIMAL.has(currency) ? n : n / 100
}

/** Major-unit number → minor-unit integer (e.g. 19.99 → 1999). */
export function toMinor(major: number | string | undefined | null, currency = 'USD'): number {
  const n = Number(major ?? 0)
  if (!Number.isFinite(n)) return 0
  return ZERO_DECIMAL.has(currency) ? Math.round(n) : Math.round(n * 100)
}

const COMMON_SYMBOLS: Record<string, string> = {
  CNY: '¥',
  RMB: '¥',
  USD: '$',
  EUR: '€',
  GBP: '£',
  JPY: '¥',
  KRW: '₩',
  HKD: 'HK$',
  TWD: 'NT$',
  SGD: 'S$',
  MYR: 'RM',
  PHP: '₱',
  THB: '฿',
  VND: '₫',
  IDR: 'Rp',
  INR: '₹',
  RUB: '₽',
}

/** Get currency symbol, e.g. "¥", "$", "HK$". */
export function getCurrencySymbol(currency = 'USD', locale = 'en-US'): string {
  const code = (currency || 'USD').toUpperCase().trim()
  if (COMMON_SYMBOLS[code]) return COMMON_SYMBOLS[code]
  try {
    const parts = new Intl.NumberFormat(locale, { style: 'currency', currency: code, currencyDisplay: 'narrowSymbol' }).formatToParts(0)
    return parts.find(p => p.type === 'currency')?.value || code
  } catch {
    return code
  }
}

/** Format a minor-unit amount as currency, e.g. 1999 → "$19.99", 78200 HKD → "HK$782.00". */
export function formatMoney(minor: number | string | undefined | null, currency = 'USD', locale = 'en-US'): string {
  const value = toMajor(minor, currency)
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency, currencyDisplay: 'symbol' }).format(value)
  } catch {
    return `${currency} ${value.toFixed(2)}`
  }
}

/** Format a date string as "2026-09-02 15:42". */
export function formatDateTime(iso: string | undefined | null, withTime = true): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  const p = (n: number) => String(n).padStart(2, '0')
  const date = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
  return withTime ? `${date} ${p(d.getHours())}:${p(d.getMinutes())}` : date
}
