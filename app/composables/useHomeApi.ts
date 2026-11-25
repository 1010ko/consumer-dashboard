import type {
  GetHomepageRequest,
  GetSearchSuggestionsRequest,
  HomeProduct,
  HomepageReply,
  SearchSuggestionsReply,
} from '~/generated/v1/consumer_bff.pb'
import type { StoreHomepageReply } from '~/types/store'
import type { StorefrontHomepageSection } from '~/utils/storefront-adapters'
import {
  StorefrontContractError,
  homepageBanners,
  homepageProductIds,
  homepageSectionBase,
  parseStoreHomepageBlocks,
  productCardToHomeProduct,
} from '~/utils/storefront-adapters'

export function useHomeApi() {
  const { get } = useApi()
  const storeContext = useStoreContext()
  const productApi = useProductApi()
  const { locale } = useI18n()

  async function getHomepage(
    _payload?: GetHomepageRequest,
  ): Promise<Omit<HomepageReply, 'sections'> & { sections: StorefrontHomepageSection[] }> {
    const reply = await get<StoreHomepageReply>(storeContext.apiPath('/homepage'))
    const currentStore = storeContext.requireStore()
    if (!reply?.context || reply.context.storeId !== currentStore.storeId) {
      throw new StorefrontContractError(
        'STORE_HOMEPAGE_INVALID_RESPONSE',
        'Store homepage context does not match the resolved store',
      )
    }
    if (!Number.isInteger(reply.schemaVersion) || reply.schemaVersion <= 0) {
      throw new StorefrontContractError(
        'STORE_HOMEPAGE_INVALID_RESPONSE',
        'Store homepage schemaVersion is invalid',
      )
    }

    const blocks = parseStoreHomepageBlocks(reply.blocksJson)
    const productBlocks = blocks.filter(block => block.type === 'PRODUCT_LIST')
    const productIds = [...new Set(productBlocks.flatMap(homepageProductIds))]
    // 首页引用的商品被下架、平台下架或授权失效时详情接口拒绝返回，跳过它而不是让整个首页失败；
    // 引用不属于本店或已删除的商品由服务端在返回首页时校验
    const unavailableIds = new Set<string>()
    const products = (await Promise.all(productIds.map(id => productApi.getProductDetail(id).catch((error) => {
      if (error?.reason !== 'STORE_PRODUCT_UNAVAILABLE' && error?.reason !== 'PRODUCT_NOT_FOUND') throw error
      unavailableIds.add(id)
      return null
    })))).flatMap(product => product ? [product] : [])
    const productById = new Map(products.map(product => [
      product.storeProductId,
      productCardToHomeProduct({
        productId: product.storeProductId,
        storeProductId: product.storeProductId,
        platformProductId: product.platformProductId,
        categoryId: product.categoryId,
        name: product.name,
        coverImageUrl: product.coverImageUrl,
        priceAmount: product.skus.find(sku => sku.available)?.priceAmount || product.skus[0]?.priceAmount || '0',
        priceCurrency: product.skus.find(sku => sku.available)?.priceCurrency || product.skus[0]?.priceCurrency || 'USD',
        category: product.category,
        tags: [],
        soldOut: !product.available,
        salesCount: '0',
        unavailableReasons: product.unavailableReasons,
      }),
    ]))

    const sections: StorefrontHomepageSection[] = blocks.flatMap(block => {
      if (block.type === 'BANNER' || block.type === 'CATEGORY_SHORTCUTS' || block.type === 'COUPON') return []
      const base = homepageSectionBase(block, String(locale.value || 'zh-CN'))
      if (block.type === 'PRODUCT_LIST') {
        const allIds = homepageProductIds(block)
        const ids = allIds.filter(id => !unavailableIds.has(id))
        if (allIds.length && !ids.length) return []
        const blockProducts = ids
          .map(id => productById.get(id))
          .filter((product): product is HomeProduct & { storeProductId: string } => !!product)
        if (blockProducts.length !== ids.length) {
          throw new StorefrontContractError(
            'STORE_HOMEPAGE_INVALID_CONFIG',
            `Store homepage section ${base.sectionId} references an unavailable product`,
          )
        }
        return [{
          ...base,
          sectionType: 'PRODUCT_LIST',
          activityUrl: '',
          customContent: '',
          productCount: blockProducts.length,
          products: blockProducts,
        }]
      }
      if (block.type === 'ACTIVITY_ENTRY') {
        return [{
          ...base,
          sectionType: 'ACTIVITY_ENTRY',
          customContent: '',
          productCount: 0,
          products: [],
        }]
      }
      return [{
        ...base,
        sectionType: 'CUSTOM',
        activityUrl: '',
        productCount: 0,
        products: [],
      }]
    })

    return {
      banners: blocks
        .filter(block => block.type === 'BANNER')
        .flatMap(block => homepageBanners(block, String(locale.value || 'zh-CN'))),
      sections,
    }
  }

  function getSearchSuggestions(payload?: GetSearchSuggestionsRequest): Promise<SearchSuggestionsReply> {
    return get<SearchSuggestionsReply>(
      storeContext.apiPath('/homepage/search-suggestions'),
      payload as Record<string, any>,
    )
  }

  return { getHomepage, getSearchSuggestions }
}
