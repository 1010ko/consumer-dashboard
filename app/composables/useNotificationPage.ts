import type { InboxItem } from '~/generated/notification/v1/inbox.pb'
import { formatDateTime } from '~/utils/money'

export type NotificationCategory = '' | 'order' | 'fund' | 'aftersale' | 'system' | 'risk'

export function useNotificationPage() {
  const { t } = useI18n()
  const notificationApi = useNotificationApi()
  const regionLangStore = useRegionLangStore()
  const storeContext = useStoreContext()
  const { notificationUnreadCount, fetchNotificationUnreadCount } = useAppShell()

  const loading = ref(false)
  const loadingMore = ref(false)
  const actionLoading = ref<Set<string>>(new Set())

  const notifications = ref<InboxItem[]>([])
  const total = ref(0)
  const page = ref(1)
  const pageSize = ref(20)

  const activeCategory = ref<NotificationCategory>('')
  const unreadOnly = ref(false)

  // Modals
  const showDetailModal = ref(false)
  const activeDetailItem = ref<InboxItem | null>(null)
  const showClearReadModal = ref(false)
  const showDeleteOneModal = ref(false)
  const itemToDelete = ref<InboxItem | null>(null)
  const isMutatingAll = ref(false)

  // Push notifications status (linked from profile settings)
  const pushNotificationEnabled = ref(true)

  /**
   * 5 类主分类定义
   */
  const categories = computed(() => [
    { key: '' as NotificationCategory, label: t('notifications.tabAll', '全部') },
    { key: 'order' as NotificationCategory, label: t('notifications.tabOrder', '订单与履约') },
    { key: 'fund' as NotificationCategory, label: t('notifications.tabFund', '资金与结算') },
    { key: 'aftersale' as NotificationCategory, label: t('notifications.tabAftersale', '售后与工单') },
    { key: 'system' as NotificationCategory, label: t('notifications.tabSystem', '系统与公告') },
    { key: 'risk' as NotificationCategory, label: t('notifications.tabRisk', '风控与预警') },
  ])

  /**
   * 统计卡片数据
   */
  const unreadCount = computed(() => notificationUnreadCount.value)

  const todayCount = computed(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const todayMs = today.getTime()
    return notifications.value.filter(n => {
      const timeMs = Number(n.sendTime)
      return !Number.isNaN(timeMs) && timeMs >= todayMs
    }).length
  })

  const totalCount = computed(() => total.value)
  const readCount = computed(() => Math.max(0, total.value - unreadCount.value))

  const hasMore = computed(() => notifications.value.length < total.value)

  /**
   * 多语言文本提取（规则 1.5）：
   * 按界面语言取 i18n[lang]，取不到退回 en-US，再取不到用 title / content
   */
  function getItemTitle(item?: InboxItem | null): string {
    if (!item) return ''
    const lang = regionLangStore.lang || 'zh-CN'
    if (item.i18n) {
      if (item.i18n[lang]?.title) return item.i18n[lang].title
      const key = Object.keys(item.i18n).find(k => k.toLowerCase() === lang.toLowerCase())
      if (key && item.i18n[key]?.title) return item.i18n[key].title
      if (item.i18n['en-US']?.title) return item.i18n['en-US'].title
      if (item.i18n['en']?.title) return item.i18n['en'].title
    }
    return item.title || ''
  }

  function getItemContent(item?: InboxItem | null): string {
    if (!item) return ''
    const lang = regionLangStore.lang || 'zh-CN'
    if (item.i18n) {
      if (item.i18n[lang]?.content) return item.i18n[lang].content
      const key = Object.keys(item.i18n).find(k => k.toLowerCase() === lang.toLowerCase())
      if (key && item.i18n[key]?.content) return item.i18n[key].content
      if (item.i18n['en-US']?.content) return item.i18n['en-US'].content
      if (item.i18n['en']?.content) return item.i18n['en'].content
    }
    return item.content || ''
  }

  /**
   * 时间格式化：支持 UTC 毫秒字符串或 ISO 字符串
   */
  function formatItemTime(timeStr?: string | number): string {
    if (!timeStr) return '—'
    const num = Number(timeStr)
    if (!Number.isNaN(num) && num > 0) {
      return formatDateTime(new Date(num).toISOString())
    }
    return formatDateTime(String(timeStr))
  }

  /**
   * 获取分类对应的图标
   */
  function getCategoryIcon(category?: string): string {
    switch (category) {
      case 'order':
        return 'i-lucide-package'
      case 'fund':
        return 'i-lucide-wallet'
      case 'aftersale':
        return 'i-lucide-shield-alert'
      case 'system':
        return 'i-lucide-megaphone'
      case 'risk':
        return 'i-lucide-triangle-alert'
      default:
        return 'i-lucide-bell'
    }
  }

  /**
   * 获取分类名称
   */
  function getCategoryLabel(category?: string): string {
    switch (category) {
      case 'order':
        return t('notifications.tabOrder', '订单与履约')
      case 'fund':
        return t('notifications.tabFund', '资金与结算')
      case 'aftersale':
        return t('notifications.tabAftersale', '售后与工单')
      case 'system':
        return t('notifications.tabSystem', '系统与公告')
      case 'risk':
        return t('notifications.tabRisk', '风控与预警')
      default:
        return t('notifications.tabAll', '全部')
    }
  }

  /**
   * 获取当前各分类的条目数（按当前未读过滤条件估算或按 loaded list）
   */
  function getCategoryCount(catKey: NotificationCategory): number {
    if (catKey === '') return total.value
    return notifications.value.filter(n => n.category === catKey).length
  }

  /**
   * 加载通知列表
   */
  async function fetchList(isLoadMore = false) {
    if (isLoadMore) {
      if (loadingMore.value || !hasMore.value) return
      loadingMore.value = true
    } else {
      loading.value = true
      page.value = 1
    }

    try {
      const res = await notificationApi.listNotifications({
        page: page.value,
        pageSize: pageSize.value,
        category: activeCategory.value,
        unreadOnly: unreadOnly.value,
      })

      const items = res.items || []
      const resTotal = Number(res.total || 0)

      if (isLoadMore) {
        notifications.value = [...notifications.value, ...items]
      } else {
        notifications.value = items
      }
      total.value = resTotal
    } catch {
      if (!isLoadMore) {
        notifications.value = []
        total.value = 0
      }
    } finally {
      loading.value = false
      loadingMore.value = false
    }
  }

  /**
   * 加载更多
   */
  function loadMore() {
    if (!hasMore.value || loadingMore.value) return
    page.value += 1
    fetchList(true)
  }

  /**
   * 切换分类 Tab
   */
  function switchCategory(cat: NotificationCategory) {
    if (activeCategory.value === cat) return
    activeCategory.value = cat
    fetchList()
  }

  /**
   * 切换「只看未读」
   */
  function toggleUnreadOnly() {
    unreadOnly.value = !unreadOnly.value
    fetchList()
  }

  /**
   * 标记单条已读
   */
  async function markAsRead(item: InboxItem) {
    if (item.isRead) return
    actionLoading.value.add(item.id)
    try {
      await notificationApi.mutateNotifications({
        action: 'read',
        ids: [item.id],
      })
      item.isRead = true
      notificationUnreadCount.value = Math.max(0, notificationUnreadCount.value - 1)
      if (unreadOnly.value) {
        // 如果当前是只看未读模式，移出该条
        notifications.value = notifications.value.filter(n => n.id !== item.id)
        total.value = Math.max(0, total.value - 1)
      }
    } finally {
      actionLoading.value.delete(item.id)
    }
  }

  /**
   * 标记单条未读（公告不允许）
   */
  async function markAsUnread(item: InboxItem) {
    if (!item.isRead || item.isAnnouncement) return
    actionLoading.value.add(item.id)
    try {
      await notificationApi.mutateNotifications({
        action: 'unread',
        ids: [item.id],
      })
      item.isRead = false
      notificationUnreadCount.value = notificationUnreadCount.value + 1
    } finally {
      actionLoading.value.delete(item.id)
    }
  }

  /**
   * 打开删除单条确认弹窗
   */
  function promptDeleteItem(item: InboxItem) {
    if (item.isAnnouncement) return
    itemToDelete.value = item
    showDeleteOneModal.value = true
  }

  /**
   * 执行删除单条（公告不允许）
   */
  async function confirmDeleteOne() {
    const item = itemToDelete.value
    if (!item || item.isAnnouncement) {
      showDeleteOneModal.value = false
      return
    }

    actionLoading.value.add(item.id)
    try {
      await notificationApi.mutateNotifications({
        action: 'delete',
        ids: [item.id],
      })
      notifications.value = notifications.value.filter(n => n.id !== item.id)
      total.value = Math.max(0, total.value - 1)
      if (!item.isRead) {
        notificationUnreadCount.value = Math.max(0, notificationUnreadCount.value - 1)
      }
      showDeleteOneModal.value = false
      itemToDelete.value = null
    } finally {
      actionLoading.value.delete(item.id)
    }
  }

  /**
   * 全部标记已读
   */
  async function markAllAsRead() {
    if (isMutatingAll.value || unreadCount.value === 0) return
    isMutatingAll.value = true
    try {
      await notificationApi.mutateNotifications({
        action: 'read_all',
        ids: [],
      })
      notifications.value.forEach(item => {
        item.isRead = true
      })
      notificationUnreadCount.value = 0
      if (unreadOnly.value) {
        notifications.value = []
        total.value = 0
      }
    } finally {
      isMutatingAll.value = false
    }
  }

  /**
   * 打开清空已读确认弹窗
   */
  function promptClearAllRead() {
    showClearReadModal.value = true
  }

  /**
   * 执行清空全部已读（跳过公告）
   */
  async function confirmClearAllRead() {
    if (isMutatingAll.value) return
    isMutatingAll.value = true
    try {
      await notificationApi.mutateNotifications({
        action: 'delete_read',
        ids: [],
      })
      showClearReadModal.value = false
      // 重新加载列表以确保与服务端一致
      await fetchList()
      await fetchNotificationUnreadCount()
    } finally {
      isMutatingAll.value = false
    }
  }

  /**
   * 点击消息条目（卡片）：
   * 1. 自动标为已读
   * 2. 如果是公告，打开详情弹窗
   * 3. 如果带单号，根据事件类型直接跳转
   */
  async function handleItemClick(item: InboxItem) {
    if (!item.isRead) {
      markAsRead(item).catch(() => {})
    }

    // 公告优先弹窗查看完整内容
    if (item.isAnnouncement) {
      openDetailModal(item)
      return
    }

    // 跳转逻辑（第 5 节事件码表）
    const relatedId = item.relatedId?.trim()
    const code = item.eventCode || ''
    const cat = item.category || ''

    if (code.startsWith('order.') || cat === 'order') {
      if (relatedId) {
        navigateTo(storeContext.path(`/order-detail/${encodeURIComponent(relatedId)}`))
      } else {
        navigateTo(storeContext.path('/orders'))
      }
      return
    }

    if (code.startsWith('aftersale.') || cat === 'aftersale') {
      if (relatedId) {
        navigateTo(storeContext.path(`/after-sale/${encodeURIComponent(relatedId)}`))
      } else {
        navigateTo(storeContext.path('/after-sale'))
      }
      return
    }

    // 代理佣金提现站内信：withdraw.approved / withdraw.rejected / commission_withdraw.payout_failed
    if (code === 'withdraw.approved' || code === 'withdraw.rejected' || code.startsWith('commission_withdraw.')) {
      navigateTo(storeContext.path('/agent?tab=withdrawals'))
      return
    }

    if (code.startsWith('settlement.') || code.startsWith('withdraw.') || code.startsWith('balance.') || code.startsWith('recharge.') || cat === 'fund') {
      navigateTo(storeContext.path('/balance'))
      return
    }

    if (code.startsWith('coupon.')) {
      navigateTo(storeContext.path('/coupons'))
      return
    }

    if (code.startsWith('member.')) {
      navigateTo(storeContext.path('/member'))
      return
    }

    if (code.startsWith('agent.')) {
      navigateTo(storeContext.path('/promote'))
      return
    }

    if (code.startsWith('distribution.')) {
      navigateTo(storeContext.path('/distribution'))
      return
    }

    // 默认或无明确路由：弹窗查看详情
    openDetailModal(item)
  }

  /**
   * 打开详情弹窗
   */
  function openDetailModal(item: InboxItem) {
    activeDetailItem.value = item
    showDetailModal.value = true
  }

  /**
   * 判断是否是有实际跳转单据的业务通知（订单、售后等），公告或无对应单据的消息不展示关联单号
   */
  function hasActionableTarget(item?: InboxItem | null): boolean {
    if (!item || item.isAnnouncement) return false
    const cat = item.category || ''
    const code = item.eventCode || ''
    const relatedId = item.relatedId?.trim()
    return Boolean(relatedId && (
      cat === 'order' || cat === 'aftersale' ||
      code.startsWith('order.') || code.startsWith('aftersale.') ||
      code === 'withdraw.approved' || code === 'withdraw.rejected' || code.startsWith('commission_withdraw.')
    ))
  }

  function getTargetActionText(item?: InboxItem | null): string {
    if (!item) return ''
    const cat = item.category || ''
    const code = item.eventCode || ''
    if (cat === 'order' || code.startsWith('order.')) return t('orders.viewDetail', '查看订单')
    if (cat === 'aftersale' || code.startsWith('aftersale.')) return t('orders.btnViewAfterSale', '查看售后')
    if (code === 'withdraw.approved' || code === 'withdraw.rejected' || code.startsWith('commission_withdraw.')) {
      return t('agent.tabWithdrawals', '提现记录')
    }
    return t('notifications.jumpToRelated', '查看单据')
  }

  onMounted(() => {
    fetchList()
    fetchNotificationUnreadCount()
  })

  return {
    loading,
    loadingMore,
    actionLoading,
    notifications,
    total,
    page,
    pageSize,
    hasMore,
    activeCategory,
    categories,
    unreadOnly,
    unreadCount,
    todayCount,
    totalCount,
    readCount,
    showDetailModal,
    activeDetailItem,
    showClearReadModal,
    showDeleteOneModal,
    itemToDelete,
    isMutatingAll,
    pushNotificationEnabled,
    getItemTitle,
    getItemContent,
    formatItemTime,
    getCategoryIcon,
    getCategoryLabel,
    getCategoryCount,
    hasActionableTarget,
    getTargetActionText,
    fetchList,
    loadMore,
    switchCategory,
    toggleUnreadOnly,
    markAsRead,
    markAsUnread,
    promptDeleteItem,
    confirmDeleteOne,
    markAllAsRead,
    promptClearAllRead,
    confirmClearAllRead,
    handleItemClick,
    openDetailModal,
  }
}

export type NotificationPageVM = ReturnType<typeof useNotificationPage>

