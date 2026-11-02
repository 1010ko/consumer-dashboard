import type { CouponItem } from '~/generated/api/consumer_bff.pb'
import { toMajor, formatMoney, formatDateTime } from '~/utils/money'

export const CURRENCY_SYMBOLS: Record<string, string> = {
  PHP: '₱', MYR: 'RM', THB: '฿', VND: '₫', SGD: 'S$', CNY: '¥', HKD: 'HK$',
  TWD: 'NT$', JPY: '¥', KRW: '₩', USD: '$', IDR: 'Rp', GBP: '£', EUR: '€',
  AUD: 'A$', CAD: 'C$',
}

export function isPercentCoupon(c: Partial<CouponItem>): boolean {
  const raw = String(c.type || '').toLowerCase()
  return raw.includes('percent')
}

export interface CouponValueDisplay {
  isPercent: boolean
  symbol: string
  val: string
  unit?: string
}

export function formatCouponValue(c: Partial<CouponItem>, percentUnit = '折'): CouponValueDisplay {
  if (isPercentCoupon(c)) {
    const rawVal = Number(c.discountAmount || 0)
    let pct = rawVal
    if (rawVal > 100) {
      pct = rawVal / 10
    }
    const formatted = Number.isInteger(pct) ? String(pct) : pct.toFixed(1)
    return {
      isPercent: true,
      symbol: '',
      val: formatted,
      unit: percentUnit,
    }
  }

  const rawAmt = c.discountAmount || '0'
  const currency = (c.discountCurrency || 'USD').toUpperCase()
  const major = toMajor(rawAmt, currency)
  const formatted = Number.isInteger(major) ? String(major) : major.toFixed(2)
  const symbol = CURRENCY_SYMBOLS[currency] || currency

  return {
    isPercent: false,
    symbol,
    val: formatted,
  }
}

export function formatCouponThreshold(
  c: Partial<CouponItem>,
  t: (key: string, params?: Record<string, any>) => string,
): string {
  const min = Number(c.minOrderAmount || 0)
  const currency = (c.discountCurrency || 'USD').toUpperCase()
  if (min > 0) {
    return t('coupons.minSpend', { amount: formatMoney(min, currency) })
  }
  return t('coupons.noThreshold')
}

export function formatCouponExpiry(
  c: Partial<CouponItem>,
  t: (key: string) => string,
): string {
  if (c.expiresAt) {
    return `${t('coupons.validUntil')} ${formatDateTime(c.expiresAt, false)}`
  }
  return t('coupons.permanent')
}

