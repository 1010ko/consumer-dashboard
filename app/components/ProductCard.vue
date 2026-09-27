<template>
  <NuxtLink
    :to="storeContext.path(`/product-detail/${storeProductId}`)"
    class="card card--hover group flex flex-col overflow-hidden no-underline"
    @click="cacheCover"
  >
    <div class="relative aspect-square overflow-hidden bg-n4">
      <img
        v-if="product.coverImageUrl"
        :src="product.coverImageUrl"
        :alt="product.name"
        loading="lazy"
        class="h-full w-full object-cover"
      />
      <div v-else class="flex h-full w-full items-center justify-center text-n32">
        <UIcon name="i-lucide-image" class="size-8" />
      </div>
      <span v-if="product.tags?.length" class="badge absolute left-2 top-2 bg-accent text-ink">{{ product.tags[0] }}</span>
      <span v-if="product.soldOut" class="badge badge--neutral absolute right-2 top-2">{{ $t('common.soldOut') }}</span>
    </div>
    <div class="flex flex-1 flex-col gap-1 px-3.5 py-3">
      <div class="line-clamp-2 text-sm font-bold leading-5 tracking-tight text-white">{{ product.name }}</div>
      <div class="text-xs font-semibold text-n56">{{ product.category }}</div>
      <div class="mt-auto flex items-baseline gap-1 pt-1">
        <span v-if="showFrom && !suffixFrom" class="text-[11px] font-semibold text-n56">{{ $t('products.from') }}</span>
        <span class="text-base font-extrabold tracking-tight text-white tabular-nums">{{ price }}</span>
        <span v-if="showFrom && suffixFrom" class="text-[11px] font-semibold text-n56">{{ $t('products.from') }}</span>
      </div>
    </div>
  </NuxtLink>
</template>

<script setup lang="ts">
import { formatMoney } from '~/utils/money'
import { storeProductIdOf } from '~/utils/store-context'

const props = withDefaults(defineProps<{
  product: {
    productId?: string
    storeProductId?: string
    name: string
    coverImageUrl?: string
    priceAmount: string | number
    priceCurrency?: string
    category?: string
    tags?: string[]
    soldOut?: boolean
  }
  /** priceAmount already in major units (home sections) vs minor units (product list). */
  major?: boolean
  showFrom?: boolean
}>(), { major: false, showFrom: true })

const { locale } = useI18n()
const storeContext = useStoreContext()
const productImageCache = useProductImageCache()
const suffixFrom = computed(() => locale.value.startsWith('zh'))
const storeProductId = computed(() => storeProductIdOf(props.product))

function cacheCover() {
  productImageCache.remember(storeProductId.value, props.product.coverImageUrl)
}

onMounted(cacheCover)

const price = computed(() => {
  const raw = String(props.product.priceAmount ?? '0')
  const minor = props.major || raw.includes('.') ? Math.round(Number(raw) * 100) : Number(raw)
  return formatMoney(minor, props.product.priceCurrency || 'USD')
})
</script>
