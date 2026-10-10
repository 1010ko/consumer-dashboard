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
          <!-- <UIcon v-if="c.icon" :name="c.icon" class="size-4" /> -->
          {{ c.name }}
        </button>
      </div>

      <div class="no-scrollbar -mx-3 overflow-x-auto px-3 min-[360px]:-mx-4 min-[360px]:px-4 tab:mx-0 tab:px-0">
        <div class="tabs w-max">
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
    </div>

    <!-- Grid -->
    <div v-if="loading" class="grid grid-cols-2 gap-3 tab:grid-cols-3 desk:grid-cols-4">
      <div v-for="i in 8" :key="i" class="skeleton aspect-[3/4]" />
    </div>

    <div v-else-if="products.length" class="grid grid-cols-2 gap-3 tab:grid-cols-3 desk:grid-cols-4">
      <ProductCard v-for="p in products" :key="storeProductIdOf(p)" :product="p" />
    </div>

    <div v-else class="card flex flex-col items-center justify-center px-4 py-16 text-center">
      <UIcon name="i-lucide-search-x" class="mb-3 size-8 text-n32" />
      <div class="text-sm font-bold text-fg">{{ $t('products.noProductsFound') }}</div>
      <div class="mt-1 text-sm font-medium text-n56">{{ $t('products.noProductsDesc') }}</div>
      <button class="btn btn--tonal btn--sm mt-5" @click="clearFilters">{{ $t('products.clearFilters') }}</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ProductsPageVM } from '~/composables/useProductsPage'
import { storeProductIdOf } from '~/utils/store-context'

const props = defineProps<{ vm: ProductsPageVM }>()
const {
  products, categories, loading, totalCount, searchQuery, activeCategory, currentSort,
  activeCategoryName, sortOptions, setCategory, clearFilters,
} = toRefs(props.vm)
</script>
