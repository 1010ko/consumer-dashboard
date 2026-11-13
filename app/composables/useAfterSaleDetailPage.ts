import type { AfterSaleMessageReply, AfterSaleTimelineEvent } from '~/generated/v1/consumer_bff.pb'
import type { AfterSaleReply } from '~/composables/useAfterSaleApi'
import {
  AFTER_SALE_OPEN_STATUSES,
  AFTER_SALE_REASON_KEYS,
  AFTER_SALE_STATUS_BADGES,
  AFTER_SALE_STATUS_KEYS,
  AFTER_SALE_TYPE_KEYS,
} from '~/utils/after-sale'

const EVENT_KEYS: Record<string, string> = {
  AFTER_SALE_CREATED: 'afterSale.eventCreated',
  AFTER_SALE_APPROVED: 'afterSale.eventApproved',
  AFTER_SALE_AUTO_APPROVED: 'afterSale.eventAutoApproved',
  AFTER_SALE_THRESHOLD_APPROVED: 'afterSale.eventThresholdApproved',
  AFTER_SALE_FULFILL_FAILED_REFUND: 'afterSale.eventFulfillFailedRefund',
  AFTER_SALE_REJECTED: 'afterSale.eventRejected',
  AFTER_SALE_REFUNDING: 'afterSale.eventRefunding',
  AFTER_SALE_REFUNDED: 'afterSale.eventRefunded',
}

const STATUS_DESC_KEYS: Record<string, string> = {
  pending: 'afterSale.statusDescPending',
  approved: 'afterSale.statusDescApproved',
  rejected: 'afterSale.statusDescRejected',
  refunding: 'afterSale.statusDescRefunding',
  refunded: 'afterSale.statusDescRefunded',
}

/** 售后详情：状态、申请信息、处理时间线（含驳回原因）、与商家客服的举证沟通。 */
export function useAfterSaleDetailPage() {
  const { t } = useI18n()
  const route = useRoute()
  const toast = useToast()
  const afterSaleApi = useAfterSaleApi()
  const storeContext = useStoreContext()

  const afterSaleId = computed(() => route.params.id as string)

  const afterSale = ref<AfterSaleReply | null>(null)
  const loading = ref(true)
  const messages = ref<AfterSaleMessageReply[]>([])
  const chatInput = ref('')
  const sendingMessage = ref(false)
  const previewImageUrl = ref<string | null>(null)

  const status = computed(() => afterSale.value?.status || '')
  const statusText = computed(() => {
    const key = AFTER_SALE_STATUS_KEYS[status.value]
    return key ? t(key) : status.value
  })
  const statusBadgeClass = computed(() => AFTER_SALE_STATUS_BADGES[status.value] || 'badge--neutral')
  const statusDesc = computed(() => {
    const key = STATUS_DESC_KEYS[status.value]
    return key ? t(key) : ''
  })
  const canChat = computed(() => AFTER_SALE_OPEN_STATUSES.includes(status.value))

  /** 驳回原因：商家驳回时必填，记在 AFTER_SALE_REJECTED 事件的 description 上。 */
  const rejectReason = computed(() => {
    const events = afterSale.value?.timeline || []
    return [...events].reverse().find(e => e.event === 'AFTER_SALE_REJECTED')?.description || ''
  })
  /** 商家同意时的备注（选填，同样记在 AFTER_SALE_APPROVED 事件上；系统自动同意是另外的事件，不含在内）。 */
  const approveRemark = computed(() => {
    const events = afterSale.value?.timeline || []
    return [...events].reverse().find(e => e.event === 'AFTER_SALE_APPROVED')?.description || ''
  })

  const typeText = computed(() => {
    const key = AFTER_SALE_TYPE_KEYS[afterSale.value?.type || '']
    return key ? t(key) : afterSale.value?.type || ''
  })
  const reasonText = computed(() => {
    const key = AFTER_SALE_REASON_KEYS[afterSale.value?.reason || '']
    return key ? t(key) : afterSale.value?.reason || ''
  })

  function eventLabel(e: AfterSaleTimelineEvent) {
    return t(EVENT_KEYS[e.event] || 'afterSale.eventUpdated')
  }

  /** 时间线操作者：consumer / system，其余（商户审核人 id）一律算商家客服。 */
  function operatorLabel(operator: string) {
    if (operator === 'consumer') return t('afterSale.operatorConsumer')
    if (operator === 'system') return t('afterSale.operatorSystem')
    return t('afterSale.operatorSupport')
  }

  /** 消息发送方：consumer 是我；merchant（商城客服）与 admin（历史平台消息）都显示为商家客服。 */
  function senderLabel(role: string) {
    return role === 'consumer' ? t('afterSale.senderMe') : t('afterSale.operatorSupport')
  }

  function openImagePreview(url: string) {
    if (url) previewImageUrl.value = url
  }

  function openOrder() {
    const orderId = afterSale.value?.orderId
    if (orderId) navigateTo(storeContext.path(`/order-detail/${orderId}`))
  }

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text)
      toast.add({ title: t('common.copied'), color: 'success' })
    } catch {
      toast.add({ title: t('common.copyFailed'), color: 'error' })
    }
  }

  async function fetchMessages(id: string) {
    try {
      const res = await afterSaleApi.listAfterSaleMessages(id)
      messages.value = res.items ?? []
    } catch {
      messages.value = []
    }
  }

  async function loadDetail(id: string) {
    loading.value = true
    afterSale.value = null
    messages.value = []
    try {
      afterSale.value = await afterSaleApi.getAfterSale(id)
      await fetchMessages(id)
    } catch (err: any) {
      toast.add({ title: err?.message || t('afterSale.detailFailed'), color: 'error' })
    } finally {
      loading.value = false
    }
  }

  async function handleSendMessage() {
    const text = chatInput.value.trim()
    if (sendingMessage.value || !afterSale.value || !text) return
    sendingMessage.value = true
    try {
      await afterSaleApi.addAfterSaleMessage(afterSale.value.id, { content: text, evidence: [] })
      chatInput.value = ''
      toast.add({ title: t('afterSale.sendSuccess'), color: 'success' })
      await fetchMessages(afterSale.value.id)
    } catch (err: any) {
      toast.add({ title: err?.message || t('common.networkError'), color: 'error' })
    } finally {
      sendingMessage.value = false
    }
  }

  onMounted(() => {
    if (afterSaleId.value) loadDetail(afterSaleId.value)
  })

  watch(afterSaleId, id => {
    if (id) loadDetail(id)
  })

  return reactive({
    afterSale, loading, messages, chatInput, sendingMessage, previewImageUrl,
    statusText, statusBadgeClass, statusDesc, canChat, rejectReason, approveRemark, typeText, reasonText,
    eventLabel, operatorLabel, senderLabel, openImagePreview, openOrder, copyText, handleSendMessage,
  })
}

export type AfterSaleDetailPageVM = ReturnType<typeof useAfterSaleDetailPage>
