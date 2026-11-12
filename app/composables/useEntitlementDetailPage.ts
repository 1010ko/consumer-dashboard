import type { DescriptorField, ElementOption } from '~/generated/v1/consumer_bff.pb'
import type { EntitlementDeliverable, EntitlementItem } from '~/composables/useEntitlementApi'
import { formatDateTime, formatMoney } from '~/utils/money'
import { pickOrderElements } from '~/utils/order-elements'

/** 时间线一格：done = 已发生；current = 当前所处；fail = 失败 / 过期终点。 */
export interface EntitlementTimelineStep {
  key: string
  time: string
  state: 'done' | 'current' | 'pending' | 'fail'
}

/**
 * 权益详情（X3）：时间线（领取 → 使用 → 交付 / 失败）、「去使用」（商品需要下单要素时弹表单，
 * 字段取商品要素定义）、交付后的卡密分级查看（CardSecretPanel，二次验证）。
 */
export function useEntitlementDetailPage() {
  const route = useRoute()
  const { t } = useI18n()
  const toast = useToast()
  const entitlementApi = useEntitlementApi()

  const id = computed(() => String(route.params.id || ''))
  const item = ref<EntitlementItem | null>(null)
  const loading = ref(true)
  const error = ref('')

  const deliverable = ref<EntitlementDeliverable | null>(null)
  const deliverableLoading = ref(false)
  const deliverableError = ref('')

  // 去使用：确认 / 下单要素表单
  const useDialogOpen = ref(false)
  const useSubmitting = ref(false)
  const fieldsLoading = ref(false)
  const fields = ref<DescriptorField[]>([])
  const fieldOptions = ref<Record<string, ElementOption[]>>({})
  const fieldValues = ref<Record<string, string>>({})
  const useError = ref('')

  const valueText = computed(() =>
    item.value && Number(item.value.displayPrice) > 0 ? formatMoney(item.value.displayPrice, item.value.currency || 'USD') : '',
  )
  const expiresText = computed(() => item.value?.expiresAt ? formatDateTime(item.value.expiresAt) : '')

  /** 可发起使用：未使用，或交付失败（已回退，可重试）。 */
  const canUse = computed(() => !!item.value && ['unused', 'delivery_failed'].includes(item.value.status))
  const usageEnabled = computed(() => item.value?.usageEnabled !== false)

  const timeline = computed<EntitlementTimelineStep[]>(() => {
    const e = item.value
    if (!e) return []
    const steps: EntitlementTimelineStep[] = [{ key: 'claimed', time: e.claimedAt || '', state: 'done' }]
    switch (e.status) {
      case 'expired':
        steps.push({ key: 'expired', time: e.expiresAt, state: 'fail' })
        break
      case 'delivery_failed':
        steps.push({ key: 'used', time: e.usedAt || '', state: 'done' })
        steps.push({ key: 'failed', time: e.fulfillmentUpdatedAt || '', state: 'fail' })
        break
      case 'in_use':
        steps.push({ key: 'used', time: e.usedAt || '', state: 'done' })
        steps.push({ key: 'delivering', time: e.fulfillmentUpdatedAt || '', state: 'current' })
        break
      case 'delivered':
        steps.push({ key: 'used', time: e.usedAt || '', state: 'done' })
        steps.push({ key: 'delivered', time: e.completedAt || e.fulfillmentUpdatedAt || '', state: 'done' })
        break
      default:
        steps.push({ key: 'used', time: '', state: 'current' })
        steps.push({ key: 'delivered', time: '', state: 'pending' })
    }
    return steps
  })

  async function fetchData() {
    loading.value = true
    error.value = ''
    try {
      item.value = await entitlementApi.getMyEntitlement(id.value)
      if (item.value.status === 'delivered') fetchDeliverable()
    } catch (err: any) {
      item.value = null
      error.value = err?.message || t('common.networkError')
    } finally {
      loading.value = false
    }
  }

  async function fetchDeliverable() {
    deliverableLoading.value = true
    deliverableError.value = ''
    try {
      deliverable.value = await entitlementApi.getEntitlementDeliverable(id.value)
    } catch (err: any) {
      deliverable.value = null
      deliverableError.value = err?.message || t('common.networkError')
    } finally {
      deliverableLoading.value = false
    }
  }

  function revealCards(password: string) {
    return entitlementApi.revealEntitlementDeliverable(id.value, password)
  }

  /** 直充类交付：回显客户自己填的下单要素。 */
  const topupElements = computed<Record<string, string>>(() => {
    try {
      const parsed = JSON.parse(deliverable.value?.elementValues || '{}')
      return parsed && typeof parsed === 'object' ? parsed : {}
    } catch {
      return {}
    }
  })

  async function openUse() {
    if (!item.value || !canUse.value || !usageEnabled.value) return
    useError.value = ''
    fieldValues.value = {}
    useDialogOpen.value = true
    fieldsLoading.value = true
    try {
      const desc = await entitlementApi.getElementDescriptor(item.value.productId)
      fields.value = desc.fields || []
      // 与下单页同口径：接收邮箱默认带入账号邮箱，用户仍可改
      const accountEmail = useAuthStore().user?.email
      if (accountEmail && fields.value.some(f => f.atomCode === 'EMAIL')) {
        fieldValues.value = { ...fieldValues.value, EMAIL: accountEmail }
      }
      fieldOptions.value = {}
      const skuId = item.value.skuId || ''
      await Promise.all(fields.value
        .filter(f => f.control === 'SELECT' || f.optionsMode === 'LOOKUP')
        .map(async (f) => {
          const res = await entitlementApi.getElementOptions(item.value!.productId, skuId, f.atomCode).catch(() => null)
          if (res?.items?.length) fieldOptions.value[f.atomCode] = res.items
        }))
    } catch (err: any) {
      fields.value = []
      useError.value = err?.message || t('common.networkError')
    } finally {
      fieldsLoading.value = false
    }
  }

  /** 要素字段名：沿用下单页的语言包（orderConfirm.atom*），未登记的原子码原样显示。 */
  const FIELD_LABEL_KEYS: Record<string, string> = {
    ACCOUNT: 'orderConfirm.atomAccount', SERVER: 'orderConfirm.atomServer', REGION: 'orderConfirm.atomRegion',
    EMAIL: 'orderConfirm.atomEmail', ROLE_ID: 'orderConfirm.atomRoleId', CHARACTER_NAME: 'orderConfirm.atomCharacterName',
    PLAYER_TAG: 'orderConfirm.atomPlayerTag',
  }
  function fieldLabel(atomCode: string) {
    const key = FIELD_LABEL_KEYS[atomCode]
    return key ? t(key) : atomCode
  }

  const missingRequired = computed(() =>
    fields.value.some(f => f.required && !(fieldValues.value[f.atomCode] || '').trim()),
  )

  async function submitUse() {
    if (!item.value || useSubmitting.value || missingRequired.value) return
    useSubmitting.value = true
    useError.value = ''
    try {
      const values = pickOrderElements(fields.value, code => fieldValues.value[code] || '')
      await entitlementApi.consumeEntitlement(item.value.id, values)
      useDialogOpen.value = false
      toast.add({ title: t('entitlement.useSubmitted'), color: 'success', icon: 'i-lucide-circle-check' })
      await fetchData()
    } catch (err: any) {
      useError.value = err?.message || t('common.networkError')
    } finally {
      useSubmitting.value = false
    }
  }

  onMounted(fetchData)

  return reactive({
    item, loading, error, valueText, expiresText, timeline, canUse, usageEnabled,
    deliverable, deliverableLoading, deliverableError, topupElements, fetchDeliverable, revealCards,
    useDialogOpen, useSubmitting, fieldsLoading, fields, fieldOptions, fieldValues, useError, missingRequired,
    fetchData, openUse, submitUse, fieldLabel,
  })
}

export type EntitlementDetailPageVM = ReturnType<typeof useEntitlementDetailPage>
