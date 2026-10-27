import type {
  BalanceReply,
  ListWalletTransactionsRequest,
  ListWalletTransactionsReply,
  RechargeOptionsReply,
  CreateRechargeRequest,
  CreateRechargeReply,
  ListConsumerRechargeOrdersRequest,
  ListConsumerRechargeOrdersReply,
} from '~/generated/api/consumer_bff.pb'

/**
 * 余额 & 充值相关 API 封装（均需 Auth）
 *
 * 对接接口：
 *   GET  /v1/consumer/account/balance                 余额中心：单一 USD 余额
 *   GET  /v1/consumer/account/wallet/transactions     余额流水（tab: all/recharge/consume/refund）
 *   GET  /v1/consumer/account/recharge/options        充值面额选项（presets + 下限）
 *   POST /v1/consumer/account/recharge                发起充值
 *   GET  /v1/consumer/account/recharge/orders         充值记录（本人、当前商城）
 */
export function useBalanceApi() {
  const { get, post } = useApi()

  /**
   * 余额中心：单一 USD 余额（从未充值返 0 不报错）
   * rpc GetBalance (GetBalanceRequest) returns (BalanceReply)
   */
  function getBalance(): Promise<BalanceReply> {
    return get<BalanceReply>('/v1/consumer/account/balance')
  }

  /**
   * 余额流水
   * rpc ListWalletTransactions (ListWalletTransactionsRequest) returns (ListWalletTransactionsReply)
   * @param tab  'all' | 'recharge' | 'consume' | 'refund'（不传 = all）
   */
  function listWalletTransactions(params?: Partial<ListWalletTransactionsRequest>): Promise<ListWalletTransactionsReply> {
    return get<ListWalletTransactionsReply>('/v1/consumer/account/wallet/transactions', params as Record<string, any>)
  }

  /**
   * 充值面额选项（presets + 下限，由 config Parameter 配置）
   * rpc GetRechargeOptions (GetRechargeOptionsRequest) returns (RechargeOptionsReply)
   */
  function getRechargeOptions(): Promise<RechargeOptionsReply> {
    return get<RechargeOptionsReply>('/v1/consumer/account/recharge/options')
  }

  /**
   * 发起充值（下限校验 + fx 折算 + 选路建支付单）
   * rpc CreateRecharge (CreateRechargeRequest) returns (CreateRechargeReply)
   */
  function createRecharge(body: CreateRechargeRequest): Promise<CreateRechargeReply> {
    return post<CreateRechargeReply>('/v1/consumer/account/recharge', body)
  }

  /**
   * 充值记录（新的在前）
   * rpc ListRechargeOrders (ListConsumerRechargeOrdersRequest) returns (ListConsumerRechargeOrdersReply)
   */
  function listRechargeOrders(params: ListConsumerRechargeOrdersRequest): Promise<ListConsumerRechargeOrdersReply> {
    return get<ListConsumerRechargeOrdersReply>('/v1/consumer/account/recharge/orders', params as unknown as Record<string, any>)
  }

  return {
    listRechargeOrders,
    getBalance,
    listWalletTransactions,
    getRechargeOptions,
    createRecharge,
  }
}
