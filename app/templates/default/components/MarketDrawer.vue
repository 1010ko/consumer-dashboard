<template>
  <Teleport to="body">
    <Transition name="mk-fade">
      <div v-if="mobileOpen" class="fixed inset-0 z-[60] bg-black/40" @click="closeMobile" />
    </Transition>
    <Transition name="mk-slide">
      <nav
        v-if="mobileOpen"
        class="fixed inset-y-0 left-0 z-[61] flex w-[300px] max-w-[85vw] flex-col overflow-y-auto bg-white pb-6 pt-[env(safe-area-inset-top)] shadow-[0_0_40px_rgba(22,24,29,0.18)]"
        :aria-label="$t('nav.menu')"
      >
        <div class="flex h-16 items-center justify-between border-b border-n8 px-4">
          <span class="truncate text-base font-bold text-fg">{{ storeName }}</span>
          <button type="button" class="btn btn--ghost btn--icon h-10 w-10" :aria-label="$t('nav.menu')" @click="closeMobile">
            <UIcon name="i-lucide-x" class="size-5" />
          </button>
        </div>

        <div v-for="group in visibleGroups" :key="group.title" class="mt-4">
          <div class="px-6 pb-1 text-xs font-medium text-n56">{{ group.title }}</div>
          <div class="flex flex-col px-3">
            <NuxtLink
              v-for="l in group.links"
              :key="l.key"
              :to="l.to"
              class="flex h-11 items-center gap-3 rounded-lg px-3 no-underline hover:bg-n4"
            >
              <UIcon :name="l.icon" class="size-5 text-n56" />
              <span class="truncate text-sm font-medium text-fg">{{ l.label }}</span>
            </NuxtLink>
          </div>
        </div>

        <div class="mt-4 flex flex-col border-t border-n8 px-3 pt-3">
          <button type="button" class="flex h-11 items-center gap-3 rounded-lg px-3 text-left hover:bg-n4" @click="openSupport">
            <UIcon name="i-lucide-headset" class="size-5 text-n56" />
            <span class="text-sm font-medium text-fg">{{ $t('help.contact') }}</span>
          </button>
          <button type="button" class="flex h-11 items-center gap-3 rounded-lg px-3 text-left hover:bg-n4" @click="openRegion">
            <UIcon name="i-lucide-globe" class="size-5 text-n56" />
            <span class="text-sm font-medium text-fg">{{ regionLangStore.region }} · {{ regionLangStore.currentLangShortLabel }}</span>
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
const { mobileOpen, supportOpen, closeMobile } = useSidebar()
const { openRegionModal } = useRegionModal()
const { categories } = useAppShell()
const { isTelegram } = useTelegramMode()

const groups = computed(() => [
  {
    title: t('market.categories'),
    links: [
      { key: 'home', to: storeContext.path('/'), icon: 'i-lucide-house', label: t('nav.home') },
      { key: 'all', to: storeContext.path('/products'), icon: 'i-lucide-layout-grid', label: t('market.allProducts') },
      ...(categories.value || []).map(c => ({
        key: `c-${c.id}`,
        to: { path: storeContext.path('/products'), query: { category: c.id } },
        icon: 'i-lucide-tag',
        label: c.name,
      })),
    ],
  },
  {
    title: t('market.account'),
    links: [
      { key: 'orders', to: storeContext.path('/orders'), icon: 'i-lucide-receipt-text', label: t('header.myOrders') },
      { key: 'entitlements', to: storeContext.path('/entitlements'), icon: 'i-lucide-gift', label: t('nav.entitlements') },
      { key: 'favorites', to: storeContext.path('/favorites'), icon: 'i-lucide-heart', label: t('nav.favorites') },
      { key: 'coupons', to: storeContext.path('/coupons'), icon: 'i-lucide-ticket-percent', label: t('nav.coupons') },
      { key: 'balance', to: storeContext.path('/balance'), icon: 'i-lucide-wallet', label: t('nav.balance') },
      { key: 'member', to: storeContext.path('/member'), icon: 'i-lucide-crown', label: t('nav.member') },
      { key: 'promote', to: storeContext.path('/promote'), icon: 'i-lucide-megaphone', label: t('nav.promote') },
      { key: 'after-sale', to: storeContext.path('/after-sale'), icon: 'i-lucide-shield-check', label: t('nav.afterSale') },
      { key: 'help', to: storeContext.path('/help'), icon: 'i-lucide-circle-help', label: t('nav.help') },
    ],
  },
])

// Telegram 只读浏览模式：只留通往开放页面的链接，空组整组隐藏
const visibleGroups = computed(() => isTelegram.value
  ? groups.value
    .map(g => ({ ...g, links: g.links.filter(l => isTelegramAllowedPath(typeof l.to === 'string' ? l.to : l.to.path)) }))
    .filter(g => g.links.length)
  : groups.value)

function openSupport() {
  closeMobile()
  supportOpen.value = true
}
function openRegion() {
  closeMobile()
  openRegionModal()
}

watch(() => route.fullPath, closeMobile)
</script>

<style scoped>
/* 抽屉：iOS 抽屉曲线，遮罩与面板同时长，读起来是一个整体；出场原路返回 */
.mk-fade-enter-active, .mk-fade-leave-active { transition: opacity 400ms var(--mk-ease-drawer); }
.mk-fade-enter-from, .mk-fade-leave-to { opacity: 0; }
.mk-slide-enter-active, .mk-slide-leave-active { transition: transform 400ms var(--mk-ease-drawer); }
.mk-slide-enter-from, .mk-slide-leave-to { transform: translateX(-100%); }
@media (prefers-reduced-motion: reduce) {
  /* 去掉位移，只做淡入淡出 */
  .mk-slide-enter-active, .mk-slide-leave-active { transition: opacity 200ms ease; }
  .mk-slide-enter-from, .mk-slide-leave-to { transform: none; opacity: 0; }
}
</style>
