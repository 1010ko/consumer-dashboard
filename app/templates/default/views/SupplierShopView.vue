<template>
  <div>
    <!-- Breadcrumb -->
    <nav class="mb-4 flex items-center gap-1.5 text-xs font-semibold text-n56">
      <NuxtLink :to="storeContext.path('/')" class="transition-colors hover:text-fg no-underline">
        {{ $t('nav.home') }}
      </NuxtLink>
      <UIcon name="i-lucide-chevron-right" class="size-3 text-n32" />
      <NuxtLink :to="storeContext.path('/products')" class="transition-colors hover:text-fg no-underline">
        {{ $t('nav.products') }}
      </NuxtLink>
      <UIcon name="i-lucide-chevron-right" class="size-3 text-n32" />
      <span class="truncate text-n72">{{ supplier?.name || supplierId }}</span>
    </nav>

    <!-- Loading Skeleton for Header -->
    <div v-if="loading" class="card mb-5 p-5">
      <div class="flex items-center gap-4">
        <div class="skeleton size-12 shrink-0 rounded-lg" />
        <div class="flex-1 space-y-2">
          <div class="skeleton h-5 w-40 rounded" />
          <div class="skeleton h-3.5 w-60 rounded" />
        </div>
      </div>
    </div>

    <!-- Shop Banner -->
    <section v-else-if="supplier" class="card mb-5 p-5">
      <div class="flex items-start gap-4">
        <div class="flex size-12 shrink-0 items-center justify-center rounded-lg bg-n8 text-fg ring-1 ring-inset ring-n16">
          <UIcon name="i-lucide-store" class="size-6 text-accent" />
        </div>
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-2">
            <h1 class="truncate text-lg font-bold text-fg desk:text-xl">
              {{ supplier.name }}
            </h1>
            <span class="badge badge--accent gap-1">
              <UIcon name="i-lucide-badge-check" class="size-3" />
              <span>{{ $t('supplier.certifiedShop') }}</span>
            </span>
          </div>

          <div class="mt-1.5 flex flex-wrap items-center gap-2 text-xs font-semibold text-n56">
            <span class="flex items-center gap-1 text-accent">
              <UIcon name="i-lucide-star" class="size-3.5 fill-current" />
              <span>4.9</span>
            </span>
            <span>·</span>
            <span class="flex items-center gap-1 text-n72">
              <UIcon name="i-lucide-shield-check" class="size-3.5 text-green" />
              <span>{{ $t('supplier.fulfillmentGuarantee') }}</span>
            </span>
            <span>·</span>
            <span class="font-mono text-n40"># {{ supplier.supplierId }}</span>
          </div>

          <div class="mt-2 text-xs leading-relaxed text-n56">
            {{ $t('supplier.defaultDesc') }}
          </div>
        </div>
      </div>
    </section>

    <!-- Error / Not Found -->
    <div v-else-if="supplierError" class="card flex flex-col items-center justify-center px-4 py-16 text-center">
      <UIcon name="i-lucide-store" class="mb-3 size-8 text-n32" />
      <div class="text-sm font-bold text-fg">{{ $t('supplier.notFound') }}</div>
      <div class="mt-1 text-sm font-medium text-n56">{{ $t('supplier.notFoundDesc') }}</div>
      <NuxtLink :to="storeContext.path('/products')" class="btn btn--tonal btn--sm mt-5 no-underline">
        {{ $t('productDetail.backToProducts') }}
      </NuxtLink>
    </div>

    <!-- Main Content when Supplier is Loaded -->
    <template v-if="!supplierError">
      <!-- Search & Sort Controls -->
      <div class="mb-4 flex flex-col gap-3 tab:flex-row tab:items-center tab:justify-between">
        <div class="relative flex-1">
          <UIcon name="i-lucide-search" class="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-n56" />
          <input
            v-model="searchQuery"
            type="search"
            class="field pl-11"
            :placeholder="$t('supplier.searchPlaceholder')"
          />
        </div>

        <div class="no-scrollbar -mx-3 overflow-x-auto px-3 min-[360px]:-mx-4 min-[360px]:px-4 tab:mx-0 tab:px-0">
          <div class="tabs w-max">
            <button
              v-for="sort in sortOptions"
              :key="sort.key"
              type="button"
              class="tab"
              :class="{ 'tab--active': currentSort === sort.key }"
              @click="setSort(sort.key)"
            >
              {{ sort.label }}
            </button>
          </div>
        </div>
      </div>

      <!-- Categories Filter (if categories exist) -->
      <div
        v-if="categories.length > 0"
        class="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 tab:mx-0 tab:flex-wrap tab:px-0"
      >
        <button
          type="button"
          class="chip shrink-0"
          :class="{ 'chip--active': !activeCategory }"
          @click="setCategory('')"
        >
          {{ $t('common.all') }}
        </button>
        <button
          v-for="c in categories"
          :key="c.id"
          type="button"
          class="chip shrink-0 gap-1.5"
          :class="{ 'chip--active': activeCategory === c.id }"
          @click="setCategory(c.id)"
        >
          {{ c.name }}
        </button>
      </div>

      <!-- Products Grid -->
      <div v-if="productsLoading" class="grid grid-cols-2 gap-3 tab:grid-cols-3 desk:grid-cols-4">
        <div v-for="i in 8" :key="i" class="skeleton aspect-[3/4]" />
      </div>

      <div v-else-if="products.length > 0" class="space-y-6">
        <div class="grid grid-cols-2 gap-3 tab:grid-cols-3 desk:grid-cols-4">
          <ProductCard v-for="p in products" :key="storeProductIdOf(p)" :product="p" />
        </div>

        <!-- Pagination -->
        <div v-if="totalPages > 1" class="flex items-center justify-center gap-2 pt-4">
          <button
            type="button"
            class="btn btn--tonal btn--sm gap-1"
            :disabled="currentPage <= 1"
            @click="setPage(currentPage - 1)"
          >
            <UIcon name="i-lucide-chevron-left" class="size-4" />
            <span>{{ $t('supplier.prevPage') }}</span>
          </button>
          <span class="px-3 text-xs font-semibold tabular-nums text-n56">
            {{ currentPage }} / {{ totalPages }}
          </span>
          <button
            type="button"
            class="btn btn--tonal btn--sm gap-1"
            :disabled="currentPage >= totalPages"
            @click="setPage(currentPage + 1)"
          >
            <span>{{ $t('supplier.nextPage') }}</span>
            <UIcon name="i-lucide-chevron-right" class="size-4" />
          </button>
        </div>
      </div>

      <!-- Empty State -->
      <div v-else class="card flex flex-col items-center justify-center px-4 py-16 text-center">
        <UIcon name="i-lucide-search-x" class="mb-3 size-8 text-n32" />
        <div class="text-sm font-bold text-fg">{{ $t('products.noProductsFound') }}</div>
        <div class="mt-1 text-sm font-medium text-n56">{{ $t('products.noProductsDesc') }}</div>
        <button
          v-if="searchQuery || activeCategory"
          type="button"
          class="btn btn--tonal btn--sm mt-5"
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

const props = defineProps<{ vm: SupplierShopPageVM }>()
const {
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
} = toRefs(props.vm)

const storeContext = useStoreContext()
</script>

