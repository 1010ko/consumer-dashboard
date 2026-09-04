<template>
  <div class="min-h-screen bg-bg text-white">
    <slot />
    <ServiceModal v-if="supportOpen" @close="supportOpen = false" />
  </div>
</template>

<script setup lang="ts">
const { supportOpen } = useSidebar()
</script>
