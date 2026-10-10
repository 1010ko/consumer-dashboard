import { storeSkuIdOf } from '~/utils/store-context'

interface CheckoutItem {
  name: string
  spec: string
  image: string
  priceAmount: number
  priceCurrency: string
  quantity: number
}

/**
 * 下单确认：按 query 的 storeProductId / storeSkuId / quantity 取商品，服务端渲染。
 * useAsyncData 必须是最后一个 await（之后组件实例上下文已丢失）。
 */
export async function useOrderConfirmPage() {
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

  const vm = reactive({ loading, item })

  await useAsyncData(
    `store-checkout:${storeContext.store.value?.storeId || 'missing'}:${String(route.query.storeProductId || '')}`,
    async () => {
      await load()
      return true
    },
  )

  return vm
}

export type OrderConfirmPageVM = Awaited<ReturnType<typeof useOrderConfirmPage>>
