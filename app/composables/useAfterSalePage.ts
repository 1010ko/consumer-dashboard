import {
  type AfterSaleReply,
  type ConsumerOrderBrief,
  AfterSaleType,
} from '~/generated/api/consumer_bff.pb'
import {
  AFTER_SALE_OPEN_STATUSES,
  AFTER_SALE_REASON_KEYS,
  AFTER_SALE_STATUS_BADGES,
  AFTER_SALE_STATUS_KEYS,
  AFTER_SALE_TYPE_OPTIONS,
} from '~/utils/after-sale'
import { formatMoney } from '~/utils/money'

const DESC_MIN_LENGTH = 10

async function sha256Hex(file: File): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('')
}

/** 售后服务：对本商城可售后的订单发起申请（含凭证上传），并列出本商城的售后记录。 */
export function useAfterSalePage() {
  const { t } = useI18n()
  const route = useRoute()
  const toast = useToast()
  const orderApi = useOrderApi()
  const afterSaleApi = useAfterSaleApi()
  const storeContext = useStoreContext()
  const authStore = useAuthStore()
  const authModal = useAuthModal()

  const orders = ref<ConsumerOrderBrief[]>([])
  const loadingOrders = ref(true)
  const afterSales = ref<AfterSaleReply[]>([])
  const loadingAfterSales = ref(true)
  const submitting = ref(false)
  const uploadedFileNames = ref<string[]>([])

  const form = reactive({
    orderId: '',
    type: AfterSaleType.AFTER_SALE_TYPE_DISPUTE as AfterSaleType,
    reason: 'card_invalid',
    desc: '',
    evidenceFileIds: [] as string[],
    evidenceUploading: false,
  })

  const typeOptions = computed(() =>
    AFTER_SALE_TYPE_OPTIONS.map(({ value, key }) => ({ value, label: t(key) })),
  )
  const reasonOptions = computed(() =>
    Object.entries(AFTER_SALE_REASON_KEYS).map(([value, key]) => ({ value, label: t(key) })),
  )

  /** 可申请：只要已付款（非待支付、非已取消），且没有处理中的售后单。如果服务端给了 after_sale 也兼容。 */
  const eligibleOrders = computed(() => {
    const openOrderIds = new Set(
      afterSales.value.filter(a => AFTER_SALE_OPEN_STATUSES.includes(a.status)).map(a => a.orderId),
    )
    return orders.value.filter((o) => {
      const s = String(o.status || '').toLowerCase()
      const isPaid = !!s && !['pending_payment', 'wait_pay', 'cancelled'].includes(s)
      return (isPaid || o.actions?.includes('after_sale')) && !openOrderIds.has(o.orderId)
    })
  })

  const orderOptions = computed(() =>
    eligibleOrders.value.map(o => ({
      value: o.orderId,
      label: `${o.orderNo} · ${o.productName} · ${formatMoney(o.totalAmount, o.totalCurrency || 'USD')}`,
    })),
  )

  const descMinLength = DESC_MIN_LENGTH
  const canSubmit = computed(() =>
    !!form.orderId && form.desc.trim().length >= DESC_MIN_LENGTH && !form.evidenceUploading,
  )

  function statusText(status: string) {
    const key = AFTER_SALE_STATUS_KEYS[status]
    return key ? t(key) : status
  }

  function statusBadgeClass(status: string) {
    return AFTER_SALE_STATUS_BADGES[status] || 'badge--neutral'
  }

  function recordSubtext(item: AfterSaleReply) {
    const order = orders.value.find(o => o.orderId === item.orderId)
    const reasonKey = AFTER_SALE_REASON_KEYS[item.reason]
    return [order?.productName || item.orderNo, reasonKey ? t(reasonKey) : ''].filter(Boolean).join(' · ')
  }

  function viewDetail(id: string) {
    navigateTo(storeContext.path(`/after-sale/${id}`))
  }

  async function handleFileUpload(e: Event) {
    const input = e.target as HTMLInputElement
    const files = Array.from(input.files || [])
    if (!files.length) return

    form.evidenceUploading = true
    try {
      for (const file of files) {
        const contentType = file.type || 'image/png'
        const init = await afterSaleApi.initiateEvidenceUpload({
          filename: file.name,
          size: String(file.size),
          contentType,
          checksumSha256: await sha256Hex(file),
        })
        if (!init.instantUpload && init.uploadUrl) {
          const res = await fetch(init.uploadUrl, { method: 'PUT', headers: { 'Content-Type': contentType }, body: file })
          if (!res.ok) throw new Error(t('afterSale.uploadFailed'))
        }
        if (init.fileId) {
          form.evidenceFileIds.push(init.fileId)
          uploadedFileNames.value.push(file.name)
        }
      }
      toast.add({ title: t('afterSale.uploadSuccess', { count: files.length }), color: 'success' })
    } catch (err: any) {
      toast.add({ title: err?.message || t('afterSale.uploadFailed'), color: 'error' })
    } finally {
      form.evidenceUploading = false
      input.value = ''
    }
  }

  function removeFile(idx: number) {
    form.evidenceFileIds.splice(idx, 1)
    uploadedFileNames.value.splice(idx, 1)
  }

  async function submitAfterSale() {
    if (!canSubmit.value || submitting.value) return
    submitting.value = true
    try {
      const res = await afterSaleApi.createAfterSale({
        orderId: form.orderId,
        orderItemId: '',
        type: form.type,
        reason: form.reason,
        desc: form.desc.trim(),
        evidence: form.evidenceFileIds,
      })
      toast.add({ title: t('afterSale.submitSuccess'), color: 'success' })
      form.orderId = ''
      form.desc = ''
      form.evidenceFileIds = []
      uploadedFileNames.value = []
      if (res?.id) {
        viewDetail(res.id)
      } else {
        await fetchAfterSales()
      }
    } catch (err: any) {
      toast.add({ title: err?.message || t('afterSale.submitFailed'), color: 'error' })
    } finally {
      submitting.value = false
    }
  }

  async function fetchOrders() {
    loadingOrders.value = true
    try {
      const res = await orderApi.listOrders({ page: 1, pageSize: 100 })
      orders.value = res.items ?? []
    } catch {
      orders.value = []
    } finally {
      loadingOrders.value = false
    }
  }

  async function fetchAfterSales() {
    loadingAfterSales.value = true
    try {
      const res = await afterSaleApi.listAfterSales({ page: 1, pageSize: 50 })
      afterSales.value = res.items ?? []
    } catch (err: any) {
      afterSales.value = []
      toast.add({ title: err?.message || t('common.networkError'), color: 'error' })
    } finally {
      loadingAfterSales.value = false
    }
  }

  onMounted(async () => {
    if (!authStore.isLoggedIn) {
      authModal.openRegister({ redirect: route.fullPath })
      return
    }
    await Promise.all([fetchAfterSales(), fetchOrders()])

    // 订单页「申请售后 / 查看售后」带 afterSaleOrderId（orderId 或 orderNo）过来：
    // 该单已有处理中的售后就直达详情，否则预选该订单。
    const target = route.query.afterSaleOrderId as string
    if (!target) return
    const order = orders.value.find(o => o.orderId === target || o.orderNo === target)
    const open = afterSales.value.find(a =>
      AFTER_SALE_OPEN_STATUSES.includes(a.status) && (a.orderId === target || a.orderNo === target),
    )
    if (open) {
      navigateTo(storeContext.path(`/after-sale/${open.id}`), { replace: true })
    } else if (order && eligibleOrders.value.some(o => o.orderId === order.orderId)) {
      form.orderId = order.orderId
    }
  })

  return reactive({
    form, orderOptions, typeOptions, reasonOptions, loadingOrders, afterSales, loadingAfterSales,
    submitting, uploadedFileNames, canSubmit, descMinLength,
    statusText, statusBadgeClass, recordSubtext, viewDetail, handleFileUpload, removeFile, submitAfterSale,
  })
}

export type AfterSalePageVM = ReturnType<typeof useAfterSalePage>
