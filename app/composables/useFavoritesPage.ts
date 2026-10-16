import type { ProductCard as ProductCardModel } from '~/generated/api/consumer_bff.pb'

/** 收藏：取数、分类统计、筛选排序、批量选择与删除（乐观更新 + 失败回滚）。网格/列表切换归视图。 */
export function useFavoritesPage() {
  const { t } = useI18n()
  const toast = useToast()
  const productApi = useProductApi()
  const productImageCache = useProductImageCache()
  const storeContext = useStoreContext()

  // ─── State ────────────────────────────────────────────────────────────────
  const loading = ref(true)
  const error = ref('')
  const items = ref<ProductCardModel[]>([])
  const searchQuery = ref('')
  const selectedCategory = ref('all')
  const sortBy = ref<'default' | 'price_asc' | 'price_desc' | 'sales'>('default')

  const sortOptions = computed(() => [
    { label: t('favorites.sortDefault'), value: 'default' },
    { label: t('favorites.sortPriceAsc'), value: 'price_asc' },
    { label: t('favorites.sortPriceDesc'), value: 'price_desc' },
    { label: t('favorites.sortSales'), value: 'sales' },
  ])

  // Batch Management
  const isBatchMode = ref(false)
  const selectedIds = ref<Set<string>>(new Set())
  const showBatchConfirmModal = ref(false)
  const isBatchRemoving = ref(false)
  const showClearModal = ref(false)
  const isClearing = ref(false)
  const pendingRemovals = ref(0)
  const clearStoreId = ref('')
  const clearDisabled = computed(() => loading.value || !!error.value || isClearing.value || isBatchRemoving.value || pendingRemovals.value > 0)

  // Recommended products for empty state
  const recommendedProducts = ref<ProductCardModel[]>([])

  // ─── Computed ─────────────────────────────────────────────────────────────
  const totalCount = computed(() => items.value.length)
  const availableCount = computed(() => items.value.filter(i => !i.soldOut).length)

  // Dynamic category list from user's favorites
  const categoriesList = computed(() => {
    const map = new Map<string, number>()
    for (const it of items.value) {
      const c = it.category || ''
      if (c) map.set(c, (map.get(c) || 0) + 1)
    }
    const list = [
      { id: 'all', label: t('favorites.categoryAll'), count: items.value.length },
    ]
    for (const [name, count] of map.entries()) {
      list.push({ id: name, label: name, count })
    }
    return list
  })

  // Filtered and sorted products
  const filteredItems = computed(() => {
    let res = [...items.value]

    // Category filter
    if (selectedCategory.value !== 'all') {
      res = res.filter(i => (i.category || '') === selectedCategory.value)
    }

    // Keyword search
    const q = searchQuery.value.trim().toLowerCase()
    if (q) {
      res = res.filter(i => {
        const name = (i.name || '').toLowerCase()
        const cat = (i.category || '').toLowerCase()
        return name.includes(q) || cat.includes(q)
      })
    }

    // Sort
    if (sortBy.value === 'price_asc') {
      res.sort((a, b) => Number(a.priceAmount || 0) - Number(b.priceAmount || 0))
    } else if (sortBy.value === 'price_desc') {
      res.sort((a, b) => Number(b.priceAmount || 0) - Number(a.priceAmount || 0))
    } else if (sortBy.value === 'sales') {
      res.sort((a, b) => Number(b.salesCount || 0) - Number(a.salesCount || 0))
    }

    return res
  })

  const isAllSelected = computed(() => {
    if (filteredItems.value.length === 0) return false
    return filteredItems.value.every(i => selectedIds.value.has(i.productId))
  })

  // ─── Helpers ──────────────────────────────────────────────────────────────
  function resetFilters() {
    searchQuery.value = ''
    selectedCategory.value = 'all'
  }

  function toggleBatchMode() {
    isBatchMode.value = !isBatchMode.value
    if (!isBatchMode.value) {
      selectedIds.value.clear()
    }
  }

  function toggleSelect(id: string) {
    const next = new Set(selectedIds.value)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    selectedIds.value = next
  }

  function toggleSelectAll() {
    if (isAllSelected.value) {
      selectedIds.value = new Set()
    } else {
      selectedIds.value = new Set(filteredItems.value.map(i => i.productId))
    }
  }

  function onCardClick(productId: string) {
    if (isBatchMode.value) {
      toggleSelect(productId)
    } else {
      navigateTo(storeContext.path(`/product-detail/${productId}`))
    }
  }

  // ─── API Actions ──────────────────────────────────────────────────────────
  async function fetchFavorites() {
    loading.value = true
    error.value = ''
    try {
      const res = await productApi.listFavorites({ page: 1, pageSize: 100 })
      items.value = res.items ?? []

      // Cache cover images
      for (const item of items.value) {
        if (item.productId && item.coverImageUrl) {
          productImageCache.remember(item.productId, item.coverImageUrl)
        }
      }
    } catch (err: any) {
      error.value = err?.message || t('common.networkError')
      items.value = []
    } finally {
      loading.value = false
    }
  }

  async function fetchRecommendations() {
    try {
      const res = await productApi.listProducts({ page: 1, pageSize: 8 })
      recommendedProducts.value = res.items ?? []
    } catch {
      recommendedProducts.value = []
    }
  }

  // Remove single item with optimistic update
  async function handleRemoveSingle(productId: string) {
    if (isClearing.value) return
    pendingRemovals.value++
    const prevItems = [...items.value]
    items.value = items.value.filter(i => i.productId !== productId)
    selectedIds.value.delete(productId)

    try {
      await productApi.removeFavorite(productId)
      toast.add({
        title: t('favorites.removeSuccess'),
        color: 'neutral',
        icon: 'i-lucide-check',
      })
    } catch (err: any) {
      // Rollback
      items.value = prevItems
      toast.add({
        title: err?.message || t('common.networkError'),
        color: 'error',
        icon: 'i-lucide-circle-alert',
      })
    } finally {
      pendingRemovals.value--
    }
  }

  // Batch remove items
  async function confirmBatchRemove() {
    if (selectedIds.value.size === 0 || isClearing.value) return
    isBatchRemoving.value = true

    const idsToRemove = Array.from(selectedIds.value)
    const prevItems = [...items.value]
    items.value = items.value.filter(i => !selectedIds.value.has(i.productId))
    showBatchConfirmModal.value = false

    try {
      await Promise.allSettled(idsToRemove.map(id => productApi.removeFavorite(id)))
      toast.add({
        title: t('favorites.batchRemoveSuccess', { count: idsToRemove.length }),
        color: 'success',
        icon: 'i-lucide-check-check',
      })
      selectedIds.value.clear()
      isBatchMode.value = false
    } catch {
      items.value = prevItems
      toast.add({
        title: t('common.networkError'),
        color: 'error',
      })
    } finally {
      isBatchRemoving.value = false
    }
  }

  function requestClearAll() {
    if (clearDisabled.value) return
    clearStoreId.value = storeContext.requireStore().storeId
    showClearModal.value = true
  }

  async function confirmClearAll() {
    if (!showClearModal.value || clearDisabled.value) return
    const storeId = clearStoreId.value
    if (storeContext.store.value?.storeId !== storeId) {
      showClearModal.value = false
      toast.add({ title: t('apiErrors.STORE_CONTEXT_CONFLICT'), color: 'error' })
      return
    }
    isClearing.value = true
    try {
      await productApi.clearFavorites()
      if (storeContext.store.value?.storeId === storeId) {
        items.value = []
        selectedIds.value.clear()
        isBatchMode.value = false
        showBatchConfirmModal.value = false
        resetFilters()
      }
      showClearModal.value = false
      toast.add({ title: t('favorites.clearSuccess'), color: 'success', icon: 'i-lucide-check' })
    } catch (err: unknown) {
      toast.add({
        title: err instanceof Error ? err.message : t('common.actionFailed'),
        color: 'error',
        icon: 'i-lucide-alert-circle',
      })
    } finally {
      isClearing.value = false
    }
  }

  onMounted(() => {
    fetchFavorites()
    fetchRecommendations()
  })

  return reactive({
    loading, error, items, searchQuery, selectedCategory, sortBy, sortOptions,
    isBatchMode, selectedIds, showBatchConfirmModal, isBatchRemoving, recommendedProducts,
    showClearModal, isClearing, clearDisabled, requestClearAll, confirmClearAll,
    totalCount, availableCount, categoriesList, filteredItems, isAllSelected,
    resetFilters, toggleBatchMode, toggleSelect, toggleSelectAll, onCardClick,
    fetchFavorites, handleRemoveSingle, confirmBatchRemove,
  })
}

export type FavoritesPageVM = ReturnType<typeof useFavoritesPage>
