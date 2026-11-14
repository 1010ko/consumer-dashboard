<template>
  <div :class="isBatchMode ? 'pb-28' : 'pb-6'">
    <MarketPageHead :title="$t('favorites.title')" :subtitle="$t('favorites.subtitle', { count: totalCount })">
      <template #right>
        <button
          type="button"
          class="btn btn--ghost btn--sm h-10 rounded-lg px-2.5 desk:h-8"
          :disabled="clearDisabled"
          :title="$t('favorites.clearAll')"
          @click="requestClearAll"
        >
          <UIcon name="i-lucide-trash-2" class="size-4" />
          <span class="hidden tab:inline">{{ $t('favorites.clearAll') }}</span>
        </button>
        <button
          v-if="items.length > 0"
          type="button"
          class="btn btn--sm h-10 rounded-lg px-2.5 desk:h-8"
          :class="isBatchMode ? 'btn--filled' : 'btn--outline'"
          :aria-pressed="isBatchMode"
          @click="toggleBatchMode"
        >
          <UIcon :name="isBatchMode ? 'i-lucide-check-check' : 'i-lucide-list-checks'" class="size-4" />
          <span class="hidden tab:inline">{{ isBatchMode ? $t('favorites.exitBatch') : $t('favorites.batchManage') }}</span>
        </button>
      </template>
    </MarketPageHead>

    <!-- 加载中 -->
    <div v-if="loading" class="grid grid-cols-3 gap-x-3 gap-y-4 tab:grid-cols-5 tab:gap-x-4 tab:gap-y-6 desk:grid-cols-7">
      <div v-for="n in 8" :key="n" class="skeleton aspect-[2/3] rounded-lg" />
    </div>

    <!-- 加载失败 -->
    <div v-else-if="error" class="card flex flex-col items-center justify-center px-4 py-16 text-center">
      <span class="mk-status mk-status--error mb-4 h-14 w-14"><UIcon name="i-lucide-circle-alert" style="width: 26px; height: 26px" /></span>
      <div class="text-base font-semibold text-fg">{{ error }}</div>
      <button type="button" class="btn btn--outline btn--sm mt-5 h-10 rounded-lg px-5 desk:h-9" @click="fetchFavorites">
        <UIcon name="i-lucide-refresh-cw" class="size-4" />
        {{ $t('common.retry') }}
      </button>
    </div>

    <template v-else>
      <template v-if="items.length > 0">
        <!-- 概览：总数 / 可购买 / 分类 -->
        <div class="flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] text-n56">
          <span class="flex items-center gap-1.5">
            <UIcon name="i-lucide-heart" class="text-red" style="width: 14px; height: 14px" />
            {{ $t('favorites.totalFavorited') }} <span class="font-semibold tabular-nums text-fg">{{ totalCount }}</span>
          </span>
          <span class="flex items-center gap-1.5">
            <UIcon name="i-lucide-package-check" class="text-green" style="width: 14px; height: 14px" />
            {{ $t('favorites.availableCount') }} <span class="font-semibold tabular-nums text-fg">{{ availableCount }}</span>
          </span>
          <span class="flex items-center gap-1.5">
            <UIcon name="i-lucide-shapes" class="text-n56" style="width: 14px; height: 14px" />
            {{ $t('favorites.categoriesCount') }} <span class="font-semibold tabular-nums text-fg">{{ categoriesList.length - 1 }}</span>
          </span>
        </div>

        <!-- 工具栏：搜索 + 排序 + 视图切换 -->
        <div class="mt-4 flex flex-col gap-3 tab:flex-row tab:items-center tab:justify-between">
          <div class="relative w-full tab:w-[248px]">
            <UIcon name="i-lucide-search" class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-n56" />
            <input
              v-model="searchQuery"
              type="search"
              class="field field--sm h-11 rounded-lg pl-9 desk:h-[38px]"
              :placeholder="$t('favorites.searchPlaceholder')"
            />
          </div>

          <div class="flex items-center justify-between gap-3">
            <div class="flex items-center text-sm">
              <template v-for="(opt, i) in sortOptions" :key="opt.value">
                <span v-if="i > 0" class="mx-1.5 h-3.5 w-px bg-n16" aria-hidden="true" />
                <button
                  type="button"
                  class="h-10 whitespace-nowrap px-1 transition-colors duration-150"
                  :class="sortBy === opt.value ? 'font-semibold' : 'text-n56 hover:text-fg'"
                  :style="sortBy === opt.value ? 'color: var(--color-accent-pressed)' : undefined"
                  :aria-pressed="sortBy === opt.value"
                  @click="setSort(opt.value)"
                >
                  {{ opt.label }}
                </button>
              </template>
            </div>

            <div class="hidden tab:block">
              <div class="flex items-center rounded-lg bg-white p-0.5 ring-1 ring-inset ring-n16">
                <button
                  type="button"
                  class="flex h-8 w-8 items-center justify-center rounded-md transition-colors duration-150"
                  :class="viewMode === 'grid' ? 'bg-n8 text-fg' : 'text-n56 hover:text-fg'"
                  :title="$t('favorites.viewModeGrid')"
                  :aria-label="$t('favorites.viewModeGrid')"
                  :aria-pressed="viewMode === 'grid'"
                  @click="viewMode = 'grid'"
                >
                  <UIcon name="i-lucide-layout-grid" style="width: 16px; height: 16px" />
                </button>
                <button
                  type="button"
                  class="flex h-8 w-8 items-center justify-center rounded-md transition-colors duration-150"
                  :class="viewMode === 'list' ? 'bg-n8 text-fg' : 'text-n56 hover:text-fg'"
                  :title="$t('favorites.viewModeList')"
                  :aria-label="$t('favorites.viewModeList')"
                  :aria-pressed="viewMode === 'list'"
                  @click="viewMode = 'list'"
                >
                  <UIcon name="i-lucide-rows-3" style="width: 16px; height: 16px" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- 分类 -->
        <div v-if="categoriesList.length > 1" class="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 tab:mx-0 tab:px-0">
          <button
            v-for="cat in categoriesList"
            :key="cat.id"
            type="button"
            class="chip shrink-0 font-medium tracking-normal"
            :class="selectedCategory === cat.id ? 'chip--active' : 'bg-white'"
            @click="selectedCategory = cat.id"
          >
            {{ cat.label }}
            <span class="text-xs tabular-nums opacity-60">{{ cat.count }}</span>
          </button>
        </div>

        <!-- 筛选无结果 -->
        <div v-if="filteredItems.length === 0" class="card mt-5 flex flex-col items-center justify-center px-4 py-16 text-center">
          <UIcon name="i-lucide-search-x" class="mb-3 text-n32" style="width: 32px; height: 32px" />
          <div class="text-sm font-semibold text-fg">{{ $t('favorites.filterEmptyTitle') }}</div>
          <p class="mt-1 max-w-sm text-sm text-n56">{{ $t('favorites.filterEmptyDesc') }}</p>
          <button type="button" class="btn btn--outline btn--sm mt-5 h-10 rounded-lg px-5 desk:h-9" @click="resetFilters">
            {{ $t('favorites.clearFilter') }}
          </button>
        </div>

        <!-- 网格 -->
        <div
          v-else-if="viewMode === 'grid'"
          class="mk-stagger mt-5 grid grid-cols-3 gap-x-3 gap-y-4 tab:grid-cols-5 tab:gap-x-4 tab:gap-y-6 desk:grid-cols-7"
        >
          <MarketSelectableCard
            v-for="product in filteredItems"
            :key="product.productId"
            :product="product"
            :selectable="isBatchMode"
            :selected="selectedIds.has(product.productId)"
            @toggle="toggleSelect(product.productId)"
          >
            <template #actions>
              <button
                type="button"
                class="flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-red shadow-sm ring-1 ring-inset ring-n8 transition-transform duration-150 hover:scale-110 active:scale-95"
                :title="$t('favorites.removeFavorite')"
                :aria-label="$t('favorites.removeFavorite')"
                :disabled="isClearing"
                @click.prevent.stop="handleRemoveSingle(product.productId)"
              >
                <UIcon name="i-lucide-heart" class="fill-current" style="width: 16px; height: 16px" />
              </button>
            </template>
          </MarketSelectableCard>
        </div>

        <!-- 列表 -->
        <div v-else class="mk-stagger mt-5 flex flex-col gap-3">
          <div
            v-for="product in filteredItems"
            :key="product.productId"
            class="card card--hover flex cursor-pointer items-center gap-3 p-3 tab:gap-4 tab:p-4"
            :style="isBatchMode && selectedIds.has(product.productId) ? 'box-shadow: inset 0 0 0 2px var(--color-accent)' : undefined"
            @click="onCardClick(product.productId)"
          >
            <span
              v-if="isBatchMode"
              class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-colors duration-150"
              :style="selectedIds.has(product.productId)
                ? 'background: var(--color-accent); color: var(--color-ink)'
                : 'box-shadow: inset 0 0 0 1.5px var(--color-n32); color: transparent'"
              aria-hidden="true"
            >
              <UIcon name="i-lucide-check" style="width: 12px; height: 12px" />
            </span>

            <MarketThumb :src="product.coverImageUrl" :name="product.name" class="h-16 w-16 rounded-lg" text-class="text-xl" />

            <div class="min-w-0 flex-1">
              <div class="truncate text-[15px] font-medium leading-[22px] text-fg">{{ product.name }}</div>
              <div class="mt-0.5 flex items-center gap-2 text-[13px] text-n56">
                <span v-if="product.category" class="truncate">{{ product.category }}</span>
                <span class="flex shrink-0 items-center gap-1" :class="product.soldOut ? 'text-n56' : 'text-green'">
                  <span class="h-1.5 w-1.5 rounded-full" :class="product.soldOut ? 'bg-n32' : 'bg-green'" />
                  {{ product.soldOut ? $t('favorites.soldOut') : $t('favorites.inStock') }}
                </span>
              </div>
            </div>

            <div class="mk-price shrink-0 text-base">{{ formatProductPrice(product) }}</div>

            <div v-if="!isBatchMode" class="flex shrink-0 items-center gap-2" @click.stop>
              <NuxtLink
                :to="storeContext.path(`/product-detail/${product.productId}`)"
                class="btn btn--filled btn--sm hidden h-8 rounded-md px-4 no-underline tab:inline-flex"
              >
                {{ $t('favorites.goToBuy') }}
              </NuxtLink>
              <button
                type="button"
                class="flex h-10 w-10 items-center justify-center rounded-full text-red transition-colors duration-150 hover:bg-n4 desk:h-8 desk:w-8"
                :title="$t('favorites.removeFavorite')"
                :disabled="isClearing"
                @click="handleRemoveSingle(product.productId)"
              >
                <UIcon name="i-lucide-heart" class="fill-current" style="width: 16px; height: 16px" />
              </button>
            </div>
          </div>
        </div>

        <!-- 批量操作栏 -->
        <Transition name="mk-dock">
          <div v-if="isBatchMode" class="fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(12px+env(safe-area-inset-bottom))] tab:px-0 tab:pb-6">
            <div class="mx-auto flex max-w-xl items-center justify-between gap-3 rounded-xl bg-white px-4 py-3 ring-1 ring-inset ring-n8" style="box-shadow: 0 12px 32px rgb(22 24 29 / 0.14)">
              <div class="flex min-w-0 items-center gap-3">
                <button type="button" class="flex h-10 shrink-0 items-center gap-2 text-sm font-medium text-fg" @click="toggleSelectAll">
                  <span
                    class="flex h-5 w-5 items-center justify-center rounded-full transition-colors duration-150"
                    :style="isAllSelected
                      ? 'background: var(--color-accent); color: var(--color-ink)'
                      : 'box-shadow: inset 0 0 0 1.5px var(--color-n32); color: transparent'"
                  >
                    <UIcon name="i-lucide-check" style="width: 12px; height: 12px" />
                  </span>
                  {{ isAllSelected ? $t('favorites.deselectAll') : $t('favorites.selectAll') }}
                </button>
                <span class="truncate text-[13px] text-n56">{{ $t('favorites.selectedCount', { count: selectedIds.size }) }}</span>
              </div>
              <div class="flex shrink-0 items-center gap-2">
                <button type="button" class="btn btn--ghost btn--sm h-10 rounded-lg desk:h-8" @click="isBatchMode = false">
                  {{ $t('favorites.exitBatch') }}
                </button>
                <button
                  type="button"
                  class="btn btn--danger btn--sm h-10 rounded-lg desk:h-8"
                  :disabled="selectedIds.size === 0 || isBatchRemoving || isClearing"
                  @click="showBatchConfirmModal = true"
                >
                  <UIcon name="i-lucide-trash-2" class="size-4" />
                  {{ $t('favorites.batchRemove') }}
                </button>
              </div>
            </div>
          </div>
        </Transition>
      </template>

      <!-- 空状态 + 推荐 -->
      <template v-else>
        <div class="card flex flex-col items-center justify-center px-4 py-16 text-center">
          <span class="mk-grad-badge mb-4 h-14 w-14"><UIcon name="i-lucide-heart" style="width: 26px; height: 26px" /></span>
          <div class="text-base font-semibold text-fg">{{ $t('favorites.emptyTitle') }}</div>
          <div class="mt-1 max-w-md text-sm text-n56">{{ $t('favorites.emptyDesc') }}</div>
          <NuxtLink :to="storeContext.path('/products')" class="btn btn--filled btn--sm mt-5 h-9 rounded-lg px-5 no-underline">
            <UIcon name="i-lucide-shopping-bag" class="size-4" />
            {{ $t('favorites.browseMall') }}
          </NuxtLink>
        </div>

        <section v-if="recommendedProducts.length > 0" class="mt-10">
          <div class="mb-4 flex items-end justify-between gap-4">
            <div class="min-w-0">
              <h2 class="mk-title">{{ $t('favorites.recommendedTitle') }}</h2>
              <p class="mt-1 text-[13px] text-n56">{{ $t('favorites.recommendedSubtitle') }}</p>
            </div>
            <NuxtLink :to="storeContext.path('/products')" class="-my-2.5 flex shrink-0 items-center gap-0.5 py-2.5 no-underline">
              <span class="mk-link">{{ $t('favorites.browseMall') }}</span>
              <UIcon name="i-lucide-chevron-right" class="size-4 text-n56" />
            </NuxtLink>
          </div>
          <div class="grid grid-cols-3 gap-x-3 gap-y-4 tab:grid-cols-5 tab:gap-4 desk:grid-cols-7">
            <MarketProductCard v-for="p in recommendedProducts" :key="p.productId" :product="p" />
          </div>
        </section>
      </template>
    </template>

    <!-- 批量移除确认 -->
    <UModal
      v-model:open="showBatchConfirmModal"
      :title="$t('favorites.batchRemoveConfirmTitle')"
      :ui="{ content: 'max-w-sm' }"
    >
      <template #body>
        <div class="flex items-start gap-3">
          <span class="mk-status mk-status--error h-10 w-10"><UIcon name="i-lucide-alert-triangle" style="width: 20px; height: 20px" /></span>
          <p class="flex-1 pt-2 text-sm leading-[22px] text-n72">{{ $t('favorites.batchRemoveConfirm', { count: selectedIds.size }) }}</p>
        </div>
      </template>
      <template #footer>
        <button type="button" class="btn btn--outline btn--md flex-1 rounded-lg" @click="showBatchConfirmModal = false">
          {{ $t('common.cancel') }}
        </button>
        <button type="button" class="btn btn--danger btn--md flex-1 rounded-lg" :disabled="isBatchRemoving" @click="confirmBatchRemove">
          <UIcon v-if="isBatchRemoving" name="i-lucide-loader-circle" class="size-4 animate-spin" />
          <UIcon v-else name="i-lucide-trash-2" class="size-4" />
          {{ $t('common.confirm') }}
        </button>
      </template>
    </UModal>

    <!-- 清空确认 -->
    <UModal
      v-model:open="showClearModal"
      :title="$t('favorites.clearAll')"
      :dismissible="!isClearing"
      :ui="{ content: 'max-w-sm' }"
    >
      <template #body>
        <p class="text-sm leading-[22px] text-n72">{{ $t('favorites.clearConfirm') }}</p>
      </template>
      <template #footer>
        <button type="button" class="btn btn--outline btn--md flex-1 rounded-lg" :disabled="isClearing" @click="showClearModal = false">
          {{ $t('common.cancel') }}
        </button>
        <button type="button" class="btn btn--danger btn--md flex-1 rounded-lg" :disabled="clearDisabled" @click="confirmClearAll">
          <UIcon v-if="isClearing" name="i-lucide-loader-circle" class="size-4 animate-spin" />
          {{ $t('common.confirm') }}
        </button>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import type { ProductCard as ProductCardModel } from '~/generated/v1/consumer_bff.pb'
import type { FavoritesPageVM } from '~/composables/useFavoritesPage'
import { formatMoney } from '~/utils/money'
import MarketPageHead from '../components/MarketPageHead.vue'
import MarketProductCard from '../components/MarketProductCard.vue'
import MarketSelectableCard from '../components/MarketSelectableCard.vue'
import MarketThumb from '../components/MarketThumb.vue'

const props = defineProps<{ vm: FavoritesPageVM }>()
const storeContext = useStoreContext()
const {
  loading, error, items, searchQuery, selectedCategory, sortBy, sortOptions,
  isBatchMode, selectedIds, showBatchConfirmModal, isBatchRemoving, recommendedProducts,
  showClearModal, isClearing, clearDisabled, requestClearAll, confirmClearAll,
  totalCount, availableCount, categoriesList, filteredItems, isAllSelected,
  resetFilters, toggleBatchMode, toggleSelect, toggleSelectAll, onCardClick,
  fetchFavorites, handleRemoveSingle, confirmBatchRemove,
} = toRefs(props.vm)

const viewMode = ref<'grid' | 'list'>('grid')

// 排序项的 value 推断成 string，这里收窄回 vm 的联合类型
const setSort = (v: string) => { sortBy.value = v as typeof sortBy.value }

function formatProductPrice(p: ProductCardModel): string {
  return formatMoney(p.priceAmount, p.priceCurrency || 'USD')
}
</script>

<style scoped>
/* 批量操作栏：从底部滑入（进出场 ease-out） */
.mk-dock-enter-active,
.mk-dock-leave-active {
  transition: transform 250ms var(--mk-ease-out), opacity 200ms ease;
}
.mk-dock-enter-from,
.mk-dock-leave-to {
  transform: translateY(16px);
  opacity: 0;
}
@media (prefers-reduced-motion: reduce) {
  .mk-dock-enter-from,
  .mk-dock-leave-to { transform: none; }
}
</style>
