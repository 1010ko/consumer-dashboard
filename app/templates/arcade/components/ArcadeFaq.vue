<template>
  <div class="flex flex-col">
    <div v-for="(item, i) in items" :key="i" class="border-b last:border-b-0" style="border-color: var(--ac-step-line)">
      <button
        type="button"
        class="flex w-full items-center gap-3 py-4 text-left"
        :aria-expanded="open === i"
        @click="open = open === i ? -1 : i"
      >
        <span class="flex-1 text-[15px] font-semibold leading-[22px]" style="color: var(--ac-step-ink)">{{ item.question }}</span>
        <span
          class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors duration-150"
          :style="open === i ? 'background: var(--color-accent); color: #fff' : 'background: #f3eefa; color: var(--ac-step-muted)'"
        >
          <UIcon
            name="i-lucide-chevron-down"
            class="transition-transform duration-200"
            :class="{ 'rotate-180': open === i }"
            style="width: 16px; height: 16px"
          />
        </span>
      </button>
      <div v-show="open === i" class="whitespace-pre-line pb-4 pr-10 text-sm leading-6" style="color: var(--ac-step-muted)">{{ item.answer }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
/** 白卡内的折叠问答（Codashop FAQ 习惯：整行可点、右侧圆形箭头）；默认展开第一条，与旧 FaqAccordion 一致。 */
defineProps<{ items: { question: string; answer: string }[] }>()
const open = ref(0)
</script>
