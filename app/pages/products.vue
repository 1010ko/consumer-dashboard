<template>
  <div class="pb-10">
    <PageHeader title="全部商品" back="/" />

    <!-- Search Bar -->
    <div class="px-5 py-3 bg-dark-800/95 border-b border-white/5">
      <UInput
        v-model="searchQuery"
        size="lg"
        placeholder="搜索视频会员、音乐会员、游戏点卡..."
        icon="i-heroicons-magnifying-glass"
        class="max-w-150 mx-auto block"
        :ui="{
          base: 'bg-white/3 border-white/10 focus:border-gold-400/40 focus:ring-1 focus:ring-gold-400/20 shadow-none',
          leading: 'text-gray-500',
        }"
      />
    </div>

    <!-- Content -->
    <div class="max-w-300 mx-auto px-5 py-4">
      <!-- Toolbar -->
      <div class="flex justify-between items-center bg-white/3 border border-white/6 rounded-xl px-4 py-3 mb-4">
        <div class="text-sm text-gray-500">
          共找到 <strong class="text-gold-400">{{ totalCount }}</strong> 件商品
        </div>
        <div class="flex gap-1 max-md:hidden">
          <UButton
            v-for="sort in sortOptions"
            :key="sort.key"
            :label="sort.label"
            :variant="currentSort === sort.key ? 'subtle' : 'ghost'"
            size="xs"
            :color="currentSort === sort.key ? 'primary' : 'neutral'"
            @click="handleSelectSort(sort.key)"
          />
        </div>
      </div>

      <!-- Loading Skeleton -->
      <div v-if="loading" class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        <div v-for="i in 12" :key="i" class="bg-white/3 border border-white/6 rounded-2xl overflow-hidden animate-pulse">
          <div class="h-40 bg-white/5"></div>
          <div class="p-3.5 space-y-2">
            <div class="h-3 bg-white/5 rounded w-3/4"></div>
            <div class="h-3 bg-white/5 rounded w-1/2"></div>
          </div>
        </div>
      </div>

      <!-- Product Grid -->
      <div v-else class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        <div
          v-for="p in products"
          :key="p.productId"
          class="bg-white/3 border border-white/6 rounded-2xl overflow-hidden cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:border-gold-400/20 hover:shadow-[0_8px_32px_rgba(0,0,0,0.4)]"
          @click="navigateTo(`/product-detail/${p.productId}`)"
        >
          <div class="h-40 w-full relative overflow-hidden flex items-center justify-center bg-white/3">
            <img v-if="p.coverImageUrl" :src="p.coverImageUrl" :alt="p.name" class="w-full h-full object-cover" />
            <UIcon v-else name="i-heroicons-sparkles" class="w-8 h-8 text-gold-400/40" />
            <span
              v-if="p.tags && p.tags.length > 0"
              class="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg text-[10px] font-bold text-dark-800 bg-gold-400 uppercase"
            >
              {{ p.tags[0] }}
            </span>
          </div>
          <div class="p-3.5">
            <div class="text-[13px] font-bold text-white mb-1 leading-[1.3] line-clamp-2">{{ p.name }}</div>
            <div class="text-[11px] text-gray-500 mb-2.5 leading-[1.3]">{{ p.category }}</div>
            <div class="flex justify-between items-center">
              <div>
                <span class="text-lg font-black text-red-400">
                  <small class="text-[11px]">{{ p.priceCurrency }}</small>
                  {{ (Number(p.priceAmount) / 100).toFixed(2) }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- Empty State -->
        <div v-if="!loading && products.length === 0" class="col-span-full flex flex-col items-center justify-center py-16 px-4 border border-dashed border-white/10 rounded-2xl bg-white/[0.01] text-center">
          <div class="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-3.5 text-gold-400">
            <UIcon name="i-heroicons-magnifying-glass" class="w-7 h-7" />
          </div>
          <div class="text-sm font-bold text-white mb-1">没有找到相关商品</div>
          <div class="text-xs text-zinc-400">建议尝试其他关键词或清空筛选条件</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ProductCard } from '~/generated/api/consumer_bff.pb'

const productApi = useProductApi()

const products = ref<ProductCard[]>([])
const loading = ref(true)
const totalCount = ref(0)
const searchQuery = ref('')
const currentSort = ref('default')

const sortOptions = [
  { key: 'default', label: '综合排序' },
  { key: 'sales_desc', label: '销量优先' },
  { key: 'price_asc', label: '价格升序' },
  { key: 'price_desc', label: '价格降序' },
]

function handleSelectSort(key: string) {
  currentSort.value = key
}

// 搜索/排序变更后重新加载
let searchTimer: ReturnType<typeof setTimeout>
watch([currentSort], () => fetchProducts())
watch(searchQuery, () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => fetchProducts(), 350)
})

async function fetchProducts() {
  loading.value = true
  try {
    const res = await productApi.listProducts({
      keyword: searchQuery.value || undefined,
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

/** 格式化价格（最小货币单位整数 → 带小数的展示值） */
function formatPrice(amount: string, currency: string): string {
  const num = Number(amount) / 100
  return `${currency} ${num.toFixed(2)}`
}

onMounted(() => {
  fetchProducts()
})
</script>
