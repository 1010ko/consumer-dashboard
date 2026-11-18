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
    <AuthModal v-if="!isTelegram" />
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
import { useMarketAccent } from '../useMarketAccent'

defineProps<{ vm: AppLayoutVM }>()

const { supportOpen } = useSidebar()
const { showRegionModal, closeRegionModal } = useRegionModal()
const { showBusinessModal, closeBusinessModal } = useBusinessModal()
const { isTelegram } = useTelegramMode()

// 强调色跟随商户主题色
useMarketAccent()
</script>
