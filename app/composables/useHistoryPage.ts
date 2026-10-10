import type { ProductCard as ProductCardModel } from '~/generated/api/consumer_bff.pb'
import type { StorefrontHistoryItem as BrowseHistoryItem } from '~/composables/useBrowseHistoryApi'
import { formatMoney } from '~/utils/money'

/** 浏览足迹：列表、筛选/排序、批量管理与删除。展示形态（网格/时间线切换）归模板视图。 */
export function useHistoryPage() {
  const { t } = useI18n()
  const toast = useToast()
  const browseHistoryApi = useBrowseHistoryApi()
  const productApi = useProductApi()
  const productImageCache = useProductImageCache()
  const storeContext = useStoreContext()

  // ─── State ──────────────────────────────────────────────────────────────────
  const loading = ref(true)
  const error = ref('')
  const items = ref<BrowseHistoryItem[]>([])
  const searchQuery = ref('')
  const selectedCategory = ref('all')
  const selectedTimeRange = ref<'all' | 'today' | 'yesterday' | '7days' | '30days'>('all')
  const sortBy = ref<'default' | 'price_asc' | 'price_desc'>('default')

  const sortOptions = computed(() => [
    { label: t('history.sortDefault'), value: 'default' },
    { label: t('history.sortPriceAsc'), value: 'price_asc' },
    { label: t('history.sortPriceDesc'), value: 'price_desc' },
  ])

  const timeFilters = computed(() => [
    { id: 'all' as const, label: t('history.dateAll') },
    { id: 'today' as const, label: t('history.dateToday') },
    { id: 'yesterday' as const, label: t('history.dateYesterday') },
    { id: '7days' as const, label: t('history.date7Days') },
    { id: '30days' as const, label: t('history.date30Days') },
  ])

  // Batch Management
  const isBatchMode = ref(false)
  const selectedIds = ref<Set<string>>(new Set())
  const showBatchConfirmModal = ref(false)
  const isBatchRemoving = ref(false)

  // Clear All Modal
  const showClearModal = ref(false)
  const isClearing = ref(false)

  // Recommended products for empty state
  const recommendedProducts = ref<ProductCardModel[]>([])

  // ─── Computed ───────────────────────────────────────────────────────────────
  const totalCount = computed(() => items.value.length)

  // Dynamic category list from user's history
  const categoriesList = computed(() => {
    const map = new Map<string, number>()
    for (const it of items.value) {
      const c = it.product?.category || ''
      if (c) map.set(c, (map.get(c) || 0) + 1)
    }
    const list = [
      { id: 'all', label: t('history.categoryAll'), count: items.value.length },
    ]
    for (const [name, count] of map.entries()) {
      list.push({ id: name, label: name, count })
    }
    return list
  })

  // Latest activity timestamp
  const latestActivityTime = computed(() => {
    if (items.value.length === 0) return '—'
    const first = items.value[0]
    if (!first) return '—'
    return formatRelativeTime(first.browsedAt)
  })

  // Filtered and sorted items
  const filteredItems = computed(() => {
    let res = [...items.value]

    // Time range filter
    if (selectedTimeRange.value !== 'all') {
      const now = new Date()
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
      const yesterdayStart = todayStart - 86400000

      res = res.filter((it) => {
        const time = parseTimestamp(it.browsedAt)
        if (!time) return true
        if (selectedTimeRange.value === 'today') {
          return time >= todayStart
        }
        if (selectedTimeRange.value === 'yesterday') {
          return time >= yesterdayStart && time < todayStart
        }
        if (selectedTimeRange.value === '7days') {
          return time >= now.getTime() - 7 * 86400000
        }
        if (selectedTimeRange.value === '30days') {
          return time >= now.getTime() - 30 * 86400000
        }
        return true
      })
    }

    // Category filter
    if (selectedCategory.value !== 'all') {
      res = res.filter(i => (i.product?.category || '') === selectedCategory.value)
    }

    // Keyword search
    const q = searchQuery.value.trim().toLowerCase()
    if (q) {
      res = res.filter((i) => {
        const name = (i.product?.name || '').toLowerCase()
        const cat = (i.product?.category || '').toLowerCase()
        return name.includes(q) || cat.includes(q)
      })
    }

    // Sort
    if (sortBy.value === 'price_asc') {
      res.sort((a, b) => Number(a.product?.priceAmount || 0) - Number(b.product?.priceAmount || 0))
    } else if (sortBy.value === 'price_desc') {
      res.sort((a, b) => Number(b.product?.priceAmount || 0) - Number(a.product?.priceAmount || 0))
    } else {
      // Default: latest browsed first
      res.sort((a, b) => parseTimestamp(b.browsedAt) - parseTimestamp(a.browsedAt))
    }

    return res
  })

  // Chronologically grouped items
  interface HistoryGroup {
    dateKey: string
    dateLabel: string
    items: BrowseHistoryItem[]
  }

  const groupedItems = computed<HistoryGroup[]>(() => {
    const map = new Map<string, { label: string; items: BrowseHistoryItem[] }>()
    const now = new Date()
    const todayKey = formatDateKey(now)
    const yesterdayKey = formatDateKey(new Date(now.getTime() - 86400000))

    for (const it of filteredItems.value) {
      const d = parseDate(it.browsedAt)
      const key = d ? formatDateKey(d) : 'other'
      let label = key
      if (key === todayKey) label = t('history.dateToday')
      else if (key === yesterdayKey) label = t('history.dateYesterday')

      if (!map.has(key)) {
        map.set(key, { label, items: [] })
      }
      map.get(key)!.items.push(it)
    }

    return Array.from(map.entries()).map(([dateKey, val]) => ({
      dateKey,
      dateLabel: val.label,
      items: val.items,
    }))
  })

  const isAllSelected = computed(() => {
    if (filteredItems.value.length === 0) return false
    return filteredItems.value.every(i => selectedIds.value.has(i.productId))
  })

  // ─── Helpers ────────────────────────────────────────────────────────────────
  function parseTimestamp(raw?: string | number): number {
    if (!raw) return 0
    const num = Number(raw)
    if (!Number.isNaN(num) && num > 100000000000) return num
    const parsed = new Date(raw).getTime()
    return Number.isNaN(parsed) ? 0 : parsed
  }

  function parseDate(raw?: string | number): Date | null {
    const ts = parseTimestamp(raw)
    return ts > 0 ? new Date(ts) : null
  }

  function formatDateKey(d: Date): string {
    const p = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
  }

  function formatTimeOnly(raw?: string | number): string {
    const d = parseDate(raw)
    if (!d) return '—'
    const p = (n: number) => String(n).padStart(2, '0')
    return `${p(d.getHours())}:${p(d.getMinutes())}`
  }

  function formatRelativeTime(raw?: string | number): string {
    const ts = parseTimestamp(raw)
    if (!ts) return ''
    const diffSec = Math.floor((Date.now() - ts) / 1000)
    if (diffSec < 60) return t('history.justNow')
    if (diffSec < 3600) return t('history.minutesAgo', { n: Math.max(1, Math.floor(diffSec / 60)) })
    if (diffSec < 86400) return t('history.hoursAgo', { n: Math.floor(diffSec / 3600) })
    return t('history.daysAgo', { n: Math.floor(diffSec / 86400) })
  }

  function formatItemPrice(item: BrowseHistoryItem): string {
    if (!item.product) return ''
    return formatMoney(item.product.priceAmount, item.product.priceCurrency || 'USD')
  }

  function resetFilters() {
    searchQuery.value = ''
    selectedCategory.value = 'all'
    selectedTimeRange.value = 'all'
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

  // ─── API Actions ────────────────────────────────────────────────────────────
  async function fetchHistory() {
    loading.value = true
    error.value = ''
    try {
      const res = await browseHistoryApi.listBrowseHistory({ page: 1, pageSize: 50 })
      items.value = res.items ?? []

      // Cache cover images for fast subsequent loads
      for (const item of items.value) {
        if (item.productId && item.product?.coverImageUrl) {
          productImageCache.remember(item.productId, item.product.coverImageUrl)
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
    const prevItems = [...items.value]
    items.value = items.value.filter(i => i.productId !== productId)
    selectedIds.value.delete(productId)

    try {
      await browseHistoryApi.deleteBrowseHistory([productId])
      toast.add({
        title: t('history.deleteSuccess'),
        color: 'success',
        icon: 'i-lucide-check',
      })
    } catch (err: any) {
      items.value = prevItems
      toast.add({
        title: err?.message || t('common.actionFailed'),
        color: 'error',
        icon: 'i-lucide-alert-circle',
      })
    }
  }

  // Confirm batch delete
  async function confirmBatchDelete() {
    const idsToRemove = Array.from(selectedIds.value)
    if (idsToRemove.length === 0) return

    isBatchRemoving.value = true
    const prevItems = [...items.value]
    items.value = items.value.filter(i => !selectedIds.value.has(i.productId))

    try {
      await browseHistoryApi.deleteBrowseHistory(idsToRemove)
      toast.add({
        title: t('history.batchDeleteSuccess', { count: idsToRemove.length }),
        color: 'success',
        icon: 'i-lucide-check',
      })
      selectedIds.value.clear()
      isBatchMode.value = false
      showBatchConfirmModal.value = false
    } catch (err: any) {
      items.value = prevItems
      toast.add({
        title: err?.message || t('common.actionFailed'),
        color: 'error',
        icon: 'i-lucide-alert-circle',
      })
    } finally {
      isBatchRemoving.value = false
    }
  }

  // Confirm clear all
  async function confirmClearAll() {
    isClearing.value = true
    const prevItems = [...items.value]
    items.value = []

    try {
      await browseHistoryApi.clearBrowseHistory()
      toast.add({
        title: t('history.clearSuccess'),
        color: 'success',
        icon: 'i-lucide-check',
      })
      selectedIds.value.clear()
      isBatchMode.value = false
      showClearModal.value = false
    } catch (err: any) {
      items.value = prevItems
      toast.add({
        title: err?.message || t('common.actionFailed'),
        color: 'error',
        icon: 'i-lucide-alert-circle',
      })
    } finally {
      isClearing.value = false
    }
  }

  // Add to favorites quick action
  async function handleAddToFavorites(productId: string) {
    try {
      await productApi.addFavorite(productId)
      toast.add({
        title: t('history.addedToFavorites'),
        color: 'success',
        icon: 'i-lucide-heart',
      })
    } catch (err: any) {
      toast.add({
        title: err?.message || t('common.actionFailed'),
        color: 'error',
        icon: 'i-lucide-alert-circle',
      })
    }
  }

  // ─── Lifecycle ──────────────────────────────────────────────────────────────
  onMounted(async () => {
    await fetchHistory()
    if (items.value.length === 0) {
      fetchRecommendations()
    }
  })

  return reactive({
    loading, error, items, searchQuery, selectedCategory, selectedTimeRange, sortBy, sortOptions, timeFilters,
    isBatchMode, selectedIds, showBatchConfirmModal, isBatchRemoving, showClearModal, isClearing,
    recommendedProducts, totalCount, categoriesList, latestActivityTime, filteredItems, groupedItems, isAllSelected,
    formatTimeOnly, formatRelativeTime, formatItemPrice, resetFilters, toggleBatchMode, toggleSelectAll, onCardClick,
    fetchHistory, handleRemoveSingle, confirmBatchDelete, confirmClearAll, handleAddToFavorites,
  })
}

export type HistoryPageVM = ReturnType<typeof useHistoryPage>
