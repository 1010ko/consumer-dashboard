<template>
  <div class="flex min-h-dvh flex-col bg-bg text-fg">
    <ArcadeHeader />
    <ArcadeDrawer />
    <main class="w-full flex-1 pt-[var(--header-h)]">
      <div class="ac-container pb-10 pt-4 tab:pt-6">
        <slot />
      </div>
    </main>
    <ArcadeFooter />
    <ServiceModal v-if="supportOpen" @close="supportOpen = false" />
    <AuthModal v-if="!isTelegram" />
    <RegionLangModal v-if="showRegionModal" @close="closeRegionModal" />
    <BusinessModal v-if="showBusinessModal" @close="closeBusinessModal" />
    <PolicyModal />
  </div>
</template>

<script setup lang="ts">
import type { AppLayoutVM } from '~/composables/useAppLayout'
import ArcadeDrawer from '../components/ArcadeDrawer.vue'
import ArcadeFooter from '../components/ArcadeFooter.vue'
import ArcadeHeader from '../components/ArcadeHeader.vue'

defineProps<{ vm: AppLayoutVM }>()

const { supportOpen } = useSidebar()
const { showRegionModal, closeRegionModal } = useRegionModal()
const { showBusinessModal, closeBusinessModal } = useBusinessModal()
const { isTelegram } = useTelegramMode()
</script>
