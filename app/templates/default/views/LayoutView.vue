<template>
  <div class="min-h-dvh bg-bg text-fg">
    <AppHeader />
    <div class="flex pt-[var(--header-h)]">
      <AppSidebar />
      <main class="min-w-0 flex-1">
        <div class="container-x pt-4 pb-8 tab:pt-6">
          <slot />
        </div>
        <AppFooter />
      </main>
    </div>
    <MobileNav />
    <ServiceModal v-if="supportOpen" @close="supportOpen = false" />
    <AuthModal />
    <RegionLangModal v-if="showRegionModal" @close="closeRegionModal" />
    <BusinessModal v-if="showBusinessModal" @close="closeBusinessModal" />
    <PolicyModal />
  </div>
</template>

<script setup lang="ts">
import type { AppLayoutVM } from '~/composables/useAppLayout'

defineProps<{ vm: AppLayoutVM }>()

const { supportOpen } = useSidebar()
const { showRegionModal, closeRegionModal } = useRegionModal()
const { showBusinessModal, closeBusinessModal } = useBusinessModal()
</script>
