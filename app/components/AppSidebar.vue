<template>
  <!-- Mobile scrim -->
  <Transition name="fade">
    <div
      v-if="mobileOpen"
      class="fixed inset-0 z-40 bg-ink/70 tab:hidden"
      @click="closeMobile"
    />
  </Transition>

  <!-- No transform on desktop: compact tooltips are position:fixed and must escape the nav's overflow -->
  <aside
    class="sidebar fixed top-[var(--header-h)] bottom-0 left-0 z-50 flex flex-col border-r border-n8 bg-bg overflow-x-hidden transition-[width,transform] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] tab:sticky tab:z-30 tab:h-[calc(100dvh-var(--header-h))]"
    :class="[
      isCompact ? 'sidebar--compact' : '',
      collapsed ? 'tab:w-[var(--sidebar-w-compact)]' : 'tab:w-[var(--sidebar-w)]',
      mobileOpen ? 'max-tab:translate-x-0' : 'max-tab:-translate-x-full',
      'max-tab:w-[min(84vw,320px)]',
    ]"
  >
    <nav :key="revealKey" class="no-scrollbar flex flex-1 flex-col gap-1.5 overflow-y-auto px-3 py-3">
      <!-- Home -->
      <div class="menu-group menu-group--flat" style="--g: 0">
        <SidebarItem :to="storeContext.path('/')" icon="i-lucide-house" :label="$t('nav.home')" :compact="isCompact" exact />
      </div>

      <!-- Shop: header links to all products, children are categories -->
      <SidebarGroup id="shop" :to="storeContext.path('/products')" icon="i-lucide-layout-grid" :label="$t('nav.products')" :compact="isCompact" :group-index="1" exact>
        <SidebarItem
          v-for="c in categoryLinks"
          :key="c.id"
          :to="storeContext.path(`/products?category=${c.id}`)"
          :icon="c.icon"
          :label="c.label"
          :compact="isCompact"
          :active="routePath === '/products' && route.query.category === c.id"
        />
      </SidebarGroup>

      <!-- Account -->
      <SidebarGroup id="account" :to="storeContext.path('/profile')" icon="i-lucide-user" :label="$t('nav.account')" :compact="isCompact" :group-index="2">
        <SidebarItem :to="storeContext.path('/orders')" icon="i-lucide-receipt-text" :label="$t('nav.orders')" :compact="isCompact" />
        <SidebarItem :to="storeContext.path('/entitlements')" icon="i-lucide-gift" :label="$t('nav.entitlements')" :compact="isCompact" />
        <SidebarItem :to="storeContext.path('/favorites')" icon="i-lucide-heart" :label="$t('nav.favorites')" :compact="isCompact" />
        <SidebarItem :to="storeContext.path('/history')" icon="i-lucide-footprints" :label="$t('nav.history')" :compact="isCompact" />
        <SidebarItem :to="storeContext.path('/coupons')" icon="i-lucide-ticket-percent" :label="$t('nav.coupons')" :compact="isCompact" />
        <SidebarItem :to="storeContext.path('/member')" icon="i-lucide-crown" :label="$t('nav.member')" :compact="isCompact" />
        <SidebarItem :to="storeContext.path('/invite')" icon="i-lucide-gift" :label="$t('nav.invite')" :compact="isCompact" />
        <SidebarItem :to="storeContext.path('/distribution')" icon="i-lucide-share-2" :label="$t('nav.distribution')" :compact="isCompact" />
        <SidebarItem :to="storeContext.path('/agent')" icon="i-lucide-users" :label="$t('nav.agent')" :compact="isCompact" />
        <SidebarItem :to="storeContext.path('/balance')" icon="i-lucide-wallet" :label="$t('nav.balance')" :compact="isCompact" />
        <SidebarItem :to="storeContext.path('/after-sale')" icon="i-lucide-shield-check" :label="$t('nav.afterSale')" :compact="isCompact" />
      </SidebarGroup>

      <!-- Help -->
      <div class="menu-group" style="--g: 3">
        <SidebarItem :to="storeContext.path('/customer-service')" icon="i-lucide-circle-help" :label="$t('nav.help')" :compact="isCompact" />
      </div>

      <!-- Install app -->
      <div class="menu-reveal mt-auto flex" :class="isCompact ? 'justify-center' : ''" style="--g: 4">
        <InstallAppButton :compact="isCompact" />
      </div>
    </nav>

    <!-- Collapse toggle (desktop) -->
    <div class="hidden border-t border-n8 p-3 tab:block">
      <button
        type="button"
        class="menu-item w-full"
        :title="collapsed ? $t('nav.expand') : $t('nav.collapse')"
        @click="toggleCollapsed"
        @mouseenter="onToggleEnter"
      >
        <span class="menu-item__icon">
          <UIcon
            name="i-lucide-chevrons-left"
            class="size-5 transition-transform duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]"
            :class="{ 'rotate-180': collapsed }"
          />
        </span>
        <span class="menu-item__label text-n72">{{ collapsed ? $t('nav.expand') : $t('nav.collapse') }}</span>
        <span class="menu-item__shine" aria-hidden="true" />
        <span v-if="isCompact" class="menu-item__tip" :style="{ '--tip-top': tipTop }" role="tooltip">
          {{ $t('nav.expand') }}
        </span>
      </button>
    </div>

  </aside>
</template>

<script setup lang="ts">
import { stripStorePrefix } from '~/utils/store-context'

const route = useRoute()
const storeContext = useStoreContext()
const routePath = computed(() => stripStorePrefix(route.path))
const regionLangStore = useRegionLangStore()
const { collapsed, mobileOpen, toggleCollapsed, closeMobile } = useSidebar()

// 分类出自 useAppShell —— layouts/default.vue 已在服务端取好，这里只消费。
// 早先这里和首页各存一份（global-categories / home-categories），同一个接口打两遍。
const { categories, fetchCategories } = useAppShell()

function getCategoryIcon(name: string, icon?: string): string {
  if (icon && icon.startsWith('i-')) return icon
  const n = (name || '').toLowerCase()
  if (n.includes('游') || n.includes('game')) return 'i-lucide-gamepad-2'
  if (n.includes('礼') || n.includes('gift') || n.includes('卡')) return 'i-lucide-gift'
  if (n.includes('话') || n.includes('phone') || n.includes('费')) return 'i-lucide-smartphone'
  if (n.includes('影') || n.includes('音') || n.includes('video') || n.includes('music')) return 'i-lucide-clapperboard'
  return 'i-lucide-tag'
}

const categoryLinks = computed(() => {
  return categories.value.map(c => ({
    id: c.id,
    icon: getCategoryIcon(c.name, c.icon),
    label: c.name,
  }))
})

/* Compact mode only applies on desktop; the mobile drawer always shows labels. */
const isDesktop = ref(import.meta.server ? true : false)
const isCompact = computed(() => collapsed.value && isDesktop.value)

onMounted(() => {
  const mq = window.matchMedia('(min-width: 720px)')
  const apply = () => { isDesktop.value = mq.matches }
  apply()
  mq.addEventListener('change', apply)
  onBeforeUnmount(() => mq.removeEventListener('change', apply))
})

const tipTop = ref('0px')
function onToggleEnter(e: MouseEvent) {
  if (!isCompact.value) return
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
  tipTop.value = `${Math.min(r.top + r.height / 2, window.innerHeight - 40)}px`
}

watch(() => route.fullPath, closeMobile)

/* Re-mount the nav when the drawer opens so the staggered reveal replays */
const revealKey = ref(0)
watch(mobileOpen, (v) => { if (v) revealKey.value++ })
</script>

<style scoped>
.fade-enter-active, .fade-leave-active { transition: opacity 0.3s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
