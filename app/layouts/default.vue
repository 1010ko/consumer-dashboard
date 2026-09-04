<template>
  <div class="min-h-screen bg-bg text-white">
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
  </div>
</template>

<script setup lang="ts">
const { supportOpen } = useSidebar()
</script>
