<template>
  <div>
    <PageHeader
      :title="product?.name || $t('productDetail.title')"
      :subtitle="product?.category"
      back="/products"
    />

    <!-- Loading -->
    <div v-if="loading" class="grid gap-5 desk:grid-cols-[1fr_400px]">
      <div class="flex flex-col gap-5">
        <div class="aspect-square overflow-hidden rounded-xl bg-n4">
          <img
            v-if="cachedCoverImageUrl"
            :src="cachedCoverImageUrl"
            :alt="$t('productDetail.title')"
            class="h-full w-full object-cover"
          />
          <div v-else class="skeleton h-full w-full" />
        </div>
        <div class="skeleton h-40 rounded-xl" />
      </div>
      <div class="skeleton h-[560px] rounded-xl" />
    </div>

    <!-- Detail -->
    <div v-else-if="product" class="grid gap-5 desk:grid-cols-[1fr_400px]">
      <!-- Left column: rendered as direct grid items on mobile (so the purchase
           card can slot in right after the gallery), flex column on desktop. -->
      <div class="contents desk:flex desk:min-w-0 desk:flex-col desk:gap-5">
        <!-- Gallery -->
        <div class="order-1 min-w-0">
          <div
            class="relative aspect-square touch-pan-y select-none overflow-hidden rounded-xl bg-n4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            :class="imageCount > 1 ? 'cursor-pointer' : ''"
            :tabindex="imageCount > 1 ? 0 : -1"
            role="group"
            :aria-label="$t('productDetail.imageGallery')"
            @click="handleImageClick"
            @keydown.left.prevent="changeImage(-1)"
            @keydown.right.prevent="changeImage(1)"
            @pointerdown="startImageSwipe"
            @pointermove="moveImageSwipe"
            @pointerup="finishImageSwipe"
            @pointercancel="cancelImageSwipe"
          >
            <div
              v-if="galleryImages.length"
              class="flex h-full w-full"
              :style="galleryTrackStyle"
            >
              <img
                v-for="(image, index) in galleryImages"
                :key="`${image}-${index}`"
                :src="image"
                :alt="index === activeImageIndex ? product.name : ''"
                draggable="false"
                class="pointer-events-none h-full w-full shrink-0 object-cover"
              />
            </div>
            <div v-else class="flex h-full w-full items-center justify-center text-n32">
              <UIcon name="i-lucide-image" class="size-10" />
            </div>
            <span class="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-n8" />
            <span v-if="product.tags?.[0]" class="badge pointer-events-none absolute left-3 top-3 bg-accent text-ink">{{ product.tags[0] }}</span>
          </div>

          <div v-if="product.images && product.images.length > 1" class="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
            <button
              v-for="(img, idx) in product.images"
              :key="idx"
              type="button"
              class="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-n4 transition-opacity duration-150"
              :class="idx === activeImageIndex ? '' : 'opacity-60 hover:opacity-100'"
              @click="activeImageIndex = idx"
            >
              <img :src="img" alt="" class="h-full w-full object-cover" />
              <span
                class="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset"
                :class="idx === activeImageIndex ? 'ring-accent-56' : 'ring-n8'"
              />
            </button>
          </div>
        </div>

        <!-- Package contents -->
        <section v-if="product.packageItems?.length" class="card order-3 min-w-0 p-5">
          <h2 class="h-card mb-3 text-white">{{ $t('productDetail.packageContents') }}</h2>
          <div class="grid gap-3 tab:grid-cols-2">
            <div
              v-for="item in product.packageItems"
              :key="item.skuId"
              class="flex min-w-0 items-center gap-3 rounded-xl bg-n4 p-3 ring-1 ring-inset ring-n8"
            >
              <div class="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-n8">
                <img
                  v-if="item.coverImageUrl"
                  :src="item.coverImageUrl"
                  :alt="item.name"
                  class="h-full w-full object-cover"
                />
                <UIcon v-else name="i-lucide-package" class="size-5 text-n32" />
              </div>
              <div class="min-w-0 flex-1">
                <div class="truncate text-sm font-bold text-white">{{ item.name }}</div>
                <div v-if="item.specName" class="mt-0.5 truncate text-xs font-semibold text-n72">
                  {{ item.specName }}
                </div>
                <div class="mt-1 text-xs font-semibold text-n56">
                  {{ $t('productDetail.packageQuantity', { count: item.quantity }) }}
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- Description -->
        <div class="card order-4 min-w-0 p-5">
          <h2 class="h-card mb-3 text-white">{{ $t('productDetail.descriptionTitle') }}</h2>
          <div
            v-if="product.description"
            class="text-sm leading-6 text-n72 [&_a]:text-accent [&_h3]:mb-1 [&_h3]:font-bold [&_h3]:text-white [&_li]:mb-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-2 [&_strong]:font-bold [&_strong]:text-white [&_ul]:list-disc [&_ul]:pl-5 [&>*:last-child]:mb-0"
            v-html="product.description"
          />
          <p v-else class="text-sm leading-6 text-n72">{{ $t('productDetail.defaultDesc') }}</p>
        </div>

        <!-- Related products -->
        <section v-if="relatedProducts.length > 0" class="order-5 min-w-0">
          <SectionHeading :title="$t('productDetail.relatedProducts')" />
          <div class="grid grid-cols-2 gap-3 tab:grid-cols-3">
            <ProductCard v-for="rp in relatedProducts" :key="rp.productId" :product="rp" />
          </div>
        </section>
      </div>

      <!-- Right column: purchase card -->
      <div class="order-2 min-w-0">
        <div class="card flex flex-col gap-5 p-5 desk:sticky desk:top-20">
          <!-- Name / category / price -->
          <div>
            <div class="flex items-start justify-between gap-3">
              <h1 class="h-card text-white">{{ product.name }}</h1>
              <span v-if="product.category" class="badge badge--neutral shrink-0">{{ product.category }}</span>
            </div>
            <div class="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span class="text-2xl font-extrabold tabular-nums tracking-tight text-white">{{ currentPrice }}</span>
            </div>
          </div>

          <!-- SKU selector -->
          <div v-if="product.skus && product.skus.length > 0">
            <div class="label">{{ $t('productDetail.selectSpec') }}</div>
            <div class="grid grid-cols-2 gap-2">
              <button
                v-for="(sku, idx) in product.skus"
                :key="sku.skuId"
                type="button"
                class="min-w-0 rounded-md p-3 text-left ring-1 ring-inset transition-colors duration-150"
                :class="[
                  selectedSkuIndex === idx
                    ? 'bg-accent-16 ring-accent-56 text-accent'
                    : 'bg-n4 ring-n8 text-white hover:bg-n8',
                ]"
                @click="selectSku(idx)"
              >
                <div class="truncate text-sm font-bold tracking-tight">{{ sku.specName }}</div>
                <div
                  class="mt-0.5 text-xs font-semibold tabular-nums"
                  :class="selectedSkuIndex === idx ? 'text-accent' : 'text-n56'"
                >
                  {{ formatMoney(sku.priceAmount, sku.priceCurrency || 'USD') }}
                </div>
              </button>
            </div>
          </div>

          <!-- Quantity -->
          <div>
            <div class="label">{{ $t('productDetail.quantity') }}</div>
            <div class="flex items-center gap-2">
              <button
                type="button"
                class="btn btn--tonal btn--icon h-9 w-9"
                :disabled="quantity <= 1"
                :aria-label="$t('productDetail.quantity')"
                @click="decreaseQuantity"
              >
                <UIcon name="i-lucide-minus" class="size-4" />
              </button>
              <input
                v-model.number="quantity"
                type="number"
                min="1"
                class="field field--sm h-9 w-16 px-0 text-center font-bold tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                @blur="validateQuantity"
              />
              <button
                type="button"
                class="btn btn--tonal btn--icon h-9 w-9"
                :aria-label="$t('productDetail.quantity')"
                @click="increaseQuantity"
              >
                <UIcon name="i-lucide-plus" class="size-4" />
              </button>
              <span class="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-n56">
                <UIcon name="i-lucide-zap" class="size-3.5 text-accent" />
                {{ $t('productDetail.instantDelivery') }}
              </span>
            </div>
          </div>

          <!-- Order elements (driven by getOrderElementDescriptor) -->
          <div v-if="descriptorFields.length > 0" class="flex flex-col gap-4">
            <div v-for="field in descriptorFields" :key="field.atomCode">
              <label class="label flex items-center justify-between gap-2" :for="`el-${field.atomCode}`">
                <span>
                  {{ getFieldLabel(field) }}
                  <span v-if="field.required" class="text-red-hover">*</span>
                </span>
                <span v-if="field.presence === 'PROVIDER'" class="font-semibold text-n32">
                  {{ $t('productDetail.providerVerification') }}
                </span>
              </label>

              <div v-if="isSelectField(field)" class="relative">
                <select
                  :id="`el-${field.atomCode}`"
                  class="field appearance-none pr-11"
                  :value="dynamicElementValues[field.atomCode] ?? ''"
                  @change="setElementValue(field.atomCode, $event)"
                >
                  <option value="" disabled>
                    {{ field.required ? $t('productDetail.selectPlaceholder') : $t('productDetail.selectOptionalPlaceholder') }}
                  </option>
                  <option v-for="opt in getFieldOptions(field)" :key="opt.value" :value="opt.value">
                    {{ opt.label }}
                  </option>
                </select>
                <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-n56" />
              </div>

              <textarea
                v-else-if="field.control === 'TEXTAREA'"
                :id="`el-${field.atomCode}`"
                v-model="dynamicElementValues[field.atomCode]"
                rows="3"
                :placeholder="getFieldPlaceholder(field)"
                class="field field--textarea min-h-20"
              />

              <input
                v-else
                :id="`el-${field.atomCode}`"
                v-model="dynamicElementValues[field.atomCode]"
                type="text"
                :placeholder="getFieldPlaceholder(field)"
                class="field"
              />
            </div>
          </div>

          <!--
            账号输入框**只在描述符没取到时**兜底出现。
            商品本身没有下单要素（卡密类 COMBO_NONE）时不该显示它——买一张礼品卡不需要游戏账号。
          -->
          <div v-else-if="descriptorFailed" class="flex flex-col gap-4">
            <div>
              <label class="label" for="el-fallback-account">
                {{ $t('productDetail.gameAccount') }} <span class="text-red-hover">*</span>
              </label>
              <input
                id="el-fallback-account"
                v-model="gameAccount"
                type="text"
                :placeholder="$t('productDetail.accountPlaceholder')"
                class="field"
              />
              <p class="mt-1.5 text-xs font-semibold text-n56">{{ $t('productDetail.accountNotice') }}</p>
            </div>
          </div>

          <!-- 接收邮箱：仅在动态要素描述符未包含 EMAIL 时作为辅助选填项出现，避免重复 -->
          <div v-if="!hasEmailInDescriptor" class="mt-4">
            <label class="label" for="el-fallback-email">{{ $t('productDetail.emailOptional') }}</label>
            <input
              id="el-fallback-email"
              v-model="emailInput"
              type="email"
              :placeholder="$t('productDetail.emailPlaceholder')"
              class="field"
            />
            <p class="mt-1.5 text-xs font-semibold text-n56">{{ $t('productDetail.emailNotice') }}</p>
          </div>

          <!-- Actions -->
          <div class="flex gap-2">
            <button
              type="button"
              class="btn btn--filled btn--lg w-full min-w-0 flex-1"
              :disabled="!currentSku"
              @click="handleBuyNow"
            >
              {{ $t('productDetail.buyNow') }}
            </button>
            <button
              type="button"
              class="btn btn--tonal btn--icon h-12 w-12 shrink-0 rounded-xl"
              :class="isFavorited ? 'bg-red-16 text-red-hover hover:bg-red-32' : ''"
              :disabled="favLoading"
              :aria-pressed="isFavorited"
              :title="$t('productDetail.addToFavorites')"
              :aria-label="$t('productDetail.addToFavorites')"
              @click="toggleFavorite"
            >
              <UIcon name="i-lucide-heart" class="size-5" />
            </button>
          </div>
          <!-- Service guarantees -->
          <ul class="grid grid-cols-2 gap-x-3 gap-y-2 border-t border-n8 pt-4">
            <li v-for="g in guarantees" :key="g" class="flex items-center gap-2 text-xs font-semibold text-n72">
              <UIcon name="i-lucide-badge-check" class="size-4 shrink-0 text-accent" />
              <span class="truncate">{{ g }}</span>
            </li>
          </ul>
        </div>
      </div>
    </div>

    <!-- Not found -->
    <div v-else class="card flex flex-col items-center justify-center px-4 py-16 text-center">
      <UIcon name="i-lucide-package-search" class="mb-3 size-8 text-n32" />
      <div class="text-sm font-bold text-white">{{ $t('productDetail.notFound') }}</div>
      <div class="mt-1 text-sm font-medium text-n56">{{ $t('productDetail.notFoundDesc') }}</div>
      <NuxtLink to="/products" class="btn btn--tonal btn--sm mt-5 no-underline">{{ $t('productDetail.backToProducts') }}</NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ConsumerProductDetailReply, DescriptorField, ElementOption, ProductCard, SkuInfo } from '~/generated/api/consumer_bff.pb'
import { formatMoney } from '~/utils/money'

type ProductDetail = ConsumerProductDetailReply

const { t } = useI18n()
const route = useRoute()
const productApi = useProductApi()
const productImageCache = useProductImageCache()
const authStore = useAuthStore()
const { openLogin } = useAuthModal()
const toast = useToast()

const productId = computed(() => route.params.id as string)
const cachedCoverImageUrl = computed(() => productImageCache.get(productId.value))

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
 * 描述符**没取到**（接口失败），区别于「商品本来就没有下单要素」。
 *
 * 两者都表现为 descriptorFields 为空，但该有的界面完全不同：卡密类商品（COMBO_NONE）
 * 没有要素是正常的，逼用户填「游戏账号」毫无意义——买一张 Amazon 礼品卡填什么游戏账号；
 * 而接口真挂了时才需要退回写死的账号输入框兜底，免得该填的信息没地方填。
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
  if (field.atomCode === 'SERVER' || field.atomCode === 'REGION') {
    return [
      { label: 'Asia (亚服)', value: '亚服' },
      { label: 'China (国服)', value: '国服' },
      { label: 'America (美服)', value: '美服' },
      { label: 'Europe (欧服)', value: '欧服' },
      { label: 'HK/TW/MO (港澳台服)', value: '港澳台服' },
    ]
  }
  return []
}

function isSelectField(field: DescriptorField): boolean {
  return field.control === 'SELECT' || (elementOptionsMap.value[field.atomCode]?.length ?? 0) > 0
}

function setElementValue(atomCode: string, e: Event) {
  dynamicElementValues.value[atomCode] = (e.target as HTMLSelectElement).value
}

// 静态兜底表单输入
const gameAccount = ref('')
const emailInput = ref('')

function selectSku(idx: number) {
  selectedSkuIndex.value = idx
  quantity.value = normalizeQuantity(quantity.value)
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

const currentSku = computed<SkuInfo | undefined>(() => {
  if (!product.value?.skus || product.value.skus.length === 0) return undefined
  return product.value.skus[selectedSkuIndex.value] || product.value.skus[0]
})
const galleryImages = computed(() => {
  if (product.value?.images?.length) return product.value.images
  const cover = cachedCoverImageUrl.value || product.value?.coverImageUrl
  return cover ? [cover] : []
})
const imageCount = computed(() => galleryImages.value.length)
const dragOffset = ref(0)
const isDraggingImage = ref(false)
let swipeStartX: number | null = null
let swipeStartY: number | null = null
let swipeStartAt = 0
let swipePointerId: number | null = null
let galleryWidth = 0
let lastPointerType = 'mouse'
let suppressClickUntil = 0

const galleryTrackStyle = computed(() => ({
  transform: `translate3d(calc(${-activeImageIndex.value * 100}% + ${dragOffset.value}px), 0, 0)`,
  transition: isDraggingImage.value ? 'none' : 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)',
}))

function changeImage(offset: number) {
  if (imageCount.value < 2) return
  activeImageIndex.value = Math.min(imageCount.value - 1, Math.max(0, activeImageIndex.value + offset))
}

function handleImageClick(event: MouseEvent) {
  if (imageCount.value < 2 || lastPointerType !== 'mouse' || Date.now() < suppressClickUntil) return
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  changeImage(event.clientX < rect.left + rect.width / 2 ? -1 : 1)
}

function startImageSwipe(event: PointerEvent) {
  if (imageCount.value < 2 || !event.isPrimary) return
  swipeStartX = event.clientX
  swipeStartY = event.clientY
  swipeStartAt = Date.now()
  swipePointerId = event.pointerId
  galleryWidth = (event.currentTarget as HTMLElement).clientWidth
  lastPointerType = event.pointerType
  const gallery = event.currentTarget as HTMLElement
  gallery.setPointerCapture(event.pointerId)
}

function moveImageSwipe(event: PointerEvent) {
  if (swipeStartX === null || swipeStartY === null || swipePointerId !== event.pointerId) return
  const distanceX = event.clientX - swipeStartX
  const distanceY = event.clientY - swipeStartY
  if (!isDraggingImage.value) {
    if (Math.max(Math.abs(distanceX), Math.abs(distanceY)) < 8) return
    if (Math.abs(distanceY) > Math.abs(distanceX)) {
      cancelImageSwipe()
      return
    }
    isDraggingImage.value = true
  }
  event.preventDefault()
  const atStart = activeImageIndex.value === 0 && distanceX > 0
  const atEnd = activeImageIndex.value === imageCount.value - 1 && distanceX < 0
  dragOffset.value = atStart || atEnd ? distanceX * 0.25 : distanceX
}

function finishImageSwipe(event: PointerEvent) {
  if (swipeStartX === null || swipePointerId !== event.pointerId) return
  const distance = event.clientX - swipeStartX
  const elapsed = Math.max(1, Date.now() - swipeStartAt)
  const shouldTurn = isDraggingImage.value &&
    (Math.abs(distance) >= Math.min(80, galleryWidth * 0.18) || Math.abs(distance) / elapsed > 0.5)
  if (isDraggingImage.value) suppressClickUntil = Date.now() + 500
  resetImageSwipe()
  if (shouldTurn) changeImage(distance < 0 ? 1 : -1)
}

function cancelImageSwipe() {
  resetImageSwipe()
}

function resetImageSwipe() {
  swipeStartX = null
  swipeStartY = null
  swipePointerId = null
  dragOffset.value = 0
  isDraggingImage.value = false
}

const currentPrice = computed(() =>
  formatMoney(currentSku.value?.priceAmount ?? 0, currentSku.value?.priceCurrency || 'USD'),
)

// 五项平台服务承诺：文案归前端语言包（见 ConsumerProductDetailReply.serviceGuarantees 注释）
const guarantees = computed(() => [
  t('productDetail.tagOfficial'),
  t('productDetail.tagInstant'),
  t('productDetail.tagSecure'),
  t('productDetail.tagPromo'),
  t('productDetail.tagSupport'),
])

async function fetchDetail() {
  loading.value = true
  try {
    const [detailRes, relatedRes, elementDescRes] = await Promise.all([
      productApi.getProductDetail(productId.value),
      productApi.listRelatedProducts(productId.value),
      productApi.getOrderElementDescriptor(productId.value).catch(() => null),
    ])
    productImageCache.remember(productId.value, detailRes.coverImageUrl)
    product.value = detailRes
    relatedProducts.value = relatedRes.items ?? []
    isFavorited.value = detailRes.isFavorited ?? false
    selectedSkuIndex.value = 0
    activeImageIndex.value = 0

    // 处理动态要素描述符 (getOrderElementDescriptor)。
    // elementDescRes === null 说明上面那个 catch 兜住了接口失败，与「返回了但没有要素」区分开。
    descriptorFailed.value = elementDescRes === null
    if (elementDescRes && elementDescRes.fields && elementDescRes.fields.length > 0) {
      descriptorFields.value = elementDescRes.fields

      // 遍历 LOOKUP 型要素原子并拉取选项 (getElementOptions)
      for (const field of elementDescRes.fields) {
        if (field.optionsMode === 'LOOKUP') {
          try {
            const optRes = await productApi.getElementOptions(productId.value, field.atomCode)
            if (optRes && optRes.items && optRes.items.length > 0) {
              elementOptionsMap.value[field.atomCode] = optRes.items
              if (!dynamicElementValues.value[field.atomCode]) {
                dynamicElementValues.value[field.atomCode] = optRes.items[0]?.value || ''
              }
            }
          } catch {}
        }
      }
    } else {
      descriptorFields.value = []
    }

    // 自动预填已登录用户的邮箱
    if (authStore.user?.email) {
      if (!emailInput.value) emailInput.value = authStore.user.email
      if (!dynamicElementValues.value['EMAIL']) dynamicElementValues.value['EMAIL'] = authStore.user.email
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
      await productApi.removeFavorite(productId.value)
      isFavorited.value = false
      toast.add({ title: t('productDetail.unfavoritedToast'), color: 'neutral' })
    } else {
      await productApi.addFavorite(productId.value)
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
  if (!currentSku.value) return

  // 1. 动态要素必填与格式校验
  if (descriptorFields.value.length > 0) {
    for (const field of descriptorFields.value) {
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
  } else if (descriptorFailed.value) {
    // 接口异常时的兜底账号输入框校验
    if (!gameAccount.value.trim()) {
      toast.add({
        title: t('productDetail.pleaseFillField', { label: t('productDetail.gameAccount') }),
        color: 'warning',
        icon: 'i-lucide-triangle-alert',
      })
      const el = document.getElementById('el-fallback-account')
      if (el) el.focus()
      return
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

  const acc = dynamicElementValues.value['ACCOUNT'] || gameAccount.value
  const em = dynamicElementValues.value['EMAIL'] || emailInput.value
  const server = dynamicElementValues.value['SERVER'] || ''

  navigateTo({
    path: '/order-confirm',
    query: {
      productId: productId.value,
      skuId: currentSku.value.skuId || '',
      quantity: String(quantity.value),
      account: acc,
      email: em,
      server: server,
      elements: JSON.stringify({
        ...dynamicElementValues.value,
        ...(em ? { EMAIL: em } : {}),
      }),
    },
  })
}

onMounted(() => {
  fetchDetail()
})

// 登录态变化后重新拉详情，同步收藏状态
watch(() => authStore.token, () => { if (product.value) fetchDetail() })

watch(productId, () => {
  fetchDetail()
})
</script>
