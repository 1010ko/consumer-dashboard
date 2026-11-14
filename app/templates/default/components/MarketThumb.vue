<template>
  <div class="relative shrink-0 overflow-hidden bg-surface-accented">
    <!-- 商品缩略图：无图、加载失败或 1×1 占位图时显示色块 + 名称首字。尺寸/圆角由父级 class 决定 -->
    <img
      v-if="src && !broken"
      ref="imgRef"
      :src="src"
      :alt="name"
      class="h-full w-full object-cover"
      @load="check"
      @error="broken = true"
    />
    <div v-else class="mk-fallback" :class="[`mk-fallback--${fallbackTone(name || '')}`, textClass]" aria-hidden="true">{{ initial }}</div>
  </div>
</template>

<script setup lang="ts">
import { fallbackTone } from '../theme'

const props = withDefaults(defineProps<{ src?: string, name?: string, textClass?: string }>(), {
  src: '',
  name: '',
  textClass: 'text-2xl',
})

const initial = computed(() => [...(props.name || '').trim()][0]?.toUpperCase() || '·')

const imgRef = ref<HTMLImageElement>()
const broken = ref(false)

/** 1×1 之类的占位图视同无图；complete 且宽度为 0 是加载失败 */
function check() {
  const img = imgRef.value
  if (img?.complete && img.naturalWidth <= 2) broken.value = true
}

watch(() => props.src, () => { broken.value = false })
// 服务端渲染的图可能在水合前就加载完（或失败）了，@load/@error 不会再触发，挂载后补查一次
onMounted(check)
</script>
