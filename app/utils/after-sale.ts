import { AfterSaleType } from '~/generated/api/consumer_bff.pb'

/** 售后处理中态（可继续沟通、不能重复申请）；与 trade 域 afterSaleOpenStatuses 同口径。 */
export const AFTER_SALE_OPEN_STATUSES = ['pending', 'approved', 'refunding']

/** 消费端可选的售后原因 5 码（trade 域 afterSaleReasons）→ 文案 key。 */
export const AFTER_SALE_REASON_KEYS: Record<string, string> = {
  card_invalid: 'afterSale.reasonCardInvalid',
  card_not_received: 'afterSale.reasonCardNotReceived',
  wrong_product: 'afterSale.reasonWrongProduct',
  amount_error: 'afterSale.reasonAmountError',
  other: 'afterSale.reasonOther',
}

export const AFTER_SALE_TYPE_KEYS: Record<string, string> = {
  [AfterSaleType.AFTER_SALE_TYPE_DISPUTE]: 'afterSale.typeDispute',
  [AfterSaleType.AFTER_SALE_TYPE_REFUND]: 'afterSale.typeRefund',
  dispute: 'afterSale.typeDispute',
  refund: 'afterSale.typeRefund',
}

export const AFTER_SALE_TYPE_OPTIONS = [
  { value: AfterSaleType.AFTER_SALE_TYPE_DISPUTE, key: 'afterSale.typeDispute' },
  { value: AfterSaleType.AFTER_SALE_TYPE_REFUND, key: 'afterSale.typeRefund' },
] as const

export const AFTER_SALE_STATUS_KEYS: Record<string, string> = {
  pending: 'afterSale.asPending',
  approved: 'afterSale.asApproved',
  rejected: 'afterSale.asRejected',
  refunding: 'afterSale.asRefunding',
  refunded: 'afterSale.asRefunded',
}

export const AFTER_SALE_STATUS_BADGES: Record<string, string> = {
  pending: 'badge--yellow',
  approved: 'badge--green',
  rejected: 'badge--red',
  refunding: 'badge--violet',
  refunded: 'badge--green',
}
