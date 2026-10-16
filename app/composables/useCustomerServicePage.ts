import type { PolicyDocReply } from '~/generated/api/consumer_bff.pb'
import { getFallbackPolicy } from '~/data/policies'

/** 商城联系方式与 ?doc= 政策文档；FAQ 独立放在帮助中心。 */
export function useCustomerServicePage() {
  const { locale } = useI18n()
  const route = useRoute()
  const globalApi = useGlobalApi()
  const { channels, hours } = useStoreSupport()

  const POLICY_KEYS = ['terms', 'privacy', 'refund', 'cookie']
  const docKey = computed(() => {
    const key = String(route.query.doc ?? '')
    return POLICY_KEYS.includes(key) ? key : ''
  })
  const policyDoc = ref<PolicyDocReply | null>(docKey.value ? getFallbackPolicy(docKey.value, locale.value) : null)
  const docLoading = ref(false)

  async function fetchPolicyDoc() {
    if (!docKey.value) {
      policyDoc.value = null
      return
    }
    const fallback = getFallbackPolicy(docKey.value, locale.value)
    if (!policyDoc.value) {
      policyDoc.value = fallback
    }
    docLoading.value = !policyDoc.value
    try {
      const res = await globalApi.getPolicyDocument(docKey.value)
      if (res && res.content) {
        policyDoc.value = res
      } else if (fallback) {
        policyDoc.value = fallback
      }
    } catch {
      if (!policyDoc.value) {
        policyDoc.value = fallback
      }
    } finally {
      docLoading.value = false
    }
  }

  watch(docKey, fetchPolicyDoc)

  onMounted(fetchPolicyDoc)

  return reactive({
    channels, hours, docKey, policyDoc, docLoading,
  })
}

export type CustomerServicePageVM = ReturnType<typeof useCustomerServicePage>
