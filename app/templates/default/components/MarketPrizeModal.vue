<template>
  <Transition name="mk-prize">
    <div v-if="open" class="mk-prize fixed inset-0 z-50 flex items-center justify-center p-4" style="background: rgb(22 24 29 / 0.5)">
      <div role="dialog" aria-modal="true" :aria-label="title" class="mk-prize__panel relative w-full max-w-sm overflow-hidden rounded-xl bg-white p-6 text-center shadow-2xl">
        <div class="pointer-events-none absolute inset-x-0 top-0 h-28" style="background: var(--mk-grad-soft)" aria-hidden="true" />

        <span class="mk-grad-badge relative mx-auto mt-2 h-16 w-16">
          <UIcon name="i-lucide-gift" style="width: 32px; height: 32px" />
        </span>

        <h3 class="relative mt-4 text-xl font-semibold leading-7 text-fg">{{ title }}</h3>

        <div class="relative mt-3 rounded-lg bg-n2 p-3.5 ring-1 ring-inset ring-n8">
          <p class="text-base font-semibold text-accent-pressed">{{ prizeName }}</p>
          <p class="mt-1 text-[13px] text-n56">{{ notice }}</p>
        </div>

        <div class="relative mt-6 flex flex-col gap-2">
          <NuxtLink :to="to" class="btn btn--filled btn--md h-11 w-full rounded-lg no-underline" @click="$emit('close')">
            {{ viewLabel }}
          </NuxtLink>
          <button v-if="againLabel" type="button" class="btn btn--outline btn--md h-11 w-full rounded-lg" @click="$emit('again')">
            {{ againLabel }}
          </button>
          <button type="button" class="btn btn--ghost btn--md h-11 w-full rounded-lg" @click="$emit('close')">
            {{ closeLabel }}
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'

/** 抽奖类活动的中奖弹窗：浅色白卡，主按钮去权益，次按钮再抽一次（有次数时）。 */
defineProps<{
  open: boolean
  title: string
  prizeName: string
  notice: string
  to: RouteLocationRaw
  viewLabel: string
  againLabel?: string
  closeLabel: string
}>()
defineEmits<{ close: [], again: [] }>()
</script>

<style scoped>
/* 进场：遮罩淡入，卡片从 0.96 缩放淡入（ease-out）；退场更快 */
.mk-prize-enter-active { transition: opacity 200ms var(--mk-ease-out); }
.mk-prize-leave-active { transition: opacity 150ms ease; }
.mk-prize-enter-from, .mk-prize-leave-to { opacity: 0; }
.mk-prize-enter-active .mk-prize__panel { transition: transform 260ms var(--mk-ease-out); }
.mk-prize-enter-from .mk-prize__panel { transform: scale(0.96) translateY(8px); }

@media (prefers-reduced-motion: reduce) {
  .mk-prize-enter-from .mk-prize__panel { transform: none; }
}
</style>
