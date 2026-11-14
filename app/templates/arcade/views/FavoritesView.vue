<template>
  <div :class="isBatchMode ? 'pb-28' : 'pb-12'">
    <ArcadePageHead :title="$t('favorites.title')" :subtitle="$t('favorites.subtitle', { count: totalCount })" back="/profile">
      <template #right>
        <button
          type="button"
          class="ac-btn ac-btn--ghost ac-btn--sm px-3"
          :disabled="clearDisabled"
          :title="$t('favorites.clearAll')"
          @click="requestClearAll"
        >
          <UIcon name="i-lucide-trash-2" style="width: 16px; height: 16px" />
          <span class="hidden tab:inline">{{ $t('favorites.clearAll') }}</span>
        </button>
        <button
          v-if="items.length > 0"
          type="button"
          class="ac-btn ac-btn--sm px-3"
          :class="isBatchMode ? 'ac-btn--primary' : 'ac-btn--ghost'"
          :aria-pressed="isBatchMode"
          @click="toggleBatchMode"
        >
          <UIcon :name="isBatchMode ? 'i-lucide-check-check' : 'i-lucide-list-checks'" style="width: 16px; height: 16px" />
          <span class="hidden tab:inline">{{ isBatchMode ? $t('favorites.exitBatch') : $t('favorites.batchManage') }}</span>
        </button>
      </template>
    </ArcadePageHead>

    <!-- 加载中 -->
    <div v-if="loading" class="grid grid-cols-3 gap-3 tab:grid-cols-4 desk:grid-cols-6 desk:gap-4">
      <div v-for="n in 6" :key="n" class="skeleton aspect-[3/4] rounded-xl" />
    </div>

    <!-- 加载失败 -->
    <div v-else-if="error" class="ac-panel flex flex-col items-center justify-center px-4 py-14 text-center">
      <span class="ac-status ac-status--error mb-4 h-14 w-14"><UIcon name="i-lucide-circle-alert" style="width: 26px; height: 26px" /></span>
      <div class="text-base font-bold">{{ error }}</div>
      <button type="button" class="ac-btn ac-btn--line mt-5" @click="fetchFavorites">
        <UIcon name="i-lucide-refresh-cw" style="width: 16px; height: 16px" />
        {{ $t('common.retry') }}
      </button>
    </div>

    <template v-else>
      <template v-if="items.length > 0">
        <!-- 概览：总数 / 可购买 / 分类 -->
        <div class="flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] text-secondary">
          <span class="flex items-center gap-1.5">
            <UIcon name="i-lucide-heart" class="text-[#ff5f86]" style="width: 14px; height: 14px" />
            {{ $t('favorites.totalFavorited') }} <span class="font-bold tabular-nums text-fg">{{ totalCount }}</span>
          </span>
          <span class="flex items-center gap-1.5">
            <UIcon name="i-lucide-package-check" class="text-[#4ade80]" style="width: 14px; height: 14px" />
            {{ $t('favorites.availableCount') }} <span class="font-bold tabular-nums text-fg">{{ availableCount }}</span>
          </span>
          <span class="flex items-center gap-1.5">
            <UIcon name="i-lucide-shapes" style="width: 14px; height: 14px" />
            {{ $t('favorites.categoriesCount') }} <span class="font-bold tabular-nums text-fg">{{ categoriesList.length - 1 }}</span>
          </span>
        </div>

        <!-- 工具栏：搜索 + 排序 + 视图切换 -->
        <div class="mt-4 flex flex-col gap-3 tab:flex-row tab:items-center tab:justify-between">
          <div class="relative w-full tab:w-72">
            <UIcon name="i-lucide-search" class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8b7896]" style="width: 16px; height: 16px" />
            <input
              v-model="searchQuery"
              type="search"
              class="h-11 w-full rounded-full border-0 bg-white pl-10 pr-4 text-base text-[#2f1236] outline-none placeholder:text-[#a594ae] focus:ring-2 focus:ring-[#6242fc] tab:text-sm"
              :placeholder="$t('favorites.searchPlaceholder')"
            />
          </div>

          <div class="flex items-center justify-between gap-3">
            <div class="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
              <button
                v-for="opt in sortOptions"
                :key="opt.value"
                type="button"
                class="ac-btn ac-btn--sm shrink-0"
                :class="sortBy === opt.value ? 'ac-btn--primary' : 'ac-btn--ghost'"
                :aria-pressed="sortBy === opt.value"
                @click="setSort(opt.value)"
              >
                {{ opt.label }}
              </button>
            </div>

            <div class="hidden tab:block">
              <div class="flex items-center rounded-full p-0.5" style="background: rgb(255 255 255 / 0.08)">
                <button
                  type="button"
                  class="flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-150"
                  :class="viewMode === 'grid' ? 'bg-[#6242fc] text-white' : 'text-secondary hover:text-fg'"
                  :title="$t('favorites.viewModeGrid')"
                  :aria-label="$t('favorites.viewModeGrid')"
                  :aria-pressed="viewMode === 'grid'"
                  @click="viewMode = 'grid'"
                >
                  <UIcon name="i-lucide-layout-grid" style="width: 16px; height: 16px" />
                </button>
                <button
                  type="button"
                  class="flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-150"
                  :class="viewMode === 'list' ? 'bg-[#6242fc] text-white' : 'text-secondary hover:text-fg'"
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
            class="ac-btn ac-btn--sm shrink-0"
            :class="selectedCategory === cat.id ? 'ac-btn--primary' : 'ac-btn--ghost'"
            :aria-pressed="selectedCategory === cat.id"
            @click="selectedCategory = cat.id"
          >
            {{ cat.label }}
            <span class="text-xs tabular-nums opacity-70">{{ cat.count }}</span>
          </button>
        </div>

        <!-- 筛选无结果 -->
        <div v-if="filteredItems.length === 0" class="ac-panel mt-5 flex flex-col items-center justify-center px-4 py-14 text-center">
          <UIcon name="i-lucide-search-x" class="ac-muted mb-3" style="width: 32px; height: 32px" />
          <div class="text-base font-bold">{{ $t('favorites.filterEmptyTitle') }}</div>
          <p class="ac-muted mt-1 max-w-sm text-sm">{{ $t('favorites.filterEmptyDesc') }}</p>
          <button type="button" class="ac-btn ac-btn--line ac-btn--sm mt-5" @click="resetFilters">
            {{ $t('favorites.clearFilter') }}
          </button>
        </div>

        <!-- 网格：与首页同规格（桌面 6 列 / 手机 3 列） -->
        <div v-else-if="viewMode === 'grid'" class="mt-5 grid grid-cols-3 gap-3 tab:grid-cols-4 desk:grid-cols-6 desk:gap-4">
          <ArcadeSelectableCard
            v-for="product in filteredItems"
            :key="product.productId"
            :product="product"
            :selectable="isBatchMode"
            :selected="selectedIds.has(product.productId)"
            @toggle="toggleSelect(product.productId)"
          >
            <template v-if="product.soldOut" #corner>
              <span class="rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-bold text-white">{{ $t('favorites.soldOut') }}</span>
            </template>
            <template #actions>
              <button
                type="button"
                class="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#e11d48] shadow-md transition-transform duration-150 hover:scale-110 active:scale-95"
                :title="$t('favorites.removeFavorite')"
                :aria-label="$t('favorites.removeFavorite')"
                :disabled="isClearing"
                @click.prevent.stop="handleRemoveSingle(product.productId)"
              >
                <UIcon name="i-lucide-heart" class="fill-current" style="width: 16px; height: 16px" />
              </button>
            </template>
          </ArcadeSelectableCard>
        </div>

        <!-- 列表：白卡行 -->
        <div v-else class="mt-5 flex flex-col gap-2.5">
          <div
            v-for="product in filteredItems"
            :key="product.productId"
            class="ac-panel flex cursor-pointer items-center gap-3 p-3 transition-shadow duration-150 tab:gap-4 tab:p-4"
            :style="isBatchMode && selectedIds.has(product.productId) ? 'box-shadow: inset 0 0 0 2px var(--color-accent)' : undefined"
            @click="onCardClick(product.productId)"
          >
            <span
              v-if="isBatchMode"
              class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-colors duration-150"
              :style="selectedIds.has(product.productId)
                ? 'background: var(--color-accent); color: #fff'
                : 'box-shadow: inset 0 0 0 1.5px #b190be; color: transparent'"
              aria-hidden="true"
            >
              <UIcon name="i-lucide-check" style="width: 12px; height: 12px" />
            </span>

            <ArcadeThumb :src="product.coverImageUrl" :name="product.name" class="h-16 w-16 rounded-lg" text-class="text-xl" />

            <div class="min-w-0 flex-1">
              <div class="truncate text-[15px] font-bold leading-[22px]">{{ product.name }}</div>
              <div class="mt-0.5 flex items-center gap-2 text-[13px]">
                <span v-if="product.category" class="ac-muted truncate">{{ product.category }}</span>
                <span class="flex shrink-0 items-center gap-1" :class="product.soldOut ? 'ac-muted' : 'text-[#15803d]'">
                  <span class="h-1.5 w-1.5 rounded-full" :class="product.soldOut ? 'bg-[#b190be]' : 'bg-[#22c55e]'" />
                  {{ product.soldOut ? $t('favorites.soldOut') : $t('favorites.inStock') }}
                </span>
              </div>
            </div>

            <div class="shrink-0 text-base font-bold tabular-nums" style="color: var(--ac-price)">{{ formatProductPrice(product) }}</div>

            <div v-if="!isBatchMode" class="flex shrink-0 items-center gap-1.5" @click.stop>
              <NuxtLink
                :to="storeContext.path(`/product-detail/${product.productId}`)"
                class="ac-btn ac-btn--primary ac-btn--sm hidden no-underline tab:inline-flex"
              >
                {{ $t('favorites.goToBuy') }}
              </NuxtLink>
              <button
                type="button"
                class="flex h-10 w-10 items-center justify-center rounded-full text-[#e11d48] transition-colors duration-150 hover:bg-[#fff1f2]"
                :title="$t('favorites.removeFavorite')"
                :disabled="isClearing"
                @click="handleRemoveSingle(product.productId)"
              >
                <UIcon name="i-lucide-heart" class="fill-current" style="width: 18px; height: 18px" />
              </button>
            </div>
          </div>
        </div>

        <!-- 批量操作栏 -->
        <Transition name="slide-up">
          <div v-if="isBatchMode" class="fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(12px+env(safe-area-inset-bottom))] tab:px-0 tab:pb-6">
            <div class="ac-panel mx-auto flex max-w-xl items-center justify-between gap-3 px-4 py-3" style="box-shadow: 0 12px 32px rgb(0 0 0 / 0.5)">
              <div class="flex min-w-0 items-center gap-3">
                <button type="button" class="flex h-10 shrink-0 items-center gap-2 text-sm font-bold" @click="toggleSelectAll">
                  <span
                    class="flex h-5 w-5 items-center justify-center rounded-full transition-colors duration-150"
                    :style="isAllSelected
                      ? 'background: var(--color-accent); color: #fff'
                      : 'box-shadow: inset 0 0 0 1.5px #b190be; color: transparent'"
                  >
                    <UIcon name="i-lucide-check" style="width: 12px; height: 12px" />
                  </span>
                  {{ isAllSelected ? $t('favorites.deselectAll') : $t('favorites.selectAll') }}
                </button>
                <span class="ac-muted truncate text-[13px]">{{ $t('favorites.selectedCount', { count: selectedIds.size }) }}</span>
              </div>
              <div class="flex shrink-0 items-center gap-2">
                <button type="button" class="ac-btn ac-btn--line ac-btn--sm" @click="isBatchMode = false">
                  {{ $t('favorites.exitBatch') }}
                </button>
                <button
                  type="button"
                  class="ac-btn ac-btn--danger ac-btn--sm"
                  :disabled="selectedIds.size === 0 || isBatchRemoving || isClearing"
                  @click="showBatchConfirmModal = true"
                >
                  <UIcon name="i-lucide-trash-2" style="width: 14px; height: 14px" />
                  {{ $t('favorites.batchRemove') }}
                </button>
              </div>
            </div>
          </div>
        </Transition>
      </template>

      <!-- 空状态 + 推荐 -->
      <template v-else>
        <div class="ac-panel flex flex-col items-center justify-center px-4 py-14 text-center">
          <span class="ac-status ac-status--brand mb-4 h-14 w-14"><UIcon name="i-lucide-heart" style="width: 26px; height: 26px" /></span>
          <div class="text-lg font-bold">{{ $t('favorites.emptyTitle') }}</div>
          <div class="ac-muted mt-1 max-w-md text-sm">{{ $t('favorites.emptyDesc') }}</div>
          <NuxtLink :to="storeContext.path('/products')" class="ac-btn ac-btn--primary mt-5 no-underline">
            <UIcon name="i-lucide-shopping-bag" style="width: 16px; height: 16px" />
            {{ $t('favorites.browseMall') }}
          </NuxtLink>
        </div>

        <section v-if="recommendedProducts.length > 0" class="mt-10">
          <div class="mb-4 flex items-end justify-between gap-4">
            <div class="min-w-0">
              <h2 class="ac-title">{{ $t('favorites.recommendedTitle') }}</h2>
              <p class="mt-1 text-[13px] text-secondary">{{ $t('favorites.recommendedSubtitle') }}</p>
            </div>
            <NuxtLink :to="storeContext.path('/products')" class="flex shrink-0 items-center gap-0.5 py-2 text-sm font-bold no-underline">
              <span class="text-fg">{{ $t('favorites.browseMall') }}</span>
              <UIcon name="i-lucide-chevron-right" style="width: 16px; height: 16px" />
            </NuxtLink>
          </div>
          <div class="grid grid-cols-3 gap-3 tab:grid-cols-4 desk:grid-cols-6 desk:gap-4">
            <ArcadeTile v-for="p in recommendedProducts" :key="p.productId" :product="p" />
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
          <span class="ac-status ac-status--error h-10 w-10"><UIcon name="i-lucide-alert-triangle" style="width: 20px; height: 20px" /></span>
          <p class="flex-1 pt-2 text-sm leading-[22px] text-n72">{{ $t('favorites.batchRemoveConfirm', { count: selectedIds.size }) }}</p>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ac-btn ac-btn--ghost flex-1" @click="showBatchConfirmModal = false">
          {{ $t('common.cancel') }}
        </button>
        <button type="button" class="ac-btn ac-btn--danger flex-1" :disabled="isBatchRemoving" @click="confirmBatchRemove">
          <UIcon v-if="isBatchRemoving" name="i-lucide-loader-circle" class="animate-spin" style="width: 16px; height: 16px" />
          <UIcon v-else name="i-lucide-trash-2" style="width: 16px; height: 16px" />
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
        <button type="button" class="ac-btn ac-btn--ghost flex-1" :disabled="isClearing" @click="showClearModal = false">
          {{ $t('common.cancel') }}
        </button>
        <button type="button" class="ac-btn ac-btn--danger flex-1" :disabled="clearDisabled" @click="confirmClearAll">
          <UIcon v-if="isClearing" name="i-lucide-loader-circle" class="animate-spin" style="width: 16px; height: 16px" />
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
import ArcadePageHead from '../components/ArcadePageHead.vue'
import ArcadeSelectableCard from '../components/ArcadeSelectableCard.vue'
import ArcadeThumb from '../components/ArcadeThumb.vue'
import ArcadeTile from '../components/ArcadeTile.vue'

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
/* 批量操作栏：从底部滑入（进出场 ease-out），减少动态效果时只淡入 */
.slide-up-enter-active,
.slide-up-leave-active {
  transition: transform 250ms cubic-bezier(0.23, 1, 0.32, 1), opacity 200ms ease;
}
.slide-up-enter-from,
.slide-up-leave-to {
  transform: translateY(16px);
  opacity: 0;
}
@media (prefers-reduced-motion: reduce) {
  .slide-up-enter-from,
  .slide-up-leave-to { transform: none; }
}
</style>
