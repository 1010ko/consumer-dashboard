import type { BannerItem, FaqItem } from '~/generated/api/consumer_bff.pb'
import type { StorefrontHomepageSection } from '~/utils/storefront-adapters'
import { storeProductIdOf } from '~/utils/store-context'

/**
 * 首页数据：轮播、商品板块、FAQ。展示（轮播节奏、Hero 配图、卖点文案）归模板视图。
 *
 * 注意：useAsyncData 必须是最后一个 await —— 普通 async 函数里 await 之后组件实例上下文就丢了，
 * 之后再调 composable / 注册 watch 会脱离页面生命周期。
 */
export async function useHomePage() {
  const { t } = useI18n()
  const homeApi = useHomeApi()
  const productApi = useProductApi()
  const faqApi = useFaqApi()
  const storeContext = useStoreContext()

  /**
   * 首页数据一律用 useState 而不是 ref —— 服务端渲染时取到的值要能进 payload
   * 带给客户端。用普通 ref 的话客户端 hydration 拿到的是初始空值，会跟服务端渲染
   * 出来的 DOM 对不上（hydration mismatch），还得在浏览器里再请求一次。
   */
  const loading = useState('home-loading', () => true)
  const banners = useState<BannerItem[]>('home-banners', () => [])
  const productSections = useState<StorefrontHomepageSection[]>('home-sections', () => [])
  const faqItems = useState<FaqItem[]>('home-faq', () => [])
  const homeError = useState('home-error', () => '')

  function storeAwareActivityUrl(url: string): string {
    return url.startsWith('/') ? storeContext.path(url) : url
  }

  async function load() {
    loading.value = true
    homeError.value = ''
    banners.value = []
    productSections.value = []
    const [home, faq] = await Promise.allSettled([
      homeApi.getHomepage(),
      faqApi.getFaq(),
    ])

    if (home.status === 'fulfilled') {
      // 商户编辑器按位置写 sortOrder（0、1、2…），升序展示；缺省时解析层已回落到数组下标
      banners.value = [...(home.value.banners ?? [])].sort((a, b) => a.sortOrder - b.sortOrder)
      productSections.value = [...(home.value.sections ?? [])].sort((a, b) => a.sortOrder - b.sortOrder)
    } else {
      const error = home.reason as Error & { reason?: string }
      homeError.value = error.reason
        ? t(`apiErrors.${error.reason}`)
        : error.message || t('storeContext.features.homepageInvalid')
    }
    if (faq.status === 'fulfilled') faqItems.value = (faq.value.items ?? []).slice(0, 5)

    // A valid empty configuration may use scoped catalog picks; malformed config must stay visible.
    if (home.status === 'fulfilled' && !productSections.value?.length) {
      try {
        const res = await productApi.listProducts({ page: 1, pageSize: 8, sort: 'sales_desc' })
        if (res.items?.length) {
          productSections.value = [{
            sectionId: 'fallback', name: t('home.hotPicks'), sectionType: 'PRODUCT_LIST', sortOrder: 1,
            activityUrl: '', customContent: '', subtitle: '', imageUrl: '', productCount: res.items.length,
            products: res.items.map(i => ({
              productId: storeProductIdOf(i), name: i.name, coverImageUrl: i.coverImageUrl,
              priceAmount: (Number(i.priceAmount || 0) / 100).toFixed(2), priceCurrency: i.priceCurrency || 'USD',
              category: i.category, tags: i.tags || [], soldOut: i.soldOut,
            })),
          }]
        }
      } catch (error: any) {
        homeError.value = error?.message || t('storeContext.features.homepageInvalid')
      }
    }
    loading.value = false
  }

  watch(() => storeContext.store.value?.storeId, (next, previous) => {
    if (next && previous && next !== previous) load()
  })

  const vm = reactive({ loading, banners, productSections, faqItems, homeError, storeAwareActivityUrl })

  /**
   * 在**服务端**取数：首屏 HTML 直接带着轮播/板块出去，浏览器不必再请求一轮，
   * 也就不会出现「先渲染一版空数据的兜底，接口回来再换掉」的闪烁。
   *
   * useAsyncData 会把这次调用记账到 payload 里，客户端 hydration 时不重复执行；
   * load() 内部用的是 Promise.allSettled，后端挂了也不抛，退化成兜底 Hero。
   */
  await useAsyncData(`home-data:${storeContext.store.value?.storeId || 'missing'}`, async () => {
    await load()
    return true // useAsyncData 要一个可序列化的返回值；数据本身在上面的 useState 里
  })

  return vm
}

export type HomePageVM = Awaited<ReturnType<typeof useHomePage>>
