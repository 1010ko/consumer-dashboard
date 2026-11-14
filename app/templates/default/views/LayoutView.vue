<template>
  <div class="mk-page flex min-h-dvh flex-col text-fg">
    <MarketHeader />
    <MarketDrawer />
    <main class="w-full flex-1" style="padding-top: var(--header-h)">
      <div class="mk-container pb-6 pt-4 tab:pt-6">
        <slot />
      </div>
    </main>
    <MarketFooter />
    <ServiceModal v-if="supportOpen" @close="supportOpen = false" />
    <AuthModal />
    <RegionLangModal v-if="showRegionModal" @close="closeRegionModal" />
    <BusinessModal v-if="showBusinessModal" @close="closeBusinessModal" />
    <PolicyModal />
  </div>
</template>

<script setup lang="ts">
import type { AppLayoutVM } from '~/composables/useAppLayout'
import MarketDrawer from '../components/MarketDrawer.vue'
import MarketFooter from '../components/MarketFooter.vue'
import MarketHeader from '../components/MarketHeader.vue'
import { marketAccentVars } from '../theme'

defineProps<{ vm: AppLayoutVM }>()

const { supportOpen } = useSidebar()
const { showRegionModal, closeRegionModal } = useRegionModal()
const { showBusinessModal, closeBusinessModal } = useBusinessModal()
const storeContext = useStoreContext()

// 强调色跟随商户主题色；写在 <html> 上，弹窗等 Teleport 到 body 的内容也能拿到
const accentStyle = computed(() =>
  Object.entries(marketAccentVars(storeContext.store.value?.branding.primaryColor))
    .map(([k, v]) => `${k}: ${v}`)
    .join('; '),
)
useHead(() => ({ htmlAttrs: { style: accentStyle.value } }))
</script>
