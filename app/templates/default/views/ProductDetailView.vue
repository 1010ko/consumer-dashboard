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

        <!-- Description -->
        <div v-if="product.description" class="card order-4 min-w-0 p-5">
          <h2 class="h-card mb-3 text-fg">{{ $t('productDetail.descriptionTitle') }}</h2>
          <div
            class="text-sm leading-6 text-n72 [&_a]:text-accent [&_h3]:mb-1 [&_h3]:font-bold [&_h3]:text-fg [&_li]:mb-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-2 [&_strong]:font-bold [&_strong]:text-fg [&_ul]:list-disc [&_ul]:pl-5 [&>*:last-child]:mb-0"
            v-html="product.description"
          />
        </div>

        <!-- Related products -->
        <section v-if="relatedProducts.length > 0" class="order-5 min-w-0">
          <SectionHeading :title="$t('productDetail.relatedProducts')" />
          <div class="grid grid-cols-2 gap-3 tab:grid-cols-3">
            <ProductCard v-for="rp in relatedProducts" :key="storeProductIdOf(rp)" :product="rp" />
          </div>
        </section>
      </div>

      <!-- Right column: purchase card & supplier card -->
      <div class="order-2 min-w-0 flex flex-col gap-3 desk:sticky desk:top-20">
        <div class="card flex flex-col gap-5 p-5">
          <!-- Name / category / price -->
          <div>
            <div class="flex items-start justify-between gap-3">
              <h1 class="h-card text-fg">{{ product.name }}</h1>
              <span v-if="product.category" class="badge badge--neutral shrink-0">{{ product.category }}</span>
            </div>
            <div class="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span class="text-2xl font-extrabold tabular-nums tracking-tight text-fg">{{ currentPrice }}</span>
            </div>
          </div>

          <!-- SKU selector -->
          <div v-if="product.skus && product.skus.length > 0">
            <div class="label">{{ $t('productDetail.selectSpec') }}</div>
            <div class="grid grid-cols-2 gap-2">
              <button
                v-for="(sku, idx) in product.skus"
                :key="storeSkuIdOf(sku)"
                type="button"
                class="min-w-0 rounded-md p-3 text-left ring-1 ring-inset transition-colors duration-150"
                :class="[
                  selectedSkuIndex === idx
                    ? 'bg-accent-16 ring-accent-56 text-accent'
                    : 'bg-n4 ring-n8 text-fg hover:bg-n8',
                  !sku.available ? 'cursor-not-allowed opacity-50' : '',
                ]"
                :disabled="!sku.available"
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

          <div v-else-if="descriptorFailed" class="flex items-center gap-3 text-sm text-red-hover">
            <span>{{ $t('productDetail.elementsUnavailable') }}</span>
            <button type="button" class="btn btn--tonal btn--sm" @click="fetchDetail">
              {{ $t('common.retry') }}
            </button>
          </div>

          <!-- 通知邮箱不属于下单要素；业务 EMAIL 只在描述符声明时提交。 -->
          <div v-if="!hasEmailInDescriptor && !descriptorFailed" class="mt-4">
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
              :disabled="!currentSku || !currentSku.available || !product.available"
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
              <UIcon name="i-lucide-heart" class="size-5" :class="isFavorited ? 'fill-current' : ''" />
            </button>
          </div>
          <!-- 只保留平台支付事实；其余承诺无数据支撑，不替商户承诺 -->
          <div class="flex items-center gap-2 border-t border-n8 pt-4 text-xs font-semibold text-n72">
            <UIcon name="i-lucide-badge-check" class="size-4 shrink-0 text-accent" />
            <span class="truncate">{{ $t('productDetail.tagSecure') }}</span>
          </div>
        </div>

        <!-- Supplier card -->
        <div
          v-if="primarySupplier"
          class="card flex items-center justify-between gap-3 p-4"
        >
          <div class="flex min-w-0 items-center gap-3">
            <div class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-n8 text-fg ring-1 ring-inset ring-n16">
              <UIcon name="i-lucide-store" class="size-5 text-accent" />
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-1.5">
                <span class="truncate text-sm font-bold text-fg">{{ primarySupplier.name }}</span>
                <span class="badge badge--accent text-[10px]">{{ $t('supplier.certifiedShop') }}</span>
              </div>
              <div class="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs font-semibold text-n56">
                <span v-if="product.brand" class="truncate text-n72">{{ product.brand }}</span>
                <span v-if="product.brand">·</span>
                <span>{{ $t('supplier.brandSupplier') }}</span>
                <span>·</span>
                <span>{{ $t('supplier.officialAuthorized') }}</span>
              </div>
            </div>
          </div>
          <NuxtLink
            :to="storeContext.path(`/supplier/${encodeURIComponent(primarySupplier.supplierId)}`)"
            class="btn btn--tonal btn--sm shrink-0 gap-1 text-xs no-underline"
          >
            <span>{{ $t('supplier.visitShop') }}</span>
            <UIcon name="i-lucide-chevron-right" class="size-3.5" />
          </NuxtLink>
        </div>
      </div>
    </div>

    <!-- Not found -->
    <div v-else class="card flex flex-col items-center justify-center px-4 py-16 text-center">
      <UIcon name="i-lucide-package-search" class="mb-3 size-8 text-n32" />
      <div class="text-sm font-bold text-fg">{{ $t('productDetail.notFound') }}</div>
      <div class="mt-1 text-sm font-medium text-n56">{{ $t('productDetail.notFoundDesc') }}</div>
      <NuxtLink :to="storeContext.path('/products')" class="btn btn--tonal btn--sm mt-5 no-underline">{{ $t('productDetail.backToProducts') }}</NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ProductDetailPageVM } from '~/composables/useProductDetailPage'
import { formatMoney } from '~/utils/money'
import { storeProductIdOf, storeSkuIdOf } from '~/utils/store-context'

const props = defineProps<{ vm: ProductDetailPageVM }>()
const {
  cachedCoverImageUrl, product, relatedProducts, loading, selectedSkuIndex, activeImageIndex, quantity,
  isFavorited, favLoading, descriptorFields, descriptorFailed, dynamicElementValues, hasEmailInDescriptor,
  getFieldOptions, isSelectField, setElementValue, emailInput, selectSku, decreaseQuantity, increaseQuantity,
  validateQuantity, getFieldLabel, getFieldPlaceholder, currentSku, galleryImages, currentPrice, primarySupplier,
  fetchDetail, toggleFavorite, handleBuyNow,
} = toRefs(props.vm)

const storeContext = useStoreContext()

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
</script>
