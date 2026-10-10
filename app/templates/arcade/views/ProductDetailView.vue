<template>
  <div :class="product ? 'pb-24' : ''">
    <!-- Loading -->
    <div v-if="loading" class="grid gap-6 desk:grid-cols-[360px_1fr]">
      <div class="flex flex-col gap-4">
        <div class="aspect-square w-28 overflow-hidden rounded-2xl bg-n8">
          <img v-if="cachedCoverImageUrl" :src="cachedCoverImageUrl" :alt="$t('productDetail.title')" class="h-full w-full object-cover" />
          <div v-else class="skeleton h-full w-full" />
        </div>
        <div class="skeleton h-8 w-2/3" />
        <div class="skeleton h-32" />
      </div>
      <div class="flex flex-col gap-6">
        <div class="skeleton h-48 rounded-2xl" />
        <div class="skeleton h-72 rounded-2xl" />
      </div>
    </div>

    <!-- Detail -->
    <div v-else-if="product" class="grid gap-6 desk:grid-cols-[360px_1fr] desk:items-start">
      <!-- Left: product identity -->
      <aside class="flex flex-col gap-4 desk:sticky desk:top-[calc(var(--header-h)+24px)]">
        <div class="flex items-start gap-4">
          <div class="relative aspect-square w-24 shrink-0 overflow-hidden rounded-2xl bg-n8 tab:w-28">
            <img v-if="coverImage" :src="coverImage" :alt="product.name" class="h-full w-full object-cover" />
            <div v-else class="flex h-full w-full items-center justify-center text-n32">
              <UIcon name="i-lucide-gamepad-2" class="size-10" />
            </div>
          </div>
          <div class="min-w-0 flex-1">
            <h1 class="text-xl font-black uppercase leading-tight text-fg tab:text-2xl">{{ product.name }}</h1>
            <div v-if="product.category" class="mt-1 text-sm font-semibold text-n56">{{ product.category }}</div>
            <div class="mt-3 flex flex-wrap items-center gap-2">
              <span class="inline-flex h-7 items-center gap-1.5 rounded-full bg-n8 px-3 text-xs font-bold text-fg">
                <UIcon name="i-lucide-shield-check" class="size-3.5 text-[#7ee2a8]" />
                {{ $t('arcade.securePayments') }}
              </span>
              <span class="inline-flex h-7 items-center gap-1.5 rounded-full bg-n8 px-3 text-xs font-bold text-fg">
                <UIcon name="i-lucide-zap" class="size-3.5 text-[#ffd166]" />
                {{ $t('productDetail.instantDelivery') }}
              </span>
              <button
                type="button"
                class="inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-xs font-bold transition-colors"
                :class="isFavorited ? 'bg-red-16 text-red-hover' : 'bg-n8 text-fg hover:bg-n12'"
                :disabled="favLoading"
                :aria-pressed="isFavorited"
                :aria-label="$t('productDetail.addToFavorites')"
                @click="toggleFavorite"
              >
                <UIcon name="i-lucide-heart" class="size-3.5" :class="isFavorited ? 'fill-current' : ''" />
                {{ $t('productDetail.addToFavorites') }}
              </button>
            </div>
          </div>
        </div>

        <div
          v-if="product.description"
          class="text-sm leading-6 text-n72 [&_a]:text-accent [&_h3]:mb-1 [&_h3]:font-bold [&_h3]:text-fg [&_li]:mb-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-2 [&_strong]:font-bold [&_strong]:text-fg [&_ul]:list-disc [&_ul]:pl-5 [&>*:last-child]:mb-0"
          v-html="product.description"
        />
        <p v-else class="text-sm leading-6 text-n72">{{ $t('productDetail.defaultDesc') }}</p>
      </aside>

      <!-- Right: numbered purchase steps -->
      <div class="flex min-w-0 flex-col gap-4">
        <!-- 1. Order elements -->
        <section class="ac-step">
          <div class="ac-step__head">
            <span class="ac-step__num">1</span>
            <h2 class="ac-step__title">{{ $t('arcade.step1') }}</h2>
          </div>

          <div v-if="descriptorFields.length > 0" class="grid gap-4 tab:grid-cols-2">
            <div v-for="field in descriptorFields" :key="field.atomCode" :class="field.control === 'TEXTAREA' ? 'tab:col-span-2' : ''">
              <label class="ac-label flex items-center justify-between gap-2" :for="`el-${field.atomCode}`">
                <span>
                  {{ getFieldLabel(field) }}
                  <span v-if="field.required" class="text-[#e5484d]">*</span>
                </span>
                <span v-if="field.presence === 'PROVIDER'" class="text-xs font-semibold text-[#a594ae]">
                  {{ $t('productDetail.providerVerification') }}
                </span>
              </label>

              <div v-if="isSelectField(field)" class="relative">
                <select
                  :id="`el-${field.atomCode}`"
                  class="ac-input appearance-none pr-10"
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
                <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-[#6f5b7b]" />
              </div>

              <textarea
                v-else-if="field.control === 'TEXTAREA'"
                :id="`el-${field.atomCode}`"
                v-model="dynamicElementValues[field.atomCode]"
                rows="3"
                :placeholder="getFieldPlaceholder(field)"
                class="ac-input"
              />

              <input
                v-else
                :id="`el-${field.atomCode}`"
                v-model="dynamicElementValues[field.atomCode]"
                type="text"
                :placeholder="getFieldPlaceholder(field)"
                class="ac-input"
              />
            </div>
          </div>

          <div v-else-if="descriptorFailed" class="flex items-center gap-3 text-sm font-semibold text-[#e5484d]">
            <span>{{ $t('productDetail.elementsUnavailable') }}</span>
            <button type="button" class="h-8 rounded-full bg-[#f1e9f5] px-4 text-xs font-bold text-[#1f0b2b]" @click="fetchDetail">
              {{ $t('common.retry') }}
            </button>
          </div>

          <!-- 通知邮箱不属于下单要素；业务 EMAIL 只在描述符声明时提交。 -->
          <div v-if="!hasEmailInDescriptor && !descriptorFailed" :class="descriptorFields.length > 0 ? 'mt-4' : ''">
            <label class="ac-label" for="el-fallback-email">{{ $t('productDetail.emailOptional') }}</label>
            <input
              id="el-fallback-email"
              v-model="emailInput"
              type="email"
              :placeholder="$t('productDetail.emailPlaceholder')"
              class="ac-input"
            />
            <p class="ac-step__hint mt-1.5">{{ $t('productDetail.emailNotice') }}</p>
          </div>
        </section>

        <!-- 2. Denomination + quantity -->
        <section class="ac-step">
          <div class="ac-step__head">
            <span class="ac-step__num">2</span>
            <h2 class="ac-step__title">{{ $t('arcade.step2') }}</h2>
          </div>

          <div v-if="product.skus && product.skus.length > 0" class="grid grid-cols-2 gap-3 tab:grid-cols-3">
            <button
              v-for="(sku, idx) in product.skus"
              :key="storeSkuIdOf(sku)"
              type="button"
              class="ac-sku min-h-24"
              :aria-pressed="selectedSkuIndex === idx"
              :disabled="!sku.available"
              @click="selectSku(idx)"
            >
              <span class="ac-sku__name">{{ sku.specName }}</span>
              <span class="ac-sku__price">{{ formatMoney(sku.priceAmount, sku.priceCurrency || 'USD') }}</span>
            </button>
          </div>

          <div class="mt-5 flex items-center gap-3">
            <span class="ac-label mb-0">{{ $t('productDetail.quantity') }}</span>
            <div class="ml-auto flex items-center gap-2">
              <button
                type="button"
                class="flex h-9 w-9 items-center justify-center rounded-full bg-[#f1e9f5] text-[#1f0b2b] transition-opacity disabled:opacity-40"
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
                class="ac-input h-9 w-16 px-0 text-center tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                @blur="validateQuantity"
              />
              <button
                type="button"
                class="flex h-9 w-9 items-center justify-center rounded-full bg-[#f1e9f5] text-[#1f0b2b]"
                :aria-label="$t('productDetail.quantity')"
                @click="increaseQuantity"
              >
                <UIcon name="i-lucide-plus" class="size-4" />
              </button>
            </div>
          </div>
        </section>

        <!-- 3. Summary -->
        <section class="ac-step">
          <div class="ac-step__head">
            <span class="ac-step__num">3</span>
            <h2 class="ac-step__title">{{ $t('arcade.step3') }}</h2>
          </div>
          <dl class="flex flex-col gap-2 text-sm">
            <div class="flex justify-between gap-4">
              <dt class="font-semibold text-[#6f5b7b]">{{ $t('arcade.summaryItem') }}</dt>
              <dd class="truncate text-right font-bold">{{ currentSku?.specName || '—' }}</dd>
            </div>
            <div class="flex justify-between gap-4">
              <dt class="font-semibold text-[#6f5b7b]">{{ $t('arcade.summaryQuantity') }}</dt>
              <dd class="font-bold tabular-nums">× {{ quantity }}</dd>
            </div>
            <div class="mt-1 flex items-baseline justify-between gap-4 border-t border-[#e3d7ea] pt-3">
              <dt class="font-bold">{{ $t('arcade.summaryTotal') }}</dt>
              <dd class="text-xl font-black tabular-nums text-[#ff5f86]">{{ currentPrice }}</dd>
            </div>
          </dl>
          <!-- 不用 ul：nuxt.config 首屏 CSS 的 ul { margin: 0; padding: 0 } 会压过间距工具类 -->
          <div class="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-[#e3d7ea] pt-4">
            <div v-for="g in guarantees" :key="g" class="flex items-center gap-2 text-xs font-semibold text-[#6f5b7b]">
              <UIcon name="i-lucide-badge-check" class="size-4 shrink-0 text-accent" />
              <span class="truncate">{{ g }}</span>
            </div>
          </div>
        </section>

        <!-- Related -->
        <section v-if="relatedProducts.length > 0" class="mt-6">
          <h2 class="ac-title mb-4">{{ $t('productDetail.relatedProducts') }}</h2>
          <div class="grid grid-cols-3 gap-3 tab:grid-cols-4">
            <ArcadeTile v-for="rp in relatedProducts" :key="storeProductIdOf(rp)" :product="rp" />
          </div>
        </section>
      </div>

      <!-- Floating buy pill -->
      <div class="ac-cta">
        <div class="ac-cta__info">
          <div class="truncate text-xs font-semibold text-white/80">{{ currentSku?.specName || $t('arcade.ctaPick') }}</div>
          <div class="text-lg font-black tabular-nums leading-6">{{ currentPrice }}</div>
        </div>
        <button
          type="button"
          class="ac-cta__btn"
          :disabled="!currentSku || !currentSku.available || !product.available"
          @click="handleBuyNow"
        >
          {{ $t('productDetail.buyNow') }}
        </button>
      </div>
    </div>

    <!-- Not found -->
    <div v-else class="card flex flex-col items-center justify-center px-4 py-16 text-center">
      <UIcon name="i-lucide-package-search" class="mb-3 size-8 text-n32" />
      <div class="text-sm font-bold text-fg">{{ $t('productDetail.notFound') }}</div>
      <div class="mt-1 text-sm font-medium text-n56">{{ $t('productDetail.notFoundDesc') }}</div>
      <NuxtLink :to="storeContext.path('/products')" class="btn btn--filled btn--sm mt-5 rounded-full no-underline">{{ $t('productDetail.backToProducts') }}</NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ProductDetailPageVM } from '~/composables/useProductDetailPage'
import { formatMoney } from '~/utils/money'
import { storeProductIdOf, storeSkuIdOf } from '~/utils/store-context'
import ArcadeTile from '../components/ArcadeTile.vue'

const props = defineProps<{ vm: ProductDetailPageVM }>()
const {
  cachedCoverImageUrl, product, relatedProducts, loading, selectedSkuIndex, quantity,
  isFavorited, favLoading, descriptorFields, descriptorFailed, dynamicElementValues, hasEmailInDescriptor,
  getFieldOptions, isSelectField, setElementValue, emailInput, selectSku, decreaseQuantity, increaseQuantity,
  validateQuantity, getFieldLabel, getFieldPlaceholder, currentSku, galleryImages, currentPrice,
  fetchDetail, toggleFavorite, handleBuyNow,
} = toRefs(props.vm)

const { t } = useI18n()
const storeContext = useStoreContext()
const coverImage = computed(() => galleryImages.value[0] || cachedCoverImageUrl.value)

// 五项平台服务承诺：文案归前端语言包（见 ConsumerProductDetailReply.serviceGuarantees 注释）
const guarantees = computed(() => [
  t('productDetail.tagOfficial'),
  t('productDetail.tagInstant'),
  t('productDetail.tagSecure'),
  t('productDetail.tagPromo'),
  t('productDetail.tagSupport'),
])
</script>
