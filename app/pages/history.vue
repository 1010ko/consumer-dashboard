<template>
  <div class="flex flex-col gap-5 pb-16">
    <!-- Top Header -->
    <PageHeader
      :title="$t('history.title')"
      :subtitle="$t('history.subtitle', { count: totalCount })"
      back="/profile"
    >
      <template #right>
        <div v-if="items.length > 0" class="flex items-center gap-1.5 min-[360px]:gap-2">
          <!-- Clear all button -->
          <button
            v-if="!isBatchMode"
            class="btn btn--ghost btn--sm text-n56 hover:text-red-hover hover:bg-red-16/30 transition-all gap-1.5"
            :title="$t('history.clearAll')"
            @click="showClearModal = true"
          >
            <UIcon name="i-lucide-trash-2" class="size-4" />
            <span class="hidden min-[480px]:inline">{{ $t('history.clearAll') }}</span>
          </button>

          <!-- Batch mode toggle -->
          <button
            class="btn btn--sm transition-all gap-1.5"
            :class="isBatchMode ? 'btn--accent-soft ring-1 ring-accent/30' : 'btn--tonal'"
            @click="toggleBatchMode"
          >
            <UIcon :name="isBatchMode ? 'i-lucide-check-check' : 'i-lucide-list-checks'" class="size-4" />
            <span class="hidden min-[420px]:inline">{{ isBatchMode ? $t('history.exitBatch') : $t('history.batchManage') }}</span>
          </button>

          <!-- View mode toggle (Grid / Timeline) -->
          <div class="hidden items-center rounded-xl bg-n8 p-0.5 tab:flex">
            <button
              class="btn btn--ghost btn--icon h-8 w-8 rounded-lg transition-colors"
              :class="viewMode === 'grid' ? 'bg-n12 text-white' : 'text-n56 hover:text-white'"
              :title="$t('history.viewModeGrid')"
              :aria-label="$t('history.viewModeGrid')"
              @click="viewMode = 'grid'"
            >
              <UIcon name="i-lucide-layout-grid" class="size-4" />
            </button>
            <button
              class="btn btn--ghost btn--icon h-8 w-8 rounded-lg transition-colors"
              :class="viewMode === 'timeline' ? 'bg-n12 text-white' : 'text-n56 hover:text-white'"
              :title="$t('history.viewModeTimeline')"
              :aria-label="$t('history.viewModeTimeline')"
              @click="viewMode = 'timeline'"
            >
              <UIcon name="i-lucide-clock-3" class="size-4" />
            </button>
          </div>
        </div>
      </template>
    </PageHeader>

    <!-- Loading State -->
    <div v-if="loading" class="flex flex-col gap-4">
      <div class="grid grid-cols-3 gap-3">
        <div v-for="n in 3" :key="n" class="skeleton h-20 rounded-2xl" />
      </div>
      <div class="grid grid-cols-2 gap-3 tab:grid-cols-4 desk:grid-cols-5">
        <div v-for="n in 10" :key="n" class="card overflow-hidden">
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
      <button class="btn btn--tonal btn--md mt-5" @click="fetchHistory">
        <UIcon name="i-lucide-refresh-cw" class="size-4" />
        {{ $t('common.retry') }}
      </button>
    </div>

    <template v-else>
      <!-- When User Has History -->
      <template v-if="items.length > 0">
        <!-- ── Quick Stats Banner ──────────────────────────────────────── -->
        <section class="grid grid-cols-3 gap-2 tab:gap-4">
          <!-- Stat 1: Total viewed -->
          <div class="card relative flex flex-col justify-between overflow-hidden p-3.5 tab:p-4.5">
            <div class="flex items-center justify-between text-n56">
              <span class="text-xs font-semibold">{{ $t('history.totalViewed') }}</span>
              <span class="flex size-7 items-center justify-center rounded-lg bg-accent-16 text-accent">
                <UIcon name="i-lucide-footprints" class="size-4" />
              </span>
            </div>
            <div class="mt-2 text-2xl font-black tabular-nums tracking-tight text-white tab:text-3xl">
              {{ totalCount }}
            </div>
          </div>

          <!-- Stat 2: Categories browsed -->
          <div class="card relative flex flex-col justify-between overflow-hidden p-3.5 tab:p-4.5">
            <div class="flex items-center justify-between text-n56">
              <span class="text-xs font-semibold">{{ $t('history.categoriesCount') }}</span>
              <span class="flex size-7 items-center justify-center rounded-lg bg-blue-16 text-blue-hover">
                <UIcon name="i-lucide-shapes" class="size-4" />
              </span>
            </div>
            <div class="mt-2 text-2xl font-black tabular-nums tracking-tight text-white tab:text-3xl">
              {{ Math.max(0, categoriesList.length - 1) }}
            </div>
          </div>

          <!-- Stat 3: Last activity -->
          <div class="card relative flex flex-col justify-between overflow-hidden p-3.5 tab:p-4.5">
            <div class="flex items-center justify-between text-n56">
              <span class="text-xs font-semibold">{{ $t('history.latestBrowsed') }}</span>
              <span class="flex size-7 items-center justify-center rounded-lg bg-n12 text-white">
                <UIcon name="i-lucide-clock" class="size-4" />
              </span>
            </div>
            <div class="mt-2 truncate text-base font-bold tracking-tight text-white tab:text-xl">
              {{ latestActivityTime }}
            </div>
          </div>
        </section>

        <!-- ── Search & Filter Controls ─────────────────────────────────── -->
        <div class="flex flex-col gap-3">
          <!-- Time range filters -->
          <div class="no-scrollbar -mx-3 flex items-center gap-1.5 overflow-x-auto px-3 py-0.5 tab:mx-0 tab:px-0">
            <button
              v-for="tf in timeFilters"
              :key="tf.id"
              class="chip shrink-0 text-xs font-bold"
              :class="{ 'chip--active': selectedTimeRange === tf.id }"
              @click="selectedTimeRange = tf.id"
            >
              <span>{{ tf.label }}</span>
            </button>
          </div>

          <!-- Category filter & Search Row -->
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

            <!-- Search & Sort unified row (Right) -->
            <div class="flex w-full items-center gap-2 tab:w-auto tab:ml-auto">
              <!-- Search field with UInput -->
              <div class="min-w-0 flex-1 tab:w-64">
                <UInput
                  v-model="searchQuery"
                  icon="i-lucide-search"
                  type="search"
                  size="sm"
                  class="w-full"
                  :placeholder="$t('history.searchPlaceholder')"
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
          <div class="mt-4 text-base font-bold text-white">{{ $t('history.filterEmptyTitle') }}</div>
          <p class="mt-1 max-w-sm text-xs text-n56">{{ $t('history.filterEmptyDesc') }}</p>
          <button class="btn btn--tonal btn--sm mt-4" @click="resetFilters">
            {{ $t('history.clearFilter') }}
          </button>
        </div>

        <!-- ── Chronologically Grouped History ──────────────────────────── -->
        <div v-else class="flex flex-col gap-6">
          <div
            v-for="group in groupedItems"
            :key="group.dateKey"
            class="flex flex-col gap-3"
          >
            <!-- Timeline Date Header -->
            <div class="flex items-center gap-2.5 pt-1">
              <span class="flex size-2.5 rounded-full bg-accent ring-4 ring-accent/20" />
              <h3 class="text-sm font-extrabold tracking-tight text-white">{{ group.dateLabel }}</h3>
              <span class="rounded-md bg-n8 px-2 py-0.5 text-[11px] font-bold text-n56">
                {{ group.items.length }}
              </span>
              <div class="flex-1 border-t border-n8/60" />
            </div>

            <!-- ── Grid View ────────────────────────────────────────────── -->
            <div
              v-if="viewMode === 'grid'"
              class="grid grid-cols-2 gap-3 min-[540px]:grid-cols-3 tab:grid-cols-4 desk:grid-cols-5"
            >
              <div
                v-for="item in group.items"
                :key="item.productId"
                class="card card--hover group relative flex flex-col overflow-hidden transition-all duration-200"
                :class="{
                  'ring-2 ring-accent bg-accent/5': selectedIds.has(item.productId),
                  'cursor-pointer': isBatchMode,
                }"
                @click="onCardClick(item.productId)"
              >
                <!-- Image Box -->
                <div class="relative aspect-square w-full overflow-hidden bg-n4">
                  <img
                    v-if="item.product?.coverImageUrl"
                    :src="item.product.coverImageUrl"
                    :alt="item.product.name"
                    loading="lazy"
                    class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div v-else class="flex h-full w-full items-center justify-center text-n32">
                    <UIcon name="i-lucide-image" class="size-8" />
                  </div>

                  <!-- Tag Badge -->
                  <span
                    v-if="item.product?.tags?.length"
                    class="badge absolute left-2 top-2 bg-accent text-ink"
                  >
                    {{ item.product.tags[0] }}
                  </span>

                  <!-- Sold Out Badge -->
                  <span
                    v-if="item.product?.soldOut"
                    class="badge badge--neutral absolute right-2 top-2"
                  >
                    {{ $t('common.soldOut') }}
                  </span>

                  <!-- Browsed Time Badge (Floating on image) -->
                  <span
                    v-if="!isBatchMode"
                    class="absolute bottom-2 left-2 rounded-md bg-ink/75 px-1.5 py-0.5 text-[10px] font-semibold text-n72 backdrop-blur-sm"
                  >
                    {{ formatTimeOnly(item.browsedAt) }}
                  </span>

                  <!-- Batch Checkbox Overlay -->
                  <div
                    v-if="isBatchMode"
                    class="absolute inset-0 flex items-start justify-start p-2.5 transition-colors"
                    :class="selectedIds.has(item.productId) ? 'bg-accent/15' : 'bg-black/25 group-hover:bg-black/40'"
                  >
                    <div
                      class="flex size-5 items-center justify-center rounded-md border transition-all"
                      :class="selectedIds.has(item.productId)
                        ? 'bg-accent border-accent text-ink shadow-sm'
                        : 'border-white/50 bg-black/40'"
                    >
                      <UIcon
                        v-if="selectedIds.has(item.productId)"
                        name="i-lucide-check"
                        class="size-3.5 stroke-[3]"
                      />
                    </div>
                  </div>

                  <!-- Quick Hover Action: Delete Single Item -->
                  <div
                    v-if="!isBatchMode"
                    class="absolute right-2 top-2 flex items-center gap-1 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                  >
                    <button
                      class="flex size-8 items-center justify-center rounded-lg bg-ink/80 text-n56 backdrop-blur-md transition-colors hover:bg-red-500 hover:text-white"
                      :title="$t('history.deleteItem')"
                      @click.stop="handleRemoveSingle(item.productId)"
                    >
                      <UIcon name="i-lucide-trash-2" class="size-4" />
                    </button>
                  </div>
                </div>

                <!-- Content Box -->
                <div class="flex flex-1 flex-col gap-1 p-3">
                  <NuxtLink
                    v-if="item.product"
                    :to="`/product-detail/${item.productId}`"
                    class="line-clamp-2 text-xs font-bold leading-4 tracking-tight text-white transition-colors hover:text-accent no-underline"
                    @click.stop
                  >
                    {{ item.product.name }}
                  </NuxtLink>
                  <div v-else class="text-xs font-semibold text-n48">
                    {{ $t('history.productUnavailable') }}
                  </div>

                  <div class="text-[11px] font-semibold text-n56">
                    {{ item.product?.category || '' }}
                  </div>

                  <!-- Price & Action -->
                  <div class="mt-auto flex items-baseline justify-between pt-1">
                    <span v-if="item.product" class="text-sm font-extrabold tracking-tight text-white tabular-nums">
                      {{ formatItemPrice(item) }}
                    </span>
                    <span v-else class="text-xs text-n48 tabular-nums">ID: {{ item.productId.slice(0, 8) }}...</span>

                    <button
                      v-if="!isBatchMode && item.product"
                      class="flex size-7 items-center justify-center rounded-lg text-n48 transition-colors hover:bg-n8 hover:text-red-hover"
                      :title="$t('history.addFavorite')"
                      @click.stop="handleAddToFavorites(item.productId)"
                    >
                      <UIcon name="i-lucide-heart" class="size-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <!-- ── Timeline / List View ──────────────────────────────────── -->
            <div v-else class="flex flex-col divide-y divide-n8 rounded-2xl border border-n8 bg-bg overflow-hidden">
              <div
                v-for="item in group.items"
                :key="item.productId"
                class="group flex items-center gap-3.5 p-3.5 transition-colors duration-150 hover:bg-n4"
                :class="{
                  'bg-accent/5': selectedIds.has(item.productId),
                  'cursor-pointer': isBatchMode,
                }"
                @click="onCardClick(item.productId)"
              >
                <!-- Batch Checkbox -->
                <div v-if="isBatchMode" class="shrink-0">
                  <div
                    class="flex size-5 items-center justify-center rounded-md border transition-all"
                    :class="selectedIds.has(item.productId)
                      ? 'bg-accent border-accent text-ink'
                      : 'border-n20 bg-n8'"
                  >
                    <UIcon
                      v-if="selectedIds.has(item.productId)"
                      name="i-lucide-check"
                      class="size-3.5 stroke-[3]"
                    />
                  </div>
                </div>

                <!-- Exact Time column -->
                <div class="hidden shrink-0 flex-col items-center min-[480px]:flex w-14">
                  <span class="text-xs font-bold text-n72 tabular-nums">
                    {{ formatTimeOnly(item.browsedAt) }}
                  </span>
                  <span class="text-[10px] text-n48">
                    {{ formatRelativeTime(item.browsedAt) }}
                  </span>
                </div>

                <!-- Product Thumbnail -->
                <div class="relative size-16 shrink-0 overflow-hidden rounded-xl bg-n8">
                  <img
                    v-if="item.product?.coverImageUrl"
                    :src="item.product.coverImageUrl"
                    :alt="item.product.name"
                    class="size-full object-cover"
                    loading="lazy"
                  />
                  <div v-else class="flex size-full items-center justify-center text-n32">
                    <UIcon name="i-lucide-image" class="size-6" />
                  </div>
                  <span
                    v-if="item.product?.soldOut"
                    class="badge badge--neutral absolute inset-x-0 bottom-0 text-[9px] py-0 rounded-none text-center"
                  >
                    {{ $t('common.soldOut') }}
                  </span>
                </div>

                <!-- Info -->
                <div class="min-w-0 flex-1">
                  <NuxtLink
                    v-if="item.product"
                    :to="`/product-detail/${item.productId}`"
                    class="line-clamp-1 text-sm font-bold text-white transition-colors hover:text-accent no-underline"
                    @click.stop
                  >
                    {{ item.product.name }}
                  </NuxtLink>
                  <div v-else class="text-xs font-semibold text-n48">
                    {{ $t('history.productUnavailable') }}
                  </div>

                  <div class="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-n56">
                    <span>{{ item.product?.category || '' }}</span>
                    <span v-if="item.region" class="rounded bg-n8 px-1.5 py-0.2 text-[10px] text-n56 font-bold">
                      {{ item.region }}
                    </span>
                    <span class="min-[480px]:hidden text-[11px] text-n48">
                      · {{ formatRelativeTime(item.browsedAt) }}
                    </span>
                  </div>
                </div>

                <!-- Price -->
                <div class="shrink-0 text-right">
                  <div v-if="item.product" class="text-base font-extrabold text-white tabular-nums">
                    {{ formatItemPrice(item) }}
                  </div>
                  <div v-else class="text-xs text-n48 tabular-nums">ID: {{ item.productId.slice(0, 6) }}</div>
                </div>

                <!-- Actions -->
                <div v-if="!isBatchMode" class="ml-2 flex shrink-0 items-center gap-1">
                  <button
                    v-if="item.product"
                    class="btn btn--ghost btn--icon h-8 w-8 text-n56 hover:text-red-hover hover:bg-red-16/30"
                    :title="$t('history.addFavorite')"
                    @click.stop="handleAddToFavorites(item.productId)"
                  >
                    <UIcon name="i-lucide-heart" class="size-4" />
                  </button>
                  <button
                    class="btn btn--ghost btn--icon h-8 w-8 text-n56 hover:text-red-hover hover:bg-red-16/30"
                    :title="$t('history.deleteItem')"
                    @click.stop="handleRemoveSingle(item.productId)"
                  >
                    <UIcon name="i-lucide-trash-2" class="size-4" />
                  </button>
                  <NuxtLink
                    v-if="item.product"
                    :to="`/product-detail/${item.productId}`"
                    class="btn btn--tonal btn--sm hidden desk:inline-flex no-underline"
                    @click.stop
                  >
                    {{ $t('history.viewDetail') }}
                  </NuxtLink>
                </div>
              </div>
            </div>
          </div>
        </div>
      </template>

      <!-- ── Empty State ──────────────────────────────────────────────── -->
      <div v-else class="flex flex-col gap-8">
        <div class="card flex flex-col items-center justify-center px-4 py-16 text-center">
          <div class="relative mb-5 flex size-20 items-center justify-center rounded-3xl bg-accent-16 text-accent ring-8 ring-accent/5">
            <UIcon name="i-lucide-footprints" class="size-10" />
          </div>
          <h2 class="text-xl font-extrabold tracking-tight text-white">{{ $t('history.emptyTitle') }}</h2>
          <p class="mt-2 max-w-md text-sm leading-relaxed text-n56">{{ $t('history.emptyDesc') }}</p>
          <NuxtLink to="/products" class="btn btn--filled btn--md mt-6 no-underline gap-2">
            <UIcon name="i-lucide-shopping-bag" class="size-4" />
            {{ $t('history.browseMall') }}
          </NuxtLink>
        </div>

        <!-- Recommended Products Carousel/Grid -->
        <section v-if="recommendedProducts.length > 0" class="flex flex-col gap-4">
          <SectionHeading
            :title="$t('history.recommendedTitle')"
            :subtitle="$t('history.recommendedSubtitle')"
          />
          <div class="grid grid-cols-2 gap-3 tab:grid-cols-4 desk:grid-cols-4">
            <ProductCard
              v-for="p in recommendedProducts"
              :key="p.productId"
              :product="p"
            />
          </div>
        </section>
      </div>
    </template>

    <!-- ── Floating Batch Action Bar ──────────────────────────────────── -->
    <Transition name="slide-up">
      <div
        v-if="isBatchMode && items.length > 0"
        class="fixed inset-x-4 bottom-5 z-40 mx-auto max-w-xl rounded-2xl border border-n12 bg-[#121214]/90 p-3 shadow-2xl backdrop-blur-xl tab:bottom-6"
      >
        <div class="flex items-center justify-between gap-3">
          <!-- Selection Status -->
          <div class="flex items-center gap-3">
            <button
              class="flex items-center gap-2 text-xs font-bold text-white transition-opacity hover:opacity-80"
              @click="toggleSelectAll"
            >
              <div
                class="flex size-5 items-center justify-center rounded-md border transition-all"
                :class="isAllSelected ? 'bg-accent border-accent text-ink' : 'border-n20 bg-n8'"
              >
                <UIcon v-if="isAllSelected" name="i-lucide-check" class="size-3.5 stroke-[3]" />
              </div>
              <span>{{ isAllSelected ? $t('history.deselectAll') : $t('history.selectAll') }}</span>
            </button>
            <span class="text-xs font-semibold text-n56">
              {{ $t('history.selectedCount', { count: selectedIds.size }) }}
            </span>
          </div>

          <!-- Actions -->
          <div class="flex items-center gap-2">
            <button
              class="btn btn--danger btn--sm gap-1.5"
              :disabled="selectedIds.size === 0 || isBatchRemoving"
              @click="showBatchConfirmModal = true"
            >
              <UIcon v-if="isBatchRemoving" name="i-lucide-loader-circle" class="size-4 animate-spin" />
              <UIcon v-else name="i-lucide-trash-2" class="size-4" />
              <span>{{ $t('history.batchDelete') }}</span>
            </button>
            <button
              class="btn btn--tonal btn--sm"
              @click="toggleBatchMode"
            >
              {{ $t('history.exitBatch') }}
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- ── Clear All Confirmation Modal ───────────────────────────────── -->
    <UModal v-model:open="showClearModal" :title="$t('history.clearAllConfirmTitle')">
      <template #body>
        <div class="flex items-center gap-4 py-2">
          <span class="flex size-12 shrink-0 items-center justify-center rounded-full bg-red-16 text-red-hover">
            <UIcon name="i-lucide-alert-triangle" class="size-6" />
          </span>
          <div class="flex-1 text-sm leading-relaxed text-n72">
            {{ $t('history.clearAllConfirm') }}
          </div>
        </div>
      </template>
      <template #footer>
        <div class="flex w-full gap-3">
          <button class="btn btn--tonal btn--md flex-1" @click="showClearModal = false">
            {{ $t('common.cancel') }}
          </button>
          <button
            class="btn btn--danger btn--md flex-1 gap-1.5"
            :disabled="isClearing"
            @click="confirmClearAll"
          >
            <UIcon v-if="isClearing" name="i-lucide-loader-circle" class="size-4 animate-spin" />
            <UIcon v-else name="i-lucide-trash-2" class="size-4" />
            {{ $t('common.confirm') }}
          </button>
        </div>
      </template>
    </UModal>

    <!-- ── Batch Delete Confirmation Modal ────────────────────────────── -->
    <UModal v-model:open="showBatchConfirmModal" :title="$t('history.batchDeleteConfirmTitle')">
      <template #body>
        <div class="flex items-center gap-4 py-2">
          <span class="flex size-12 shrink-0 items-center justify-center rounded-full bg-red-16 text-red-hover">
            <UIcon name="i-lucide-alert-triangle" class="size-6" />
          </span>
          <div class="flex-1 text-sm leading-relaxed text-n72">
            {{ $t('history.batchDeleteConfirm', { count: selectedIds.size }) }}
          </div>
        </div>
      </template>
      <template #footer>
        <div class="flex w-full gap-3">
          <button class="btn btn--tonal btn--md flex-1" @click="showBatchConfirmModal = false">
            {{ $t('common.cancel') }}
          </button>
          <button
            class="btn btn--danger btn--md flex-1 gap-1.5"
            :disabled="isBatchRemoving"
            @click="confirmBatchDelete"
          >
            <UIcon v-if="isBatchRemoving" name="i-lucide-loader-circle" class="size-4 animate-spin" />
            <UIcon v-else name="i-lucide-trash-2" class="size-4" />
            {{ $t('common.confirm') }}
          </button>
        </div>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import type { BrowseHistoryItem, ProductCard as ProductCardModel } from '~/generated/api/consumer_bff.pb'
import { formatMoney } from '~/utils/money'

definePageMeta({ middleware: 'auth' })

const { t } = useI18n()
const toast = useToast()
const browseHistoryApi = useBrowseHistoryApi()
const productApi = useProductApi()
const productImageCache = useProductImageCache()

useHead({
  title: computed(() => `${t('history.title')} - FuloMax`),
})

// ─── State ──────────────────────────────────────────────────────────────────
const loading = ref(true)
const error = ref('')
const items = ref<BrowseHistoryItem[]>([])
const viewMode = ref<'grid' | 'timeline'>('grid')
const searchQuery = ref('')
const selectedCategory = ref('all')
const selectedTimeRange = ref<'all' | 'today' | 'yesterday' | '7days' | '30days'>('all')
const sortBy = ref<'default' | 'price_asc' | 'price_desc'>('default')

const sortOptions = computed(() => [
  { label: t('history.sortDefault'), value: 'default' },
  { label: t('history.sortPriceAsc'), value: 'price_asc' },
  { label: t('history.sortPriceDesc'), value: 'price_desc' },
])

const timeFilters = computed(() => [
  { id: 'all' as const, label: t('history.dateAll') },
  { id: 'today' as const, label: t('history.dateToday') },
  { id: 'yesterday' as const, label: t('history.dateYesterday') },
  { id: '7days' as const, label: t('history.date7Days') },
  { id: '30days' as const, label: t('history.date30Days') },
])

// Batch Management
const isBatchMode = ref(false)
const selectedIds = ref<Set<string>>(new Set())
const showBatchConfirmModal = ref(false)
const isBatchRemoving = ref(false)

// Clear All Modal
const showClearModal = ref(false)
const isClearing = ref(false)

// Recommended products for empty state
const recommendedProducts = ref<ProductCardModel[]>([])

// ─── Computed ───────────────────────────────────────────────────────────────
const totalCount = computed(() => items.value.length)

// Dynamic category list from user's history
const categoriesList = computed(() => {
  const map = new Map<string, number>()
  for (const it of items.value) {
    const c = it.product?.category || ''
    if (c) map.set(c, (map.get(c) || 0) + 1)
  }
  const list = [
    { id: 'all', label: t('history.categoryAll'), count: items.value.length },
  ]
  for (const [name, count] of map.entries()) {
    list.push({ id: name, label: name, count })
  }
  return list
})

// Latest activity timestamp
const latestActivityTime = computed(() => {
  if (items.value.length === 0) return '—'
  const first = items.value[0]
  if (!first) return '—'
  return formatRelativeTime(first.browsedAt)
})

// Filtered and sorted items
const filteredItems = computed(() => {
  let res = [...items.value]

  // Time range filter
  if (selectedTimeRange.value !== 'all') {
    const now = new Date()
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
    const yesterdayStart = todayStart - 86400000

    res = res.filter((it) => {
      const time = parseTimestamp(it.browsedAt)
      if (!time) return true
      if (selectedTimeRange.value === 'today') {
        return time >= todayStart
      }
      if (selectedTimeRange.value === 'yesterday') {
        return time >= yesterdayStart && time < todayStart
      }
      if (selectedTimeRange.value === '7days') {
        return time >= now.getTime() - 7 * 86400000
      }
      if (selectedTimeRange.value === '30days') {
        return time >= now.getTime() - 30 * 86400000
      }
      return true
    })
  }

  // Category filter
  if (selectedCategory.value !== 'all') {
    res = res.filter(i => (i.product?.category || '') === selectedCategory.value)
  }

  // Keyword search
  const q = searchQuery.value.trim().toLowerCase()
  if (q) {
    res = res.filter((i) => {
      const name = (i.product?.name || '').toLowerCase()
      const cat = (i.product?.category || '').toLowerCase()
      return name.includes(q) || cat.includes(q)
    })
  }

  // Sort
  if (sortBy.value === 'price_asc') {
    res.sort((a, b) => Number(a.product?.priceAmount || 0) - Number(b.product?.priceAmount || 0))
  } else if (sortBy.value === 'price_desc') {
    res.sort((a, b) => Number(b.product?.priceAmount || 0) - Number(a.product?.priceAmount || 0))
  } else {
    // Default: latest browsed first
    res.sort((a, b) => parseTimestamp(b.browsedAt) - parseTimestamp(a.browsedAt))
  }

  return res
})

// Chronologically grouped items
interface HistoryGroup {
  dateKey: string
  dateLabel: string
  items: BrowseHistoryItem[]
}

const groupedItems = computed<HistoryGroup[]>(() => {
  const map = new Map<string, { label: string; items: BrowseHistoryItem[] }>()
  const now = new Date()
  const todayKey = formatDateKey(now)
  const yesterdayKey = formatDateKey(new Date(now.getTime() - 86400000))

  for (const it of filteredItems.value) {
    const d = parseDate(it.browsedAt)
    const key = d ? formatDateKey(d) : 'other'
    let label = key
    if (key === todayKey) label = t('history.dateToday')
    else if (key === yesterdayKey) label = t('history.dateYesterday')

    if (!map.has(key)) {
      map.set(key, { label, items: [] })
    }
    map.get(key)!.items.push(it)
  }

  return Array.from(map.entries()).map(([dateKey, val]) => ({
    dateKey,
    dateLabel: val.label,
    items: val.items,
  }))
})

const isAllSelected = computed(() => {
  if (filteredItems.value.length === 0) return false
  return filteredItems.value.every(i => selectedIds.value.has(i.productId))
})

// ─── Helpers ────────────────────────────────────────────────────────────────
function parseTimestamp(raw?: string | number): number {
  if (!raw) return 0
  const num = Number(raw)
  if (!Number.isNaN(num) && num > 100000000000) return num
  const parsed = new Date(raw).getTime()
  return Number.isNaN(parsed) ? 0 : parsed
}

function parseDate(raw?: string | number): Date | null {
  const ts = parseTimestamp(raw)
  return ts > 0 ? new Date(ts) : null
}

function formatDateKey(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

function formatTimeOnly(raw?: string | number): string {
  const d = parseDate(raw)
  if (!d) return '—'
  const p = (n: number) => String(n).padStart(2, '0')
  return `${p(d.getHours())}:${p(d.getMinutes())}`
}

function formatRelativeTime(raw?: string | number): string {
  const ts = parseTimestamp(raw)
  if (!ts) return ''
  const diffSec = Math.floor((Date.now() - ts) / 1000)
  if (diffSec < 60) return t('history.justNow')
  if (diffSec < 3600) return t('history.minutesAgo', { n: Math.max(1, Math.floor(diffSec / 60)) })
  if (diffSec < 86400) return t('history.hoursAgo', { n: Math.floor(diffSec / 3600) })
  return t('history.daysAgo', { n: Math.floor(diffSec / 86400) })
}

function formatItemPrice(item: BrowseHistoryItem): string {
  if (!item.product) return ''
  return formatMoney(item.product.priceAmount, item.product.priceCurrency || 'USD')
}

function resetFilters() {
  searchQuery.value = ''
  selectedCategory.value = 'all'
  selectedTimeRange.value = 'all'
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

// ─── API Actions ────────────────────────────────────────────────────────────
async function fetchHistory() {
  loading.value = true
  error.value = ''
  try {
    const res = await browseHistoryApi.listBrowseHistory({ page: 1, pageSize: 50 })
    items.value = res.items ?? []

    // Cache cover images for fast subsequent loads
    for (const item of items.value) {
      if (item.productId && item.product?.coverImageUrl) {
        productImageCache.remember(item.productId, item.product.coverImageUrl)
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
    await browseHistoryApi.deleteBrowseHistory([productId])
    toast.add({
      title: t('history.deleteSuccess'),
      color: 'success',
      icon: 'i-lucide-check',
    })
  } catch (err: any) {
    items.value = prevItems
    toast.add({
      title: err?.message || t('common.actionFailed'),
      color: 'error',
      icon: 'i-lucide-alert-circle',
    })
  }
}

// Confirm batch delete
async function confirmBatchDelete() {
  const idsToRemove = Array.from(selectedIds.value)
  if (idsToRemove.length === 0) return

  isBatchRemoving.value = true
  const prevItems = [...items.value]
  items.value = items.value.filter(i => !selectedIds.value.has(i.productId))

  try {
    await browseHistoryApi.deleteBrowseHistory(idsToRemove)
    toast.add({
      title: t('history.batchDeleteSuccess', { count: idsToRemove.length }),
      color: 'success',
      icon: 'i-lucide-check',
    })
    selectedIds.value.clear()
    isBatchMode.value = false
    showBatchConfirmModal.value = false
  } catch (err: any) {
    items.value = prevItems
    toast.add({
      title: err?.message || t('common.actionFailed'),
      color: 'error',
      icon: 'i-lucide-alert-circle',
    })
  } finally {
    isBatchRemoving.value = false
  }
}

// Confirm clear all
async function confirmClearAll() {
  isClearing.value = true
  const prevItems = [...items.value]
  items.value = []

  try {
    await browseHistoryApi.clearBrowseHistory()
    toast.add({
      title: t('history.clearSuccess'),
      color: 'success',
      icon: 'i-lucide-check',
    })
    selectedIds.value.clear()
    isBatchMode.value = false
    showClearModal.value = false
  } catch (err: any) {
    items.value = prevItems
    toast.add({
      title: err?.message || t('common.actionFailed'),
      color: 'error',
      icon: 'i-lucide-alert-circle',
    })
  } finally {
    isClearing.value = false
  }
}

// Add to favorites quick action
async function handleAddToFavorites(productId: string) {
  try {
    await productApi.addFavorite(productId)
    toast.add({
      title: t('history.addedToFavorites'),
      color: 'success',
      icon: 'i-lucide-heart',
    })
  } catch (err: any) {
    toast.add({
      title: err?.message || t('common.actionFailed'),
      color: 'error',
      icon: 'i-lucide-alert-circle',
    })
  }
}

// ─── Lifecycle ──────────────────────────────────────────────────────────────
onMounted(async () => {
  await fetchHistory()
  if (items.value.length === 0) {
    fetchRecommendations()
  }
})
</script>

<style scoped>
.slide-up-enter-active,
.slide-up-leave-active {
  transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}
.slide-up-enter-from,
.slide-up-leave-to {
  opacity: 0;
  transform: translateY(24px) scale(0.96);
}
</style>
