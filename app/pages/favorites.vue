<template>
  <div class="flex flex-col gap-5 pb-12">
    <!-- Top Header -->
    <PageHeader
      :title="$t('favorites.title')"
      :subtitle="$t('favorites.subtitle', { count: totalCount })"
      back="/profile"
    >
      <template #right>
        <div v-if="items.length > 0" class="flex items-center gap-1.5 min-[360px]:gap-2">
          <!-- Batch mode toggle -->
          <button
            class="btn btn--sm transition-all"
            :class="isBatchMode ? 'btn--accent-soft ring-1 ring-accent/30' : 'btn--tonal'"
            @click="toggleBatchMode"
          >
            <UIcon :name="isBatchMode ? 'i-lucide-check-check' : 'i-lucide-list-checks'" class="size-4" />
            <span class="hidden min-[420px]:inline">{{ isBatchMode ? $t('favorites.exitBatch') : $t('favorites.batchManage') }}</span>
          </button>

          <!-- View mode toggle (Grid / List) -->
          <div class="hidden items-center rounded-xl bg-n8 p-0.5 tab:flex">
            <button
              class="btn btn--ghost btn--icon h-8 w-8 rounded-lg transition-colors"
              :class="viewMode === 'grid' ? 'bg-n12 text-white' : 'text-n56 hover:text-white'"
              :title="$t('favorites.viewModeGrid')"
              :aria-label="$t('favorites.viewModeGrid')"
              @click="viewMode = 'grid'"
            >
              <UIcon name="i-lucide-layout-grid" class="size-4" />
            </button>
            <button
              class="btn btn--ghost btn--icon h-8 w-8 rounded-lg transition-colors"
              :class="viewMode === 'list' ? 'bg-n12 text-white' : 'text-n56 hover:text-white'"
              :title="$t('favorites.viewModeList')"
              :aria-label="$t('favorites.viewModeList')"
              @click="viewMode = 'list'"
            >
              <UIcon name="i-lucide-rows-3" class="size-4" />
            </button>
          </div>
        </div>
      </template>
    </PageHeader>

    <!-- Loading State -->
    <div v-if="loading" class="flex flex-col gap-4">
      <div class="grid grid-cols-2 gap-3 tab:grid-cols-3 desk:grid-cols-4">
        <div v-for="n in 8" :key="n" class="card overflow-hidden">
          <div class="skeleton aspect-square w-full" />
          <div class="flex flex-col gap-2 p-3.5">
            <div class="skeleton h-3 w-16" />
            <div class="skeleton h-4 w-full" />
            <div class="skeleton mt-2 h-5 w-24" />
          </div>
        </div>
      </div>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="card flex flex-col items-center justify-center px-4 py-16 text-center">
      <UIcon name="i-lucide-circle-alert" class="mb-3 size-10 text-n32" />
      <div class="text-base font-bold text-white">{{ error }}</div>
      <button class="btn btn--tonal btn--md mt-5" @click="fetchFavorites">
        <UIcon name="i-lucide-refresh-cw" class="size-4" />
        {{ $t('common.retry') }}
      </button>
    </div>

    <template v-else>
      <!-- When User Has Favorites -->
      <template v-if="items.length > 0">
        <!-- ── Quick Stats Banner ──────────────────────────────────────── -->
        <section class="grid grid-cols-3 gap-2 tab:gap-4">
          <!-- Stat 1: Total favorited -->
          <div class="card relative flex flex-col justify-between overflow-hidden p-3.5 tab:p-4.5">
            <div class="flex items-center justify-between text-n56">
              <span class="text-xs font-semibold">{{ $t('favorites.totalFavorited') }}</span>
              <span class="flex size-7 items-center justify-center rounded-lg bg-red-16 text-red-hover">
                <UIcon name="i-lucide-heart" class="size-4 fill-current" />
              </span>
            </div>
            <div class="mt-2 text-2xl font-black tabular-nums tracking-tight text-white tab:text-3xl">
              {{ totalCount }}
            </div>
          </div>

          <!-- Stat 2: In-stock count -->
          <div class="card relative flex flex-col justify-between overflow-hidden p-3.5 tab:p-4.5">
            <div class="flex items-center justify-between text-n56">
              <span class="text-xs font-semibold">{{ $t('favorites.availableCount') }}</span>
              <span class="flex size-7 items-center justify-center rounded-lg bg-green-16 text-green">
                <UIcon name="i-lucide-package-check" class="size-4" />
              </span>
            </div>
            <div class="mt-2 text-2xl font-black tabular-nums tracking-tight text-white tab:text-3xl">
              {{ availableCount }}
            </div>
          </div>

          <!-- Stat 3: Categories count -->
          <div class="card relative flex flex-col justify-between overflow-hidden p-3.5 tab:p-4.5">
            <div class="flex items-center justify-between text-n56">
              <span class="text-xs font-semibold">{{ $t('favorites.categoriesCount') }}</span>
              <span class="flex size-7 items-center justify-center rounded-lg bg-accent-16 text-accent">
                <UIcon name="i-lucide-shapes" class="size-4" />
              </span>
            </div>
            <div class="mt-2 text-2xl font-black tabular-nums tracking-tight text-white tab:text-3xl">
              {{ categoriesList.length - 1 }}
            </div>
          </div>
        </section>

        <!-- ── Search & Filter Controls ─────────────────────────────────── -->
        <div class="flex flex-col gap-3">
          <div class="flex flex-col gap-2.5 tab:flex-row tab:items-center tab:justify-between">
            <!-- Category Chips (Left) -->
            <div
              v-if="categoriesList.length > 1"
              class="no-scrollbar -mx-3 flex items-center gap-1.5 overflow-x-auto px-3 py-0.5 tab:mx-0 tab:px-0"
            >
              <button
                v-for="cat in categoriesList"
                :key="cat.id"
                class="chip shrink-0 text-xs"
                :class="{ 'chip--active': selectedCategory === cat.id }"
                @click="selectedCategory = cat.id"
              >
                <span>{{ cat.label }}</span>
                <span class="text-[11px] opacity-70">({{ cat.count }})</span>
              </button>
            </div>

            <!-- Search & Sort unified row using Nuxt UI components (Right) -->
            <div class="flex w-full items-center gap-2 tab:w-auto tab:ml-auto">
              <!-- Search field with UInput -->
              <div class="min-w-0 flex-1 tab:w-64">
                <UInput
                  v-model="searchQuery"
                  icon="i-lucide-search"
                  type="search"
                  size="sm"
                  class="w-full"
                  :placeholder="$t('favorites.searchPlaceholder')"
                  :ui="{
                    root: 'w-full',
                    base: 'bg-n8 text-white placeholder:text-n56 rounded-xl border border-n8 focus:border-n20 h-10',
                    leadingIcon: 'text-n56 size-4',
                  }"
                >
                  <template v-if="searchQuery" #trailing>
                    <button
                      type="button"
                      class="text-n56 hover:text-white cursor-pointer"
                      @click="searchQuery = ''"
                    >
                      <UIcon name="i-lucide-x" class="size-3.5" />
                    </button>
                  </template>
                </UInput>
              </div>

              <!-- Sort selector with USelect -->
              <USelect
                v-model="sortBy"
                :items="sortOptions"
                value-key="value"
                label-key="label"
                size="sm"
                class="w-32 shrink-0 tab:w-36"
                :ui="{
                  base: 'bg-n8 text-white rounded-xl border border-n8 font-bold text-xs h-10',
                  content: 'bg-[#101012] border border-n8 rounded-xl shadow-xl text-white z-50 p-1',
                  item: 'text-white text-xs font-semibold rounded-lg px-2.5 py-1.5 data-highlighted:bg-n12 cursor-pointer',
                  itemTrailingIcon: 'text-accent size-3.5',
                }"
              />
            </div>
          </div>
        </div>

        <!-- ── Filter Empty State ───────────────────────────────────────── -->
        <div
          v-if="filteredItems.length === 0"
          class="card flex flex-col items-center justify-center px-4 py-16 text-center"
        >
          <div class="flex size-14 items-center justify-center rounded-full bg-n8 text-n48">
            <UIcon name="i-lucide-search-x" class="size-7" />
          </div>
          <div class="mt-4 text-base font-bold text-white">{{ $t('favorites.filterEmptyTitle') }}</div>
          <p class="mt-1 max-w-sm text-xs text-n56">{{ $t('favorites.filterEmptyDesc') }}</p>
          <button class="btn btn--tonal btn--sm mt-4" @click="resetFilters">
            {{ $t('favorites.clearFilter') }}
          </button>
        </div>

        <!-- ── Products Grid View ──────────────────────────────────────── -->
        <div
          v-else-if="viewMode === 'grid'"
          class="grid grid-cols-2 gap-3 tab:grid-cols-3 tab:gap-4 desk:grid-cols-4"
        >
          <div
            v-for="product in filteredItems"
            :key="product.productId"
            class="group relative flex flex-col overflow-hidden rounded-xl bg-[#111215] border transition-all duration-200"
            :class="[
              isBatchMode && selectedIds.has(product.productId)
                ? 'border-accent ring-1 ring-accent shadow-[0_4px_24px_rgba(245,228,74,0.15)]'
                : 'border-white/[0.08] hover:border-white/20 hover:shadow-lg hover:shadow-black/50',
            ]"
            @click="onCardClick(product.productId)"
          >
            <!-- Cover image area -->
            <div class="relative aspect-square overflow-hidden bg-n8">
              <img
                v-if="product.coverImageUrl"
                :src="product.coverImageUrl"
                :alt="product.name"
                loading="lazy"
                class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div v-else class="flex h-full w-full items-center justify-center text-n32">
                <UIcon name="i-lucide-image" class="size-8" />
              </div>

              <!-- Top Left Badges -->
              <div class="absolute left-2 top-2 flex flex-col items-start gap-1">
                <span v-if="product.category" class="badge bg-black/60 backdrop-blur-md text-[10px] text-n72 border border-white/10">
                  {{ product.category }}
                </span>
                <span v-if="product.tags?.length" class="badge bg-accent text-ink">
                  {{ product.tags[0] }}
                </span>
              </div>

              <!-- Sold out overlay badge -->
              <span
                v-if="product.soldOut"
                class="badge badge--neutral absolute bottom-2 left-2 backdrop-blur-md"
              >
                {{ $t('favorites.soldOut') }}
              </span>

              <!-- Top Right Action: Heart (normal) or Checkbox (batch) -->
              <div class="absolute right-2 top-2 z-10" @click.stop>
                <!-- Batch Checkbox -->
                <button
                  v-if="isBatchMode"
                  type="button"
                  class="flex size-7 items-center justify-center rounded-full border transition-transform active:scale-90"
                  :class="selectedIds.has(product.productId) ? 'bg-accent border-accent text-ink' : 'bg-black/60 backdrop-blur-md border-white/30 text-transparent'"
                  @click="toggleSelect(product.productId)"
                >
                  <UIcon name="i-lucide-check" class="size-4 stroke-[3]" />
                </button>

                <!-- Normal Mode: Favorited Heart button (Active state matching product detail) -->
                <button
                  v-else
                  type="button"
                  class="flex size-8 items-center justify-center rounded-full bg-red-16 text-red-hover ring-1 ring-red-hover/40 backdrop-blur-md shadow-md transition-all hover:bg-red-32 hover:scale-110 active:scale-95 cursor-pointer"
                  :title="$t('favorites.removeFavorite')"
                  :aria-label="$t('favorites.removeFavorite')"
                  @click="handleRemoveSingle(product.productId)"
                >
                  <UIcon name="i-lucide-heart" class="size-4.5 fill-current" />
                </button>
              </div>
            </div>

            <!-- Card Content -->
            <div class="flex flex-1 flex-col justify-between p-3 tab:p-3.5">
              <div>
                <!-- Availability dot + Category -->
                <div class="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-n56">
                  <span
                    class="size-1.5 rounded-full"
                    :class="product.soldOut ? 'bg-n48' : 'bg-green animate-pulse'"
                  />
                  <span>{{ product.soldOut ? $t('favorites.soldOut') : $t('favorites.inStock') }}</span>
                </div>

                <!-- Product Name -->
                <h3 class="line-clamp-2 text-sm font-bold leading-snug tracking-tight text-white transition-colors group-hover:text-accent">
                  {{ product.name }}
                </h3>
              </div>

              <!-- Price & CTA Area -->
              <div class="mt-3 pt-2 border-t border-white/[0.06] flex items-center justify-between gap-2">
                <div class="flex flex-col">
                  <span class="text-base font-black tabular-nums tracking-tight text-white tab:text-lg">
                    {{ formatProductPrice(product) }}
                  </span>
                </div>

                <NuxtLink
                  :to="`/product-detail/${product.productId}`"
                  class="btn btn--tonal btn--sm shrink-0 px-2.5 text-xs group-hover:btn--filled"
                  @click.stop
                >
                  {{ $t('favorites.goToBuy') }}
                </NuxtLink>
              </div>
            </div>
          </div>
        </div>

        <!-- ── Products List View ──────────────────────────────────────── -->
        <div v-else class="flex flex-col gap-2.5">
          <div
            v-for="product in filteredItems"
            :key="product.productId"
            class="group relative flex items-center gap-3.5 rounded-xl bg-[#111215] border p-3 transition-all duration-200"
            :class="[
              isBatchMode && selectedIds.has(product.productId)
                ? 'border-accent ring-1 ring-accent bg-accent/[0.03]'
                : 'border-white/[0.08] hover:border-white/20 hover:bg-[#16171c]',
            ]"
            @click="onCardClick(product.productId)"
          >
            <!-- Checkbox in batch mode -->
            <div v-if="isBatchMode" class="shrink-0" @click.stop>
              <button
                type="button"
                class="flex size-6 items-center justify-center rounded-lg border transition-transform active:scale-90"
                :class="selectedIds.has(product.productId) ? 'bg-accent border-accent text-ink' : 'border-white/30 bg-n8 text-transparent'"
                @click="toggleSelect(product.productId)"
              >
                <UIcon name="i-lucide-check" class="size-3.5 stroke-[3]" />
              </button>
            </div>

            <!-- Thumbnail -->
            <div class="relative size-16 shrink-0 overflow-hidden rounded-lg bg-n8 tab:size-20">
              <img
                v-if="product.coverImageUrl"
                :src="product.coverImageUrl"
                :alt="product.name"
                class="h-full w-full object-cover transition-transform group-hover:scale-105"
              />
              <div v-else class="flex h-full w-full items-center justify-center text-n32">
                <UIcon name="i-lucide-image" class="size-6" />
              </div>
              <span
                v-if="product.soldOut"
                class="badge badge--neutral absolute bottom-1 left-1 scale-90"
              >
                {{ $t('favorites.soldOut') }}
              </span>
            </div>

            <!-- Info -->
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2">
                <span v-if="product.category" class="badge bg-white/10 text-[10px] text-n72">
                  {{ product.category }}
                </span>
                <span
                  class="inline-flex items-center gap-1 text-[11px] font-semibold"
                  :class="product.soldOut ? 'text-n48' : 'text-green'"
                >
                  <span class="size-1.5 rounded-full" :class="product.soldOut ? 'bg-n48' : 'bg-green'" />
                  {{ product.soldOut ? $t('favorites.soldOut') : $t('favorites.inStock') }}
                </span>
              </div>
              <h3 class="truncate text-sm font-bold text-white transition-colors group-hover:text-accent tab:text-base">
                {{ product.name }}
              </h3>
            </div>

            <!-- Price & Action -->
            <div class="flex shrink-0 items-center gap-2.5 tab:gap-4" @click.stop>
              <div class="text-right">
                <div class="text-base font-extrabold tabular-nums tracking-tight text-white tab:text-lg">
                  {{ formatProductPrice(product) }}
                </div>
              </div>

              <NuxtLink
                :to="`/product-detail/${product.productId}`"
                class="btn btn--filled btn--sm shrink-0"
              >
                {{ $t('favorites.goToBuy') }}
              </NuxtLink>

              <button
                v-if="!isBatchMode"
                type="button"
                class="flex size-9 items-center justify-center rounded-xl bg-red-16 text-red-hover ring-1 ring-red-hover/40 hover:bg-red-32 transition-colors cursor-pointer"
                :title="$t('favorites.removeFavorite')"
                @click="handleRemoveSingle(product.productId)"
              >
                <UIcon name="i-lucide-heart" class="size-4.5 fill-current" />
              </button>
            </div>
          </div>
        </div>

        <!-- ── Floating Batch Action Dock ───────────────────────────────── -->
        <Transition name="slide-up">
          <div
            v-if="isBatchMode"
            class="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0d0e12]/95 px-4 py-3 shadow-[0_-8px_30px_rgba(0,0,0,0.7)] backdrop-blur-md tab:bottom-4 tab:left-1/2 tab:w-full tab:max-w-xl tab:-translate-x-1/2 tab:rounded-2xl tab:border tab:border-white/15"
          >
            <div class="flex items-center justify-between gap-3">
              <div class="flex items-center gap-2.5">
                <button
                  type="button"
                  class="flex items-center gap-2 text-xs font-bold text-white hover:text-accent cursor-pointer"
                  @click="toggleSelectAll"
                >
                  <span
                    class="flex size-5 items-center justify-center rounded-md border"
                    :class="isAllSelected ? 'bg-accent border-accent text-ink' : 'border-white/30 bg-n8 text-transparent'"
                  >
                    <UIcon name="i-lucide-check" class="size-3.5 stroke-[3]" />
                  </span>
                  <span>{{ isAllSelected ? $t('favorites.deselectAll') : $t('favorites.selectAll') }}</span>
                </button>
                <span class="text-n56">·</span>
                <span class="text-xs font-semibold text-n72">
                  {{ $t('favorites.selectedCount', { count: selectedIds.size }) }}
                </span>
              </div>

              <div class="flex items-center gap-2">
                <button
                  class="btn btn--danger btn--sm gap-1.5"
                  :disabled="selectedIds.size === 0 || isBatchRemoving"
                  @click="showBatchConfirmModal = true"
                >
                  <UIcon name="i-lucide-trash-2" class="size-3.5" />
                  <span>{{ $t('favorites.batchRemove') }}</span>
                </button>
                <button
                  class="btn btn--tonal btn--sm"
                  @click="isBatchMode = false"
                >
                  {{ $t('favorites.exitBatch') }}
                </button>
              </div>
            </div>
          </div>
        </Transition>
      </template>

      <!-- ── Empty State ──────────────────────────────────────────────── -->
      <div v-else class="flex flex-col gap-10">
        <section class="card flex flex-col items-center justify-center px-4 py-16 text-center">
          <div class="relative flex size-20 items-center justify-center rounded-full bg-accent/10 text-accent ring-1 ring-accent/20">
            <UIcon name="i-lucide-heart" class="size-10 fill-accent/20" />
            <span class="absolute -right-1 -top-1 flex size-6 items-center justify-center rounded-full bg-accent text-[11px] font-black text-ink shadow-sm">
              0
            </span>
          </div>
          <h2 class="mt-5 text-xl font-extrabold tracking-tight text-white">{{ $t('favorites.emptyTitle') }}</h2>
          <p class="mt-1.5 max-w-md text-sm text-n56 leading-relaxed">
            {{ $t('favorites.emptyDesc') }}
          </p>
          <NuxtLink to="/products" class="btn btn--filled btn--md mt-6 gap-2">
            <UIcon name="i-lucide-shopping-bag" class="size-4" />
            {{ $t('favorites.browseMall') }}
          </NuxtLink>
        </section>

        <!-- Recommended Products Section -->
        <section v-if="recommendedProducts.length > 0" class="flex flex-col gap-4">
          <div class="flex items-end justify-between">
            <div>
              <h3 class="h-section text-white">{{ $t('favorites.recommendedTitle') }}</h3>
              <p class="mt-0.5 text-xs font-semibold text-n56">{{ $t('favorites.recommendedSubtitle') }}</p>
            </div>
            <NuxtLink to="/products" class="text-xs font-bold text-accent hover:underline">
              {{ $t('favorites.browseMall') }} &rarr;
            </NuxtLink>
          </div>

          <div class="grid grid-cols-2 gap-3 tab:grid-cols-4 tab:gap-4">
            <ProductCard
              v-for="p in recommendedProducts"
              :key="p.productId"
              :product="p"
            />
          </div>
        </section>
      </div>
    </template>

    <!-- ── Batch Remove Confirmation Modal ────────────────────────────── -->
    <UModal
      v-model:open="showBatchConfirmModal"
      :title="$t('favorites.batchRemoveConfirmTitle')"
      :ui="{ content: 'max-w-sm' }"
    >
      <template #body>
        <div class="flex items-start gap-3.5 py-2">
          <span class="flex size-10 shrink-0 items-center justify-center rounded-full bg-red-16 text-red-hover">
            <UIcon name="i-lucide-alert-triangle" class="size-5" />
          </span>
          <div class="flex-1 text-sm leading-relaxed text-n72">
            {{ $t('favorites.batchRemoveConfirm', { count: selectedIds.size }) }}
          </div>
        </div>
      </template>
      <template #footer>
        <button class="btn btn--tonal btn--md flex-1" @click="showBatchConfirmModal = false">
          {{ $t('common.cancel') }}
        </button>
        <button
          class="btn btn--danger btn--md flex-1 gap-1.5"
          :disabled="isBatchRemoving"
          @click="confirmBatchRemove"
        >
          <UIcon v-if="isBatchRemoving" name="i-lucide-loader-circle" class="size-4 animate-spin" />
          <UIcon v-else name="i-lucide-trash-2" class="size-4" />
          {{ $t('common.confirm') }}
        </button>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import type { ProductCard as ProductCardModel } from '~/generated/api/consumer_bff.pb'
import { formatMoney } from '~/utils/money'

definePageMeta({ middleware: 'auth' })

const { t } = useI18n()
const toast = useToast()
const productApi = useProductApi()
const productImageCache = useProductImageCache()

useHead({
  title: computed(() => `${t('favorites.title')} - FuloMax`),
})

// ─── State ────────────────────────────────────────────────────────────────
const loading = ref(true)
const error = ref('')
const items = ref<ProductCardModel[]>([])
const viewMode = ref<'grid' | 'list'>('grid')
const searchQuery = ref('')
const selectedCategory = ref('all')
const sortBy = ref<'default' | 'price_asc' | 'price_desc' | 'sales'>('default')

const sortOptions = computed(() => [
  { label: t('favorites.sortDefault'), value: 'default' },
  { label: t('favorites.sortPriceAsc'), value: 'price_asc' },
  { label: t('favorites.sortPriceDesc'), value: 'price_desc' },
  { label: t('favorites.sortSales'), value: 'sales' },
])

// Batch Management
const isBatchMode = ref(false)
const selectedIds = ref<Set<string>>(new Set())
const showBatchConfirmModal = ref(false)
const isBatchRemoving = ref(false)

// Recommended products for empty state
const recommendedProducts = ref<ProductCardModel[]>([])

// ─── Computed ─────────────────────────────────────────────────────────────
const totalCount = computed(() => items.value.length)
const availableCount = computed(() => items.value.filter(i => !i.soldOut).length)

// Dynamic category list from user's favorites
const categoriesList = computed(() => {
  const map = new Map<string, number>()
  for (const it of items.value) {
    const c = it.category || ''
    if (c) map.set(c, (map.get(c) || 0) + 1)
  }
  const list = [
    { id: 'all', label: t('favorites.categoryAll'), count: items.value.length },
  ]
  for (const [name, count] of map.entries()) {
    list.push({ id: name, label: name, count })
  }
  return list
})

// Filtered and sorted products
const filteredItems = computed(() => {
  let res = [...items.value]

  // Category filter
  if (selectedCategory.value !== 'all') {
    res = res.filter(i => (i.category || '') === selectedCategory.value)
  }

  // Keyword search
  const q = searchQuery.value.trim().toLowerCase()
  if (q) {
    res = res.filter(i => {
      const name = (i.name || '').toLowerCase()
      const cat = (i.category || '').toLowerCase()
      return name.includes(q) || cat.includes(q)
    })
  }

  // Sort
  if (sortBy.value === 'price_asc') {
    res.sort((a, b) => Number(a.priceAmount || 0) - Number(b.priceAmount || 0))
  } else if (sortBy.value === 'price_desc') {
    res.sort((a, b) => Number(b.priceAmount || 0) - Number(a.priceAmount || 0))
  } else if (sortBy.value === 'sales') {
    res.sort((a, b) => Number(b.salesCount || 0) - Number(a.salesCount || 0))
  }

  return res
})

const isAllSelected = computed(() => {
  if (filteredItems.value.length === 0) return false
  return filteredItems.value.every(i => selectedIds.value.has(i.productId))
})

// ─── Helpers ──────────────────────────────────────────────────────────────
function formatProductPrice(p: ProductCardModel): string {
  return formatMoney(p.priceAmount, p.priceCurrency || 'USD')
}

function resetFilters() {
  searchQuery.value = ''
  selectedCategory.value = 'all'
}

function toggleBatchMode() {
  isBatchMode.value = !isBatchMode.value
  if (!isBatchMode.value) {
    selectedIds.value.clear()
  }
}

function toggleSelect(id: string) {
  const next = new Set(selectedIds.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  selectedIds.value = next
}

function toggleSelectAll() {
  if (isAllSelected.value) {
    selectedIds.value = new Set()
  } else {
    selectedIds.value = new Set(filteredItems.value.map(i => i.productId))
  }
}

function onCardClick(productId: string) {
  if (isBatchMode.value) {
    toggleSelect(productId)
  } else {
    navigateTo(`/product-detail/${productId}`)
  }
}

// ─── API Actions ──────────────────────────────────────────────────────────
async function fetchFavorites() {
  loading.value = true
  error.value = ''
  try {
    const res = await productApi.listFavorites({ page: 1, pageSize: 100 })
    items.value = res.items ?? []

    // Cache cover images
    for (const item of items.value) {
      if (item.productId && item.coverImageUrl) {
        productImageCache.remember(item.productId, item.coverImageUrl)
      }
    }
  } catch (err: any) {
    error.value = err?.message || t('common.networkError')
    items.value = []
  } finally {
    loading.value = false
  }
}

async function fetchRecommendations() {
  try {
    const res = await productApi.listProducts({ page: 1, pageSize: 8 })
    recommendedProducts.value = res.items ?? []
  } catch {
    recommendedProducts.value = []
  }
}

// Remove single item with optimistic update
async function handleRemoveSingle(productId: string) {
  const prevItems = [...items.value]
  items.value = items.value.filter(i => i.productId !== productId)
  selectedIds.value.delete(productId)

  try {
    await productApi.removeFavorite(productId)
    toast.add({
      title: t('favorites.removeSuccess'),
      color: 'neutral',
      icon: 'i-lucide-check',
    })
  } catch (err: any) {
    // Rollback
    items.value = prevItems
    toast.add({
      title: err?.message || t('common.networkError'),
      color: 'error',
      icon: 'i-lucide-circle-alert',
    })
  }
}

// Batch remove items
async function confirmBatchRemove() {
  if (selectedIds.value.size === 0) return
  isBatchRemoving.value = true

  const idsToRemove = Array.from(selectedIds.value)
  const prevItems = [...items.value]
  items.value = items.value.filter(i => !selectedIds.value.has(i.productId))
  showBatchConfirmModal.value = false

  try {
    await Promise.allSettled(idsToRemove.map(id => productApi.removeFavorite(id)))
    toast.add({
      title: t('favorites.batchRemoveSuccess', { count: idsToRemove.length }),
      color: 'success',
      icon: 'i-lucide-check-check',
    })
    selectedIds.value.clear()
    isBatchMode.value = false
  } catch {
    items.value = prevItems
    toast.add({
      title: t('common.networkError'),
      color: 'error',
    })
  } finally {
    isBatchRemoving.value = false
  }
}

onMounted(() => {
  fetchFavorites()
  fetchRecommendations()
})
</script>

<style scoped>
.slide-up-enter-active,
.slide-up-leave-active {
  transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.25s ease;
}
.slide-up-enter-from,
.slide-up-leave-to {
  transform: translateY(100%);
  opacity: 0;
}
@media (min-width: 45rem) {
  .slide-up-enter-from,
  .slide-up-leave-to {
    transform: translate(-50%, 100%);
    opacity: 0;
  }
}
</style>
