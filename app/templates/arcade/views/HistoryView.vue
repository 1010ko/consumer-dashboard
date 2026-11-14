<template>
  <div :class="isBatchMode ? 'pb-28' : 'pb-12'">
    <ArcadePageHead :title="$t('history.title')" :subtitle="$t('history.subtitle', { count: totalCount })" back="/profile">
      <template v-if="items.length > 0" #right>
        <button
          v-if="!isBatchMode"
          type="button"
          class="ac-btn ac-btn--ghost ac-btn--sm px-3"
          :title="$t('history.clearAll')"
          @click="showClearModal = true"
        >
          <UIcon name="i-lucide-trash-2" style="width: 16px; height: 16px" />
          <span class="hidden tab:inline">{{ $t('history.clearAll') }}</span>
        </button>
        <button
          type="button"
          class="ac-btn ac-btn--sm px-3"
          :class="isBatchMode ? 'ac-btn--primary' : 'ac-btn--ghost'"
          :aria-pressed="isBatchMode"
          @click="toggleBatchMode"
        >
          <UIcon :name="isBatchMode ? 'i-lucide-check-check' : 'i-lucide-list-checks'" style="width: 16px; height: 16px" />
          <span class="hidden tab:inline">{{ isBatchMode ? $t('history.exitBatch') : $t('history.batchManage') }}</span>
        </button>
      </template>
    </ArcadePageHead>

    <!-- 加载中 -->
    <div v-if="loading" class="flex flex-col gap-4">
      <div class="flex gap-2">
        <div v-for="n in 3" :key="n" class="skeleton h-9 w-20 rounded-full" />
      </div>
      <div class="grid grid-cols-3 gap-3 tab:grid-cols-4 desk:grid-cols-6 desk:gap-4">
        <div v-for="n in 10" :key="n" class="skeleton aspect-[3/4] rounded-xl" />
      </div>
    </div>

    <!-- 加载失败 -->
    <div v-else-if="error" class="ac-panel flex flex-col items-center justify-center px-4 py-14 text-center">
      <span class="ac-status ac-status--error mb-4 h-14 w-14"><UIcon name="i-lucide-circle-alert" style="width: 26px; height: 26px" /></span>
      <div class="text-base font-bold">{{ error }}</div>
      <button type="button" class="ac-btn ac-btn--line mt-5" @click="fetchHistory">
        <UIcon name="i-lucide-refresh-cw" style="width: 16px; height: 16px" />
        {{ $t('common.retry') }}
      </button>
    </div>

    <template v-else>
      <template v-if="items.length > 0">
        <!-- 概览：浏览总数 / 分类 / 最近浏览 -->
        <div class="flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] text-secondary">
          <span class="flex items-center gap-1.5">
            <UIcon name="i-lucide-footprints" style="width: 14px; height: 14px" />
            {{ $t('history.totalViewed') }} <span class="font-bold tabular-nums text-fg">{{ totalCount }}</span>
          </span>
          <span class="flex items-center gap-1.5">
            <UIcon name="i-lucide-shapes" style="width: 14px; height: 14px" />
            {{ $t('history.categoriesCount') }} <span class="font-bold tabular-nums text-fg">{{ Math.max(0, categoriesList.length - 1) }}</span>
          </span>
          <span class="flex items-center gap-1.5">
            <UIcon name="i-lucide-clock" style="width: 14px; height: 14px" />
            {{ $t('history.latestBrowsed') }} <span class="font-bold text-fg">{{ latestActivityTime }}</span>
          </span>
        </div>

        <!-- 时间范围：胶囊 -->
        <div class="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 tab:mx-0 tab:px-0">
          <button
            v-for="tf in timeFilters"
            :key="tf.id"
            type="button"
            class="ac-btn ac-btn--sm shrink-0"
            :class="selectedTimeRange === tf.id ? 'ac-btn--primary' : 'ac-btn--ghost'"
            :aria-pressed="selectedTimeRange === tf.id"
            @click="selectedTimeRange = tf.id"
          >
            {{ tf.label }}
          </button>
        </div>

        <!-- 工具栏：搜索 + 排序 + 视图切换 -->
        <div class="mt-4 flex flex-col gap-3 tab:flex-row tab:items-center tab:justify-between">
          <div class="relative w-full tab:w-72">
            <UIcon name="i-lucide-search" class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8b7896]" style="width: 16px; height: 16px" />
            <input
              v-model="searchQuery"
              type="search"
              class="h-11 w-full rounded-full border-0 bg-white pl-10 pr-4 text-base text-[#2f1236] outline-none placeholder:text-[#a594ae] focus:ring-2 focus:ring-[#6242fc] tab:text-sm"
              :placeholder="$t('history.searchPlaceholder')"
            />
          </div>

          <div class="flex items-center justify-between gap-3">
            <div class="flex items-center text-sm">
              <template v-for="(opt, i) in sortOptions" :key="opt.value">
                <span v-if="i > 0" class="mx-1.5 h-3.5 w-px bg-white/20" aria-hidden="true" />
                <button
                  type="button"
                  class="h-10 whitespace-nowrap px-1 transition-colors duration-150"
                  :class="sortBy === opt.value ? 'font-bold text-fg' : 'text-secondary hover:text-fg'"
                  :aria-pressed="sortBy === opt.value"
                  @click="setSort(opt.value)"
                >
                  {{ opt.label }}
                </button>
              </template>
            </div>

            <div class="hidden tab:block">
              <div class="flex items-center rounded-full p-0.5" style="background: rgb(255 255 255 / 0.08)">
                <button
                  type="button"
                  class="flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-150"
                  :class="viewMode === 'grid' ? 'bg-[#6242fc] text-white' : 'text-secondary hover:text-fg'"
                  :title="$t('history.viewModeGrid')"
                  :aria-label="$t('history.viewModeGrid')"
                  :aria-pressed="viewMode === 'grid'"
                  @click="viewMode = 'grid'"
                >
                  <UIcon name="i-lucide-layout-grid" style="width: 16px; height: 16px" />
                </button>
                <button
                  type="button"
                  class="flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-150"
                  :class="viewMode === 'timeline' ? 'bg-[#6242fc] text-white' : 'text-secondary hover:text-fg'"
                  :title="$t('history.viewModeTimeline')"
                  :aria-label="$t('history.viewModeTimeline')"
                  :aria-pressed="viewMode === 'timeline'"
                  @click="viewMode = 'timeline'"
                >
                  <UIcon name="i-lucide-clock-3" style="width: 16px; height: 16px" />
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
            :class="selectedCategory === cat.id ? 'ac-btn--line' : 'ac-btn--ghost'"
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
          <div class="text-base font-bold">{{ $t('history.filterEmptyTitle') }}</div>
          <p class="ac-muted mt-1 max-w-sm text-sm">{{ $t('history.filterEmptyDesc') }}</p>
          <button type="button" class="ac-btn ac-btn--line ac-btn--sm mt-5" @click="resetFilters">
            {{ $t('history.clearFilter') }}
          </button>
        </div>

        <!-- 按日期分组 -->
        <div v-else class="mt-6 flex flex-col gap-8">
          <section v-for="group in groupedItems" :key="group.dateKey">
            <div class="mb-3 flex items-center gap-2">
              <h2 class="text-base font-bold text-fg">{{ group.dateLabel }}</h2>
              <span class="rounded-full bg-white/10 px-2 text-xs tabular-nums text-secondary">{{ group.items.length }}</span>
            </div>

            <!-- 网格（与首页同规格） -->
            <div v-if="viewMode === 'grid'" class="grid grid-cols-3 gap-3 tab:grid-cols-4 desk:grid-cols-6 desk:gap-4">
              <template v-for="item in group.items" :key="item.productId">
                <ArcadeSelectableCard
                  v-if="item.product"
                  :product="item.product"
                  :selectable="isBatchMode"
                  :selected="selectedIds.has(item.productId)"
                  @toggle="onCardClick(item.productId)"
                >
                  <template #corner>
                    <span class="rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-bold tabular-nums text-white">
                      {{ formatTimeOnly(item.browsedAt) }}
                    </span>
                  </template>
                  <template #actions>
                    <button
                      type="button"
                      class="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#6f5b7b] shadow-md transition-colors duration-150 hover:text-[#e11d48]"
                      :title="$t('history.addFavorite')"
                      @click.prevent.stop="handleAddToFavorites(item.productId)"
                    >
                      <UIcon name="i-lucide-heart" style="width: 16px; height: 16px" />
                    </button>
                    <button
                      type="button"
                      class="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#6f5b7b] shadow-md transition-colors duration-150 hover:text-[#e11d48]"
                      :title="$t('history.deleteItem')"
                      @click.prevent.stop="handleRemoveSingle(item.productId)"
                    >
                      <UIcon name="i-lucide-trash-2" style="width: 16px; height: 16px" />
                    </button>
                  </template>
                </ArcadeSelectableCard>

                <!-- 商品已下架：没有商品信息，只能删除 -->
                <div
                  v-else
                  class="ac-tile relative cursor-default"
                  :style="isBatchMode && selectedIds.has(item.productId) ? 'box-shadow: inset 0 0 0 2px var(--color-accent)' : undefined"
                  @click="onCardClick(item.productId)"
                >
                  <div class="ac-tile__art flex items-center justify-center text-secondary">
                    <UIcon name="i-lucide-image-off" style="width: 28px; height: 28px" />
                  </div>
                  <div class="ac-tile__name text-secondary">{{ $t('history.productUnavailable') }}</div>
                  <div class="mt-auto flex items-center justify-between gap-1 px-2.5 pb-2">
                    <span class="truncate text-[11px] tabular-nums text-secondary">ID: {{ item.productId.slice(0, 8) }}…</span>
                    <button
                      v-if="!isBatchMode"
                      type="button"
                      class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-secondary transition-colors duration-150 hover:bg-white/10 hover:text-fg"
                      :title="$t('history.deleteItem')"
                      @click.stop="handleRemoveSingle(item.productId)"
                    >
                      <UIcon name="i-lucide-trash-2" style="width: 16px; height: 16px" />
                    </button>
                  </div>
                </div>
              </template>
            </div>

            <!-- 时间线列表：白卡 -->
            <div v-else class="ac-panel overflow-hidden">
              <div
                v-for="(item, idx) in group.items"
                :key="item.productId"
                class="flex items-center gap-3 px-3 py-3 transition-colors duration-150 hover:bg-[#faf7fc] tab:gap-4 tab:px-4"
                :class="[isBatchMode ? 'cursor-pointer' : '', idx > 0 ? 'ac-line border-t' : '']"
                :style="isBatchMode && selectedIds.has(item.productId) ? 'background: #f6f3ff' : undefined"
                @click="onCardClick(item.productId)"
              >
                <span
                  v-if="isBatchMode"
                  class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-colors duration-150"
                  :style="selectedIds.has(item.productId)
                    ? 'background: var(--color-accent); color: #fff'
                    : 'box-shadow: inset 0 0 0 1.5px #b190be; color: transparent'"
                  aria-hidden="true"
                >
                  <UIcon name="i-lucide-check" style="width: 12px; height: 12px" />
                </span>

                <div class="hidden w-14 shrink-0 tab:block">
                  <div class="text-sm font-bold tabular-nums">{{ formatTimeOnly(item.browsedAt) }}</div>
                  <div class="ac-muted text-xs">{{ formatRelativeTime(item.browsedAt) }}</div>
                </div>

                <ArcadeThumb :src="item.product?.coverImageUrl" :name="item.product?.name" class="h-14 w-14 rounded-lg" text-class="text-xl" />

                <div class="min-w-0 flex-1">
                  <NuxtLink
                    v-if="item.product"
                    :to="storeContext.path(`/product-detail/${item.productId}`)"
                    class="block truncate text-[15px] font-bold leading-[22px] no-underline"
                    @click.stop
                  >
                    {{ item.product.name }}
                  </NuxtLink>
                  <div v-else class="ac-muted text-sm">{{ $t('history.productUnavailable') }}</div>
                  <div class="ac-muted mt-0.5 flex flex-wrap items-center gap-x-2 text-[13px]">
                    <span v-if="item.product?.category">{{ item.product.category }}</span>
                    <span v-if="item.region" class="rounded bg-[#f3eef6] px-1.5 text-xs">{{ item.region }}</span>
                    <span v-if="item.product?.soldOut">{{ $t('common.soldOut') }}</span>
                    <span class="tab:hidden">{{ formatRelativeTime(item.browsedAt) }}</span>
                  </div>
                </div>

                <div class="shrink-0 text-right">
                  <div v-if="item.product" class="text-base font-bold tabular-nums" style="color: var(--ac-price)">{{ formatItemPrice(item) }}</div>
                  <div v-else class="ac-muted text-xs tabular-nums">ID: {{ item.productId.slice(0, 6) }}</div>
                </div>

                <div v-if="!isBatchMode" class="flex shrink-0 items-center gap-1" @click.stop>
                  <button
                    v-if="item.product"
                    type="button"
                    class="ac-muted flex h-10 w-10 items-center justify-center rounded-full transition-colors duration-150 hover:bg-[#fff1f2] hover:text-[#e11d48]"
                    :title="$t('history.addFavorite')"
                    @click="handleAddToFavorites(item.productId)"
                  >
                    <UIcon name="i-lucide-heart" style="width: 16px; height: 16px" />
                  </button>
                  <button
                    type="button"
                    class="ac-muted flex h-10 w-10 items-center justify-center rounded-full transition-colors duration-150 hover:bg-[#fff1f2] hover:text-[#e11d48]"
                    :title="$t('history.deleteItem')"
                    @click="handleRemoveSingle(item.productId)"
                  >
                    <UIcon name="i-lucide-trash-2" style="width: 16px; height: 16px" />
                  </button>
                  <div v-if="item.product" class="ml-1 hidden desk:block">
                    <NuxtLink
                      :to="storeContext.path(`/product-detail/${item.productId}`)"
                      class="ac-btn ac-btn--line ac-btn--sm no-underline"
                    >
                      {{ $t('history.viewDetail') }}
                    </NuxtLink>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </template>

      <!-- 空状态 + 推荐 -->
      <template v-else>
        <div class="ac-panel flex flex-col items-center justify-center px-4 py-14 text-center">
          <span class="ac-status ac-status--brand mb-4 h-14 w-14"><UIcon name="i-lucide-footprints" style="width: 26px; height: 26px" /></span>
          <div class="text-lg font-bold">{{ $t('history.emptyTitle') }}</div>
          <div class="ac-muted mt-1 max-w-md text-sm">{{ $t('history.emptyDesc') }}</div>
          <NuxtLink :to="storeContext.path('/products')" class="ac-btn ac-btn--primary mt-5 no-underline">
            <UIcon name="i-lucide-shopping-bag" style="width: 16px; height: 16px" />
            {{ $t('history.browseMall') }}
          </NuxtLink>
        </div>

        <section v-if="recommendedProducts.length > 0" class="mt-10">
          <div class="mb-4">
            <h2 class="ac-title">{{ $t('history.recommendedTitle') }}</h2>
            <p class="mt-1 text-[13px] text-secondary">{{ $t('history.recommendedSubtitle') }}</p>
          </div>
          <div class="grid grid-cols-3 gap-3 tab:grid-cols-4 desk:grid-cols-6 desk:gap-4">
            <ArcadeTile v-for="p in recommendedProducts" :key="p.productId" :product="p" />
          </div>
        </section>
      </template>
    </template>

    <!-- 批量操作栏 -->
    <Transition name="slide-up">
      <div v-if="isBatchMode && items.length > 0" class="fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(12px+env(safe-area-inset-bottom))] tab:px-0 tab:pb-6">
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
              {{ isAllSelected ? $t('history.deselectAll') : $t('history.selectAll') }}
            </button>
            <span class="ac-muted truncate text-[13px]">{{ $t('history.selectedCount', { count: selectedIds.size }) }}</span>
          </div>
          <div class="flex shrink-0 items-center gap-2">
            <button type="button" class="ac-btn ac-btn--line ac-btn--sm" @click="toggleBatchMode">
              {{ $t('history.exitBatch') }}
            </button>
            <button
              type="button"
              class="ac-btn ac-btn--danger ac-btn--sm"
              :disabled="selectedIds.size === 0 || isBatchRemoving"
              @click="showBatchConfirmModal = true"
            >
              <UIcon v-if="isBatchRemoving" name="i-lucide-loader-circle" class="animate-spin" style="width: 14px; height: 14px" />
              <UIcon v-else name="i-lucide-trash-2" style="width: 14px; height: 14px" />
              {{ $t('history.batchDelete') }}
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- 清空确认 -->
    <UModal v-model:open="showClearModal" :title="$t('history.clearAllConfirmTitle')" :ui="{ content: 'max-w-sm' }">
      <template #body>
        <div class="flex items-start gap-3">
          <span class="ac-status ac-status--error h-10 w-10"><UIcon name="i-lucide-alert-triangle" style="width: 20px; height: 20px" /></span>
          <p class="flex-1 pt-2 text-sm leading-[22px] text-n72">{{ $t('history.clearAllConfirm') }}</p>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ac-btn ac-btn--ghost flex-1" @click="showClearModal = false">
          {{ $t('common.cancel') }}
        </button>
        <button type="button" class="ac-btn ac-btn--danger flex-1" :disabled="isClearing" @click="confirmClearAll">
          <UIcon v-if="isClearing" name="i-lucide-loader-circle" class="animate-spin" style="width: 16px; height: 16px" />
          <UIcon v-else name="i-lucide-trash-2" style="width: 16px; height: 16px" />
          {{ $t('common.confirm') }}
        </button>
      </template>
    </UModal>

    <!-- 批量删除确认 -->
    <UModal v-model:open="showBatchConfirmModal" :title="$t('history.batchDeleteConfirmTitle')" :ui="{ content: 'max-w-sm' }">
      <template #body>
        <div class="flex items-start gap-3">
          <span class="ac-status ac-status--error h-10 w-10"><UIcon name="i-lucide-alert-triangle" style="width: 20px; height: 20px" /></span>
          <p class="flex-1 pt-2 text-sm leading-[22px] text-n72">{{ $t('history.batchDeleteConfirm', { count: selectedIds.size }) }}</p>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ac-btn ac-btn--ghost flex-1" @click="showBatchConfirmModal = false">
          {{ $t('common.cancel') }}
        </button>
        <button type="button" class="ac-btn ac-btn--danger flex-1" :disabled="isBatchRemoving" @click="confirmBatchDelete">
          <UIcon v-if="isBatchRemoving" name="i-lucide-loader-circle" class="animate-spin" style="width: 16px; height: 16px" />
          <UIcon v-else name="i-lucide-trash-2" style="width: 16px; height: 16px" />
          {{ $t('common.confirm') }}
        </button>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import type { HistoryPageVM } from '~/composables/useHistoryPage'
import ArcadePageHead from '../components/ArcadePageHead.vue'
import ArcadeSelectableCard from '../components/ArcadeSelectableCard.vue'
import ArcadeThumb from '../components/ArcadeThumb.vue'
import ArcadeTile from '../components/ArcadeTile.vue'

const props = defineProps<{ vm: HistoryPageVM }>()
const storeContext = useStoreContext()
const {
  loading, error, items, searchQuery, selectedCategory, selectedTimeRange, sortBy, sortOptions, timeFilters,
  isBatchMode, selectedIds, showBatchConfirmModal, isBatchRemoving, showClearModal, isClearing,
  recommendedProducts, totalCount, categoriesList, latestActivityTime, filteredItems, groupedItems, isAllSelected,
  formatTimeOnly, formatRelativeTime, formatItemPrice, resetFilters, toggleBatchMode, toggleSelectAll, onCardClick,
  fetchHistory, handleRemoveSingle, confirmBatchDelete, confirmClearAll, handleAddToFavorites,
} = toRefs(props.vm)

const viewMode = ref<'grid' | 'timeline'>('grid')

// 排序项的 value 推断成 string，这里收窄回 vm 的联合类型
const setSort = (v: string) => { sortBy.value = v as typeof sortBy.value }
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
