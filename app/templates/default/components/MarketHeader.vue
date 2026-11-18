<template>
  <header
    class="mk-header fixed inset-x-0 top-0 z-50 border-b border-n8 pt-[env(safe-area-inset-top)]"
    style="height: var(--header-h); background: #ffffff"
    :data-scrolled="scrolled"
  >
    <!-- 高度与底色写在 style 上：nuxt.config 首屏内联 CSS 有不分层的 header { height: 64px; background }，工具类压不过 -->
    <div class="mk-container flex h-16 items-center gap-2 tab:gap-4">
      <button
        type="button"
        class="btn btn--ghost btn--icon -ml-2 h-10 w-10 desk:hidden"
        :aria-label="$t('nav.menu')"
        @click="mobileOpen ? closeMobile() : openMobile()"
      >
        <UIcon :name="mobileOpen ? 'i-lucide-x' : 'i-lucide-menu'" class="size-5" />
      </button>

      <NuxtLink :to="storeContext.path('/')" class="flex min-w-0 shrink-0 items-center gap-2 no-underline">
        <img v-if="storeLogo" :src="storeLogo" :alt="storeName" class="h-8 w-8 object-contain" />
        <span v-else class="flex h-8 w-8 items-center justify-center rounded-lg" style="background: var(--mk-grad); color: var(--mk-on-brand)">
          <UIcon name="i-lucide-store" class="size-5" />
        </span>
        <span class="max-w-36 truncate text-[17px] font-bold text-fg tab:max-w-56">{{ storeName }}</span>
      </NuxtLink>

      <!-- Search (tablet+) -->
      <div ref="searchWrap" class="relative mx-auto hidden w-full min-w-0 max-w-xl tab:block">
        <UIcon name="i-lucide-search" class="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-n56" />
        <input
          v-model="searchQuery"
          type="search"
          class="field field--sm h-10 rounded-full pl-10"
          :placeholder="$t('header.searchPlaceholder')"
          @focus="showDropdown = true"
          @keyup.enter="doSearch()"
        />
        <SearchDropdown
          v-if="showDropdown"
          :query="searchQuery"
          :history="searchHistory"
          :hot="hotSearches"
          :suggestions="suggestions"
          @select="doSearch"
          @clear="clearHistory"
        />
      </div>

      <div class="ml-auto flex shrink-0 items-center gap-1 whitespace-nowrap tab:ml-0 tab:gap-2">
        <button type="button" class="btn btn--ghost btn--icon h-10 w-10 tab:hidden" :aria-label="$t('header.search')" @click="mobileSearch = !mobileSearch">
          <UIcon name="i-lucide-search" class="size-5" />
        </button>

        <!-- 不用国旗 emoji：Windows 不渲染，会退化成两个字母 -->
        <button
          type="button"
          class="hidden h-10 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-n72 transition-colors hover:bg-n8 hover:text-fg desk:inline-flex"
          :aria-label="$t('market.region')"
          @click="openRegionModal"
        >
          <UIcon name="i-lucide-globe" class="size-4" />
          <span>{{ regionLangStore.region }} · {{ regionLangStore.currentLangShortLabel }}</span>
        </button>

        <template v-if="isLoggedIn && !isTelegram">
          <NuxtLink
            :to="storeContext.path('/notifications')"
            class="relative flex h-10 w-10 items-center justify-center rounded-full no-underline transition-colors hover:bg-n8"
            :title="$t('notifications.title')"
            :aria-label="$t('notifications.title')"
          >
            <UIcon name="i-lucide-bell" class="size-5 text-n72" />
            <span
              v-if="unreadCount > 0"
              class="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white tabular-nums"
            >
              {{ unreadCount > 99 ? '99+' : unreadCount }}
            </span>
          </NuxtLink>

          <NuxtLink
            :to="storeContext.path('/balance')"
            class="hidden h-10 items-center gap-2 rounded-full px-3 no-underline transition-colors hover:bg-n8 tab:flex"
          >
            <UIcon name="i-lucide-wallet" class="size-4 text-n56" />
            <span class="text-sm font-medium text-fg tabular-nums">{{ balanceText }}</span>
          </NuxtLink>

          <UDropdownMenu
            :items="userMenuItems"
            :content="{ align: 'end', sideOffset: 8 }"
            :ui="{
              content: 'min-w-56 rounded-xl border border-n8 bg-surface-muted p-1.5 shadow-[0_16px_40px_rgba(22,24,29,0.14)]',
              item: 'rounded-lg px-3 py-2 text-sm font-medium text-fg data-highlighted:bg-n8',
              itemLeadingIcon: 'size-4 text-n56',
              itemLabel: 'text-fg',
              separator: 'my-1 bg-n8',
            }"
          >
            <button type="button" class="flex h-10 items-center gap-2 rounded-full p-0.5 transition-colors hover:bg-n8 tab:pr-3" :aria-label="userName">
              <span class="flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold" style="background: var(--mk-grad); color: var(--mk-on-brand)">
                {{ userInitial }}
              </span>
              <span class="hidden max-w-24 truncate text-sm font-medium text-fg tab:block">{{ userName }}</span>
            </button>
          </UDropdownMenu>
        </template>

        <template v-else-if="!isTelegram">
          <NuxtLink
            :to="storeContext.path('/orders')"
            class="hidden h-10 items-center gap-1.5 rounded-full px-3 no-underline transition-colors hover:bg-n8 desk:inline-flex"
          >
            <UIcon name="i-lucide-receipt-text" class="size-4 text-n56" />
            <span class="text-sm font-medium text-n72">{{ $t('header.myOrders') }}</span>
          </NuxtLink>
          <button type="button" class="btn btn--ghost btn--md rounded-full text-fg" @click="openLogin()">{{ $t('header.loginShort') }}</button>
          <button type="button" class="btn btn--filled btn--md hidden rounded-full tab:inline-flex" @click="openRegister()">{{ $t('header.register') }}</button>
        </template>
      </div>
    </div>

    <!-- Category bar (desktop) -->
    <nav class="hidden h-11 border-t border-n8 desk:block" :aria-label="$t('market.categories')">
      <div ref="navTrack" class="mk-container relative flex h-full items-center gap-1 overflow-x-auto no-scrollbar">
        <NuxtLink
          v-for="item in navItems"
          :key="item.key"
          :to="item.to"
          :data-active="item.active"
          class="relative flex h-full shrink-0 items-center px-3 no-underline"
        >
          <span class="text-sm font-medium transition-colors duration-150" :class="item.active ? 'text-fg' : 'text-n56 hover:text-fg'">{{ item.label }}</span>
        </NuxtLink>
        <!-- 一条共用的指示条，在选项之间滑动；首次定位不做过渡，免得从最左边滑进来 -->
        <span class="mk-nav-indicator" :style="indicatorStyle" aria-hidden="true" />
        <NuxtLink v-if="!isTelegram" :to="storeContext.path('/help')" class="ml-auto flex h-full shrink-0 items-center gap-1.5 px-3 no-underline">
          <UIcon name="i-lucide-circle-help" class="size-4 text-n56" />
          <span class="text-sm font-medium text-n56 hover:text-fg">{{ $t('nav.help') }}</span>
        </NuxtLink>
      </div>
    </nav>

    <!-- Mobile search sheet -->
    <div v-if="mobileSearch" class="absolute inset-x-0 top-full border-b border-n8 bg-white p-3 tab:hidden">
      <div class="relative">
        <UIcon name="i-lucide-search" class="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-n56" />
        <input
          ref="mobileInput"
          v-model="searchQuery"
          type="search"
          class="field rounded-full pl-10"
          :placeholder="$t('header.searchPlaceholder')"
          @keyup.enter="doSearch()"
        />
      </div>
      <div v-if="hotSearches.length" class="mt-3 flex flex-wrap gap-2">
        <button v-for="s in hotSearches" :key="s" type="button" class="chip h-8 text-xs" @click="doSearch(s)">{{ s }}</button>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { stripStorePrefix } from '~/utils/store-context'

const { t } = useI18n()
const regionLangStore = useRegionLangStore()
const { mobileOpen, openMobile, closeMobile } = useSidebar()
const { openLogin, openRegister } = useAuthModal()
const { openRegionModal } = useRegionModal()
const route = useRoute()
const storeContext = useStoreContext()
const { categories } = useAppShell()
const { isTelegram } = useTelegramMode()
const {
  storeName, storeLogo, isLoggedIn, userName, userInitial, balanceText, hotSearches, unreadCount,
  searchQuery, searchHistory, suggestions, submitSearch, clearHistory, userMenuItems,
} = useAppHeader()

const routePath = computed(() => stripStorePrefix(route.path))
const activeCategory = computed(() => (routePath.value === '/products' ? String(route.query.category || '') : null))

const navItems = computed(() => [
  { key: 'home', label: t('nav.home'), to: storeContext.path('/'), active: routePath.value === '/' },
  { key: 'all', label: t('market.allProducts'), to: storeContext.path('/products'), active: activeCategory.value === '' },
  ...(categories.value || []).map(c => ({
    key: `c-${c.id}`,
    label: c.name,
    to: { path: storeContext.path('/products'), query: { category: c.id } },
    active: activeCategory.value === String(c.id),
  })),
])

const showDropdown = ref(false)
const mobileSearch = ref(false)
const searchWrap = ref<HTMLElement>()
const mobileInput = ref<HTMLInputElement>()

watch(mobileSearch, (v) => { if (v) nextTick(() => mobileInput.value?.focus()) })
watch(() => route.fullPath, () => { mobileSearch.value = false; showDropdown.value = false })

function doSearch(text?: string) {
  if (!submitSearch(text)) return
  showDropdown.value = false
  mobileSearch.value = false
}

function onDocClick(e: MouseEvent) {
  if (searchWrap.value && !searchWrap.value.contains(e.target as Node)) showDropdown.value = false
}

// ─── 滚动阴影 ─────────────────────────────────────────────────────────────
const scrolled = ref(false)
function onScroll() {
  scrolled.value = window.scrollY > 4
}

// ─── 分类指示条 ───────────────────────────────────────────────────────────
const navTrack = ref<HTMLElement>()
const indicator = ref<{ x: number, w: number, ready: boolean } | null>(null)
const indicatorStyle = computed(() => {
  const v = indicator.value
  if (!v) return { opacity: 0 }
  return {
    transform: `translateX(${v.x}px) scaleX(${v.w})`,
    opacity: 1,
    transition: v.ready ? undefined : 'none',
  }
})

function measureIndicator() {
  const active = navTrack.value?.querySelector<HTMLElement>('[data-active="true"]')
  if (!active) {
    indicator.value = null
    return
  }
  // 与文字等宽：去掉链接左右各 12px 内边距
  const next = { x: active.offsetLeft + 12, w: Math.max(active.offsetWidth - 24, 0) }
  indicator.value = { ...next, ready: indicator.value !== null }
}

watch(navItems, () => nextTick(measureIndicator), { deep: true })

// 挂载那一刻样式/字体可能还没就绪（宽度为 0），用 ResizeObserver 跟住导航容器：
// 开始观察时会回调一次，之后尺寸变化（窗口缩放、样式到位）都会重新测量
let navObserver: ResizeObserver | undefined

onMounted(() => {
  document.addEventListener('click', onDocClick)
  window.addEventListener('scroll', onScroll, { passive: true })
  onScroll()
  if (navTrack.value) {
    navObserver = new ResizeObserver(measureIndicator)
    navObserver.observe(navTrack.value)
  }
  document.fonts?.ready.then(measureIndicator)
})
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocClick)
  window.removeEventListener('scroll', onScroll)
  navObserver?.disconnect()
})
</script>
