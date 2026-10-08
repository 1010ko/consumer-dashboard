<template>
  <div
    :class="[
      fullScreen
        ? 'fixed inset-0 z-50 flex flex-col items-center justify-center bg-bg/85 backdrop-blur-md'
        : 'flex min-h-[260px] w-full flex-col items-center justify-center py-12',
    ]"
    role="status"
    aria-live="polite"
  >
    <div class="relative flex items-center justify-center">
      <!-- Outer ambient glow -->
      <div class="absolute -inset-4 rounded-full bg-accent/15 blur-xl animate-pulse" />

      <!-- Rotating gradient ring -->
      <div class="size-16 rounded-full border-2 border-transparent border-t-accent border-r-lime/60 animate-spin" />

      <!-- Reverse secondary thin ring -->
      <div
        class="absolute size-12 rounded-full border border-transparent border-b-accent-hover/70 border-l-lime/40"
        style="animation: spin-reverse 1.2s linear infinite;"
      />

      <!-- Brand Logo / Center icon -->
      <div class="absolute flex items-center justify-center">
        <img
          v-if="storeLogo"
          :src="storeLogo"
          :alt="storeName"
          class="size-7 object-contain select-none transition-transform duration-300 hover:scale-105"
        />
        <UIcon v-else name="i-lucide-store" class="size-7" />
      </div>
    </div>

    <!-- Text / Description -->
    <div v-if="text || $slots.default" class="mt-4 flex flex-col items-center gap-1">
      <span class="text-sm font-semibold tracking-tight text-white/90">
        <slot>{{ text }}</slot>
      </span>
      <span v-if="subtext" class="text-xs text-n56">{{ subtext }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
const storeContext = useStoreContext()
const storeName = computed(() => storeContext.storeName.value)
const storeLogo = computed(() => storeContext.store.value?.branding.logoUrl || '')

withDefaults(
  defineProps<{
    fullScreen?: boolean
    text?: string
    subtext?: string
  }>(),
  {
    fullScreen: false,
    text: '',
    subtext: '',
  }
)
</script>

<style scoped>
@keyframes spin-reverse {
  from {
    transform: rotate(360deg);
  }
  to {
    transform: rotate(0deg);
  }
}
</style>
