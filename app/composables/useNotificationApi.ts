import type {
  ConsumerNotificationBFF,
  ConsumerNotificationEmpty,
  ConsumerNotificationIdReq,
  ConsumerNotificationMutation,
  ConsumerNotificationsReq,
} from '~/generated/api/consumer_notification.pb'
import type {
  InboxItem,
  InboxListReply,
  InboxResult,
  InboxUnreadReply,
} from '~/generated/notification/v1/inbox.pb'

/**
 * 消费端消息通知 API 封装
 * 实现 ConsumerNotificationBFF 接口定义，严格对应 v1/consumer_notification.proto 与《通知一期 · 前端对接说明》
 *
 * 接口对应：
 *   GET  /v1/consumer/notifications                - 消息收件箱列表
 *   GET  /v1/consumer/notifications/{id}           - 消息详情
 *   GET  /v1/consumer/notification-unread-count    - 未读消息数
 *   POST /v1/consumer/notifications/actions        - 批量动作 (read/unread/delete/read_all/delete_read)
 */
export function useNotificationApi(): ConsumerNotificationBFF & {
  listNotifications: (request: ConsumerNotificationsReq) => Promise<InboxListReply>
  getNotification: (request: ConsumerNotificationIdReq) => Promise<InboxItem>
  getUnreadCount: (request?: ConsumerNotificationEmpty) => Promise<InboxUnreadReply>
  mutateNotifications: (request: ConsumerNotificationMutation) => Promise<InboxResult>
} {
  const { get, post } = useApi()

  /**
   * 消息列表
   * GET /v1/consumer/notifications
   */
  async function ListConsumerNotifications(request: ConsumerNotificationsReq): Promise<InboxListReply> {
    const query: Record<string, any> = {
      page: request.page || 1,
      pageSize: request.pageSize || 20,
      page_size: request.pageSize || 20,
    }
    if (request.category) {
      query.category = request.category
    }
    if (request.unreadOnly !== undefined) {
      query.unreadOnly = request.unreadOnly
      query.unread_only = request.unreadOnly
    }
    return await get<InboxListReply>('/v1/consumer/notifications', query)
  }

  /**
   * 消息详情
   * GET /v1/consumer/notifications/{id}
   */
  async function GetConsumerNotification(request: ConsumerNotificationIdReq): Promise<InboxItem> {
    return await get<InboxItem>(`/v1/consumer/notifications/${encodeURIComponent(request.id)}`)
  }

  /**
   * 未读消息数
   * GET /v1/consumer/notification-unread-count
   */
  async function GetConsumerNotificationUnreadCount(_request?: ConsumerNotificationEmpty): Promise<InboxUnreadReply> {
    return await get<InboxUnreadReply>('/v1/consumer/notification-unread-count')
  }

  /**
   * 批量动作
   * POST /v1/consumer/notifications/actions
   * action: read/unread/delete（带 ids，≤100）；read_all/delete_read（不带 ids）。
   */
  async function MutateConsumerNotifications(request: ConsumerNotificationMutation): Promise<InboxResult> {
    const body: Record<string, any> = {
      action: request.action,
    }
    if (request.ids && request.ids.length > 0) {
      body.ids = request.ids
    }
    return await post<InboxResult>('/v1/consumer/notifications/actions', body)
  }

  return {
    ListConsumerNotifications,
    GetConsumerNotification,
    GetConsumerNotificationUnreadCount,
    MutateConsumerNotifications,
    listNotifications: ListConsumerNotifications,
    getNotification: GetConsumerNotification,
    getUnreadCount: GetConsumerNotificationUnreadCount,
    mutateNotifications: MutateConsumerNotifications,
  }
}

