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
          共找到 <strong class="text-gold-400">{{ products.length }}</strong> 件商品
        </div>
        <div class="flex gap-1 max-md:hidden">
          <UButton
            v-for="sort in sortOptions"
            :key="sort.key"
            :label="sort.label"
            :variant="currentSort === sort.key ? 'subtle' : 'ghost'"
            size="xs"
            :color="currentSort === sort.key ? 'primary' : 'neutral'"
            @click="currentSort = sort.key"
          />
        </div>
      </div>

      <!-- Product Grid -->
      <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        <div
          v-for="p in filteredProducts"
          :key="p.id"
          class="bg-white/3 border border-white/6 rounded-2xl overflow-hidden cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:border-gold-400/20 hover:shadow-[0_8px_32px_rgba(0,0,0,0.4)]"
          @click="navigateTo(`/product-detail/${p.id}`)"
        >
          <div class="h-40 w-full relative overflow-hidden">
            <img :src="p.image" :alt="p.name" class="w-full h-full object-cover" />
            <span
              v-if="p.tag"
              class="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg text-[10px] font-bold text-dark-800 bg-gold-400 uppercase"
            >
              {{ p.tag }}
            </span>
          </div>
          <div class="p-3.5">
            <div class="text-[13px] font-bold text-white mb-1 leading-[1.3] line-clamp-2">{{ p.name }}</div>
            <div class="text-[11px] text-gray-500 mb-2.5 leading-[1.3]">{{ p.desc }}</div>
            <div class="flex justify-between items-center">
              <div>
                <span class="text-lg font-black text-gold-400"><small class="text-[11px]">$</small>{{ p.price.toFixed(2) }}</span>
              </div>
              <button
                class="w-8 h-8 bg-gold-400/10 border border-gold-400/25 rounded-[10px] text-gold-400 text-lg font-bold flex items-center justify-center cursor-pointer transition-all duration-200 hover:bg-gold-400 hover:text-dark-800 hover:border-gold-400 hover:scale-110"
                @click.stop
              >
                +
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const { products } = useMockData()
const searchQuery = ref('')
const currentSort = ref('default')
const sortOptions = [
  { key: 'default', label: '综合排序' },
  { key: 'sales', label: '销量优先' },
  { key: 'price-asc', label: '价格升序' },
  { key: 'price-desc', label: '价格降序' },
]

const filteredProducts = computed(() => {
  let result = [...products]
  if (searchQuery.value) {
    const q = searchQuery.value.toLowerCase()
    result = result.filter(p => p.name.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q))
  }
  if (currentSort.value === 'price-asc') result.sort((a, b) => a.price - b.price)
  if (currentSort.value === 'price-desc') result.sort((a, b) => b.price - a.price)
  return result
})
</script>
