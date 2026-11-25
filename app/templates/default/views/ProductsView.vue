<template>
  <div>
    <!-- 尺寸参考 LootBar 列表页：内容区 1200、标题 32/600、搜索框 248×38、网格 7 列（列距 16 / 行距 32） -->
    <nav class="flex min-w-0 items-center gap-1 text-sm" :aria-label="$t('market.breadcrumb')">
      <NuxtLink :to="storeContext.path('/')" class="shrink-0 no-underline"><span class="mk-link">{{ $t('nav.home') }}</span></NuxtLink>
      <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-n32" />
      <span class="truncate font-medium text-fg">{{ activeCategoryName || $t('products.allProducts') }}</span>
    </nav>

    <div class="mt-3 flex items-end justify-between gap-4 border-b border-n8 pb-4">
      <h1 class="min-w-0 truncate text-2xl font-semibold leading-8 text-fg desk:text-[32px] desk:leading-10">{{ title }}</h1>
      <span class="shrink-0 text-sm text-n72 desk:text-base">{{ $t('products.foundCount') }} {{ totalCount }} {{ $t('products.itemsUnit') }}</span>
    </div>

    <div class="mt-4 flex flex-col gap-3 tab:flex-row tab:items-center tab:justify-between">
      <div class="relative w-full tab:w-[248px]">
        <UIcon name="i-lucide-search" class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-n56" />
        <input
          v-model="searchQuery"
          type="search"
          class="field field--sm h-11 desk:h-[38px] rounded-lg pl-9"
          :placeholder="$t('products.searchPlaceholder')"
        />
      </div>

      <!-- 排序：文字链接，选中项用压暗一档的主色（小字号下对比度够） -->
      <div class="flex items-center text-sm">
        <template v-for="(sort, i) in sortOptions" :key="sort.key">
          <span v-if="i > 0" class="mx-1.5 h-3.5 w-px bg-n16" aria-hidden="true" />
          <button
            type="button"
            class="h-10 whitespace-nowrap px-1 transition-colors duration-150"
            :class="currentSort === sort.key ? 'font-semibold' : 'text-n56 hover:text-fg'"
            :style="currentSort === sort.key ? 'color: var(--color-accent-pressed)' : undefined"
            :aria-pressed="currentSort === sort.key"
            @click="currentSort = sort.key"
          >
            {{ sort.label }}
          </button>
        </template>
      </div>
    </div>

    <!-- 分类：桌面端页头已有分类栏，这里只给手机/平板 -->
    <div v-if="categories.length" class="mt-3 desk:hidden">
      <div class="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 tab:mx-0 tab:px-0">
        <button type="button" class="chip shrink-0" :class="!activeCategory ? 'chip--active' : 'bg-white'" @click="setCategory('')">
          {{ $t('common.all') }}
        </button>
        <button
          v-for="c in categories"
          :key="c.id"
          type="button"
          class="chip shrink-0"
          :class="activeCategory === c.id ? 'chip--active' : 'bg-white'"
          @click="setCategory(c.id)"
        >
          {{ c.name }}
        </button>
      </div>
    </div>

    <div v-if="loading" class="mt-5 grid grid-cols-3 gap-x-3 gap-y-4 tab:grid-cols-5 tab:gap-x-4 tab:gap-y-6 desk:grid-cols-7 desk:gap-y-8">
      <div v-for="i in 14" :key="i" class="skeleton aspect-[2/3] rounded-lg" />
    </div>

    <div v-else-if="products.length" class="mk-stagger mt-5 grid grid-cols-3 gap-x-3 gap-y-4 tab:grid-cols-5 tab:gap-x-4 tab:gap-y-6 desk:grid-cols-7 desk:gap-y-8">
      <MarketProductCard v-for="p in products" :key="storeProductIdOf(p)" :product="p" />
    </div>

    <div v-else class="card mt-5 flex flex-col items-center justify-center px-4 py-16 text-center">
      <UIcon name="i-lucide-search-x" class="mb-3 size-8 text-n32" />
      <div class="text-sm font-semibold text-fg">{{ $t('products.noProductsFound') }}</div>
      <div class="mt-1 text-sm text-n56">{{ $t('products.noProductsDesc') }}</div>
      <button type="button" class="btn btn--tonal btn--sm mt-5 rounded-full" @click="clearFilters">{{ $t('products.clearFilters') }}</button>
    </div>

    <div v-if="!loading && hasMore" class="mt-6 flex justify-center">
      <button type="button" class="btn btn--outline btn--sm h-10 rounded-lg px-6 desk:h-9" :disabled="loadingMore" @click="loadMore">
        {{ $t('common.viewMore') }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ProductsPageVM } from '~/composables/useProductsPage'
import { storeProductIdOf } from '~/utils/store-context'
import MarketProductCard from '../components/MarketProductCard.vue'

const props = defineProps<{ vm: ProductsPageVM }>()
const {
  products, categories, loading, loadingMore, totalCount, hasMore, searchQuery, activeCategory, currentSort,
  activeCategoryName, sortOptions, setCategory, clearFilters, loadMore,
} = toRefs(props.vm)

const { t } = useI18n()
const storeContext = useStoreContext()

const title = computed(() =>
  searchQuery.value
    ? `${t('products.resultsFor')} “${searchQuery.value}”`
    : activeCategoryName.value || t('products.allProducts'),
)
</script>
