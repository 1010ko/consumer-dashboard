<template>
  <NuxtLink :to="to" class="ac-tile group" @click="cacheCover">
    <div class="ac-tile__art">
      <img
        v-if="product.coverImageUrl && !coverBroken"
        ref="coverRef"
        :src="product.coverImageUrl"
        :alt="product.name"
        loading="lazy"
        class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        @load="checkCover"
        @error="coverBroken = true"
      />
      <div v-else class="ac-fallback text-[40px]" :class="`ac-fallback--${fallbackTone(product.name || '')}`" aria-hidden="true">
        {{ Array.from((product.name || '').trim())[0]?.toUpperCase() || '·' }}
      </div>
      <span v-if="product.tags?.length" class="badge absolute left-2 top-2 bg-accent text-white">{{ product.tags[0] }}</span>
      <span v-if="product.soldOut" class="badge badge--neutral absolute right-2 top-2">{{ $t('common.soldOut') }}</span>
      <svg class="ac-tile__wave" viewBox="0 0 120 12" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 7 C10 1 20 1 30 6 S50 12 60 6 S80 0 90 6 S110 12 120 5 V12 H0 Z" fill="currentColor" />
      </svg>
    </div>
    <div class="ac-tile__name">{{ product.name }}</div>
  </NuxtLink>
</template>

<script setup lang="ts">
import type { ProductCardData } from '~/composables/useProductCard'
import { fallbackTone } from '../../default/theme'

const props = defineProps<{ product: ProductCardData, major?: boolean }>()
const { to, cacheCover } = useProductCard(props)

const coverRef = ref<HTMLImageElement>()
const coverBroken = ref(false)

/** 无图、加载失败或 1×1 占位图时显示色块 + 首字；服务端渲染的图可能在水合前就加载完，挂载后补查一次 */
function checkCover() {
  const img = coverRef.value
  if (img?.complete && img.naturalWidth <= 2) coverBroken.value = true
}
onMounted(checkCover)
</script>
