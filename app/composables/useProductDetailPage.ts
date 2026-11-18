import type { DescriptorField, ElementOption, ProductCard } from '~/generated/v1/consumer_bff.pb'
import { saveCheckoutDraft } from '~/utils/checkout-draft'
import { formatMoney, toMajor } from '~/utils/money'
import { pickOrderElements } from '~/utils/order-elements'
import { storeSkuIdOf } from '~/utils/store-context'
import type { StorefrontProductDetail, StorefrontSku } from '~/utils/storefront-adapters'

type ProductDetail = StorefrontProductDetail

/** 商品详情：详情/相关/下单要素取数、SKU 与数量、收藏、立即购买校验与跳转。 */
export function useProductDetailPage() {
  const { t } = useI18n()
  const route = useRoute()
  const productApi = useProductApi()
  const productImageCache = useProductImageCache()
  const authStore = useAuthStore()
  const { openLogin } = useAuthModal()
  const toast = useToast()
  const storeContext = useStoreContext()
  const ads = useAdTracking()

  const storeProductId = computed(() => route.params.id as string)
  const cachedCoverImageUrl = computed(() => productImageCache.get(storeProductId.value))

  const product = ref<ProductDetail | null>(null)
  const relatedProducts = ref<ProductCard[]>([])
  const loading = ref(true)
  const selectedSkuIndex = ref(0)
  const activeImageIndex = ref(0)
  const quantity = ref(1)
  const isFavorited = ref(false)
  const favLoading = ref(false)

  // 动态下单要素描述符 state (getOrderElementDescriptor & getElementOptions)
  const descriptorFields = ref<DescriptorField[]>([])
  /**
   * 接口失败与合法的 COMBO_NONE 都会得到空字段列表，但失败时不能猜测应填字段。
   */
  const descriptorFailed = ref(false)
  const elementOptionsMap = ref<Record<string, ElementOption[]>>({})
  const dynamicElementValues = ref<Record<string, string>>({})
  const hasEmailInDescriptor = computed(() => {
    return descriptorFields.value.some(f => f.atomCode === 'EMAIL')
  })

  function getFieldOptions(field: any) {
    const opts = elementOptionsMap.value[field.atomCode] || []
    if (opts.length > 0) {
      return opts.map((opt: any) => ({ label: opt.nativeName || opt.value, value: opt.value }))
    }
    return []
  }

  function isSelectField(field: DescriptorField): boolean {
    return field.control === 'SELECT' || field.optionsMode === 'LOOKUP' || (elementOptionsMap.value[field.atomCode]?.length ?? 0) > 0
  }

  function setElementValue(atomCode: string, e: Event) {
    dynamicElementValues.value[atomCode] = (e.target as HTMLSelectElement).value
  }

  // 静态兜底表单输入
  const emailInput = ref('')

  async function selectSku(idx: number) {
    const sku = product.value?.skus[idx]
    if (!sku?.available) return
    selectedSkuIndex.value = idx
    quantity.value = normalizeQuantity(quantity.value)
    await loadElementOptions(sku)
  }

  function decreaseQuantity() {
    if (quantity.value > 1) quantity.value--
  }

  function increaseQuantity() {
    quantity.value++
  }

  function validateQuantity() {
    quantity.value = normalizeQuantity(quantity.value)
  }

  function normalizeQuantity(value: number): number {
    return Math.max(1, Math.floor(Number(value) || 1))
  }

  function getFieldLabel(field: DescriptorField): string {
    const code = field.atomCode || ''
    const atomLabelKeys: Record<string, string> = {
      ACCOUNT: 'productDetail.accountAtomLabel',
      SERVER: 'productDetail.serverAtomLabel',
      REGION: 'productDetail.regionAtomLabel',
      EMAIL: 'productDetail.emailAtomLabel',
      ROLE_ID: 'productDetail.roleIdAtomLabel',
      CHARACTER_NAME: 'productDetail.charNameAtomLabel',
      PLAYER_TAG: 'productDetail.playerTagAtomLabel',
    }
    if (code && atomLabelKeys[code]) {
      return t(atomLabelKeys[code])
    }
    return code
  }

  function getFieldPlaceholder(field: DescriptorField): string {
    const code = field.atomCode || ''
    if (code === 'ACCOUNT') return t('productDetail.accountInputPlaceholder')
    if (code === 'EMAIL') return t('productDetail.emailInputPlaceholder')
    if (code === 'SERVER') return t('productDetail.serverSelectPlaceholder')
    if (code === 'ROLE_ID') return t('productDetail.roleIdPlaceholder')
    return t('productDetail.pleaseEnter', { label: getFieldLabel(field) })
  }

  const currentSku = computed<StorefrontSku | undefined>(() => {
    if (!product.value?.skus || product.value.skus.length === 0) return undefined
    return product.value.skus[selectedSkuIndex.value] || product.value.skus[0]
  })
  const galleryImages = computed(() => {
    if (product.value?.images?.length) return product.value.images
    const cover = cachedCoverImageUrl.value || product.value?.coverImageUrl
    return cover ? [cover] : []
  })

  const currentPrice = computed(() =>
    formatMoney(currentSku.value?.priceAmount ?? 0, currentSku.value?.priceCurrency || 'USD'),
  )

  async function loadElementOptions(sku: StorefrontSku | undefined) {
    elementOptionsMap.value = {}
    if (!sku) return
    await Promise.all(descriptorFields.value
      .filter(field => field.optionsMode === 'LOOKUP')
      .map(async (field) => {
        try {
          const optRes = await productApi.getElementOptions(
            storeProductId.value,
            storeSkuIdOf(sku),
            field.atomCode,
          )
          if (optRes?.items?.length) elementOptionsMap.value[field.atomCode] = optRes.items
        } catch {
          toast.add({ title: t('productDetail.elementsUnavailable'), color: 'error' })
        }
      }))
  }

  async function fetchDetail() {
    loading.value = true
    try {
      const [detailRes, relatedRes, elementDescRes] = await Promise.all([
        productApi.getProductDetail(storeProductId.value),
        productApi.listRelatedProducts(storeProductId.value),
        productApi.getOrderElementDescriptor(storeProductId.value).catch(() => null),
      ])
      productImageCache.remember(storeProductId.value, detailRes.coverImageUrl)
      product.value = detailRes
      const sku = detailRes.skus?.[0]
      ads.track('view_content', { contentId: storeProductId.value, value: toMajor(sku?.priceAmount ?? 0, sku?.priceCurrency || 'USD'), currency: sku?.priceCurrency || 'USD' })
      // 相关推荐接口会把当前商品也返回，过滤掉（卡片 productId 即商城商品 id）
      relatedProducts.value = (relatedRes.items ?? []).filter(p => p.productId !== storeProductId.value)
      isFavorited.value = detailRes.isFavorited ?? false
      selectedSkuIndex.value = 0
      activeImageIndex.value = 0

      // 处理动态要素描述符 (getOrderElementDescriptor)。
      // elementDescRes === null 说明上面那个 catch 兜住了接口失败，与「返回了但没有要素」区分开。
      descriptorFailed.value = !elementDescRes || !Array.isArray(elementDescRes.fields)
      if (elementDescRes && Array.isArray(elementDescRes.fields) && elementDescRes.fields.length > 0) {
        descriptorFields.value = elementDescRes.fields
        await loadElementOptions(detailRes.skus[0])
      } else {
        descriptorFields.value = []
      }

      // 自动预填已登录用户的邮箱
      if (authStore.user?.email) {
        if (!emailInput.value) emailInput.value = authStore.user.email
        if (hasEmailInDescriptor.value && !dynamicElementValues.value['EMAIL']) {
          dynamicElementValues.value['EMAIL'] = authStore.user.email
        }
      }
    } catch (err: any) {
      toast.add({ title: err.message || t('productDetail.loadFailed'), color: 'error' })
    } finally {
      loading.value = false
    }
  }

  async function toggleFavorite() {
    if (!authStore.isLoggedIn) {
      toast.add({ title: t('productDetail.loginFirstForFavorite'), color: 'warning' })
      openLogin()
      return
    }

    if (favLoading.value || !product.value) return
    favLoading.value = true
    try {
      if (isFavorited.value) {
        await productApi.removeFavorite(storeProductId.value)
        isFavorited.value = false
        toast.add({ title: t('productDetail.unfavoritedToast'), color: 'neutral' })
      } else {
        await productApi.addFavorite(storeProductId.value)
        isFavorited.value = true
        toast.add({ title: t('productDetail.favoritedToast'), color: 'success' })
      }
    } catch (err: any) {
      // 认未登录只看状态码与 reason：message 已是本地化文案，靠里面有没有
      // "401" / "unauthorized" 这些英文字样来判断，一换语言就失效
      if (err.status === 401 || err.reason === 'UNAUTHORIZED') {
        openLogin()
      } else {
        toast.add({ title: err.message || t('productDetail.operationFailed'), color: 'error' })
      }
    } finally {
      favLoading.value = false
    }
  }

  function handleBuyNow() {
    if (!currentSku.value || !currentSku.value.available || !product.value?.available) {
      toast.add({ title: t('apiErrors.STORE_PRODUCT_UNAVAILABLE'), color: 'warning' })
      return
    }
    if (descriptorFailed.value) {
      toast.add({ title: t('productDetail.elementsUnavailable'), color: 'error' })
      return
    }

    // 1. 动态要素必填与格式校验
    if (descriptorFields.value.length > 0) {
      for (const field of descriptorFields.value) {
        if (field.required && isSelectField(field) && getFieldOptions(field).length === 0) {
          toast.add({ title: t('productDetail.elementsUnavailable'), color: 'error' })
          return
        }
        if (field.required) {
          const val = (dynamicElementValues.value[field.atomCode] || '').trim()
          if (!val) {
            toast.add({
              title: t('productDetail.pleaseFillField', { label: getFieldLabel(field) }),
              color: 'warning',
              icon: 'i-lucide-triangle-alert',
            })
            const el = document.getElementById(`el-${field.atomCode}`)
            if (el) el.focus()
            return
          }
          if (field.atomCode === 'EMAIL' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
            toast.add({
              title: t('productDetail.invalidEmail'),
              color: 'warning',
              icon: 'i-lucide-triangle-alert',
            })
            const el = document.getElementById(`el-${field.atomCode}`)
            if (el) el.focus()
            return
          }
        }
      }
    }

    // 2. 底部选填邮箱格式校验（仅在有输入时校验）
    if (!hasEmailInDescriptor.value && emailInput.value.trim()) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput.value.trim())) {
        toast.add({
          title: t('productDetail.invalidEmail'),
          color: 'warning',
          icon: 'i-lucide-triangle-alert',
        })
        const el = document.getElementById('el-fallback-email')
        if (el) el.focus()
        return
      }
    }

    const elements = pickOrderElements(descriptorFields.value, code => dynamicElementValues.value[code] || '')

    const draft = {
      storeProductId: storeProductId.value,
      storeSkuId: storeSkuIdOf(currentSku.value),
      account: elements.ACCOUNT || '',
      email: elements.EMAIL || '',
      server: elements.SERVER || '',
      notifyEmail: !hasEmailInDescriptor.value ? emailInput.value.trim() : '',
      elements,
    }
    const base = { storeProductId: draft.storeProductId, storeSkuId: draft.storeSkuId, quantity: String(quantity.value) }
    // 填写项（邮箱 / 账号等个人信息）走 sessionStorage，不进地址；存储不可用时才退回旧的地址传参，保证能下单
    navigateTo({
      path: storeContext.path('/order-confirm'),
      query: saveCheckoutDraft(draft)
        ? base
        : { ...base, account: draft.account, email: draft.email, server: draft.server, notifyEmail: draft.notifyEmail, elements: JSON.stringify(elements) },
    })
  }

  onMounted(() => {
    fetchDetail()
  })

  // 登录态变化后重新拉详情，同步收藏状态
  watch(() => authStore.token, () => { if (product.value) fetchDetail() })

  watch([storeProductId, () => storeContext.store.value?.storeId], () => {
    dynamicElementValues.value = {}
    elementOptionsMap.value = {}
    fetchDetail()
  })

  return reactive({
    cachedCoverImageUrl, product, relatedProducts, loading, selectedSkuIndex, activeImageIndex, quantity,
    isFavorited, favLoading, descriptorFields, descriptorFailed, dynamicElementValues, hasEmailInDescriptor,
    getFieldOptions, isSelectField, setElementValue, emailInput, selectSku, decreaseQuantity, increaseQuantity,
    validateQuantity, getFieldLabel, getFieldPlaceholder, currentSku, galleryImages, currentPrice,
    fetchDetail, toggleFavorite, handleBuyNow,
  })
}

export type ProductDetailPageVM = ReturnType<typeof useProductDetailPage>
