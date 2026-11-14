<template>
  <div>
    <MarketPageHead :title="$t('help.title')" :subtitle="$t('help.description')" parent="/">
      <template #right>
        <NuxtLink :to="storeContext.path('/customer-service')" class="btn btn--outline btn--sm h-10 rounded-lg no-underline desk:h-9">
          <UIcon name="i-lucide-headset" class="size-4" />
          {{ $t('help.contact') }}
        </NuxtLink>
      </template>
    </MarketPageHead>

    <!-- 搜索：渐变柔光底的大搜索框（参考 LootBar 帮助中心首屏） -->
    <section class="card overflow-hidden">
      <div class="px-5 py-6 tab:px-8 tab:py-8" style="background: var(--mk-grad-soft)">
        <label for="help-search" class="mb-3 block text-base font-semibold text-fg desk:text-lg">{{ $t('help.search') }}</label>
        <div class="relative max-w-[640px]">
          <UIcon name="i-lucide-search" class="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-n56" style="width: 18px; height: 18px" />
          <input
            id="help-search"
            v-model="search"
            type="search"
            class="field h-12 w-full rounded-lg pl-11 text-[15px]"
            :placeholder="$t('help.searchPlaceholder')"
          >
        </div>
      </div>

      <!-- 常用入口 -->
      <div class="grid grid-cols-1 divide-y divide-n8 border-t border-n8 tab:grid-cols-3 tab:divide-x tab:divide-y-0">
        <NuxtLink v-for="entry in entries" :key="entry.to" :to="storeContext.path(entry.to)" class="group flex items-center gap-3 px-5 py-4 no-underline transition-colors hover:bg-n2">
          <span class="mk-grad-badge h-10 w-10"><UIcon :name="entry.icon" style="width: 18px; height: 18px" /></span>
          <span class="min-w-0 flex-1 truncate text-[15px] font-medium text-fg">{{ entry.label }}</span>
          <UIcon name="i-lucide-chevron-right" class="shrink-0 text-n32 transition-transform duration-150 group-hover:translate-x-0.5" style="width: 16px; height: 16px" />
        </NuxtLink>
      </div>
    </section>

    <!-- 分类：下划线标签，与订单页同规格 -->
    <div v-if="categories.length" class="no-scrollbar -mx-4 mt-6 overflow-x-auto border-b border-n8 px-4 tab:mx-0 tab:px-0">
      <div class="flex gap-5">
        <button
          type="button"
          class="relative flex h-10 shrink-0 items-center whitespace-nowrap text-sm transition-colors duration-150"
          :class="category === '' ? 'font-semibold text-fg' : 'text-n56 hover:text-fg'"
          :aria-pressed="category === ''"
          @click="category = ''"
        >
          {{ $t('common.all') }}
          <span v-if="category === ''" class="absolute inset-x-0 bottom-0 h-0.5 rounded-full" style="background: var(--mk-grad)" />
        </button>
        <button
          v-for="item in categories"
          :key="item"
          type="button"
          class="relative flex h-10 shrink-0 items-center whitespace-nowrap text-sm transition-colors duration-150"
          :class="category === item ? 'font-semibold text-fg' : 'text-n56 hover:text-fg'"
          :aria-pressed="category === item"
          @click="category = item"
        >
          {{ categoryLabel(item) }}
          <span v-if="category === item" class="absolute inset-x-0 bottom-0 h-0.5 rounded-full" style="background: var(--mk-grad)" />
        </button>
      </div>
    </div>

    <div v-if="loading" class="mt-5 flex flex-col gap-3" role="status" :aria-label="$t('common.loading')">
      <div v-for="n in 4" :key="n" class="skeleton h-14 rounded-lg" />
    </div>

    <div v-else-if="failed" class="card mt-5 flex flex-col items-center px-4 py-12 text-center" role="alert">
      <span class="mk-status mk-status--error h-12 w-12"><UIcon name="i-lucide-cloud-off" style="width: 22px; height: 22px" /></span>
      <p class="mt-3 text-sm text-n72">{{ $t('help.loadFailed') }}</p>
      <button type="button" class="btn btn--outline btn--sm mt-5 h-10 rounded-lg px-5 desk:h-9" @click="reload">{{ $t('help.retry') }}</button>
    </div>

    <div v-else-if="!platformItems.length && !storeItems.length" class="card mt-5 flex flex-col items-center px-4 py-14 text-center">
      <span class="mk-grad-badge mb-4 h-14 w-14"><UIcon name="i-lucide-search-x" style="width: 26px; height: 26px" /></span>
      <div class="text-sm text-n56">{{ $t('help.empty') }}</div>
    </div>

    <div v-else class="mk-stagger mt-5 grid gap-5 desk:grid-cols-2 desk:items-start">
      <section v-if="platformItems.length" class="card px-5 pt-5 tab:px-6 tab:pt-6" :class="!storeItems.length && 'desk:col-span-2'">
        <h2 class="mk-title">{{ $t('help.platform') }}</h2>
        <p class="mt-1 text-[13px] text-n56">{{ $t('help.platformDescription') }}</p>
        <MarketFaq :key="platformItems.map(item => item.id).join(',')" class="mt-2" :items="platformItems" />
      </section>
      <section v-if="storeItems.length" class="card px-5 pt-5 tab:px-6 tab:pt-6" :class="!platformItems.length && 'desk:col-span-2'">
        <h2 class="mk-title">{{ $t('help.store') }}</h2>
        <p class="mt-1 text-[13px] text-n56">{{ $t('help.storeDescription') }}</p>
        <MarketFaq :key="storeItems.map(item => item.id).join(',')" class="mt-2" :items="storeItems" />
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { HelpPageVM } from '~/composables/useHelpPage'
import MarketFaq from '../components/MarketFaq.vue'
import MarketPageHead from '../components/MarketPageHead.vue'

const props = defineProps<{ vm: HelpPageVM }>()
const { loading, failed, search, category, categories, platformItems, storeItems, categoryLabel, reload } = toRefs(props.vm)
const { t } = useI18n()
const storeContext = useStoreContext()

const entries = computed(() => [
  { to: '/order-lookup', icon: 'i-lucide-receipt-text', label: t('footer.orderTracking') },
  { to: '/after-sale', icon: 'i-lucide-shield-check', label: t('footer.afterSale') },
  { to: '/customer-service', icon: 'i-lucide-headset', label: t('help.contact') },
])
</script>
