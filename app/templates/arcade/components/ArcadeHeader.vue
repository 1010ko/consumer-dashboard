<template>
  <header
    class="fixed inset-x-0 top-0 z-50 h-[var(--header-h)] pt-[env(safe-area-inset-top)]"
    style="background: var(--ac-header)"
  >
    <div class="mx-auto flex h-full max-w-[1280px] items-center gap-2 px-3 tab:gap-3 tab:px-6">
      <button
        type="button"
        class="btn btn--ghost btn--icon h-10 w-10"
        :aria-label="$t('arcade.menu')"
        @click="mobileOpen ? closeMobile() : openMobile()"
      >
        <UIcon :name="mobileOpen ? 'i-lucide-x' : 'i-lucide-menu'" class="size-6" />
      </button>

      <NuxtLink :to="storeContext.path('/')" class="flex min-w-0 shrink-0 items-center gap-2 no-underline">
        <img v-if="storeLogo" :src="storeLogo" :alt="storeName" class="h-8 w-8 object-contain" />
        <UIcon v-else name="i-lucide-gem" class="size-7 text-fg" />
        <span class="max-w-36 truncate text-base font-black uppercase tracking-wide text-fg tab:max-w-56">{{ storeName }}</span>
      </NuxtLink>
      <span class="hidden truncate text-[15px] font-semibold italic text-fg/90 desk:block">{{ $t('arcade.tagline') }}</span>

      <div class="ml-auto flex items-center gap-1.5 tab:gap-2.5">
        <button
          type="button"
          class="btn btn--ghost btn--icon h-10 w-10"
          :aria-label="$t('header.search')"
          :aria-expanded="searchOpen"
          @click="searchOpen = !searchOpen"
        >
          <UIcon name="i-lucide-search" class="size-5" />
        </button>

        <button
          type="button"
          class="hidden h-9 items-center gap-1.5 rounded-full px-2 text-sm font-bold text-fg transition-colors hover:bg-n8 tab:flex"
          :title="$t('arcade.region')"
          @click="openRegionModal"
        >
          <span class="text-base leading-none">{{ regionLangStore.flag }}</span>
          <span>{{ regionLangStore.currentLangShortLabel }}</span>
        </button>

        <template v-if="isLoggedIn">
          <NuxtLink
            :to="storeContext.path('/balance')"
            class="hidden h-9 items-center gap-1.5 rounded-full bg-n8 px-3 text-sm font-bold text-fg no-underline transition-colors hover:bg-n12 tab:flex"
          >
            <UIcon name="i-lucide-wallet" class="size-4" />
            <span class="tabular-nums">{{ balanceText }}</span>
          </NuxtLink>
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
            <button
              type="button"
              class="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-sm font-black text-white"
              :aria-label="userName"
            >
              {{ userInitial }}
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
          <button type="button" class="hidden px-2 text-sm font-bold text-fg hover:underline tab:block" @click="openLogin()">
            {{ $t('header.loginShort') }}
          </button>
          <button type="button" class="btn btn--filled h-9 rounded-full px-5 text-sm" @click="openRegister()">
            {{ $t('header.register') }}
          </button>
        </template>
      </div>
    </div>

    <!-- Search panel -->
    <div
      v-if="searchOpen"
      class="absolute inset-x-0 top-full border-t border-n8 p-3 shadow-[0_16px_32px_rgba(0,0,0,0.35)]"
      style="background: var(--ac-header)"
    >
      <div class="relative mx-auto max-w-xl">
        <UIcon name="i-lucide-search" class="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-n56" />
        <input
          ref="searchInput"
          v-model="searchQuery"
          type="search"
          class="field rounded-full pl-10"
          :placeholder="$t('header.searchPlaceholder')"
          @keyup.enter="doSearch()"
          @keyup.esc="searchOpen = false"
        />
        <SearchDropdown
          :query="searchQuery"
          :history="searchHistory"
          :hot="hotSearches"
          :suggestions="suggestions"
          @select="doSearch"
          @clear="clearHistory"
        />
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
  storeName, storeLogo, isLoggedIn, userName, userInitial, balanceText, hotSearches,
  searchQuery, searchHistory, suggestions, submitSearch, clearHistory, userMenuItems,
} = useAppHeader()

const searchOpen = ref(false)
const searchInput = ref<HTMLInputElement>()

watch(searchOpen, (v) => { if (v) nextTick(() => searchInput.value?.focus()) })
watch(() => route.fullPath, () => { searchOpen.value = false })

function doSearch(text?: string) {
  if (submitSearch(text)) searchOpen.value = false
}
</script>
