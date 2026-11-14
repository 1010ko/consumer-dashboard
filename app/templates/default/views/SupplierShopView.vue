<template>
  <div>
    <nav class="flex min-w-0 items-center gap-1 text-sm" :aria-label="$t('market.breadcrumb')">
      <NuxtLink :to="storeContext.path('/')" class="shrink-0 no-underline"><span class="mk-link">{{ $t('nav.home') }}</span></NuxtLink>
      <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-n32" />
      <NuxtLink :to="storeContext.path('/products')" class="shrink-0 no-underline"><span class="mk-link">{{ $t('nav.products') }}</span></NuxtLink>
      <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-n32" />
      <span class="truncate font-medium text-fg">{{ supplier?.name || supplierId }}</span>
    </nav>

    <!-- 店铺头 -->
    <div v-if="loading" class="card mt-3 p-5 tab:p-6">
      <div class="flex items-center gap-4">
        <div class="skeleton h-14 w-14 shrink-0 rounded-lg" />
        <div class="flex-1 space-y-2">
          <div class="skeleton h-6 w-48 rounded-md" />
          <div class="skeleton h-4 w-64 rounded" />
        </div>
      </div>
    </div>

    <section v-else-if="supplier" class="card mk-rise mt-3 overflow-hidden">
      <div class="flex items-start gap-4 p-5 tab:p-6" style="background: var(--mk-grad-soft)">
        <span class="mk-grad-badge h-14 w-14 rounded-lg"><UIcon name="i-lucide-store" style="width: 26px; height: 26px" /></span>
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-2">
            <h1 class="truncate text-xl font-semibold leading-7 text-fg desk:text-2xl desk:leading-8">{{ supplier.name }}</h1>
            <span class="badge badge--accent gap-1">
              <UIcon name="i-lucide-badge-check" style="width: 12px; height: 12px" />
              <span>{{ $t('supplier.certifiedShop') }}</span>
            </span>
          </div>
          <div class="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-n56">
            <span class="flex items-center gap-1 font-medium text-fg">
              <UIcon name="i-lucide-star" class="fill-current text-amber-500" style="width: 14px; height: 14px" />
              <span>4.9</span>
            </span>
            <span class="flex items-center gap-1">
              <UIcon name="i-lucide-shield-check" class="text-green" style="width: 14px; height: 14px" />
              <span>{{ $t('supplier.fulfillmentGuarantee') }}</span>
            </span>
            <span class="tabular-nums">#{{ supplier.supplierId }}</span>
          </div>
          <p class="mt-2 text-sm leading-[22px] text-n72">{{ $t('supplier.defaultDesc') }}</p>
        </div>
      </div>
    </section>

    <div v-else-if="supplierError" class="card mt-3 flex flex-col items-center justify-center px-4 py-16 text-center">
      <span class="mk-status mk-status--muted mb-4 h-14 w-14"><UIcon name="i-lucide-store" style="width: 26px; height: 26px" /></span>
      <div class="text-base font-semibold text-fg">{{ $t('supplier.notFound') }}</div>
      <div class="mt-1 text-sm text-n56">{{ $t('supplier.notFoundDesc') }}</div>
      <NuxtLink :to="storeContext.path('/products')" class="btn btn--outline btn--sm mt-5 h-10 rounded-lg px-5 no-underline desk:h-9">
        {{ $t('productDetail.backToProducts') }}
      </NuxtLink>
    </div>

    <template v-if="!supplierError">
      <!-- 工具栏：与商品列表页同规格（搜索 248×38 + 文字排序） -->
      <div class="mt-5 flex flex-col gap-3 tab:flex-row tab:items-center tab:justify-between">
        <div class="relative w-full tab:w-[248px]">
          <UIcon name="i-lucide-search" class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-n56" />
          <input
            v-model="searchQuery"
            type="search"
            class="field field--sm h-11 rounded-lg pl-9 desk:h-[38px]"
            :placeholder="$t('supplier.searchPlaceholder')"
          />
        </div>

        <div class="flex items-center text-sm">
          <template v-for="(sort, i) in sortOptions" :key="sort.key">
            <span v-if="i > 0" class="mx-1.5 h-3.5 w-px bg-n16" aria-hidden="true" />
            <button
              type="button"
              class="h-10 whitespace-nowrap px-1 transition-colors duration-150"
              :class="currentSort === sort.key ? 'font-semibold' : 'text-n56 hover:text-fg'"
              :style="currentSort === sort.key ? 'color: var(--color-accent-pressed)' : undefined"
              :aria-pressed="currentSort === sort.key"
              @click="setSort(sort.key)"
            >
              {{ sort.label }}
            </button>
          </template>
        </div>
      </div>

      <div v-if="categories.length > 0" class="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 tab:mx-0 tab:flex-wrap tab:px-0">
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

      <div v-if="productsLoading" class="mt-5 grid grid-cols-3 gap-x-3 gap-y-4 tab:grid-cols-5 tab:gap-x-4 tab:gap-y-6 desk:grid-cols-7 desk:gap-y-8">
        <div v-for="i in 8" :key="i" class="skeleton aspect-[2/3] rounded-lg" />
      </div>

      <template v-else-if="products.length > 0">
        <div class="mk-stagger mt-5 grid grid-cols-3 gap-x-3 gap-y-4 tab:grid-cols-5 tab:gap-x-4 tab:gap-y-6 desk:grid-cols-7 desk:gap-y-8">
          <MarketProductCard v-for="p in products" :key="storeProductIdOf(p)" :product="p" />
        </div>

        <div v-if="totalPages > 1" class="mt-8 flex items-center justify-center gap-2">
          <button
            type="button"
            class="btn btn--outline btn--sm h-10 gap-1 rounded-lg desk:h-9"
            :disabled="currentPage <= 1"
            @click="setPage(currentPage - 1)"
          >
            <UIcon name="i-lucide-chevron-left" class="size-4" />
            <span>{{ $t('supplier.prevPage') }}</span>
          </button>
          <span class="px-3 text-sm tabular-nums text-n56">{{ currentPage }} / {{ totalPages }}</span>
          <button
            type="button"
            class="btn btn--outline btn--sm h-10 gap-1 rounded-lg desk:h-9"
            :disabled="currentPage >= totalPages"
            @click="setPage(currentPage + 1)"
          >
            <span>{{ $t('supplier.nextPage') }}</span>
            <UIcon name="i-lucide-chevron-right" class="size-4" />
          </button>
        </div>
      </template>

      <div v-else class="card mt-5 flex flex-col items-center justify-center px-4 py-16 text-center">
        <span class="mk-grad-badge mb-4 h-14 w-14"><UIcon name="i-lucide-search-x" style="width: 26px; height: 26px" /></span>
        <div class="text-base font-semibold text-fg">{{ $t('products.noProductsFound') }}</div>
        <div class="mt-1 text-sm text-n56">{{ $t('products.noProductsDesc') }}</div>
        <button
          v-if="searchQuery || activeCategory"
          type="button"
          class="btn btn--outline btn--sm mt-5 h-10 rounded-lg px-5 desk:h-9"
          @click="clearFilters"
        >
          {{ $t('products.clearFilters') }}
        </button>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { SupplierShopPageVM } from '~/composables/useSupplierShopPage'
import { storeProductIdOf } from '~/utils/store-context'
import MarketProductCard from '../components/MarketProductCard.vue'

const props = defineProps<{ vm: SupplierShopPageVM }>()
const {
  supplierId,
  supplier,
  categories,
  products,
  loading,
  productsLoading,
  supplierError,
  searchQuery,
  activeCategory,
  currentSort,
  currentPage,
  totalPages,
  sortOptions,
  setCategory,
  setSort,
  clearFilters,
  setPage,
} = toRefs(props.vm)

const storeContext = useStoreContext()
</script>
