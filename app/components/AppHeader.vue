<template>
  <header class="fixed inset-x-0 top-0 z-50 h-[var(--header-h)] border-b border-n8 bg-bg pt-[env(safe-area-inset-top)]">
    <div class="flex h-full items-center gap-1.5 px-2 min-[360px]:gap-2 min-[360px]:px-3 tab:gap-3 tab:px-4">
      <!-- Menu toggle -->
      <button
        class="btn btn--ghost btn--icon h-10 w-10 tab:hidden"
        :aria-label="$t('nav.menu')"
        @click="mobileOpen ? closeMobile() : openMobile()"
      >
        <UIcon :name="mobileOpen ? 'i-lucide-x' : 'i-lucide-menu'" class="size-5" />
      </button>

      <!-- Logo -->
      <NuxtLink :to="storeContext.path('/')" class="flex shrink-0 items-center gap-2 no-underline">
        <img v-if="storeLogo" :src="storeLogo" :alt="storeName" width="32" height="32" style="width: 32px; height: 32px; max-width: 32px; max-height: 32px; object-fit: contain;" class="h-8 w-8 object-contain" />
        <UIcon v-else name="i-lucide-store" class="size-8" />
        <span class="hidden max-w-40 truncate text-[17px] font-extrabold tracking-tighter text-fg min-[390px]:inline">{{ storeName }}</span>
      </NuxtLink>

      <!-- Search (desktop) -->
      <div ref="searchWrap" class="relative mx-auto hidden w-full max-w-md tab:block">
        <UIcon name="i-lucide-search" class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-n56" />
        <input
          v-model="searchQuery"
          type="search"
          class="field field--sm pl-9"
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

      <div class="ml-auto flex items-center gap-1.5 tab:gap-2">
        <!-- Search (mobile) -->
        <button class="btn btn--ghost btn--icon h-10 w-10 tab:hidden" :aria-label="$t('header.search')" @click="mobileSearch = !mobileSearch">
          <UIcon name="i-lucide-search" class="size-5" />
        </button>

        <!-- Region / language -->
        <button class="btn btn--tonal btn--md hidden gap-2 px-3 desk:inline-flex" @click="openRegionModal">
          <span class="text-base leading-none">{{ regionLangStore.flag }}</span>
          <span>{{ regionLangStore.region }}</span>
          <span class="text-n56">·</span>
          <span class="text-n72">{{ regionLangStore.currentLangShortLabel }}</span>
        </button>

        <template v-if="isLoggedIn">
          <!-- Notification Bell -->
          <NuxtLink
            :to="storeContext.path('/notifications')"
            class="relative flex h-10 w-10 items-center justify-center rounded-xl bg-n4 ring-1 ring-inset ring-n8 transition-colors hover:bg-n8 text-fg"
            :title="$t('notifications.title')"
            :aria-label="$t('notifications.title')"
          >
            <UIcon name="i-lucide-bell" class="size-5 text-fg/80" />
            <span
              v-if="unreadCount > 0"
              class="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red px-1 text-[10px] font-black leading-none text-white ring-2 ring-bg tabular-nums"
            >
              {{ unreadCount > 99 ? '99+' : unreadCount }}
            </span>
          </NuxtLink>

          <!-- Balance shell -->
          <NuxtLink
            :to="storeContext.path('/balance')"
            class="hidden h-10 items-center gap-2 rounded-xl pl-3 pr-1 ring-1 ring-inset ring-n8 no-underline transition-colors hover:bg-n4 tab:flex"
          >
            <span class="text-sm font-bold text-fg tabular-nums">{{ balanceText }}</span>
            <span class="btn btn--filled h-8 w-8 rounded-lg p-0" :title="$t('nav.recharge')">
              <UIcon name="i-lucide-plus" class="size-4" />
            </span>
          </NuxtLink>

          <!-- User -->
          <UDropdownMenu
            :items="userMenuItems"
            :content="{ align: 'end', sideOffset: 8 }"
            :ui="{
              content: 'min-w-56 rounded-xl border border-n8 bg-surface-muted p-1.5 shadow-[0_16px_40px_rgba(0,0,0,0.6)]',
              item: 'rounded-lg px-3 py-2 text-sm font-bold text-fg data-highlighted:bg-n12',
              itemLeadingIcon: 'size-4 text-n56',
              itemLabel: 'text-fg',
              separator: 'my-1 bg-n8',
            }"
          >
            <button class="flex h-10 items-center gap-2 rounded-full bg-n4 p-0.5 pr-1 ring-1 ring-inset ring-n8 transition-colors hover:bg-n8 tab:pr-3">
              <span class="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-sm font-extrabold text-ink">
                {{ userInitial }}
              </span>
              <span class="hidden max-w-24 truncate text-sm font-bold text-fg tab:block">{{ userName }}</span>
              <UIcon name="i-lucide-chevron-down" class="hidden size-4 text-n56 tab:block" />
            </button>
          </UDropdownMenu>
        </template>

        <template v-else>
          <NuxtLink
            :to="storeContext.path('/orders')"
            class="hidden h-9 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-fg/80 no-underline transition-colors hover:bg-n8 hover:text-fg tab:inline-flex"
          >
            <UIcon name="i-lucide-receipt-text" class="size-4 text-n56" />
            <span>{{ $t('header.myOrders') }}</span>
          </NuxtLink>
          <button type="button" class="btn btn--tonal btn--md" @click="openLogin()">{{ $t('header.loginShort') }}</button>
          <!-- 窄屏只留「登录」（登录弹窗内可切到注册），否则长文案下注册按钮会被挤出屏幕 -->
          <button type="button" class="btn btn--filled btn--md hidden tab:inline-flex" @click="openRegister()">{{ $t('header.register') }}</button>
        </template>
      </div>
    </div>

    <!-- Mobile search sheet -->
    <div
      v-if="mobileSearch"
      class="absolute inset-x-0 top-full border-b border-n8 bg-bg p-3 tab:hidden"
    >
      <div class="relative">
        <UIcon name="i-lucide-search" class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-n56" />
        <input
          ref="mobileInput"
          v-model="searchQuery"
          type="search"
          class="field pl-9"
          :placeholder="$t('header.searchPlaceholder')"
          @keyup.enter="doSearch()"
        />
      </div>
      <div class="mt-3 flex flex-wrap gap-2">
        <button v-for="s in hotSearches" :key="s" class="chip h-8 text-xs" @click="doSearch(s)">{{ s }}</button>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
const regionLangStore = useRegionLangStore()
const { mobileOpen, openMobile, closeMobile } = useSidebar()
const { openLogin, openRegister } = useAuthModal()
const { openRegionModal } = useRegionModal()
const route = useRoute()
const storeContext = useStoreContext()
const {
  storeName, storeLogo, isLoggedIn, userName, userInitial, balanceText, hotSearches, unreadCount,
  searchQuery, searchHistory, suggestions, submitSearch, clearHistory, userMenuItems,
} = useAppHeader()

// ─── Search panels ────────────────────────────────────────────────────────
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

onMounted(() => document.addEventListener('click', onDocClick))
onBeforeUnmount(() => document.removeEventListener('click', onDocClick))
</script>
