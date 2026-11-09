import type { PayMethodCampaign } from '~/generated/api/consumer_bff.pb'
import { formatMoney } from '~/utils/money'

/**
 * 格式化支付活动规则文案（用于支付方式列表徽标 / 提示）
 * 金额均为 USD 最小单位（分），规则币种恒为 USD
 */
export function formatCampaignRule(
  campaign: PayMethodCampaign | undefined,
  t: (key: string, named?: Record<string, any>) => string,
  locale = 'zh-CN',
): string {
  if (!campaign) return ''

  const isZh = (locale || '').toLowerCase().startsWith('zh')
  const thresholdMinor = Number(campaign.thresholdAmountMinor || 0)
  const discountMinor = Number(campaign.discountAmountMinor || 0)
  const bps = Number(campaign.payRateBps || 0)
  const currency = campaign.ruleCurrency || 'USD'

  const formattedThreshold = formatMoney(thresholdMinor, currency)
  const formattedDiscount = formatMoney(discountMinor, currency)

  switch (campaign.type) {
    case 'INSTANT_DISCOUNT':
      if (thresholdMinor > 0) {
        return t('payCampaign.saveOverThreshold', {
          threshold: formattedThreshold,
          discount: formattedDiscount,
        })
      }
      return t('payCampaign.saveAmount', { amount: formattedDiscount })

    case 'FULL_REDUCTION':
      return t('payCampaign.saveOverThreshold', {
        threshold: formattedThreshold,
        discount: formattedDiscount,
      })

    case 'DISCOUNT': {
      if (isZh) {
        const fold = bps / 1000
        const rateText = String(Number(fold.toFixed(2)))
        if (thresholdMinor > 0) {
          return t('payCampaign.discountRateOverThreshold', {
            threshold: formattedThreshold,
            rate: rateText,
          })
        }
        return t('payCampaign.discountRate', { rate: rateText })
      } else {
        const offPct = (10000 - bps) / 100
        const offText = String(Number(offPct.toFixed(2)))
        if (thresholdMinor > 0) {
          return t('payCampaign.discountRateOverThreshold', {
            threshold: formattedThreshold,
            rate: offText,
          })
        }
        return t('payCampaign.discountRate', { rate: offText })
      }
    }

    default:
      return campaign.name || t('payCampaign.promoTag')
  }
}

/**
 * 格式化不可享受活动原因文案
 */
export function formatIneligibleReason(
  reason: string | undefined,
  t: (key: string) => string,
): string {
  if (!reason) return ''
  const map: Record<string, string> = {
    LOGIN_REQUIRED: 'payCampaign.ineligibleReason.LOGIN_REQUIRED',
    THRESHOLD_NOT_MET: 'payCampaign.ineligibleReason.THRESHOLD_NOT_MET',
    PER_USER_LIMIT_REACHED: 'payCampaign.ineligibleReason.PER_USER_LIMIT_REACHED',
    BUDGET_EXHAUSTED: 'payCampaign.ineligibleReason.BUDGET_EXHAUSTED',
  }
  const key = map[reason]
  return key ? t(key) : reason
}

