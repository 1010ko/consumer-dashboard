<template>
  <div class="mb-4 flex items-center gap-2 min-[360px]:gap-2.5 tab:mb-5">
    <button
      class="btn btn--tonal btn--icon h-9 w-9 rounded-lg"
      :aria-label="$t('common.back')"
      @click="handleBack"
    >
      <UIcon name="i-lucide-chevron-left" class="size-5" />
    </button>
    <div class="min-w-0 flex-1">
      <h1 class="truncate text-lg font-extrabold tracking-tighter text-white min-[360px]:text-xl desk:text-2xl">{{ title }}</h1>
      <p v-if="subtitle" class="mt-0.5 truncate text-sm font-semibold text-n56">{{ subtitle }}</p>
    </div>
    <div class="flex shrink-0 items-center gap-2">
      <slot name="right" />
    </div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  title: string
  subtitle?: string
  back?: string
}>()

const router = useRouter()
const storeContext = useStoreContext()

const handleBack = () => {
  if (typeof window !== 'undefined' && window.history.state?.back) {
    router.back()
  } else if (props.back) {
    navigateTo(storeContext.path(props.back))
  } else {
    router.back()
  }
}
</script>
