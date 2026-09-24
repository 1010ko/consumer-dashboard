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
      <NuxtLink to="/" class="flex shrink-0 items-center gap-2 no-underline">
        <img src="/logo.svg" alt="Giftumo" width="32" height="32" style="width: 32px; height: 32px; max-width: 32px; max-height: 32px; object-fit: contain;" class="h-8 w-8 object-contain" />
        <span class="hidden text-[17px] font-extrabold tracking-tighter text-white min-[390px]:inline">Giftumo</span>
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
        <button class="btn btn--tonal btn--md hidden gap-2 px-3 desk:inline-flex" @click="showRegionModal = true">
          <span class="text-base leading-none">{{ currentFlag }}</span>
          <span>{{ currentRegion }}</span>
          <span class="text-n56">·</span>
          <span class="text-n72">{{ currentLang === 'en-US' ? 'EN' : (currentLang === 'zh-TW' || currentLang === 'zh-HK' ? '繁中' : '简中') }}</span>
        </button>

        <template v-if="isLoggedIn">
          <!-- Balance shell -->
          <NuxtLink
            to="/balance"
            class="hidden h-10 items-center gap-2 rounded-xl pl-3 pr-1 ring-1 ring-inset ring-n8 no-underline transition-colors hover:bg-n4 tab:flex"
          >
            <span class="text-sm font-bold text-white tabular-nums">{{ balanceText }}</span>
            <span class="btn btn--filled h-8 w-8 rounded-lg p-0" :title="$t('nav.recharge')">
              <UIcon name="i-lucide-plus" class="size-4" />
            </span>
          </NuxtLink>

          <!-- User -->
          <UDropdownMenu
            :items="userMenuItems"
            :content="{ align: 'end', sideOffset: 8 }"
            :ui="{
              content: 'min-w-56 rounded-xl border border-n8 bg-[#101012] p-1.5 shadow-[0_16px_40px_rgba(0,0,0,0.6)]',
              item: 'rounded-lg px-3 py-2 text-sm font-bold text-white data-highlighted:bg-n12',
              itemLeadingIcon: 'size-4 text-n56',
              itemLabel: 'text-white',
              separator: 'my-1 bg-n8',
            }"
          >
            <button class="flex h-10 items-center gap-2 rounded-full bg-n4 p-0.5 pr-1 ring-1 ring-inset ring-n8 transition-colors hover:bg-n8 tab:pr-3">
              <span class="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-sm font-extrabold text-ink">
                {{ userInitial }}
              </span>
              <span class="hidden max-w-24 truncate text-sm font-bold text-white tab:block">{{ userName }}</span>
              <UIcon name="i-lucide-chevron-down" class="hidden size-4 text-n56 tab:block" />
            </button>
          </UDropdownMenu>
        </template>

        <template v-else>
          <button type="button" class="btn btn--tonal btn--md" @click="openLogin()">{{ $t('header.loginShort') }}</button>
          <button type="button" class="btn btn--filled btn--md" @click="openRegister()">{{ $t('header.register') }}</button>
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

    <RegionLangModal
      v-if="showRegionModal"
      :current-region="currentRegion"
      :current-lang="currentLang"
      @close="showRegionModal = false"
      @confirm="onRegionConfirm"
    />
  </header>
</template>

<script setup lang="ts">
const { t, setLocale } = useI18n()
const authStore = useAuthStore()
const authApi = useAuthApi()
const regionLangStore = useRegionLangStore()
const { mobileOpen, openMobile, closeMobile } = useSidebar()
const { openLogin, openRegister } = useAuthModal()
const route = useRoute()

const isLoggedIn = computed(() => authStore.isLoggedIn)
const userName = computed(() => authStore.user?.nickname || '')
const userEmail = computed(() => authStore.user?.email || '')
const userInitial = computed(() => (authStore.user?.avatarInitial || userName.value.charAt(0) || '?').toUpperCase())

const currentRegion = computed(() => regionLangStore.region)
const currentFlag = computed(() => regionLangStore.flag)
const currentLang = computed(() => regionLangStore.lang)
const showRegionModal = ref(false)

// ─── Balance ──────────────────────────────────────────────────────────────
// 余额与热搜词都出自 useAppShell —— 由 layouts/default.vue 在服务端取一次，
// 这里只消费；登录态变了才单独重取（见下方 watch authStore.token）。
const { balance, hotSearches, fetchBalance } = useAppShell()
const balanceText = computed(() => (balance.value === null ? '$ —' : `$${(balance.value / 100).toFixed(2)}`))

// ─── Search ───────────────────────────────────────────────────────────────
const HISTORY_KEY = 'search_history'
const searchQuery = ref('')
const showDropdown = ref(false)
const mobileSearch = ref(false)
const searchWrap = ref<HTMLElement>()
const mobileInput = ref<HTMLInputElement>()
const searchHistory = ref<string[]>([])
const suggestions = ref<string[]>([])

let suggestTimer: ReturnType<typeof setTimeout>
watch(searchQuery, (q) => {
  clearTimeout(suggestTimer)
  if (!q.trim()) { suggestions.value = []; return }
  suggestTimer = setTimeout(async () => {
    try {
      const res = await useHomeApi().getSearchSuggestions({ keyword: q })
      suggestions.value = res.suggestions ?? []
    } catch { suggestions.value = [] }
  }, 200)
})

watch(mobileSearch, (v) => { if (v) nextTick(() => mobileInput.value?.focus()) })
watch(() => route.fullPath, () => { mobileSearch.value = false; showDropdown.value = false })

function doSearch(text?: string) {
  const q = (text ?? searchQuery.value).trim()
  if (!q) return
  searchHistory.value = [q, ...searchHistory.value.filter(h => h !== q)].slice(0, 8)
  if (import.meta.client) localStorage.setItem(HISTORY_KEY, JSON.stringify(searchHistory.value))
  searchQuery.value = q
  showDropdown.value = false
  mobileSearch.value = false
  navigateTo({ path: '/products', query: { search: q } })
}

function clearHistory() {
  searchHistory.value = []
  if (import.meta.client) localStorage.removeItem(HISTORY_KEY)
}

function onDocClick(e: MouseEvent) {
  if (searchWrap.value && !searchWrap.value.contains(e.target as Node)) showDropdown.value = false
}

// 只剩必须在浏览器里做的事：绑定文档点击、读本地搜索历史、补一次用户资料。
// 余额与热搜词已由 layouts/default.vue 在服务端取好。
onMounted(async () => {
  document.addEventListener('click', onDocClick)
  try { searchHistory.value = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]') } catch {}

  if (authStore.token && !authStore.user) {
    try { authStore.setUser(await authApi.getMe()) } catch { authStore.logout() }
  }
})
onBeforeUnmount(() => document.removeEventListener('click', onDocClick))
// 登录 / 登出后余额必须跟着变，这一条不能省 —— 服务端那次取的是当时的登录态
watch(() => authStore.token, (tk) => { if (tk) fetchBalance(); else balance.value = null })

// ─── Region / language ────────────────────────────────────────────────────
async function onRegionConfirm(data: { region: string; flag: string; lang: string }) {
  regionLangStore.setRegionAndLang(data)
  showRegionModal.value = false
  try { await setLocale(data.lang as any) } catch (e) { console.error('Failed to set locale', e) }
  try {
    const { refreshAll } = useAppShell()
    await Promise.all([
      refreshNuxtData(),
      refreshAll().catch(() => {}),
    ])
  } catch {}
}

// ─── User menu ────────────────────────────────────────────────────────────
function handleLogout() {
  authStore.logout()
  navigateTo('/')
}

const userMenuItems = computed(() => [[
  { label: userName.value, description: userEmail.value, disabled: true, class: 'opacity-100' },
], [
  { label: t('header.userProfile'), icon: 'i-lucide-user', onSelect: () => navigateTo('/profile') },
  { label: t('header.myOrders'), icon: 'i-lucide-receipt-text', onSelect: () => navigateTo('/orders') },
  { label: t('nav.favorites'), icon: 'i-lucide-heart', onSelect: () => navigateTo('/favorites') },
  { label: t('nav.balance'), icon: 'i-lucide-wallet', onSelect: () => navigateTo('/balance') },
  { label: t('nav.coupons'), icon: 'i-lucide-ticket-percent', onSelect: () => navigateTo('/coupons') },
], [
  { label: t('header.logout'), icon: 'i-lucide-log-out', class: 'text-red-hover data-highlighted:bg-red-16', onSelect: handleLogout },
]])
</script>
