<template>
  <div class="mb-5 flex items-center gap-3">
    <button
      type="button"
      class="ac-btn ac-btn--ghost h-10 w-10 shrink-0 p-0"
      :aria-label="$t('common.back')"
      @click="handleBack"
    >
      <UIcon name="i-lucide-chevron-left" style="width: 22px; height: 22px" />
    </button>
    <div class="min-w-0 flex-1">
      <h1 class="truncate text-xl font-bold leading-7 text-fg tab:text-2xl tab:leading-8">{{ title }}</h1>
      <p v-if="subtitle" class="mt-0.5 truncate text-sm text-secondary">{{ subtitle }}</p>
    </div>
    <div v-if="$slots.right" class="flex shrink-0 items-center gap-2">
      <slot name="right" />
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * arcade 页面标题：返回按钮 + 标题（Codashop 的账户页是「‹ 标题」式，不用面包屑）。
 * 返回按钮的 aria-label 沿用旧 PageHeader 的 common.back，e2e 按「返回」定位的动作不受影响。
 */
const props = defineProps<{ title: string, subtitle?: string, back?: string }>()

const router = useRouter()
const storeContext = useStoreContext()

function handleBack() {
  if (typeof window !== 'undefined' && window.history.state?.back) router.back()
  else navigateTo(storeContext.path(props.back || '/'))
}
</script>
