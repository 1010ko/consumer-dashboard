<template>
  <div class="relative shrink-0 overflow-hidden" style="background: var(--color-surface-accented)">
    <img v-if="src && !broken" ref="imgRef" :src="src" :alt="name" loading="lazy" class="h-full w-full object-cover" @load="check" @error="broken = true" />
    <div v-else class="ac-fallback" :class="[`ac-fallback--${fallbackTone(name || '')}`, textClass]" aria-hidden="true">{{ initial }}</div>
  </div>
</template>

<script setup lang="ts">
/** 商品缩略图：有图显示图，没图用深色调渐变 + 名称首字（色调按名称稳定选取）。尺寸、圆角由使用方传 class。 */
import { fallbackTone } from '../../default/theme'

const props = defineProps<{ src?: string, name?: string, textClass?: string }>()
const initial = computed(() => Array.from((props.name || '').trim())[0]?.toUpperCase() || '·')

const imgRef = ref<HTMLImageElement>()
const broken = ref(false)
/** 加载失败或 1×1 占位图视同无图；服务端渲染的图可能在水合前就加载完，挂载后补查一次 */
function check() {
  const img = imgRef.value
  if (img?.complete && img.naturalWidth <= 2) broken.value = true
}
watch(() => props.src, () => { broken.value = false })
onMounted(check)
</script>
