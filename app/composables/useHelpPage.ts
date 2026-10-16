import type { StoreFaqItem } from '~/composables/useFaqApi'

export function useHelpPage() {
  const { t, locale } = useI18n()
  const api = useFaqApi()
  const storeContext = useStoreContext()
  const items = ref<StoreFaqItem[]>([])
  const loading = ref(true)
  const failed = ref(false)
  const search = ref('')
  const category = ref('')
  let request = 0

  const categories = computed(() => Array.from(new Set(items.value.map(item => item.category))))
  const filtered = computed(() => {
    const keyword = search.value.trim().toLocaleLowerCase()
    return items.value.filter(item =>
      (!category.value || item.category === category.value)
      && (!keyword || `${item.question}\n${item.answer}`.toLocaleLowerCase().includes(keyword)),
    )
  })
  const platformItems = computed(() => filtered.value.filter(item => item.source === 'platform'))
  const storeItems = computed(() => filtered.value.filter(item => item.source === 'store'))

  function categoryLabel(code: string) {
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
    return labels[code] || code
  }

  async function reload() {
    const ticket = ++request
    const storeId = storeContext.store.value?.storeId
    const language = locale.value
    items.value = []
    failed.value = false
    loading.value = true
    const current = () => ticket === request && storeId === storeContext.store.value?.storeId && language === locale.value
    try {
      const result = await api.getStoreFaq()
      if (current()) items.value = result.items ?? []
    }
    catch {
      if (current()) failed.value = true
    }
    finally {
      if (current()) loading.value = false
    }
  }

  onMounted(() => {
    watch([() => storeContext.store.value?.storeId, locale], () => {
      category.value = ''
      void reload()
    }, { immediate: true })
  })

  return reactive({ loading, failed, search, category, categories, platformItems, storeItems, categoryLabel, reload })
}

export type HelpPageVM = ReturnType<typeof useHelpPage>
