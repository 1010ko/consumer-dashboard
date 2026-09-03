<template>
  <!-- Mobile scrim -->
  <Transition name="fade">
    <div
      v-if="mobileOpen"
      class="fixed inset-0 z-40 bg-ink/70 tab:hidden"
      @click="closeMobile"
    />
  </Transition>

  <aside
    class="fixed top-16 bottom-0 left-0 z-50 flex flex-col border-r border-n8 bg-bg transition-[transform,width] duration-100 ease-in-out tab:sticky tab:z-30 tab:h-[calc(100vh-var(--header-h))] tab:translate-x-0"
    :class="[
      collapsed ? 'tab:w-[var(--sidebar-w-compact)]' : 'tab:w-[var(--sidebar-w)]',
      mobileOpen ? 'translate-x-0 w-[min(84vw,320px)]' : '-translate-x-full w-[min(84vw,320px)]',
    ]"
  >
    <nav class="no-scrollbar flex flex-1 flex-col gap-1.5 overflow-y-auto px-3 py-3" :class="collapsed ? 'tab:px-3' : ''">
      <!-- Home -->
      <div class="menu-group bg-transparent p-0">
        <SidebarItem to="/" icon="i-lucide-house" :label="$t('nav.home')" :compact="isCompact" exact />
      </div>

      <!-- Shop -->
      <div class="menu-group">
        <SidebarItem to="/products" icon="i-lucide-layout-grid" :label="$t('nav.products')" :compact="isCompact" exact />
        <SidebarItem
          v-for="c in categoryLinks"
          :key="c.id"
          :to="`/products?category=${c.id}`"
          :icon="c.icon"
          :label="c.label"
          :compact="isCompact"
          :active="route.path === '/products' && route.query.category === c.id"
        />
      </div>

      <!-- Account -->
      <div class="menu-group">
        <SidebarItem to="/orders" icon="i-lucide-receipt-text" :label="$t('nav.orders')" :compact="isCompact" />
        <SidebarItem to="/coupons" icon="i-lucide-ticket-percent" :label="$t('nav.coupons')" :compact="isCompact" />
        <SidebarItem to="/balance" icon="i-lucide-wallet" :label="$t('nav.balance')" :compact="isCompact" />
        <SidebarItem to="/after-sale" icon="i-lucide-shield-check" :label="$t('nav.afterSale')" :compact="isCompact" />
      </div>

      <!-- Help -->
      <div class="menu-group">
        <SidebarItem to="/customer-service" icon="i-lucide-circle-help" :label="$t('nav.help')" :compact="isCompact" />
        <SidebarItem icon="i-lucide-headset" :label="$t('nav.support')" :compact="isCompact" @click="supportOpen = true" />
      </div>

      <!-- Language / region -->
      <div class="menu-group mt-auto">
        <SidebarItem
          icon="i-lucide-globe"
          :label="`${regionLangStore.flag} ${langName}`"
          :compact="isCompact"
          @click="showRegionModal = true"
        />
      </div>
    </nav>

    <!-- Collapse toggle (desktop) -->
    <div class="hidden border-t border-n8 p-3 tab:block">
      <button
        class="menu-item w-full"
        :title="collapsed ? $t('nav.expand') : $t('nav.collapse')"
        @click="toggleCollapsed"
      >
        <span class="menu-item__icon">
          <UIcon :name="collapsed ? 'i-lucide-panel-left-open' : 'i-lucide-panel-left-close'" class="size-5" />
        </span>
        <span v-if="!collapsed" class="menu-item__label text-n72">{{ $t('nav.collapse') }}</span>
      </button>
    </div>

    <RegionLangModal
      v-if="showRegionModal"
      :current-region="regionLangStore.region"
      :current-lang="regionLangStore.lang"
      @close="showRegionModal = false"
      @confirm="onRegionConfirm"
    />
  </aside>
</template>

<script setup lang="ts">
import type { ConsumerCategoryItem } from '~/generated/api/consumer_bff.pb'

const { t, setLocale } = useI18n()
const route = useRoute()
const regionLangStore = useRegionLangStore()
const productApi = useProductApi()
const { collapsed, mobileOpen, supportOpen, toggleCollapsed, closeMobile } = useSidebar()

const showRegionModal = ref(false)
const categories = useState<ConsumerCategoryItem[]>('global-categories', () => [])

function getCategoryIcon(name: string, icon?: string): string {
  if (icon && icon.startsWith('i-')) return icon
  const n = (name || '').toLowerCase()
  if (n.includes('游') || n.includes('game')) return 'i-lucide-gamepad-2'
  if (n.includes('礼') || n.includes('gift') || n.includes('卡')) return 'i-lucide-gift'
  if (n.includes('话') || n.includes('phone') || n.includes('费')) return 'i-lucide-smartphone'
  if (n.includes('影') || n.includes('音') || n.includes('video') || n.includes('music')) return 'i-lucide-clapperboard'
  return 'i-lucide-tag'
}

async function fetchCategories() {
  try {
    const res = await productApi.listCategories()
    categories.value = (res.items ?? []).filter(c => !c.parentId).sort((a, b) => a.sort - b.sort)
  } catch {}
}

const categoryLinks = computed(() => {
  return categories.value.map(c => ({
    id: c.id,
    icon: getCategoryIcon(c.name, c.icon),
    label: c.name,
  }))
})

/* Compact mode only applies on desktop; the mobile drawer always shows labels. */
const isDesktop = ref(false)
const isCompact = computed(() => collapsed.value && isDesktop.value)

onMounted(() => {
  const mq = window.matchMedia('(min-width: 720px)')
  const apply = () => { isDesktop.value = mq.matches }
  apply()
  mq.addEventListener('change', apply)
  onBeforeUnmount(() => mq.removeEventListener('change', apply))

  fetchCategories()
})

watch(() => route.fullPath, closeMobile)

const langName = computed(() => (regionLangStore.lang === 'en-US' ? 'English' : '简体中文'))

watch(() => [regionLangStore.region, regionLangStore.lang], () => {
  fetchCategories()
})

async function onRegionConfirm(data: { region: string; flag: string; lang: string }) {
  regionLangStore.setRegionAndLang(data)
  showRegionModal.value = false
  try { await setLocale(data.lang as any) } catch {}
  if (typeof window !== 'undefined') window.location.reload()
}
</script>

<style scoped>
.fade-enter-active, .fade-leave-active { transition: opacity 0.15s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
