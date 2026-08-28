<template>
  <header class="sticky top-0 z-100 flex items-center gap-4 px-5 py-3.5 bg-gradient-to-b from-dark-800 to-[#0f0f19] border-b border-white/6 backdrop-blur-sm">
    <button
      class="w-9 h-9 bg-white/5 border border-white/10 rounded-xl flex items-center justify-center text-white/70 cursor-pointer transition-all hover:bg-white/10 hover:text-white hover:border-white/20 shrink-0"
      @click="handleBack"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M15 18l-6-6 6-6" />
      </svg>
    </button>

    <h1 class="flex-1 text-center text-[17px] font-bold text-white truncate m-0">
      {{ title }}
    </h1>

    <!-- Right slot: optional action button -->
    <div class="w-9 shrink-0 flex justify-end">
      <slot name="right" />
    </div>
  </header>
</template>

<script setup lang="ts">
const props = defineProps<{
  title: string
  back?: string
}>()

const router = useRouter()

const handleBack = () => {
  if (typeof window !== 'undefined' && window.history.state?.back) {
    router.back()
  } else if (props.back) {
    navigateTo(props.back)
  } else {
    router.back()
  }
}
</script>
