<template>
  <div>
    <!-- 尺寸参考 LootBar 商品页：主栏 + 296px 侧栏（间距 16）；面额每行 5 个、间距 8；下单字段放侧栏 -->
    <nav class="mb-4 flex min-w-0 items-center gap-1 text-sm" :aria-label="$t('market.breadcrumb')">
      <NuxtLink :to="storeContext.path('/')" class="shrink-0 no-underline"><span class="mk-link">{{ $t('nav.home') }}</span></NuxtLink>
      <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-n32" />
      <NuxtLink
        :to="product?.categoryId ? { path: storeContext.path('/products'), query: { category: product.categoryId } } : storeContext.path('/products')"
        class="min-w-0 shrink-0 no-underline"
      >
        <span class="mk-link">{{ product?.category || $t('market.allProducts') }}</span>
      </NuxtLink>
      <template v-if="product">
        <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-n32" />
        <span class="truncate font-medium text-fg">{{ product.name }}</span>
      </template>
    </nav>

    <!-- Loading -->
    <div v-if="loading" class="grid gap-4 desk:grid-cols-[minmax(0,1fr)_296px]">
      <div class="flex flex-col gap-4">
        <div class="skeleton h-[150px] rounded-lg" />
        <div class="skeleton h-64 rounded-lg" />
      </div>
      <div class="skeleton hidden h-80 rounded-lg desk:block" />
    </div>

    <!-- 桌面：左主栏两段（上：商品头 + 面额；下：介绍 + 须知），右侧栏跨两行吸顶；手机：上 → 侧栏 → 下 -->
    <div v-else-if="product" class="grid items-start gap-4 desk:grid-cols-[minmax(0,1fr)_296px]">
      <div class="flex min-w-0 flex-col gap-4 desk:col-start-1 desk:row-start-1">
        <!-- 商品头：118px 封面 + 标题 20/600 -->
        <section class="card flex gap-4 overflow-hidden p-4" style="background: var(--mk-grad-soft), #ffffff">
          <div class="flex shrink-0 flex-col gap-2">
            <div class="relative h-[88px] w-[88px] overflow-hidden rounded-lg bg-surface-accented tab:h-[118px] tab:w-[118px]">
              <img
                v-if="coverUrl && !coverBroken"
                ref="coverRef"
                :src="coverUrl"
                :alt="product.name"
                class="h-full w-full object-cover"
                @load="checkCover"
                @error="coverBroken = true"
              />
              <div v-else class="mk-fallback text-3xl tab:text-4xl" :class="`mk-fallback--${fallbackTone(product.name || '')}`" aria-hidden="true">{{ initial }}</div>
            </div>
            <div v-if="imageCount > 1" class="flex w-[88px] gap-1 overflow-x-auto no-scrollbar tab:w-[118px]">
              <button
                v-for="(img, idx) in galleryImages"
                :key="`${img}-${idx}`"
                type="button"
                class="h-7 w-7 shrink-0 overflow-hidden rounded ring-1 ring-inset"
                :class="idx === activeImageIndex ? 'ring-accent' : 'ring-n16 opacity-70 hover:opacity-100'"
                @click="selectImage(idx)"
              >
                <img :src="img" alt="" class="h-full w-full object-cover" />
              </button>
            </div>
          </div>
          <div class="flex min-w-0 flex-1 flex-col gap-2">
            <h1 class="text-lg font-semibold leading-7 text-fg tab:text-xl tab:leading-7">{{ product.name }}</h1>
            <div class="flex flex-wrap gap-1.5">
              <span v-if="product.category" class="badge badge--neutral">{{ product.category }}</span>
              <span v-if="product.brand" class="badge badge--neutral">{{ product.brand }}</span>
              <span v-for="tag in product.tags || []" :key="tag" class="badge badge--accent">{{ tag }}</span>
            </div>
            <div v-if="!isTelegram" class="mt-auto flex items-center gap-1.5 text-[13px] text-n56">
              <UIcon name="i-lucide-badge-check" class="shrink-0 text-accent" />
              <span class="truncate">{{ $t('productDetail.tagSecure') }}</span>
            </div>
          </div>
        </section>

        <!-- 面额 -->
        <section v-if="product.skus && product.skus.length > 0" class="card p-4">
          <h2 class="mb-3 text-base font-semibold text-fg">{{ $t('productDetail.selectSpec') }}</h2>
          <div class="grid grid-cols-2 gap-2 tab:grid-cols-3 desk:grid-cols-5">
            <button
              v-for="(sku, idx) in product.skus"
              :key="storeSkuIdOf(sku)"
              type="button"
              class="mk-sku"
              :aria-pressed="selectedSkuIndex === idx"
              :disabled="!sku.available"
              @click="selectSku(idx)"
            >
              <span class="mk-sku__name">{{ sku.specName }}</span>
              <span class="mk-sku__price">{{ formatMoney(sku.priceAmount, sku.priceCurrency || 'USD') }}</span>
              <span v-if="sku.supplyAvailable === false" class="text-xs text-n56">{{ $t('productDetail.temporarilyOutOfStock') }}</span>
              <span v-if="selectedSkuIndex === idx" class="mk-sku__check" aria-hidden="true">
                <UIcon name="i-lucide-check" style="width: 12px; height: 12px" />
              </span>
            </button>
          </div>
        </section>
      </div>

      <!-- 侧栏：订单信息 + 数量/合计/购买（桌面吸顶） -->
      <aside v-if="!isTelegram" class="flex min-w-0 flex-col gap-4 desk:sticky desk:col-start-2 desk:row-span-2 desk:row-start-1" style="top: calc(var(--header-h) + 16px)">
        <section v-if="descriptorFields.length || descriptorFailed || !hasEmailInDescriptor" class="card flex flex-col gap-4 p-4">
          <h2 class="text-base font-semibold text-fg">{{ $t('market.orderInfo') }}</h2>

          <!-- Order elements (driven by getOrderElementDescriptor) -->
          <div v-for="field in descriptorFields" :key="field.atomCode">
            <label class="label flex items-center justify-between gap-2" :for="`el-${field.atomCode}`">
              <span>
                {{ getFieldLabel(field) }}
                <span v-if="field.required" class="text-red">*</span>
              </span>
              <span v-if="field.presence === 'PROVIDER'" class="font-medium text-n32">{{ $t('productDetail.providerVerification') }}</span>
            </label>

            <div v-if="isSelectField(field)" class="relative">
              <select
                :id="`el-${field.atomCode}`"
                class="field field--sm h-11 desk:h-[38px] appearance-none rounded-lg pr-10"
                :value="dynamicElementValues[field.atomCode] ?? ''"
                @change="setElementValue(field.atomCode, $event)"
              >
                <option value="" disabled>
                  {{ field.required ? $t('productDetail.selectPlaceholder') : $t('productDetail.selectOptionalPlaceholder') }}
                </option>
                <option v-for="opt in getFieldOptions(field)" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
              </select>
              <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-n56" />
            </div>
            <textarea
              v-else-if="field.control === 'TEXTAREA'"
              :id="`el-${field.atomCode}`"
              v-model="dynamicElementValues[field.atomCode]"
              rows="3"
              :placeholder="getFieldPlaceholder(field)"
              class="field field--textarea min-h-20 rounded-lg"
            />
            <input
              v-else
              :id="`el-${field.atomCode}`"
              v-model="dynamicElementValues[field.atomCode]"
              type="text"
              :placeholder="getFieldPlaceholder(field)"
              class="field field--sm h-11 desk:h-[38px] rounded-lg"
            />
          </div>

          <div v-if="descriptorFailed" class="flex items-center gap-3 text-sm text-red">
            <span>{{ $t('productDetail.elementsUnavailable') }}</span>
            <button type="button" class="btn btn--tonal btn--sm" @click="fetchDetail">{{ $t('common.retry') }}</button>
          </div>

          <!-- 通知邮箱不属于下单要素；业务 EMAIL 只在描述符声明时提交。 -->
          <div v-if="!hasEmailInDescriptor && !descriptorFailed">
            <label class="label" for="el-fallback-email">{{ $t('productDetail.emailOptional') }}</label>
            <input id="el-fallback-email" v-model="emailInput" type="email" :placeholder="$t('productDetail.emailPlaceholder')" class="field field--sm h-11 desk:h-[38px] rounded-lg" />
            <p class="mt-1.5 text-xs leading-[18px] text-n56">{{ $t('productDetail.emailNotice') }}</p>
          </div>
        </section>

        <section class="card flex flex-col gap-3 p-4">
          <div class="flex items-center justify-between gap-3">
            <span class="text-sm font-medium text-fg">{{ $t('productDetail.quantity') }}</span>
            <div class="flex items-center gap-1.5">
              <button type="button" class="btn btn--outline btn--icon h-10 w-10 rounded-md desk:h-8 desk:w-8" :disabled="quantity <= 1" :aria-label="$t('productDetail.quantity')" @click="decreaseQuantity">
                <UIcon name="i-lucide-minus" />
              </button>
              <input
                v-model.number="quantity"
                type="number"
                min="1"
                class="field field--sm h-10 w-14 rounded-md desk:h-8 px-0 text-center font-semibold tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                @blur="validateQuantity"
              />
              <button type="button" class="btn btn--outline btn--icon h-10 w-10 rounded-md desk:h-8 desk:w-8" :aria-label="$t('productDetail.quantity')" @click="increaseQuantity">
                <UIcon name="i-lucide-plus" />
              </button>
            </div>
          </div>
          <div class="flex items-baseline justify-between gap-3 border-t border-n8 pt-3">
            <span class="text-sm font-medium text-fg">{{ $t('market.total') }}</span>
            <span class="mk-price mk-grad-text text-xl">{{ totalPrice }}</span>
          </div>
          <!-- 手机/平板用吸底栏下单，这里只在桌面显示（hidden 放外层：首屏内联 CSS 的 .flex 会压过同元素上的 hidden） -->
          <div v-if="!isTelegram" class="hidden desk:block">
            <div class="flex gap-2">
              <button type="button" class="btn btn--filled h-10 min-w-0 flex-1 rounded-lg text-[15px]" :disabled="!canBuy" @click="handleBuyNow">
                {{ $t('productDetail.buyNow') }}
              </button>
              <button
                type="button"
                class="btn btn--outline btn--icon h-10 w-10 shrink-0 rounded-lg"
                :class="isFavorited ? 'text-red ring-red/40' : ''"
                :disabled="favLoading"
                :aria-pressed="isFavorited"
                :title="$t('productDetail.addToFavorites')"
                :aria-label="$t('productDetail.addToFavorites')"
                @click="toggleFavorite"
              >
                <UIcon name="i-lucide-heart" :class="isFavorited ? 'fill-current' : ''" />
              </button>
            </div>
          </div>
        </section>
      </aside>

      <div class="flex min-w-0 flex-col gap-4 desk:col-start-1 desk:row-start-2">
        <section v-if="product.description" class="card p-4 tab:p-6">
          <h2 class="mb-3 text-lg font-semibold text-fg desk:text-xl">{{ $t('productDetail.descriptionTitle') }}</h2>
          <div
            class="text-sm leading-6 text-n72 [&_a]:text-accent [&_h3]:mb-1 [&_h3]:font-bold [&_h3]:text-fg [&_li]:mb-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-2 [&_strong]:font-bold [&_strong]:text-fg [&_ul]:list-disc [&_ul]:pl-5 [&>*:last-child]:mb-0"
            v-html="product.description"
          />
        </section>

        <!-- 购买须知：只写平台事实，不替商户做到账时效、地区等承诺 -->
        <section v-if="!isTelegram" class="card p-4 tab:p-6">
          <h2 class="mb-3 text-lg font-semibold text-fg desk:text-xl">{{ $t('market.noticeTitle') }}</h2>
          <div class="flex flex-col gap-2.5 text-sm leading-6 text-n72">
            <p class="flex gap-2">
              <UIcon name="i-lucide-receipt-text" class="mt-1 shrink-0 text-n56" />
              <span>{{ $t('market.noticeOrders') }} <NuxtLink :to="storeContext.path('/orders')" class="no-underline"><span class="font-semibold text-fg underline decoration-accent decoration-2 underline-offset-4">{{ $t('header.myOrders') }}</span></NuxtLink></span>
            </p>
            <p class="flex gap-2">
              <UIcon name="i-lucide-mail" class="mt-1 shrink-0 text-n56" />
              <span>{{ $t('market.noticeEmail') }}</span>
            </p>
            <p class="flex gap-2">
              <UIcon name="i-lucide-shield-check" class="mt-1 shrink-0 text-n56" />
              <span>{{ $t('market.noticeAfterSale') }} <NuxtLink :to="storeContext.path('/after-sale')" class="no-underline"><span class="font-semibold text-fg underline decoration-accent decoration-2 underline-offset-4">{{ $t('nav.afterSale') }}</span></NuxtLink></span>
            </p>
          </div>
        </section>
      </div>
    </div>

    <!-- Not found -->
    <div v-else class="card flex flex-col items-center justify-center px-4 py-16 text-center">
      <UIcon name="i-lucide-package-search" class="mb-3 size-8 text-n32" />
      <div class="text-sm font-semibold text-fg">{{ $t('productDetail.notFound') }}</div>
      <div class="mt-1 text-sm text-n56">{{ $t('productDetail.notFoundDesc') }}</div>
      <NuxtLink :to="storeContext.path('/products')" class="btn btn--tonal btn--sm mt-5 no-underline">{{ $t('productDetail.backToProducts') }}</NuxtLink>
    </div>

    <template v-if="product && !loading">
      <section v-if="relatedProducts.length > 0" class="mt-10">
        <h2 class="mk-title mb-4">{{ $t('productDetail.relatedProducts') }}</h2>
        <div class="grid grid-cols-3 gap-x-3 gap-y-4 tab:grid-cols-5 tab:gap-4 desk:grid-cols-7">
          <MarketProductCard v-for="rp in relatedProducts" :key="storeProductIdOf(rp)" :product="rp" />
        </div>
      </section>

      <!-- 手机/平板：吸底购买栏 -->
      <div v-if="!isTelegram" class="mk-buybar fixed inset-x-0 bottom-0 z-40 border-t border-n8 bg-white pb-[env(safe-area-inset-bottom)] desk:hidden">
        <div class="mk-container flex h-16 items-center gap-3">
          <div class="min-w-0 flex-1">
            <div class="text-xs text-n56">{{ $t('market.total') }}</div>
            <div class="mk-price mk-grad-text truncate text-xl">{{ totalPrice }}</div>
          </div>
          <button
            type="button"
            class="btn btn--outline btn--icon h-11 w-11 shrink-0 rounded-full"
            :class="isFavorited ? 'text-red ring-red/40' : ''"
            :disabled="favLoading"
            :aria-pressed="isFavorited"
            :aria-label="$t('productDetail.addToFavorites')"
            @click="toggleFavorite"
          >
            <UIcon name="i-lucide-heart" :class="isFavorited ? 'fill-current' : ''" />
          </button>
          <button type="button" class="btn btn--filled h-11 shrink-0 rounded-full px-7 text-sm" :disabled="!canBuy" @click="handleBuyNow">
            {{ $t('productDetail.buyNow') }}
          </button>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { ProductDetailPageVM } from '~/composables/useProductDetailPage'
import { formatMoney } from '~/utils/money'
import { storeProductIdOf, storeSkuIdOf } from '~/utils/store-context'
import MarketProductCard from '../components/MarketProductCard.vue'
import { fallbackTone } from '../theme'

const props = defineProps<{ vm: ProductDetailPageVM }>()
const {
  cachedCoverImageUrl, product, relatedProducts, loading, selectedSkuIndex, activeImageIndex, quantity,
  isFavorited, favLoading, descriptorFields, descriptorFailed, dynamicElementValues, hasEmailInDescriptor,
  getFieldOptions, isSelectField, setElementValue, emailInput, selectSku, decreaseQuantity, increaseQuantity,
  validateQuantity, getFieldLabel, getFieldPlaceholder, currentSku, galleryImages, currentPrice,
  fetchDetail, toggleFavorite, handleBuyNow,
} = toRefs(props.vm)

const storeContext = useStoreContext()
const { isTelegram } = useTelegramMode()

const imageCount = computed(() => galleryImages.value.length)
const coverUrl = computed(() => galleryImages.value[activeImageIndex.value] || cachedCoverImageUrl.value || '')
const initial = computed(() => [...(product.value?.name || '').trim()][0]?.toUpperCase() || '·')

const canBuy = computed(() => !!currentSku.value?.available && !!product.value?.available)

const totalPrice = computed(() => {
  const sku = currentSku.value
  if (!sku) return currentPrice.value
  return formatMoney(Number(sku.priceAmount || 0) * Math.max(1, Number(quantity.value) || 1), sku.priceCurrency || 'USD')
})

const coverRef = ref<HTMLImageElement>()
const coverBroken = ref(false)

/** 1×1 之类的占位图视同无图；complete 且宽度为 0 是加载失败 */
function checkCover() {
  const img = coverRef.value
  if (img?.complete && img.naturalWidth <= 2) coverBroken.value = true
}

function selectImage(idx: number) {
  coverBroken.value = false
  activeImageIndex.value = idx
}

watch(coverUrl, () => { coverBroken.value = false })
onMounted(checkCover)
</script>
