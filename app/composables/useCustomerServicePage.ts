import type { FaqItem, PolicyDocReply } from '~/generated/api/consumer_bff.pb'
import { getFallbackPolicy } from '~/data/policies'

/** 帮助中心：?doc= 政策文档（接口优先、内置兜底）与 FAQ 分类筛选。 */
export function useCustomerServicePage() {
  const { t, locale } = useI18n()
  const route = useRoute()
  const faqApi = useFaqApi()
  const globalApi = useGlobalApi()
  const storeContext = useStoreContext()
  const supportEmail = computed(() => storeContext.store.value?.customerServiceEmail || 'support@giftumo.com')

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

  const faqs = ref<FaqItem[]>([])
  const faqsLoading = ref(true)
  const activeFaqCategory = ref('')

  const faqCategories = computed(() => Array.from(new Set(faqs.value.map(f => f.category).filter(Boolean))))
  const filteredFaqs = computed(() =>
    activeFaqCategory.value ? faqs.value.filter(f => f.category === activeFaqCategory.value) : faqs.value,
  )

  function categoryLabel(cat: string): string {
    const labels: Record<string, string> = {
      order: t('customerService.quickOrderQuery'),
      payment: t('customerService.quickPaymentProblem'),
      card: t('customerService.quickCardProblem'),
      cardkey: t('customerService.quickCardProblem'),
      refund: t('customerService.quickRefundQuery'),
      'after-sale': t('customerService.quickRefundQuery'),
      account: t('customerService.quickAccountProblem'),
      product: t('customerService.catProduct'),
      other: t('customerService.catOther'),
    }
    return labels[cat] || cat
  }

  async function fetchFaqs() {
    faqsLoading.value = true
    try {
      const res = await faqApi.getFaq()
      faqs.value = res.items ?? []
    } catch {
      faqs.value = [
        { question: t('customerService.faq1Q'), answer: t('customerService.faq1A'), category: 'card' },
        { question: t('customerService.faq2Q'), answer: t('customerService.faq2A'), category: 'payment' },
        { question: t('customerService.faq3Q'), answer: t('customerService.faq3A'), category: 'card' },
        { question: t('customerService.faq4Q'), answer: t('customerService.faq4A'), category: 'after-sale' },
      ]
    } finally {
      faqsLoading.value = false
    }
  }

  onMounted(() => {
    fetchPolicyDoc()
    fetchFaqs()
  })

  return reactive({
    supportEmail, docKey, policyDoc, docLoading, faqsLoading, activeFaqCategory,
    faqCategories, filteredFaqs, categoryLabel,
  })
}

export type CustomerServicePageVM = ReturnType<typeof useCustomerServicePage>
