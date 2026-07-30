import type {
  ListTicketsReply,
  TicketReply,
  TicketDetailReply,
  CreateTicketRequest,
  GetTicketRequest,
  FaqReply,
} from '~/generated/api/consumer_bff.pb'

/**
 * 客服工单 & FAQ 相关 API 封装
 *
 * 对接接口：
 *   GET  /v1/consumer/customer-service/faq              (public)  FAQ 列表
 *   GET  /v1/consumer/customer-service/tickets          (auth)    我的工单列表
 *   POST /v1/consumer/customer-service/tickets          (auth)    提交客服工单
 *   GET  /v1/consumer/customer-service/tickets/{id}    (auth)    工单详情
 */
export function useTicketApi() {
  const { get, post } = useApi()

  /**
   * FAQ 列表（客服页 FAQ 区块，运营可配，public 只读）
   * rpc GetFaq (GetFaqRequest) returns (FaqReply)
   * @param category  空=不限
   */
  function getFaq(category?: string): Promise<FaqReply> {
    return get<FaqReply>('/v1/consumer/customer-service/faq', category ? { category } : undefined)
  }

  /**
   * 我的工单列表（只返当前登录用户的）
   * rpc ListTickets (ListTicketsRequest) returns (ListTicketsReply)
   */
  function listTickets(): Promise<ListTicketsReply> {
    return get<ListTicketsReply>('/v1/consumer/customer-service/tickets')
  }

  /**
   * 提交客服工单（创建即发站内信）
   * rpc CreateTicket (CreateTicketRequest) returns (TicketReply)
   */
  function createTicket(body: CreateTicketRequest): Promise<TicketReply> {
    return post<TicketReply>('/v1/consumer/customer-service/tickets', body)
  }

  /**
   * 工单详情（不存在或非本人一律 TICKET_NOT_FOUND）
   * rpc GetTicket (GetTicketRequest) returns (TicketDetailReply)
   */
  function getTicket(ticketId: string): Promise<TicketDetailReply> {
    return get<TicketDetailReply>(`/v1/consumer/customer-service/tickets/${ticketId}`)
  }

  return { getFaq, listTickets, createTicket, getTicket }
}
