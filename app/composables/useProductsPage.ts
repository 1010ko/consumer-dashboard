import type { ProductCard as ProductCardModel } from '~/generated/v1/consumer_bff.pb'

const PAGE_SIZE = 50

/** 商品列表：搜索、分类、排序与取数，和路由 query 双向同步。 */
export function useProductsPage() {
  const { t } = useI18n()
  const route = useRoute()
  const router = useRouter()
  const productApi = useProductApi()
  const storeContext = useStoreContext()

  const products = ref<ProductCardModel[]>([])
  // 筛选用的分类与侧边栏共用同一份（useAppShell，layout 已在服务端取），别再单独拉一遍
  const { categories } = useAppShell()
  const loading = ref(true)
  const loadingMore = ref(false)
  const totalCount = ref(0)
  const page = ref(1)
  const searchQuery = ref(String(route.query.search ?? ''))
  const activeCategory = ref(String(route.query.category ?? ''))
  const currentSort = ref('default')

  const hasMore = computed(() => products.value.length < totalCount.value)

  const activeCategoryName = computed(() => categories.value.find(c => c.id === activeCategory.value)?.name ?? '')

  const sortOptions = computed(() => [
    { key: 'default', label: t('products.sortDefault') },
    { key: 'sales_desc', label: t('products.sortSales') },
    { key: 'price_asc', label: t('products.sortPriceAsc') },
    { key: 'price_desc', label: t('products.sortPriceDesc') },
  ])

  function setCategory(id: string) {
    activeCategory.value = id
    router.replace({ query: { ...route.query, category: id || undefined } })
  }

  function clearFilters() {
    searchQuery.value = ''
    setCategory('')
  }

  // Keep local state in sync with sidebar / header navigation
  watch(() => route.query, (q) => {
    const cat = String(q.category ?? '')
    const search = String(q.search ?? '')
    if (cat !== activeCategory.value) activeCategory.value = cat
    if (search !== searchQuery.value) searchQuery.value = search
  })

  let searchTimer: ReturnType<typeof setTimeout>
  watch([currentSort, activeCategory], () => fetchProducts())
  watch(searchQuery, () => {
    clearTimeout(searchTimer)
    searchTimer = setTimeout(() => fetchProducts(), 300)
  })
  watch(() => storeContext.store.value?.storeId, (next, previous) => {
    if (next && previous && next !== previous) fetchProducts()
  })

  let requestSeq = 0
  // reset 为 true 时从第一页重取（筛选、排序变化）；false 时取下一页并追加
  async function fetchProducts(reset = true) {
    const seq = ++requestSeq
    if (reset) {
      page.value = 1
      loading.value = true
    } else {
      loadingMore.value = true
    }
    try {
      const res = await productApi.listProducts({
        keyword: searchQuery.value || undefined,
        category: activeCategory.value || undefined,
        sort: currentSort.value !== 'default' ? currentSort.value : undefined,
        page: page.value,
        pageSize: PAGE_SIZE,
      })
      if (seq !== requestSeq) return
      products.value = reset ? (res.items ?? []) : [...products.value, ...(res.items ?? [])]
      totalCount.value = Number(res.total ?? 0)
    } catch {
      if (seq !== requestSeq) return
      if (reset) {
        products.value = []
        totalCount.value = 0
      } else {
        page.value -= 1
      }
    } finally {
      if (seq === requestSeq) {
        loading.value = false
        loadingMore.value = false
      }
    }
  }

  function loadMore() {
    if (!hasMore.value || loading.value || loadingMore.value) return
    page.value += 1
    fetchProducts(false)
  }

  onMounted(() => {
    fetchProducts()
  })

  return reactive({
    products, categories, loading, loadingMore, totalCount, hasMore, searchQuery, activeCategory, currentSort,
    activeCategoryName, sortOptions, setCategory, clearFilters, loadMore,
  })
}

export type ProductsPageVM = ReturnType<typeof useProductsPage>
