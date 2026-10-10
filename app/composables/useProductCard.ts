import { formatMoney } from '~/utils/money'
import { storeProductIdOf } from '~/utils/store-context'

export interface ProductCardData {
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

/**
 * 商品卡片共享逻辑：详情链接、价格换算、封面缓存（详情页首屏用）。卡片长什么样归各模板。
 * major：priceAmount 已是主单位（首页板块）还是最小单位（商品列表）。
 */
export function useProductCard(props: { product: ProductCardData, major?: boolean }) {
  const storeContext = useStoreContext()
  const productImageCache = useProductImageCache()
  const storeProductId = computed(() => storeProductIdOf(props.product))
  const to = computed(() => storeContext.path(`/product-detail/${storeProductId.value}`))

  function cacheCover() {
    productImageCache.remember(storeProductId.value, props.product.coverImageUrl)
  }

  onMounted(cacheCover)

  const price = computed(() => {
    const raw = String(props.product.priceAmount ?? '0')
    const minor = props.major || raw.includes('.') ? Math.round(Number(raw) * 100) : Number(raw)
    return formatMoney(minor, props.product.priceCurrency || 'USD')
  })

  return { storeProductId, to, price, cacheCover }
}
