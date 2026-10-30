<template>
  <div class="flex min-h-dvh flex-col bg-bg text-fg">
    <ArcadeHeader />
    <ArcadeDrawer />
    <main class="w-full flex-1 pt-[var(--header-h)]">
      <div class="mx-auto w-full max-w-[1280px] px-3 pb-10 pt-4 min-[360px]:px-4 tab:px-6 tab:pt-6">
        <slot />
      </div>
    </main>
    <ArcadeFooter />
    <ServiceModal v-if="supportOpen" @close="supportOpen = false" />
    <AuthModal />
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
</script>
