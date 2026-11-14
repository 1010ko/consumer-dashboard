<template>
  <div>
    <!-- 面包屑 -->
    <nav class="mb-4 flex min-w-0 items-center gap-1.5 text-[13px] text-secondary">
      <NuxtLink :to="storeContext.path('/')" class="shrink-0 no-underline transition-opacity hover:opacity-80">
        {{ $t('nav.home') }}
      </NuxtLink>
      <UIcon name="i-lucide-chevron-right" class="shrink-0 opacity-60" style="width: 14px; height: 14px" />
      <NuxtLink :to="storeContext.path('/products')" class="shrink-0 no-underline transition-opacity hover:opacity-80">
        {{ $t('nav.products') }}
      </NuxtLink>
      <UIcon name="i-lucide-chevron-right" class="shrink-0 opacity-60" style="width: 14px; height: 14px" />
      <span class="truncate font-semibold text-fg">{{ supplier?.name || supplierId }}</span>
    </nav>

    <!-- 店铺头 -->
    <div v-if="loading" class="supplier-hero mb-6 p-5 tab:p-6">
      <div class="flex items-center gap-4">
        <div class="skeleton h-16 w-16 shrink-0 rounded-xl" />
        <div class="flex-1 space-y-2.5">
          <div class="skeleton h-6 w-48 rounded" />
          <div class="skeleton h-4 w-72 max-w-full rounded" />
        </div>
      </div>
    </div>

    <section v-else-if="supplier" class="supplier-hero mb-6 p-5 tab:p-6">
      <div class="flex items-start gap-4">
        <span class="ac-status ac-status--brand h-14 w-14 rounded-xl tab:h-16 tab:w-16">
          <UIcon name="i-lucide-store" style="width: 28px; height: 28px" />
        </span>
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-2">
            <h1 class="truncate text-xl font-bold leading-8 text-fg tab:text-2xl">{{ supplier.name }}</h1>
            <span class="inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-xs font-semibold" style="background: rgb(98 66 252 / 0.28); color: #d9d0ff">
              <UIcon name="i-lucide-badge-check" style="width: 13px; height: 13px" />
              <span>{{ $t('supplier.certifiedShop') }}</span>
            </span>
          </div>

          <div class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-secondary">
            <span class="flex items-center gap-1 font-semibold" style="color: #ffd166">
              <UIcon name="i-lucide-star" class="fill-current" style="width: 14px; height: 14px" />
              <span>4.9</span>
            </span>
            <span class="flex items-center gap-1">
              <UIcon name="i-lucide-shield-check" style="width: 14px; height: 14px; color: #4ade80" />
              <span>{{ $t('supplier.fulfillmentGuarantee') }}</span>
            </span>
            <span class="font-mono opacity-70"># {{ supplier.supplierId }}</span>
          </div>

          <p class="mt-2 text-sm leading-6 text-secondary">{{ $t('supplier.defaultDesc') }}</p>
        </div>
      </div>
    </section>

    <!-- 未找到 -->
    <div v-else-if="supplierError" class="ac-panel flex flex-col items-center justify-center px-4 py-16 text-center">
      <span class="ac-status ac-status--warn mb-4 h-14 w-14">
        <UIcon name="i-lucide-store" style="width: 26px; height: 26px" />
      </span>
      <div class="text-base font-bold">{{ $t('supplier.notFound') }}</div>
      <div class="ac-muted mt-1 text-sm">{{ $t('supplier.notFoundDesc') }}</div>
      <NuxtLink :to="storeContext.path('/products')" class="ac-btn ac-btn--primary mt-6 no-underline">
        {{ $t('productDetail.backToProducts') }}
      </NuxtLink>
    </div>

    <template v-if="!supplierError">
      <!-- 搜索 + 排序 -->
      <div class="mb-4 flex flex-col gap-3 tab:flex-row tab:items-center tab:justify-between">
        <div class="relative tab:w-[320px]">
          <UIcon name="i-lucide-search" class="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2" style="width: 18px; height: 18px; color: var(--ac-step-muted)" />
          <input
            v-model="searchQuery"
            type="search"
            class="supplier-search"
            :placeholder="$t('supplier.searchPlaceholder')"
          />
        </div>

        <div class="no-scrollbar -mx-3 overflow-x-auto px-3 min-[360px]:-mx-4 min-[360px]:px-4 tab:mx-0 tab:px-0">
          <div class="flex w-max gap-1 rounded-full p-1" style="background: rgb(255 255 255 / 0.08)">
            <button
              v-for="sort in sortOptions"
              :key="sort.key"
              type="button"
              class="h-9 rounded-full px-4 text-[13px] font-semibold transition-colors duration-150"
              :style="currentSort === sort.key ? 'background: var(--color-accent); color: #fff' : 'color: var(--color-secondary)'"
              :aria-pressed="currentSort === sort.key"
              @click="setSort(sort.key)"
            >
              {{ sort.label }}
            </button>
          </div>
        </div>
      </div>

      <!-- 分类 -->
      <div
        v-if="categories.length > 0"
        class="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 tab:mx-0 tab:flex-wrap tab:px-0"
      >
        <button
          type="button"
          class="ac-btn ac-btn--sm shrink-0"
          :class="!activeCategory ? 'ac-btn--primary' : 'ac-btn--ghost'"
          :aria-pressed="!activeCategory"
          @click="setCategory('')"
        >
          {{ $t('common.all') }}
        </button>
        <button
          v-for="c in categories"
          :key="c.id"
          type="button"
          class="ac-btn ac-btn--sm shrink-0"
          :class="activeCategory === c.id ? 'ac-btn--primary' : 'ac-btn--ghost'"
          :aria-pressed="activeCategory === c.id"
          @click="setCategory(c.id)"
        >
          {{ c.name }}
        </button>
      </div>

      <!-- 商品网格：与 Codashop 同规格，桌面 6 列、间距 16 -->
      <div v-if="productsLoading" class="grid grid-cols-3 gap-3 tab:grid-cols-4 tab:gap-4 desk:grid-cols-6">
        <div v-for="i in 8" :key="i" class="skeleton aspect-[3/4] rounded-xl" />
      </div>

      <div v-else-if="products.length > 0" class="space-y-6">
        <div class="grid grid-cols-3 gap-3 tab:grid-cols-4 tab:gap-4 desk:grid-cols-6">
          <ArcadeTile v-for="p in products" :key="storeProductIdOf(p)" :product="p" />
        </div>

        <!-- 翻页 -->
        <div v-if="totalPages > 1" class="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            class="ac-btn ac-btn--ghost ac-btn--sm"
            :disabled="currentPage <= 1"
            @click="setPage(currentPage - 1)"
          >
            <UIcon name="i-lucide-chevron-left" style="width: 16px; height: 16px" />
            <span>{{ $t('supplier.prevPage') }}</span>
          </button>
          <span class="px-2 text-sm font-semibold tabular-nums text-secondary">
            {{ currentPage }} / {{ totalPages }}
          </span>
          <button
            type="button"
            class="ac-btn ac-btn--ghost ac-btn--sm"
            :disabled="currentPage >= totalPages"
            @click="setPage(currentPage + 1)"
          >
            <span>{{ $t('supplier.nextPage') }}</span>
            <UIcon name="i-lucide-chevron-right" style="width: 16px; height: 16px" />
          </button>
        </div>
      </div>

      <!-- 空状态 -->
      <div v-else class="ac-panel flex flex-col items-center justify-center px-4 py-16 text-center">
        <span class="ac-status ac-status--brand mb-4 h-14 w-14">
          <UIcon name="i-lucide-search-x" style="width: 26px; height: 26px" />
        </span>
        <div class="text-base font-bold">{{ $t('products.noProductsFound') }}</div>
        <div class="ac-muted mt-1 text-sm">{{ $t('products.noProductsDesc') }}</div>
        <button
          v-if="searchQuery || activeCategory"
          type="button"
          class="ac-btn ac-btn--line mt-6"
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
import ArcadeTile from '../components/ArcadeTile.vue'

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

<style scoped>
/* 店铺头：深紫卡 + 主色光晕（与 Codashop 顶栏同色系） */
.supplier-hero {
  border-radius: 16px;
  background:
    radial-gradient(ellipse at 100% 0%, rgb(98 66 252 / 0.35), transparent 55%),
    var(--ac-header);
}
.supplier-search {
  width: 100%;
  height: 44px;
  border-radius: 9999px;
  border: 0;
  background: #fff;
  padding: 0 16px 0 44px;
  font-size: 14px;
  color: var(--ac-step-ink);
  outline: none;
  transition: box-shadow 0.15s ease;
}
.supplier-search::placeholder { color: #a594ae; }
.supplier-search:focus { box-shadow: 0 0 0 3px var(--color-accent-56); }
</style>
