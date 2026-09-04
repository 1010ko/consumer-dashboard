<template>
  <div class="flex flex-col gap-2">
    <div
      v-for="(item, i) in items"
      :key="i"
      class="rounded-xl bg-n4 ring-1 ring-inset ring-n8 transition-colors"
      :class="{ 'bg-n8': open === i }"
    >
      <button
        class="flex w-full items-center gap-3 px-4 py-3.5 text-left"
        :aria-expanded="open === i"
        @click="open = open === i ? -1 : i"
      >
        <span class="flex-1 text-sm font-bold tracking-tight text-white desk:text-base">{{ item.question }}</span>
        <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-n8 text-n72">
          <UIcon name="i-lucide-chevron-down" class="size-4 transition-transform duration-150" :class="{ 'rotate-180': open === i }" />
        </span>
      </button>
      <div v-show="open === i" class="px-4 pb-4 text-sm font-medium leading-6 text-n72">
        {{ item.answer }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ items: { question: string; answer: string }[] }>()
const open = ref(0)
</script>
