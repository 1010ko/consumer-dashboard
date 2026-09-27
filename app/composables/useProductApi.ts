import type {
  FavoriteReply,
  GetElementOptionsReply,
  ListConsumerCategoriesReply,
  ListConsumerProductsRequest,
  ListFavoritesReply,
  ListFavoritesRequest,
  ListRelatedProductsReply,
  OrderElementDescriptorReply,
} from '~/generated/api/consumer_bff.pb'
import type {
  ConsumerStoreCategory,
  ConsumerStoreProduct,
  ConsumerStoreProductListReply,
} from '~/types/store'
import {
  normalizeStoreCategory,
  normalizeStoreProductCard,
  normalizeStoreProductDetail,
  type StorefrontProductCard,
  type StorefrontProductDetail,
} from '~/utils/storefront-adapters'

type StoreProductListReply = Omit<ConsumerStoreProductListReply, 'items'> & {
  items: StorefrontProductCard[]
}

function unsupportedFeature(message: string, reason: string): Error & { reason: string; status: number } {
  const error = new Error(message) as Error & { reason: string; status: number }
  error.reason = reason
  error.status = 501
  return error
}

export function useProductApi() {
  const { get } = useApi()
  const storeContext = useStoreContext()
  const { t, locale } = useI18n()
  const categoryNamesByStore = useState<Record<string, Record<string, string>>>(
    'store-category-names',
    () => ({}),
  )

  function currentLocale(): string {
    return String(locale.value || 'zh-CN')
  }

  function currentCategoryNames(): Record<string, string> {
    return categoryNamesByStore.value[storeContext.requireStore().storeId] || {}
  }

  async function listProducts(
    params?: Partial<ListConsumerProductsRequest>,
  ): Promise<StoreProductListReply> {
    const reply = await get<ConsumerStoreProductListReply>(
      storeContext.apiPath('/products'),
      {
        keyword: params?.keyword || undefined,
        categoryId: params?.category || undefined,
        page: params?.page || 1,
        pageSize: params?.pageSize || 20,
      },
    )
    return {
      items: (reply.items ?? []).map(item =>
        normalizeStoreProductCard(item, currentLocale(), currentCategoryNames())),
      total: String(reply.total ?? '0'),
      page: Number(reply.page || params?.page || 1),
      pageSize: Number(reply.pageSize || params?.pageSize || 20),
    }
  }

  async function getProductDetail(storeProductId: string): Promise<StorefrontProductDetail> {
    const reply = await get<ConsumerStoreProduct>(
      storeContext.apiPath(`/products/${encodeURIComponent(storeProductId)}`),
    )
    return normalizeStoreProductDetail(reply, currentLocale(), currentCategoryNames())
  }

  async function listRelatedProducts(storeProductId: string): Promise<ListRelatedProductsReply> {
    const reply = await get<ConsumerStoreProductListReply>(
      storeContext.apiPath(`/products/${encodeURIComponent(storeProductId)}/related`),
    )
    return {
      items: (reply.items ?? []).map(item =>
        normalizeStoreProductCard(item, currentLocale(), currentCategoryNames())),
    }
  }

  function getOrderElementDescriptor(storeProductId: string): Promise<OrderElementDescriptorReply> {
    return get<OrderElementDescriptorReply>(
      storeContext.apiPath(`/products/${encodeURIComponent(storeProductId)}/order-elements`),
    )
  }

  function getElementOptions(
    storeProductId: string,
    storeSkuId: string,
    atomCode: string,
  ): Promise<GetElementOptionsReply> {
    if (!storeSkuId) {
      return Promise.reject(unsupportedFeature(
        t('storeContext.features.storeSkuRequired'),
        'STORE_SKU_REQUIRED',
      ))
    }
    return get<GetElementOptionsReply>(
      storeContext.apiPath(`/products/${encodeURIComponent(storeProductId)}/element-options`),
      { storeSkuId, atomCode },
    )
  }

  function addFavorite(_storeProductId: string): Promise<FavoriteReply> {
    return Promise.reject(unsupportedFeature(
      t('storeContext.features.favoritesUnavailable'),
      'STORE_FAVORITES_UNAVAILABLE',
    ))
  }

  function removeFavorite(_storeProductId: string): Promise<FavoriteReply> {
    return Promise.reject(unsupportedFeature(
      t('storeContext.features.favoritesUnavailable'),
      'STORE_FAVORITES_UNAVAILABLE',
    ))
  }

  function listFavorites(_params?: Partial<ListFavoritesRequest>): Promise<ListFavoritesReply> {
    return Promise.reject(unsupportedFeature(
      t('storeContext.features.favoritesUnavailable'),
      'STORE_FAVORITES_UNAVAILABLE',
    ))
  }

  async function listCategories(): Promise<ListConsumerCategoriesReply> {
    const reply = await get<{ items: ConsumerStoreCategory[] }>(storeContext.apiPath('/categories'))
    const items = (reply.items ?? []).map(item => normalizeStoreCategory(item, currentLocale()))
    const storeId = storeContext.requireStore().storeId
    categoryNamesByStore.value = {
      ...categoryNamesByStore.value,
      [storeId]: Object.fromEntries(items.map(item => [item.id, item.name])),
    }
    return { items }
  }

  return {
    listProducts,
    getProductDetail,
    listRelatedProducts,
    getOrderElementDescriptor,
    getElementOptions,
    addFavorite,
    removeFavorite,
    listFavorites,
    listCategories,
  }
}
