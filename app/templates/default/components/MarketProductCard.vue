<template>
  <NuxtLink :to="to" class="mk-card group" @click="cacheCover">
    <div class="mk-card__art">
      <img
        v-if="product.coverImageUrl && !coverBroken"
        ref="coverRef"
        :src="product.coverImageUrl"
        :alt="product.name"
        loading="lazy"
        class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
        @load="checkCover"
        @error="coverBroken = true"
      />
      <!-- 无图、加载失败或是占位小图时：色块 + 名称首字 -->
      <div v-else class="mk-fallback text-3xl" :class="`mk-fallback--${fallbackTone(product.name || '')}`" aria-hidden="true">{{ initial }}</div>
      <span v-if="product.tags?.length" class="badge absolute left-2 top-2 bg-accent text-ink">{{ product.tags[0] }}</span>
      <span v-if="product.soldOut" class="badge badge--neutral absolute right-2 top-2 bg-white/90">{{ $t('common.soldOut') }}</span>
    </div>
    <div class="flex flex-1 flex-col gap-1 px-2.5 pb-2.5 pt-2">
      <div class="mk-card__name">{{ product.name }}</div>
      <div class="mt-auto flex items-baseline gap-1">
        <span v-if="showFrom && !suffixFrom" class="text-xs text-n56">{{ $t('products.from') }}</span>
        <span class="mk-price text-sm tab:text-base">{{ price }}</span>
        <span v-if="showFrom && suffixFrom" class="text-xs text-n56">{{ $t('products.from') }}</span>
      </div>
    </div>
  </NuxtLink>
</template>

<script setup lang="ts">
import type { ProductCardData } from '~/composables/useProductCard'
import { fallbackTone } from '../theme'

const props = withDefaults(defineProps<{
  product: ProductCardData
  /** priceAmount already in major units (home sections) vs minor units (product list). */
  major?: boolean
  showFrom?: boolean
}>(), { major: false, showFrom: true })

const { locale } = useI18n()
const suffixFrom = computed(() => locale.value.startsWith('zh'))
const { to, price, cacheCover } = useProductCard(props)

const initial = computed(() => [...(props.product.name || '').trim()][0]?.toUpperCase() || '·')

const coverRef = ref<HTMLImageElement>()
const coverBroken = ref(false)

/** 1×1 之类的占位图视同无图；complete 且宽度为 0 是加载失败 */
function checkCover() {
  const img = coverRef.value
  if (img?.complete && img.naturalWidth <= 2) coverBroken.value = true
}

// 服务端渲染的图可能在水合前就加载完（或失败）了，@load/@error 不会再触发，挂载后补查一次
onMounted(checkCover)
</script>
