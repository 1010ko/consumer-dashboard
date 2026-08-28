<template>
  <div>
    <!-- Header -->
    <header class="sticky top-0 z-100 bg-linear-to-b from-dark-800 to-[#0f0f19] border-b border-white/5 px-5 py-3">
      <div class="flex justify-between items-center max-w-300 mx-auto w-full">
        <!-- Logo -->
        <NuxtLink to="/" class="flex items-center gap-2 no-underline shrink-0">
          <div class="w-8 h-8 flex items-center justify-center">
            <img src="/logo.png" alt="FuloMax" class="max-w-full max-h-full object-contain" />
          </div>
          <span class="text-xl font-black tracking-tight text-gold-400">FuloMax</span>
        </NuxtLink>

        <!-- Right Actions -->
        <div class="flex gap-3 items-center">
          <!-- Search Toggle -->
          <button
            class="w-10 h-10 bg-white/5 border border-white/10 rounded-xl flex items-center justify-center cursor-pointer transition-all hover:bg-white/10 hover:scale-105 text-white/70 hover:text-white"
            @click="toggleSearch"
          >
            <UIcon name="i-lucide-search" class="w-4.5 h-4.5" />
          </button>


          <!-- Region / Lang Selector -->
          <button
            class="relative w-10 h-10 bg-white/5 border border-white/10 rounded-xl flex items-center justify-center cursor-pointer transition-all hover:bg-white/10 hover:border-gold-400/30"
            @click="showRegionModal = true"
          >
            <span class="text-lg leading-none">{{ currentFlag }}</span>
            <UBadge
              :label="currentRegion"
              size="xs"
              variant="solid"
              class="absolute! -bottom-0.5 -right-0.5 bg-gold-400! text-dark-800! font-bold! text-[10px]! leading-3.5! px-1! rounded!"
            />
          </button>

          <!-- Logged in: User Dropdown -->
          <UDropdownMenu
            v-if="isLoggedIn"
            :items="userMenuItems"
            :ui="{
              content: 'bg-[#0f0f19]/98 backdrop-blur-xl border border-white/8 rounded-2xl shadow-[0_16px_48px_rgba(0,0,0,0.5)] p-2 min-w-[220px]',
              item: 'rounded-xl text-[13px] font-semibold px-3.5 py-2.5 transition-all hover:bg-gold-400/10 hover:text-gold-400',
              itemLeadingIcon: 'text-gold-400/60 size-4',
              separator: 'bg-white/6',
            }"
          >
            <UButton
              variant="ghost"
              class="flex items-center gap-2 py-1.5 pl-2 pr-3! bg-gold-400/8! border border-gold-400/25! rounded-xl! hover:bg-gold-400/15! transition-all"
            >
              <UAvatar
                :text="userInitial"
                size="xs"
                class="bg-linear-to-br! from-gold-400! to-amber-500! text-dark-800! font-extrabold! text-sm! w-7! h-7!"
              />
              <span class="text-[13px] font-bold text-gold-400 max-w-20 truncate">{{ userName }}</span>
              <UIcon name="i-lucide-chevron-down" class="w-3 h-3 text-gold-400" />
            </UButton>
          </UDropdownMenu>

          <!-- Logged out: Login Icon -->
          <NuxtLink
            v-else
            to="/login"
            class="w-10 h-10 bg-white/5 border border-white/10 rounded-xl flex items-center justify-center text-xl no-underline transition-all hover:bg-white/10 hover:scale-105"
          >
            <UIcon name="i-lucide-user" class="w-4.5 h-4.5" />
          </NuxtLink>
        </div>
      </div>
    </header>

    <!-- Search Section -->
    <div
      class="bg-dark-800/95 overflow-hidden transition-all duration-300 ease-in-out border-b border-white/5"
      :class="searchOpen ? 'py-4 max-h-75' : 'max-h-0'"
    >
      <div class="max-w-300 mx-auto px-5">
        <div class="relative w-full">
          <UInput
            ref="searchInputRef"
            v-model="searchQuery"
            :placeholder="$t('header.searchPlaceholder')"
            size="xl"
            icon="i-lucide-search"
            class="w-full"
            :ui="{
              base: 'bg-white/3 border-white/10 rounded-2xl text-[15px] text-white placeholder-gray-400 transition-all focus:border-gold-400/40 focus:shadow-[0_0_20px_rgba(255,215,0,0.1)]',
              leading: 'text-white/40 pl-3'
            }"
            @keyup.enter="doSearch"
            @focus="showSearchDropdown = true"
          />

        <!-- Search Dropdown -->
        <div
          v-if="showSearchDropdown"
          class="absolute top-full left-0 right-0 bg-[#141423]/98 border border-white/8 rounded-b-2xl mt-1 overflow-hidden z-200 shadow-[0_12px_40px_rgba(0,0,0,0.5)]"
        >
          <!-- Search History -->
          <div v-if="searchHistory.length > 0 && !searchQuery" class="px-4 pt-3 pb-2">
            <div class="text-[11px] font-semibold text-white/35 uppercase tracking-wider mb-2 flex justify-between items-center">
              <span>{{ $t('header.searchHistory') }}</span>
              <button
                class="text-[11px] text-gold-400 cursor-pointer bg-transparent border-none px-2 py-1 rounded hover:bg-gold-400/10 transition-colors"
                @click="clearHistory"
              >
                {{ $t('common.clear') }}
              </button>
            </div>
            <div
              v-for="h in searchHistory"
              :key="h"
              class="flex items-center gap-2.5 px-4 py-2.5 cursor-pointer transition-colors duration-150 text-[13px] text-white/70 hover:bg-gold-400/8 hover:text-gold-400"
              @click="selectSuggestion(h)"
            >
              <span class="w-5 text-center text-sm opacity-50">🕐</span>{{ h }}
            </div>
          </div>

          <!-- Hot Searches -->
          <div class="px-4 pt-3 pb-2">
            <div class="text-[11px] font-semibold text-white/35 uppercase tracking-wider mb-2">{{ $t('header.hotSearches') }}</div>
            <div
              v-for="s in hotSearches"
              :key="s"
              class="flex items-center gap-2.5 px-4 py-2.5 cursor-pointer transition-colors duration-150 text-[13px] text-white/70 hover:bg-gold-400/8 hover:text-gold-400"
              @click="selectSuggestion(s)"
            >
              <span class="w-5 text-center text-sm opacity-50">🔥</span>{{ s }}
            </div>
          </div>
        </div>
        </div>
      </div>
    </div>


    <!-- Region/Lang Modal -->
    <RegionLangModal
      v-if="showRegionModal"
      :current-region="currentRegion"
      :current-lang="currentLang"
      @close="showRegionModal = false"
      @confirm="onRegionConfirm"
    />
  </div>
</template>

<script setup lang="ts">
const { t, setLocale } = useI18n()
const authStore = useAuthStore()
const authApi = useAuthApi()

// ─── Auth state ───────────────────────────────────────────────────────────
const isLoggedIn = computed(() => authStore.isLoggedIn)
const userName = computed(() => authStore.user?.nickname || '')
const userEmail = computed(() => authStore.user?.email || '')
const userInitial = computed(() => userName.value.charAt(0) || '?')

const searchOpen = ref(false)
const searchQuery = ref('')
const showSearchDropdown = ref(false)
const showRegionModal = ref(false)
const searchInputRef = ref<HTMLInputElement>()
const regionLangStore = useRegionLangStore()
const currentRegion = computed(() => regionLangStore.region)
const currentFlag = computed(() => regionLangStore.flag)
const currentLang = computed(() => regionLangStore.lang)
const searchHistory = ref<string[]>([])
const hotSearches = ref<string[]>([
  'Mobile Legends', 'PUBG UC', 'Netflix', 'Genshin Impact', 
  'Steam', 'Google Play', 'Spotify', 'Free Fire'
])

/** 尝试从服务端刷新用户信息并获取热门搜索 */
onMounted(async () => {
  if (authStore.token && !authStore.user) {
    try {
      const me = await authApi.getMe()
      authStore.setUser(me)
    } catch {
      // token 失效，清除登录状态
      authStore.logout()
    }
  }

  // 获取热门搜索推荐
  try {
    const homeApi = useHomeApi()
    const suggestions = await homeApi.getSearchSuggestions()
    if (suggestions?.hotKeywords && suggestions.hotKeywords.length > 0) {
      hotSearches.value = suggestions.hotKeywords
    }
  } catch {
    // 忽略加载失败，保留默认推荐
  }
})

const toggleSearch = () => {
  searchOpen.value = !searchOpen.value
  if (searchOpen.value) {
    nextTick(() => searchInputRef.value?.focus())
  }
}

const doSearch = () => {
  if (!searchQuery.value.trim()) return
  searchHistory.value = [searchQuery.value, ...searchHistory.value.filter(h => h !== searchQuery.value)].slice(0, 10)
  showSearchDropdown.value = false
  navigateTo({ path: '/products', query: { search: searchQuery.value } })
}

const selectSuggestion = (text: string) => {
  searchQuery.value = text
  showSearchDropdown.value = false
  navigateTo({ path: '/products', query: { search: text } })
}

const clearHistory = () => { searchHistory.value = [] }

// ─── Logout ───────────────────────────────────────────────────────────
const handleLogout = () => {
  authStore.logout()
  navigateTo('/login')
}

const onRegionConfirm = async (data: { region: string; flag: string; lang: string }) => {
  regionLangStore.setRegionAndLang(data)
  showRegionModal.value = false
  try {
    await setLocale(data.lang as any)
  } catch (e) {
    console.error('Failed to set locale', e)
  }
  // 切换地区与语言后重新加载页面，确保所有接口使用新的请求头刷新数据
  if (typeof window !== 'undefined') {
    window.location.reload()
  }
}

const separator = { type: 'separator' } as const

const userMenuItems = computed(() => [
  {
    label: userName.value,
    description: userEmail.value,
    disabled: true,
  },
  separator,
  {
    label: t('header.userProfile'),
    icon: 'i-lucide-user',
    onSelect: () => navigateTo('/profile'),
  },
  {
    label: t('header.myOrders'),
    icon: 'i-lucide-package',
    onSelect: () => navigateTo('/orders'),
  },
  separator,
  {
    label: t('header.logout'),
    icon: 'i-lucide-log-out',
    class: 'text-red-400 hover:bg-red-500/10 hover:text-red-300',
    onSelect: handleLogout,
  },
])
</script>
