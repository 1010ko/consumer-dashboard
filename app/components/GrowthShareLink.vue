<template>
  <div>
    <div class="label">{{ title }}</div>
    <div class="flex items-center gap-2">
      <div class="surface min-w-0 flex-1 truncate px-3 py-2.5 text-sm font-medium text-fg select-all">{{ url }}</div>
      <button type="button" class="btn btn--filled btn--sm shrink-0" @click="copy">
        <UIcon name="i-lucide-copy" class="size-4" />
        {{ $t('common.copy') }}
      </button>
    </div>
    <p v-if="hint" class="mt-1.5 text-xs font-medium text-n56">{{ hint }}</p>
  </div>
</template>

<script setup lang="ts">
/** 推广 / 招募链接 + 复制按钮（分销、代理共用）。 */
const props = defineProps<{ title: string, url: string, hint?: string }>()

const { t } = useI18n()
const toast = useToast()

// navigator.clipboard 只在安全上下文（HTTPS 或 localhost）里存在；http 下退回 execCommand('copy')
async function copy() {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(props.url)
    } else {
      const ta = document.createElement('textarea')
      ta.value = props.url
      ta.setAttribute('readonly', '')
      ta.style.position = 'fixed'
      ta.style.top = '-9999px'
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(ta)
      if (!ok) throw new Error('execCommand copy failed')
    }
    toast.add({ title: t('common.copied'), color: 'success', icon: 'i-lucide-circle-check' })
  } catch {
    toast.add({ title: t('common.copyFailed'), color: 'error' })
  }
}
</script>
