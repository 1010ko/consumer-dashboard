<template>
  <Transition name="pwa-toast">
    <div
      v-if="$pwa?.needRefresh"
      role="alert"
      class="fixed bottom-6 right-6 z-50 flex max-w-md items-center gap-3 rounded-2xl border border-n12 bg-n8/95 p-4 shadow-2xl backdrop-blur-md"
    >
      <div class="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent-16 text-accent">
        <UIcon name="i-lucide-refresh-cw" class="size-4 animate-spin" />
      </div>
      <div class="min-w-0 flex-1">
        <p class="text-sm font-bold text-white">{{ $t('install.updateAvailable') }}</p>
        <p class="text-xs text-n56">{{ $t('install.updateDesc') }}</p>
      </div>
      <div class="flex items-center gap-2">
        <button
          type="button"
          class="btn btn--filled btn--sm whitespace-nowrap"
          @click="$pwa.updateServiceWorker(true)"
        >
          {{ $t('install.updateBtn') }}
        </button>
        <button
          type="button"
          class="flex size-7 items-center justify-center rounded-lg text-n56 transition-colors hover:bg-n12 hover:text-white"
          :aria-label="$t('common.close')"
          @click="$pwa.cancelPrompt()"
        >
          <UIcon name="i-lucide-x" class="size-4" />
        </button>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
const { $pwa } = useNuxtApp()
</script>

<style scoped>
.pwa-toast-enter-active,
.pwa-toast-leave-active {
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}
.pwa-toast-enter-from,
.pwa-toast-leave-to {
  opacity: 0;
  transform: translateY(12px) scale(0.95);
}
</style>
