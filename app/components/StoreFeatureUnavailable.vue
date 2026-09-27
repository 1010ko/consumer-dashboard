<template>
  <div class="card flex flex-col items-center justify-center px-5 py-14 text-center">
    <span class="mb-4 flex size-12 items-center justify-center rounded-xl bg-yellow/10 text-yellow">
      <UIcon name="i-lucide-construction" class="size-6" />
    </span>
    <h2 class="text-lg font-extrabold text-white">{{ title }}</h2>
    <p class="mt-2 max-w-lg text-sm font-medium leading-6 text-n56">{{ description }}</p>
    <NuxtLink
      v-if="backTo"
      :to="storeContext.path(backTo)"
      class="btn btn--tonal btn--md mt-6 no-underline"
    >
      {{ backLabel || $t('common.back') }}
    </NuxtLink>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  title: string
  description: string
  backTo?: string
  backLabel?: string
}>()

const storeContext = useStoreContext()
</script>
