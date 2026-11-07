import type { ConsumerStoreCategory, ConsumerStoreSupplier } from '~/generated/api/consumer_store.pb'
import { useI18n } from '#imports'
import { normalizeStoreCategory, type StorefrontProductCard } from '~/utils/storefront-adapters'

export function useSupplierShopPage() {
  const { t, locale } = useI18n()
  const route = useRoute()
  const router = useRouter()
  const productApi = useProductApi()
  const storeContext = useStoreContext()

  const supplierId = computed(() => String(route.params.id || ''))
  const loading = ref(true)
  const productsLoading = ref(false)
  const supplierError = ref(false)

  const supplier = ref<ConsumerStoreSupplier | null>(null)
  const rawCategories = ref<ConsumerStoreCategory[]>([])
  const onSaleCount = ref('0')
  const totalProductCount = ref('0')

  const categories = computed(() => {
    return rawCategories.value.map(c => normalizeStoreCategory(c, locale.value))
  })

  const products = ref<StorefrontProductCard[]>([])
  const totalCount = ref(0)
  const searchQuery = ref(String(route.query.search ?? ''))
  const activeCategory = ref(String(route.query.category ?? ''))
  const currentSort = ref(String(route.query.sort ?? 'default'))
  const currentPage = ref(Number(route.query.page ?? 1) || 1)
  const pageSize = ref(24)

  const activeCategoryName = computed(() => {
    return categories.value.find(c => c.id === activeCategory.value)?.name ?? ''
  })

  const sortOptions = computed(() => [
    { key: 'default', label: t('products.sortDefault') },
    { key: 'sales_desc', label: t('products.sortSales') },
    { key: 'price_asc', label: t('products.sortPriceAsc') },
    { key: 'price_desc', label: t('products.sortPriceDesc') },
  ])

  const totalPages = computed(() => Math.max(1, Math.ceil(totalCount.value / pageSize.value)))

  function setCategory(id: string) {
    activeCategory.value = id
    currentPage.value = 1
    updateRouteQuery()
  }

  function setSort(sortKey: string) {
    currentSort.value = sortKey
    currentPage.value = 1
    updateRouteQuery()
  }

  function clearFilters() {
    searchQuery.value = ''
    activeCategory.value = ''
    currentSort.value = 'default'
    currentPage.value = 1
    updateRouteQuery()
  }

  function setPage(page: number) {
    if (page < 1 || page > totalPages.value || page === currentPage.value) return
    currentPage.value = page
    updateRouteQuery()
    if (import.meta.client) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  function updateRouteQuery() {
    router.replace({
      query: {
        ...route.query,
        search: searchQuery.value || undefined,
        category: activeCategory.value || undefined,
        sort: currentSort.value !== 'default' ? currentSort.value : undefined,
        page: currentPage.value > 1 ? String(currentPage.value) : undefined,
      },
    })
  }

  let searchTimer: ReturnType<typeof setTimeout>
  watch([currentSort, activeCategory, currentPage], () => {
    fetchProducts()
  })

  watch(searchQuery, () => {
    clearTimeout(searchTimer)
    searchTimer = setTimeout(() => {
      currentPage.value = 1
      updateRouteQuery()
      fetchProducts()
    }, 300)
  })

  watch(() => storeContext.store.value?.storeId, (next, previous) => {
    if (next && previous && next !== previous) {
      fetchSupplier()
    }
  })

  async function fetchSupplier() {
    if (!supplierId.value) return
    loading.value = true
    supplierError.value = false
    try {
      const reply = await productApi.getStoreSupplier(supplierId.value)
      supplier.value = reply.supplier || null
      rawCategories.value = reply.categories || []
      onSaleCount.value = reply.onSaleCount || '0'
      totalProductCount.value = reply.totalProductCount || '0'
      await fetchProducts()
    } catch {
      supplierError.value = true
      supplier.value = null
      rawCategories.value = []
      products.value = []
      totalCount.value = 0
    } finally {
      loading.value = false
    }
  }

  async function fetchProducts() {
    if (!supplierId.value) return
    productsLoading.value = true
    try {
      const res = await productApi.listStoreSupplierProducts(supplierId.value, {
        categoryId: activeCategory.value || undefined,
        keyword: searchQuery.value.trim() || undefined,
        sort: currentSort.value !== 'default' ? currentSort.value : undefined,
        page: currentPage.value,
        pageSize: pageSize.value,
      })
      products.value = res.items ?? []
      totalCount.value = Number(res.total ?? 0)
    } catch {
      products.value = []
      totalCount.value = 0
    } finally {
      productsLoading.value = false
    }
  }

  onMounted(() => {
    fetchSupplier()
  })

  return reactive({
    supplierId,
    supplier,
    categories,
    products,
    loading,
    productsLoading,
    supplierError,
    totalCount,
    searchQuery,
    activeCategory,
    currentSort,
    currentPage,
    pageSize,
    totalPages,
    activeCategoryName,
    sortOptions,
    setCategory,
    setSort,
    clearFilters,
    setPage,
    fetchSupplier,
  })
}

export type SupplierShopPageVM = ReturnType<typeof useSupplierShopPage>

