<template>
  <div>
    <PageHeader :title="$t('orderConfirm.title')" back="/products" />

    <div v-if="loading" class="grid gap-4 desk:grid-cols-[1fr_360px]">
      <div class="skeleton h-36" />
      <div class="skeleton h-60" />
    </div>

    <div v-else-if="!item" class="card flex flex-col items-center justify-center px-4 py-16 text-center">
      <UIcon name="i-lucide-shopping-cart" class="mb-3 size-8 text-n32" />
      <div class="text-sm font-bold text-white">{{ $t('common.noData') }}</div>
      <NuxtLink :to="storeContext.path('/products')" class="btn btn--tonal btn--sm mt-5 no-underline">
        {{ $t('orders.goShopping') }}
      </NuxtLink>
    </div>

    <div v-else class="grid gap-4 desk:grid-cols-[1fr_360px] desk:items-start">
      <div class="flex flex-col gap-4">
        <div class="card flex gap-4 p-4">
          <img
            v-if="item.image"
            :src="item.image"
            :alt="item.name"
            class="h-20 w-20 shrink-0 rounded-md object-cover"
          />
          <div v-else class="surface flex h-20 w-20 shrink-0 items-center justify-center rounded-md text-n32">
            <UIcon name="i-lucide-package" class="size-7" />
          </div>
          <div class="min-w-0 flex-1">
            <div class="truncate text-sm font-bold tracking-tight text-white">{{ item.name }}</div>
            <div class="mt-1 text-xs font-semibold text-n56">{{ item.spec }}</div>
            <div class="mt-3 flex items-baseline justify-between gap-3">
              <span class="text-xs font-semibold text-n56">{{ $t('common.qty') }} ×{{ item.quantity }}</span>
              <span class="text-base font-extrabold tabular-nums text-white">
                {{ formatMoney(item.priceAmount * item.quantity, item.priceCurrency) }}
              </span>
            </div>
          </div>
        </div>

        <StoreFeatureUnavailable
          :title="$t('storeContext.features.checkoutUnavailableTitle')"
          :description="$t('storeContext.features.checkoutUnavailable')"
          back-to="/products"
          :back-label="$t('orders.goShopping')"
        />
      </div>

      <aside class="card p-5 desk:sticky desk:top-20">
        <h2 class="h-card mb-4 text-white">{{ $t('orderConfirm.feeDetailTitle') }}</h2>
        <div class="flex items-center justify-between">
          <span class="text-sm font-semibold text-n56">{{ $t('orderConfirm.productTotal') }}</span>
          <span class="text-2xl font-extrabold tabular-nums text-white">
            {{ formatMoney(item.priceAmount * item.quantity, item.priceCurrency) }}
          </span>
        </div>
        <button type="button" class="btn btn--filled btn--lg mt-5 w-full" disabled>
          {{ $t('storeContext.features.checkoutUnavailableButton') }}
        </button>
        <p class="mt-3 text-center text-xs font-semibold leading-5 text-n56">
          {{ $t('apiErrors.STORE_CHECKOUT_NOT_AVAILABLE') }}
        </p>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { formatMoney } from '~/utils/money'
import { storeSkuIdOf } from '~/utils/store-context'

interface CheckoutItem {
  name: string
  spec: string
  image: string
  priceAmount: number
  priceCurrency: string
  quantity: number
}

const { t } = useI18n()
const route = useRoute()
const productApi = useProductApi()
const storeContext = useStoreContext()
const loading = ref(true)
const item = ref<CheckoutItem | null>(null)

function quantity(value: unknown): number {
  return Math.max(1, Math.floor(Number(value) || 1))
}

async function load() {
  loading.value = true
  item.value = null
  const storeProductId = String(route.query.storeProductId || '')
  const requestedStoreSkuId = String(route.query.storeSkuId || '')
  if (!storeProductId) {
    loading.value = false
    return
  }

  try {
    const product = await productApi.getProductDetail(storeProductId)
    const sku = product.skus.find(candidate => storeSkuIdOf(candidate) === requestedStoreSkuId)
      || product.skus.find(candidate => candidate.available)
      || product.skus[0]
    if (!sku) return
    item.value = {
      name: product.name,
      spec: sku.specName || t('common.standardSpec'),
      image: product.coverImageUrl,
      priceAmount: Number(sku.priceAmount || 0),
      priceCurrency: sku.priceCurrency || 'USD',
      quantity: quantity(route.query.quantity),
    }
  } finally {
    loading.value = false
  }
}

await useAsyncData(
  `store-checkout:${storeContext.store.value?.storeId || 'missing'}:${String(route.query.storeProductId || '')}`,
  async () => {
    await load()
    return true
  },
)
</script>
