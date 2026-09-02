const ZERO_DECIMAL = new Set(['JPY', 'KRW', 'VND', 'IDR', 'TWD'])

/** Minor-unit integer → major-unit number (e.g. 1999 → 19.99). */
export function toMajor(minor: number | string | undefined | null, currency = 'USD'): number {
  const n = Number(minor ?? 0)
  if (!Number.isFinite(n)) return 0
  return ZERO_DECIMAL.has(currency) ? n : n / 100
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
