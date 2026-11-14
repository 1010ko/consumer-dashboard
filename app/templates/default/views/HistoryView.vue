<template>
  <div :class="isBatchMode ? 'pb-28' : 'pb-6'">
    <MarketPageHead :title="$t('history.title')" :subtitle="$t('history.subtitle', { count: totalCount })">
      <template v-if="items.length > 0" #right>
        <button
          v-if="!isBatchMode"
          type="button"
          class="btn btn--ghost btn--sm h-10 rounded-lg px-2.5 desk:h-8"
          :title="$t('history.clearAll')"
          @click="showClearModal = true"
        >
          <UIcon name="i-lucide-trash-2" class="size-4" />
          <span class="hidden tab:inline">{{ $t('history.clearAll') }}</span>
        </button>
        <button
          type="button"
          class="btn btn--sm h-10 rounded-lg px-2.5 desk:h-8"
          :class="isBatchMode ? 'btn--filled' : 'btn--outline'"
          :aria-pressed="isBatchMode"
          @click="toggleBatchMode"
        >
          <UIcon :name="isBatchMode ? 'i-lucide-check-check' : 'i-lucide-list-checks'" class="size-4" />
          <span class="hidden tab:inline">{{ isBatchMode ? $t('history.exitBatch') : $t('history.batchManage') }}</span>
        </button>
      </template>
    </MarketPageHead>

    <!-- 加载中 -->
    <div v-if="loading" class="flex flex-col gap-4">
      <div class="flex gap-2">
        <div v-for="n in 3" :key="n" class="skeleton h-9 w-20 rounded-lg" />
      </div>
      <div class="grid grid-cols-3 gap-x-3 gap-y-4 tab:grid-cols-5 tab:gap-x-4 desk:grid-cols-7">
        <div v-for="n in 10" :key="n" class="skeleton aspect-[2/3] rounded-lg" />
      </div>
    </div>

    <!-- 加载失败 -->
    <div v-else-if="error" class="card flex flex-col items-center justify-center px-4 py-16 text-center">
      <span class="mk-status mk-status--error mb-4 h-14 w-14"><UIcon name="i-lucide-circle-alert" style="width: 26px; height: 26px" /></span>
      <div class="text-base font-semibold text-fg">{{ error }}</div>
      <button type="button" class="btn btn--outline btn--sm mt-5 h-10 rounded-lg px-5 desk:h-9" @click="fetchHistory">
        <UIcon name="i-lucide-refresh-cw" class="size-4" />
        {{ $t('common.retry') }}
      </button>
    </div>

    <template v-else>
      <template v-if="items.length > 0">
        <!-- 概览：浏览总数 / 分类 / 最近浏览 -->
        <div class="flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] text-n56">
          <span class="flex items-center gap-1.5">
            <UIcon name="i-lucide-footprints" class="text-n56" style="width: 14px; height: 14px" />
            {{ $t('history.totalViewed') }} <span class="font-semibold tabular-nums text-fg">{{ totalCount }}</span>
          </span>
          <span class="flex items-center gap-1.5">
            <UIcon name="i-lucide-shapes" class="text-n56" style="width: 14px; height: 14px" />
            {{ $t('history.categoriesCount') }} <span class="font-semibold tabular-nums text-fg">{{ Math.max(0, categoriesList.length - 1) }}</span>
          </span>
          <span class="flex items-center gap-1.5">
            <UIcon name="i-lucide-clock" class="text-n56" style="width: 14px; height: 14px" />
            {{ $t('history.latestBrowsed') }} <span class="font-semibold text-fg">{{ latestActivityTime }}</span>
          </span>
        </div>

        <!-- 时间范围：下划线标签 -->
        <div class="no-scrollbar -mx-4 mt-3 overflow-x-auto border-b border-n8 px-4 tab:mx-0 tab:px-0">
          <div class="flex gap-5">
            <button
              v-for="tf in timeFilters"
              :key="tf.id"
              type="button"
              class="relative flex h-10 shrink-0 items-center whitespace-nowrap text-sm transition-colors duration-150"
              :class="selectedTimeRange === tf.id ? 'font-semibold text-fg' : 'text-n56 hover:text-fg'"
              :aria-pressed="selectedTimeRange === tf.id"
              @click="selectedTimeRange = tf.id"
            >
              {{ tf.label }}
              <span v-if="selectedTimeRange === tf.id" class="absolute inset-x-0 bottom-0 h-0.5 rounded-full" style="background: var(--mk-grad)" />
            </button>
          </div>
        </div>

        <!-- 工具栏：搜索 + 排序 + 视图切换 -->
        <div class="mt-4 flex flex-col gap-3 tab:flex-row tab:items-center tab:justify-between">
          <div class="relative w-full tab:w-[248px]">
            <UIcon name="i-lucide-search" class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-n56" />
            <input
              v-model="searchQuery"
              type="search"
              class="field field--sm h-11 rounded-lg pl-9 desk:h-[38px]"
              :placeholder="$t('history.searchPlaceholder')"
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
                  :title="$t('history.viewModeGrid')"
                  :aria-label="$t('history.viewModeGrid')"
                  :aria-pressed="viewMode === 'grid'"
                  @click="viewMode = 'grid'"
                >
                  <UIcon name="i-lucide-layout-grid" style="width: 16px; height: 16px" />
                </button>
                <button
                  type="button"
                  class="flex h-8 w-8 items-center justify-center rounded-md transition-colors duration-150"
                  :class="viewMode === 'timeline' ? 'bg-n8 text-fg' : 'text-n56 hover:text-fg'"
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
          <div class="text-sm font-semibold text-fg">{{ $t('history.filterEmptyTitle') }}</div>
          <p class="mt-1 max-w-sm text-sm text-n56">{{ $t('history.filterEmptyDesc') }}</p>
          <button type="button" class="btn btn--outline btn--sm mt-5 h-10 rounded-lg px-5 desk:h-9" @click="resetFilters">
            {{ $t('history.clearFilter') }}
          </button>
        </div>

        <!-- 按日期分组 -->
        <div v-else class="mt-6 flex flex-col gap-8">
          <section v-for="group in groupedItems" :key="group.dateKey">
            <div class="mb-3 flex items-center gap-2">
              <h2 class="text-base font-semibold text-fg">{{ group.dateLabel }}</h2>
              <span class="text-[13px] tabular-nums text-n56">{{ group.items.length }}</span>
            </div>

            <!-- 网格 -->
            <div
              v-if="viewMode === 'grid'"
              class="mk-stagger grid grid-cols-3 gap-x-3 gap-y-4 tab:grid-cols-5 tab:gap-x-4 tab:gap-y-6 desk:grid-cols-7"
            >
              <template v-for="item in group.items" :key="item.productId">
                <MarketSelectableCard
                  v-if="item.product"
                  :product="item.product"
                  :selectable="isBatchMode"
                  :selected="selectedIds.has(item.productId)"
                  @toggle="onCardClick(item.productId)"
                >
                  <template #corner>
                    <span class="rounded bg-white/90 px-1.5 py-0.5 text-[11px] tabular-nums text-n72 ring-1 ring-inset ring-n8">
                      {{ formatTimeOnly(item.browsedAt) }}
                    </span>
                  </template>
                  <template #actions>
                    <button
                      type="button"
                      class="flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-n72 shadow-sm ring-1 ring-inset ring-n8 transition-colors duration-150 hover:text-red"
                      :title="$t('history.addFavorite')"
                      @click.prevent.stop="handleAddToFavorites(item.productId)"
                    >
                      <UIcon name="i-lucide-heart" style="width: 16px; height: 16px" />
                    </button>
                    <button
                      type="button"
                      class="flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-n72 shadow-sm ring-1 ring-inset ring-n8 transition-colors duration-150 hover:text-red"
                      :title="$t('history.deleteItem')"
                      @click.prevent.stop="handleRemoveSingle(item.productId)"
                    >
                      <UIcon name="i-lucide-trash-2" style="width: 16px; height: 16px" />
                    </button>
                  </template>
                </MarketSelectableCard>

                <!-- 商品已下架：没有商品信息，只能删除 -->
                <div
                  v-else
                  class="mk-card relative cursor-default"
                  :style="isBatchMode && selectedIds.has(item.productId) ? 'box-shadow: inset 0 0 0 2px var(--color-accent)' : undefined"
                  @click="onCardClick(item.productId)"
                >
                  <div class="mk-card__art flex items-center justify-center text-n32">
                    <UIcon name="i-lucide-image" style="width: 28px; height: 28px" />
                  </div>
                  <div class="flex flex-1 flex-col gap-1 px-2.5 pb-2.5 pt-2">
                    <div class="mk-card__name text-n56">{{ $t('history.productUnavailable') }}</div>
                    <div class="mt-auto flex items-center justify-between gap-1">
                      <span class="truncate text-xs tabular-nums text-n56">ID: {{ item.productId.slice(0, 8) }}…</span>
                      <button
                        v-if="!isBatchMode"
                        type="button"
                        class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-n56 transition-colors duration-150 hover:bg-n4 hover:text-red"
                        :title="$t('history.deleteItem')"
                        @click.stop="handleRemoveSingle(item.productId)"
                      >
                        <UIcon name="i-lucide-trash-2" style="width: 16px; height: 16px" />
                      </button>
                    </div>
                  </div>
                </div>
              </template>
            </div>

            <!-- 时间线列表 -->
            <div v-else class="card divide-y divide-n8 overflow-hidden">
              <div
                v-for="item in group.items"
                :key="item.productId"
                class="flex items-center gap-3 px-3 py-3 transition-colors duration-150 hover:bg-n2 tab:gap-4 tab:px-4"
                :class="isBatchMode ? 'cursor-pointer' : ''"
                :style="isBatchMode && selectedIds.has(item.productId) ? 'background: color-mix(in oklab, var(--color-accent) 6%, #ffffff)' : undefined"
                @click="onCardClick(item.productId)"
              >
                <span
                  v-if="isBatchMode"
                  class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-colors duration-150"
                  :style="selectedIds.has(item.productId)
                    ? 'background: var(--color-accent); color: var(--color-ink)'
                    : 'box-shadow: inset 0 0 0 1.5px var(--color-n32); color: transparent'"
                  aria-hidden="true"
                >
                  <UIcon name="i-lucide-check" style="width: 12px; height: 12px" />
                </span>

                <div class="hidden w-14 shrink-0 tab:block">
                  <div class="text-sm font-medium tabular-nums text-fg">{{ formatTimeOnly(item.browsedAt) }}</div>
                  <div class="text-xs text-n56">{{ formatRelativeTime(item.browsedAt) }}</div>
                </div>

                <MarketThumb :src="item.product?.coverImageUrl" :name="item.product?.name" class="h-14 w-14 rounded-lg" text-class="text-xl" />

                <div class="min-w-0 flex-1">
                  <NuxtLink
                    v-if="item.product"
                    :to="storeContext.path(`/product-detail/${item.productId}`)"
                    class="block truncate text-[15px] font-medium leading-[22px] text-fg no-underline"
                    @click.stop
                  >
                    {{ item.product.name }}
                  </NuxtLink>
                  <div v-else class="text-sm text-n56">{{ $t('history.productUnavailable') }}</div>
                  <div class="mt-0.5 flex flex-wrap items-center gap-x-2 text-[13px] text-n56">
                    <span v-if="item.product?.category">{{ item.product.category }}</span>
                    <span v-if="item.region" class="rounded bg-n4 px-1.5 text-xs text-n72">{{ item.region }}</span>
                    <span v-if="item.product?.soldOut" class="text-n56">{{ $t('common.soldOut') }}</span>
                    <span class="tab:hidden">{{ formatRelativeTime(item.browsedAt) }}</span>
                  </div>
                </div>

                <div class="shrink-0 text-right">
                  <div v-if="item.product" class="mk-price text-base">{{ formatItemPrice(item) }}</div>
                  <div v-else class="text-xs tabular-nums text-n56">ID: {{ item.productId.slice(0, 6) }}</div>
                </div>

                <div v-if="!isBatchMode" class="flex shrink-0 items-center gap-1" @click.stop>
                  <button
                    v-if="item.product"
                    type="button"
                    class="flex h-10 w-10 items-center justify-center rounded-full text-n56 transition-colors duration-150 hover:bg-n4 hover:text-red desk:h-8 desk:w-8"
                    :title="$t('history.addFavorite')"
                    @click="handleAddToFavorites(item.productId)"
                  >
                    <UIcon name="i-lucide-heart" style="width: 16px; height: 16px" />
                  </button>
                  <button
                    type="button"
                    class="flex h-10 w-10 items-center justify-center rounded-full text-n56 transition-colors duration-150 hover:bg-n4 hover:text-red desk:h-8 desk:w-8"
                    :title="$t('history.deleteItem')"
                    @click="handleRemoveSingle(item.productId)"
                  >
                    <UIcon name="i-lucide-trash-2" style="width: 16px; height: 16px" />
                  </button>
                  <div v-if="item.product" class="ml-1 hidden desk:block">
                    <NuxtLink
                      :to="storeContext.path(`/product-detail/${item.productId}`)"
                      class="btn btn--outline btn--sm h-8 rounded-md no-underline"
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
        <div class="card flex flex-col items-center justify-center px-4 py-16 text-center">
          <span class="mk-grad-badge mb-4 h-14 w-14"><UIcon name="i-lucide-footprints" style="width: 26px; height: 26px" /></span>
          <div class="text-base font-semibold text-fg">{{ $t('history.emptyTitle') }}</div>
          <div class="mt-1 max-w-md text-sm text-n56">{{ $t('history.emptyDesc') }}</div>
          <NuxtLink :to="storeContext.path('/products')" class="btn btn--filled btn--sm mt-5 h-9 rounded-lg px-5 no-underline">
            <UIcon name="i-lucide-shopping-bag" class="size-4" />
            {{ $t('history.browseMall') }}
          </NuxtLink>
        </div>

        <section v-if="recommendedProducts.length > 0" class="mt-10">
          <div class="mb-4">
            <h2 class="mk-title">{{ $t('history.recommendedTitle') }}</h2>
            <p class="mt-1 text-[13px] text-n56">{{ $t('history.recommendedSubtitle') }}</p>
          </div>
          <div class="grid grid-cols-3 gap-x-3 gap-y-4 tab:grid-cols-5 tab:gap-4 desk:grid-cols-7">
            <MarketProductCard v-for="p in recommendedProducts" :key="p.productId" :product="p" />
          </div>
        </section>
      </template>
    </template>

    <!-- 批量操作栏 -->
    <Transition name="mk-dock">
      <div v-if="isBatchMode && items.length > 0" class="fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(12px+env(safe-area-inset-bottom))] tab:px-0 tab:pb-6">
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
              {{ isAllSelected ? $t('history.deselectAll') : $t('history.selectAll') }}
            </button>
            <span class="truncate text-[13px] text-n56">{{ $t('history.selectedCount', { count: selectedIds.size }) }}</span>
          </div>
          <div class="flex shrink-0 items-center gap-2">
            <button type="button" class="btn btn--ghost btn--sm h-10 rounded-lg desk:h-8" @click="toggleBatchMode">
              {{ $t('history.exitBatch') }}
            </button>
            <button
              type="button"
              class="btn btn--danger btn--sm h-10 rounded-lg desk:h-8"
              :disabled="selectedIds.size === 0 || isBatchRemoving"
              @click="showBatchConfirmModal = true"
            >
              <UIcon v-if="isBatchRemoving" name="i-lucide-loader-circle" class="size-4 animate-spin" />
              <UIcon v-else name="i-lucide-trash-2" class="size-4" />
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
          <span class="mk-status mk-status--error h-10 w-10"><UIcon name="i-lucide-alert-triangle" style="width: 20px; height: 20px" /></span>
          <p class="flex-1 pt-2 text-sm leading-[22px] text-n72">{{ $t('history.clearAllConfirm') }}</p>
        </div>
      </template>
      <template #footer>
        <button type="button" class="btn btn--outline btn--md flex-1 rounded-lg" @click="showClearModal = false">
          {{ $t('common.cancel') }}
        </button>
        <button type="button" class="btn btn--danger btn--md flex-1 rounded-lg" :disabled="isClearing" @click="confirmClearAll">
          <UIcon v-if="isClearing" name="i-lucide-loader-circle" class="size-4 animate-spin" />
          <UIcon v-else name="i-lucide-trash-2" class="size-4" />
          {{ $t('common.confirm') }}
        </button>
      </template>
    </UModal>

    <!-- 批量删除确认 -->
    <UModal v-model:open="showBatchConfirmModal" :title="$t('history.batchDeleteConfirmTitle')" :ui="{ content: 'max-w-sm' }">
      <template #body>
        <div class="flex items-start gap-3">
          <span class="mk-status mk-status--error h-10 w-10"><UIcon name="i-lucide-alert-triangle" style="width: 20px; height: 20px" /></span>
          <p class="flex-1 pt-2 text-sm leading-[22px] text-n72">{{ $t('history.batchDeleteConfirm', { count: selectedIds.size }) }}</p>
        </div>
      </template>
      <template #footer>
        <button type="button" class="btn btn--outline btn--md flex-1 rounded-lg" @click="showBatchConfirmModal = false">
          {{ $t('common.cancel') }}
        </button>
        <button type="button" class="btn btn--danger btn--md flex-1 rounded-lg" :disabled="isBatchRemoving" @click="confirmBatchDelete">
          <UIcon v-if="isBatchRemoving" name="i-lucide-loader-circle" class="size-4 animate-spin" />
          <UIcon v-else name="i-lucide-trash-2" class="size-4" />
          {{ $t('common.confirm') }}
        </button>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import type { HistoryPageVM } from '~/composables/useHistoryPage'
import MarketPageHead from '../components/MarketPageHead.vue'
import MarketProductCard from '../components/MarketProductCard.vue'
import MarketSelectableCard from '../components/MarketSelectableCard.vue'
import MarketThumb from '../components/MarketThumb.vue'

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
