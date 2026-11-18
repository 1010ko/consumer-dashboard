<template>
  <Teleport to="body">
    <Transition name="ac-fade">
      <div v-if="mobileOpen" class="fixed inset-0 z-[60] bg-black/60" @click="closeMobile" />
    </Transition>
    <Transition name="ac-slide">
      <nav
        v-if="mobileOpen"
        class="fixed inset-y-0 left-0 z-[61] flex w-[300px] max-w-[85vw] flex-col overflow-y-auto pb-6 pt-[env(safe-area-inset-top)]"
        style="background: var(--ac-header)"
        :aria-label="$t('arcade.menu')"
      >
        <div class="flex h-14 items-center justify-between px-4">
          <span class="flex min-w-0 items-center gap-2">
            <img v-if="storeLogo" :src="storeLogo" :alt="storeName" class="h-7 w-7 shrink-0 object-contain" />
            <span class="truncate text-base font-bold text-fg">{{ storeName }}</span>
          </span>
          <button type="button" class="btn btn--ghost btn--icon h-10 w-10" :aria-label="$t('arcade.menu')" @click="closeMobile">
            <UIcon name="i-lucide-x" class="size-5" />
          </button>
        </div>

        <!-- 游客：抽屉顶部给登录 / 注册入口（手机顶栏只放得下「注册」） -->
        <div v-if="!authStore.isLoggedIn && !isTelegram" class="mb-3 grid grid-cols-2 gap-2 px-4">
          <button type="button" class="ac-btn ac-btn--ghost ac-btn--sm" @click="auth(openLogin)">{{ $t('header.loginShort') }}</button>
          <button type="button" class="ac-btn ac-btn--primary ac-btn--sm" @click="auth(openRegister)">{{ $t('header.register') }}</button>
        </div>

        <div class="flex flex-col gap-0.5 px-3">
          <NuxtLink v-for="l in mainLinks" :key="l.to" :to="l.to" class="flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-bold text-fg no-underline hover:bg-n8">
            <UIcon :name="l.icon" class="size-5 text-n72" />
            {{ l.label }}
          </NuxtLink>
        </div>

        <template v-if="categories.length">
          <div class="mt-4 px-6 pb-1 text-xs font-bold uppercase tracking-wider text-n56">{{ $t('arcade.categories') }}</div>
          <div class="flex flex-col gap-0.5 px-3">
            <NuxtLink
              v-for="c in categories"
              :key="c.id"
              :to="{ path: storeContext.path('/products'), query: { category: c.id } }"
              class="flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-bold text-fg no-underline hover:bg-n8"
            >
              <UIcon name="i-lucide-tag" class="size-5 text-n72" />
              <span class="truncate">{{ c.name }}</span>
            </NuxtLink>
          </div>
        </template>

        <div v-if="!isTelegram" class="mt-4 px-6 pb-1 text-xs font-bold uppercase tracking-wider text-n56">{{ $t('arcade.account') }}</div>
        <div v-if="!isTelegram" class="flex flex-col gap-0.5 px-3">
          <NuxtLink v-for="l in accountLinks" :key="l.to" :to="l.to" class="flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-bold text-fg no-underline hover:bg-n8">
            <UIcon :name="l.icon" class="size-5 text-n72" />
            {{ l.label }}
          </NuxtLink>
        </div>

        <div class="mt-4 px-6 pb-1 text-xs font-bold uppercase tracking-wider text-n56">{{ $t('arcade.help') }}</div>
        <div class="flex flex-col gap-0.5 px-3">
          <NuxtLink v-if="!isTelegram" :to="storeContext.path('/help')" class="flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-bold text-fg no-underline hover:bg-n8">
            <UIcon name="i-lucide-circle-help" class="size-5 text-n72" />
            {{ $t('footer.faq') }}
          </NuxtLink>
          <button type="button" class="flex h-11 items-center gap-3 rounded-lg px-3 text-left text-sm font-bold text-fg hover:bg-n8" @click="openSupport">
            <UIcon name="i-lucide-headset" class="size-5 text-n72" />
            {{ $t('help.contact') }}
          </button>
          <button type="button" class="flex h-11 items-center gap-3 rounded-lg px-3 text-left text-sm font-bold text-fg hover:bg-n8" @click="openRegion">
            <span class="w-5 text-center text-base leading-none">{{ regionLangStore.flag }}</span>
            {{ $t('arcade.region') }} · {{ regionLangStore.currentLangShortLabel }}
          </button>
        </div>
      </nav>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
const { t } = useI18n()
const route = useRoute()
const storeContext = useStoreContext()
const regionLangStore = useRegionLangStore()
const storeName = computed(() => storeContext.storeName.value)
const storeLogo = computed(() => storeContext.store.value?.branding.logoUrl)
const { mobileOpen, supportOpen, closeMobile } = useSidebar()
const { openRegionModal } = useRegionModal()
const { openLogin, openRegister } = useAuthModal()
const authStore = useAuthStore()
const { isTelegram } = useTelegramMode()
// 分类出自 useAppShell —— 布局已在服务端取好，这里只消费
const { categories } = useAppShell()

const mainLinks = computed(() => [
  { to: storeContext.path('/'), icon: 'i-lucide-house', label: t('arcade.home') },
  { to: storeContext.path('/products'), icon: 'i-lucide-layout-grid', label: t('arcade.allProducts') },
])
const accountLinks = computed(() => [
  { to: storeContext.path('/orders'), icon: 'i-lucide-receipt-text', label: t('header.myOrders') },
  { to: storeContext.path('/entitlements'), icon: 'i-lucide-gift', label: t('nav.entitlements') },
  { to: storeContext.path('/favorites'), icon: 'i-lucide-heart', label: t('nav.favorites') },
  { to: storeContext.path('/history'), icon: 'i-lucide-footprints', label: t('nav.history') },
  { to: storeContext.path('/coupons'), icon: 'i-lucide-ticket-percent', label: t('nav.coupons') },
  { to: storeContext.path('/member'), icon: 'i-lucide-crown', label: t('nav.member') },
  { to: storeContext.path('/promote'), icon: 'i-lucide-megaphone', label: t('nav.promote') },
  { to: storeContext.path('/balance'), icon: 'i-lucide-wallet', label: t('nav.balance') },
  { to: storeContext.path('/profile'), icon: 'i-lucide-user', label: t('header.userProfile') },
])

function openSupport() {
  closeMobile()
  supportOpen.value = true
}
function auth(open: () => void) {
  closeMobile()
  open()
}
function openRegion() {
  closeMobile()
  openRegionModal()
}

watch(() => route.fullPath, closeMobile)
</script>

<style scoped>
.ac-fade-enter-active, .ac-fade-leave-active { transition: opacity 0.2s ease; }
.ac-fade-enter-from, .ac-fade-leave-to { opacity: 0; }
.ac-slide-enter-active, .ac-slide-leave-active { transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1); }
.ac-slide-enter-from, .ac-slide-leave-to { transform: translateX(-100%); }
</style>
