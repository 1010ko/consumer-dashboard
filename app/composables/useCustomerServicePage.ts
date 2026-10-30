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

  const { policies, fetchPolicies } = useStorePolicies()

  const storePolicyUrl = computed(() => {
    if (docKey.value === 'terms') return policies.value.termsUrl || ''
    if (docKey.value === 'privacy') return policies.value.privacyUrl || ''
    return ''
  })

  const fileType = computed<'image' | 'txt' | 'pdf' | 'none'>(() => {
    const url = storePolicyUrl.value
    if (!url) return 'none'
    const clean = (url.split('?')[0] || '').toLowerCase()
    if (/\.(png|jpe?g|webp|gif|bmp|svg)$/.test(clean)) return 'image'
    if (/\.txt$/.test(clean)) return 'txt'
    if (/\.pdf$/.test(clean)) return 'pdf'
    return 'none'
  })

  const textContent = ref('')
  const textLoading = ref(false)

  async function loadText(url: string) {
    textLoading.value = true
    try {
      const res = await fetch(url)
      if (res.ok) {
        textContent.value = await res.text()
      }
    } catch {}
    textLoading.value = false
  }

  const pdfBlobUrl = ref('')
  const pdfLoading = ref(false)
  const pdfError = ref(false)

  async function loadPdf(url: string) {
    pdfLoading.value = true
    pdfError.value = false
    if (pdfBlobUrl.value) {
      URL.revokeObjectURL(pdfBlobUrl.value)
      pdfBlobUrl.value = ''
    }
    try {
      let fetchUrl = url
      try {
        const parsed = new URL(url)
        parsed.searchParams.set('response-content-disposition', 'inline')
        fetchUrl = parsed.toString()
      } catch {}

      const res = await fetch(fetchUrl)
      if (!res.ok) throw new Error('Fetch failed')
      const blob = await res.blob()
      const cleanBlob = new Blob([blob], { type: 'application/pdf' })
      pdfBlobUrl.value = URL.createObjectURL(cleanBlob)
    } catch {
      pdfError.value = true
    } finally {
      pdfLoading.value = false
    }
  }

  watch(
    [docKey, storePolicyUrl, fileType],
    ([, url, type]) => {
      if (type === 'txt' && url) {
        loadText(url)
      } else if (type === 'pdf' && url) {
        loadPdf(url)
      }
    },
    { immediate: true }
  )

  onBeforeUnmount(() => {
    if (pdfBlobUrl.value) {
      URL.revokeObjectURL(pdfBlobUrl.value)
    }
  })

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

  onMounted(() => {
    fetchPolicies()
    fetchPolicyDoc()
  })

  return reactive({
    channels,
    hours,
    docKey,
    policyDoc,
    docLoading,
    storePolicyUrl,
    fileType,
    textContent,
    textLoading,
    pdfBlobUrl,
    pdfLoading,
    pdfError,
  })
}

export type CustomerServicePageVM = ReturnType<typeof useCustomerServicePage>
