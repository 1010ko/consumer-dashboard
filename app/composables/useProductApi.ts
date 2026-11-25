import type {
  GetElementOptionsReply,
  ListConsumerCategoriesReply,
  ListConsumerProductsRequest,
  ListRelatedProductsReply,
  OrderElementDescriptorReply,
} from '~/generated/v1/consumer_bff.pb'
import type {
  ConsumerStoreSupplierReply,
} from '~/generated/v1/consumer_store.pb'
import type {
  ConsumerStoreCategory,
  ConsumerStoreProduct,
  ConsumerStoreProductListReply,
  StoreMutationReply,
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
  const { get, post, del } = useApi()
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
        sort: params?.sort && params.sort !== 'default' ? params.sort : undefined,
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

  /** 收藏 / 足迹等列表页不经过分类页，分类名可能还没取过；先取一次再转卡片，取不到就显示分类 id。 */
  async function normalizeCards(items: ConsumerStoreProduct[]): Promise<StorefrontProductCard[]> {
    if (items.length && !Object.keys(currentCategoryNames()).length) {
      await listCategories().catch(() => null)
    }
    return items.map(item => normalizeStoreProductCard(item, currentLocale(), currentCategoryNames()))
  }

  /** 收藏对象是本商城的商品（按商城隔离）。 */
  function addFavorite(storeProductId: string): Promise<StoreMutationReply> {
    return post<StoreMutationReply>(
      storeContext.apiPath(`/products/${encodeURIComponent(storeProductId)}/favorites`),
      {},
    )
  }

  function removeFavorite(storeProductId: string): Promise<StoreMutationReply> {
    return del<StoreMutationReply>(
      storeContext.apiPath(`/products/${encodeURIComponent(storeProductId)}/favorites`),
    )
  }

  async function clearFavorites(): Promise<void> {
    const reply = await del<StoreMutationReply>(storeContext.apiPath('/favorites/all'))
    if (!reply?.success) throw new Error(t('common.actionFailed'))
  }

  async function listFavorites(params?: { page?: number, pageSize?: number }): Promise<StoreProductListReply> {
    const reply = await get<ConsumerStoreProductListReply>(storeContext.apiPath('/favorites'), {
      page: params?.page || 1,
      pageSize: params?.pageSize || 20,
    })
    return {
      items: await normalizeCards(reply.items ?? []),
      total: String(reply.total ?? '0'),
      page: Number(reply.page || params?.page || 1),
      pageSize: Number(reply.pageSize || params?.pageSize || 20),
    }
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

  function getStoreSupplier(supplierId: string): Promise<ConsumerStoreSupplierReply> {
    return get<ConsumerStoreSupplierReply>(
      storeContext.apiPath(`/suppliers/${encodeURIComponent(supplierId)}`),
    )
  }

  async function listStoreSupplierProducts(
    supplierId: string,
    params?: {
      categoryId?: string
      keyword?: string
      sort?: string
      page?: number
      pageSize?: number
    },
  ): Promise<StoreProductListReply> {
    const reply = await get<ConsumerStoreProductListReply>(
      storeContext.apiPath(`/suppliers/${encodeURIComponent(supplierId)}/products`),
      {
        categoryId: params?.categoryId || undefined,
        keyword: params?.keyword || undefined,
        sort: params?.sort && params.sort !== 'default' ? params.sort : undefined,
        page: params?.page || 1,
        pageSize: params?.pageSize || 20,
      },
    )
    return {
      items: await normalizeCards(reply.items ?? []),
      total: String(reply.total ?? '0'),
      page: Number(reply.page || params?.page || 1),
      pageSize: Number(reply.pageSize || params?.pageSize || 20),
    }
  }

  return {
    listProducts,
    getProductDetail,
    listRelatedProducts,
    getOrderElementDescriptor,
    getElementOptions,
    addFavorite,
    removeFavorite,
    clearFavorites,
    listFavorites,
    listCategories,
    normalizeCards,
    getStoreSupplier,
    listStoreSupplierProducts,
  }
}
