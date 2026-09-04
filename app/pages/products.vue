<template>
  <div>
    <PageHeader
      :title="searchQuery ? `${$t('products.resultsFor')} “${searchQuery}”` : activeCategoryName || $t('products.allProducts')"
      :subtitle="`${$t('products.foundCount')} ${totalCount} ${$t('products.itemsUnit')}`"
      back="/"
    />

    <!-- Search -->
    <div class="relative mb-4">
      <UIcon name="i-lucide-search" class="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-n56" />
      <input
        v-model="searchQuery"
        type="search"
        class="field pl-11"
        :placeholder="$t('products.searchPlaceholder')"
      />
    </div>

    <!-- Filters -->
    <div class="mb-5 flex flex-col gap-3 tab:flex-row tab:items-center tab:justify-between">
      <div class="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 tab:mx-0 tab:flex-wrap tab:px-0">
        <button class="chip shrink-0" :class="{ 'chip--active': !activeCategory }" @click="setCategory('')">
          {{ $t('common.all') }}
        </button>
        <button
          v-for="c in categories"
          :key="c.id"
          class="chip shrink-0 gap-1.5"
          :class="{ 'chip--active': activeCategory === c.id }"
          @click="setCategory(c.id)"
        >
          <UIcon v-if="c.icon" :name="c.icon" class="size-4" />
          {{ c.name }}
        </button>
      </div>

      <div class="tabs self-start tab:self-auto">
        <button
          v-for="sort in sortOptions"
          :key="sort.key"
          class="tab"
          :class="{ 'tab--active': currentSort === sort.key }"
          @click="currentSort = sort.key"
        >
          {{ sort.label }}
        </button>
      </div>
    </div>

    <!-- Grid -->
    <div v-if="loading" class="grid grid-cols-2 gap-3 tab:grid-cols-3 desk:grid-cols-4">
      <div v-for="i in 8" :key="i" class="skeleton aspect-[3/4]" />
    </div>

    <div v-else-if="products.length" class="grid grid-cols-2 gap-3 tab:grid-cols-3 desk:grid-cols-4">
      <ProductCard v-for="p in products" :key="p.productId" :product="p" />
    </div>

    <div v-else class="card flex flex-col items-center justify-center px-4 py-16 text-center">
      <UIcon name="i-lucide-search-x" class="mb-3 size-8 text-n32" />
      <div class="text-sm font-bold text-white">{{ $t('products.noProductsFound') }}</div>
      <div class="mt-1 text-sm font-medium text-n56">{{ $t('products.noProductsDesc') }}</div>
      <button class="btn btn--tonal btn--sm mt-5" @click="clearFilters">{{ $t('products.clearFilters') }}</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ProductCard as ProductCardModel, ConsumerCategoryItem } from '~/generated/api/consumer_bff.pb'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const productApi = useProductApi()

const products = ref<ProductCardModel[]>([])
const categories = ref<ConsumerCategoryItem[]>([])
const loading = ref(true)
const totalCount = ref(0)
const searchQuery = ref(String(route.query.search ?? ''))
const activeCategory = ref(String(route.query.category ?? ''))
const currentSort = ref('default')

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

async function fetchProducts() {
  loading.value = true
  try {
    const res = await productApi.listProducts({
      keyword: searchQuery.value || undefined,
      category: activeCategory.value || undefined,
      sort: currentSort.value !== 'default' ? currentSort.value : undefined,
      page: 1,
      pageSize: 50,
    })
    products.value = res.items ?? []
    totalCount.value = Number(res.total ?? 0)
  } catch {
    products.value = []
    totalCount.value = 0
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  fetchProducts()
  try {
    const res = await productApi.listCategories()
    categories.value = (res.items ?? []).filter(c => !c.parentId).sort((a, b) => a.sort - b.sort)
  } catch {}
})
</script>
