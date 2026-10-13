import type { MyEntitlementItem } from '~/generated/api/consumer_bff.pb'
import { formatDateTime, formatMoney } from '~/utils/money'

/** 我的权益详情：兑换成功 / 商品发放领取成功后落到这里。 */
export function useEntitlementDetailPage() {
  const route = useRoute()
  const { t } = useI18n()
  const entitlementApi = useEntitlementApi()

  const item = ref<MyEntitlementItem | null>(null)
  const loading = ref(true)
  const error = ref('')

  const valueText = computed(() =>
    item.value && Number(item.value.displayPrice) > 0 ? formatMoney(item.value.displayPrice, item.value.currency || 'USD') : '',
  )
  const expiresText = computed(() => item.value?.expiresAt ? formatDateTime(item.value.expiresAt) : '')
  const usedText = computed(() => item.value?.usedAt ? formatDateTime(item.value.usedAt) : '')

  async function fetchData() {
    loading.value = true
    error.value = ''
    try {
      item.value = await entitlementApi.getMyEntitlement(String(route.params.id || ''))
    } catch (err: any) {
      item.value = null
      error.value = err?.message || t('common.networkError')
    } finally {
      loading.value = false
    }
  }

  onMounted(fetchData)

  return reactive({ item, loading, error, valueText, expiresText, usedText, fetchData })
}

export type EntitlementDetailPageVM = ReturnType<typeof useEntitlementDetailPage>
