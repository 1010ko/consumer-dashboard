<template>
  <div>
    <div class="mb-5 flex flex-col gap-1">
      <h1 class="ac-title">
        {{ searchQuery ? `${$t('products.resultsFor')} “${searchQuery}”` : activeCategoryName || $t('products.allProducts') }}
      </h1>
      <p class="text-sm text-secondary">{{ $t('products.foundCount') }} {{ totalCount }} {{ $t('products.itemsUnit') }}</p>
    </div>

    <!-- Search -->
    <div class="relative mb-4 max-w-xl">
      <UIcon name="i-lucide-search" class="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-n56" />
      <input
        v-model="searchQuery"
        type="search"
        class="field h-11 rounded-full pl-11"
        :placeholder="$t('products.searchPlaceholder')"
      />
    </div>

    <!-- Filters -->
    <div class="mb-6 flex flex-col gap-3 tab:flex-row tab:items-center tab:justify-between">
      <div class="no-scrollbar -mx-3 flex gap-2 overflow-x-auto px-3 min-[360px]:-mx-4 min-[360px]:px-4 tab:mx-0 tab:flex-wrap tab:px-0">
        <button
          type="button"
          class="h-9 shrink-0 rounded-full px-4 text-sm font-semibold transition-colors"
          :class="!activeCategory ? 'bg-accent text-white' : 'bg-white/10 text-fg hover:bg-white/15'"
          @click="setCategory('')"
        >
          {{ $t('common.all') }}
        </button>
        <button
          v-for="c in categories"
          :key="c.id"
          type="button"
          class="h-9 shrink-0 rounded-full px-4 text-sm font-semibold transition-colors"
          :class="activeCategory === c.id ? 'bg-accent text-white' : 'bg-white/10 text-fg hover:bg-white/15'"
          @click="setCategory(c.id)"
        >
          {{ c.name }}
        </button>
      </div>

      <div class="no-scrollbar -mx-3 overflow-x-auto px-3 min-[360px]:-mx-4 min-[360px]:px-4 tab:mx-0 tab:px-0">
        <div class="flex w-max gap-1 rounded-full bg-white/10 p-1">
          <button
            v-for="sort in sortOptions"
            :key="sort.key"
            type="button"
            class="h-8 rounded-full px-3.5 text-[13px] font-semibold transition-colors"
            :class="currentSort === sort.key ? 'bg-white text-accent' : 'text-fg/80 hover:text-fg'"
            @click="currentSort = sort.key"
          >
            {{ sort.label }}
          </button>
        </div>
      </div>
    </div>

    <!-- Grid -->
    <div v-if="loading" class="grid grid-cols-3 gap-2.5 min-[360px]:gap-3 tab:grid-cols-4 tab:gap-4 desk:grid-cols-6">
      <div v-for="i in 12" :key="i" class="skeleton aspect-[3/4] rounded-xl" />
    </div>

    <div v-else-if="products.length" class="grid grid-cols-3 gap-2.5 min-[360px]:gap-3 tab:grid-cols-4 tab:gap-4 desk:grid-cols-6">
      <ArcadeTile v-for="p in products" :key="storeProductIdOf(p)" :product="p" />
    </div>

    <div v-else class="ac-panel flex flex-col items-center justify-center px-4 py-16 text-center">
      <span class="ac-status ac-status--brand mb-3 h-14 w-14"><UIcon name="i-lucide-search-x" style="width: 26px; height: 26px" /></span>
      <div class="text-base font-bold">{{ $t('products.noProductsFound') }}</div>
      <div class="ac-muted mt-1 text-sm">{{ $t('products.noProductsDesc') }}</div>
      <button type="button" class="ac-btn ac-btn--primary mt-5" @click="clearFilters">{{ $t('products.clearFilters') }}</button>
    </div>

    <div v-if="!loading && hasMore" class="mt-4 flex justify-center">
      <button type="button" class="ac-btn ac-btn--ghost" :disabled="loadingMore" @click="loadMore">
        {{ $t('common.viewMore') }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ProductsPageVM } from '~/composables/useProductsPage'
import { storeProductIdOf } from '~/utils/store-context'
import ArcadeTile from '../components/ArcadeTile.vue'

const props = defineProps<{ vm: ProductsPageVM }>()
const {
  products, categories, loading, loadingMore, totalCount, hasMore, searchQuery, activeCategory, currentSort,
  activeCategoryName, sortOptions, setCategory, clearFilters, loadMore,
} = toRefs(props.vm)
</script>
