<template>
  <div class="min-h-dvh bg-bg text-fg">
    <slot />
    <ServiceModal v-if="supportOpen" @close="supportOpen = false" />
    <AuthModal />
    <PolicyModal />
  </div>
</template>

<script setup lang="ts">
const { supportOpen } = useSidebar()
</script>
