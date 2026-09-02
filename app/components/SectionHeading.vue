<template>
  <div class="mb-4 flex items-end justify-between gap-4">
    <div class="min-w-0">
      <h2 class="h-section text-white">{{ title }}</h2>
      <p v-if="subtitle" class="mt-1 text-sm font-semibold text-n56">{{ subtitle }}</p>
    </div>
    <div v-if="$slots.default" class="shrink-0">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ title: string; subtitle?: string }>()
</script>
