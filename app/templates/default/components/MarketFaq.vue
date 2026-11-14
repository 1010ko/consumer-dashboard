<template>
  <div class="divide-y divide-n8">
    <div v-for="(item, i) in items" :key="i">
      <button
        type="button"
        class="flex w-full items-center gap-3 py-4 text-left"
        :aria-expanded="open === i"
        @click="open = open === i ? -1 : i"
      >
        <span class="flex-1 text-[15px] font-medium leading-[22px] text-fg">{{ item.question }}</span>
        <UIcon
          name="i-lucide-chevron-down"
          class="shrink-0 text-n56 transition-transform duration-200"
          :class="{ 'rotate-180': open === i }"
          style="width: 18px; height: 18px"
        />
      </button>
      <div v-show="open === i" class="whitespace-pre-line pb-4 pr-8 text-sm leading-[22px] text-n72">{{ item.answer }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
/** 浅色折叠问答：行间细分隔线，点击标题展开；默认展开第一条（与旧 FaqAccordion 行为一致）。 */
defineProps<{ items: { question: string; answer: string }[] }>()
const open = ref(0)
</script>
