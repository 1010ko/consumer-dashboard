<template>
  <div :class="product ? 'pb-24 tab:pb-0' : ''">
    <!-- Loading -->
    <div v-if="loading" class="grid gap-8 desk:grid-cols-[400px_1fr]">
      <div class="flex flex-col gap-4">
        <div class="flex items-start gap-4">
          <div class="aspect-square w-24 shrink-0 overflow-hidden rounded-xl" style="background: var(--color-surface-accented)">
            <img v-if="cachedCoverImageUrl" :src="cachedCoverImageUrl" :alt="$t('productDetail.title')" class="h-full w-full object-cover" />
            <div v-else class="skeleton h-full w-full" />
          </div>
          <div class="flex flex-1 flex-col gap-2 pt-1">
            <div class="skeleton h-6 w-2/3 rounded-md" />
            <div class="skeleton h-7 w-28 rounded-full" />
          </div>
        </div>
        <div class="skeleton h-40 rounded-xl" />
      </div>
      <div class="flex flex-col gap-5">
        <div class="skeleton h-64 rounded-xl" />
        <div class="skeleton h-40 rounded-xl" />
        <div class="skeleton h-28 rounded-xl" />
      </div>
    </div>

    <!-- Detail -->
    <div v-else-if="product">
      <div class="grid gap-6 desk:grid-cols-[400px_1fr] desk:gap-10">
        <!-- 左栏：商品标识 + 完整说明（Codashop 商品页左栏） -->
        <aside class="flex min-w-0 flex-col gap-4">
          <div class="flex items-start gap-4">
            <ArcadeThumb :src="coverImage" :name="product.name" class="aspect-square w-24 rounded-xl" text-class="text-4xl" />
            <div class="min-w-0 flex-1">
              <h1 class="text-lg font-bold leading-6 text-fg tab:text-xl tab:leading-7">{{ product.name }}</h1>
              <div v-if="product.category" class="mt-0.5 text-sm text-secondary">{{ product.category }}</div>
              <div class="mt-2.5 flex flex-wrap items-center gap-2">
                <span v-if="!isTelegram" class="inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-fg" style="background: rgb(255 255 255 / 0.1)">
                  <UIcon name="i-lucide-shield-check" style="width: 14px; height: 14px; color: #7ee2a8" />
                  {{ $t('arcade.securePayments') }}
                </span>
                <button
                  v-if="!isTelegram"
                  type="button"
                  class="inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors"
                  :class="isFavorited ? 'text-white' : 'text-fg'"
                  :style="{ background: isFavorited ? 'var(--color-accent)' : 'rgb(255 255 255 / 0.1)' }"
                  :disabled="favLoading"
                  :aria-pressed="isFavorited"
                  :aria-label="$t('productDetail.addToFavorites')"
                  @click="toggleFavorite"
                >
                  <UIcon name="i-lucide-heart" :class="isFavorited ? 'fill-current' : ''" style="width: 14px; height: 14px" />
                  {{ $t('productDetail.addToFavorites') }}
                </button>
              </div>
            </div>
          </div>

          <div
            v-if="product.description"
            class="ac-desc text-[15px] leading-[26px] text-fg/90 [&_a]:underline [&_h3]:mb-1 [&_h3]:font-bold [&_h3]:text-fg [&_li]:mb-1 [&_ol]:list-decimal [&_p]:mb-3 [&_strong]:font-bold [&_strong]:text-fg [&_ul]:list-disc [&>*:last-child]:mb-0"
            v-html="product.description"
          />
        </aside>

        <!-- 右栏：编号步骤卡。需要账号信息的商品先填账号，卡密类先选面额（与 Codashop 一致），结账卡始终最后 -->
        <div class="flex min-w-0 flex-col gap-3">
          <!-- 填写信息 -->
          <!-- Telegram 小程序只能浏览：下单信息、数量与结账卡整块不出，只留规格与价格 -->
          <section v-if="!isTelegram" class="ac-step" :style="{ order: accountFirst ? 1 : 2 }">
            <div class="ac-step__head">
              <span class="ac-step__num">{{ accountFirst ? 1 : 2 }}</span>
              <h2 class="ac-step__title">{{ accountFirst ? $t('arcade.step1') : $t('productDetail.emailOptional') }}</h2>
            </div>

            <div v-if="descriptorFields.length > 0" class="grid gap-4 tab:grid-cols-2">
              <div v-for="field in descriptorFields" :key="field.atomCode" :class="field.control === 'TEXTAREA' ? 'tab:col-span-2' : ''">
                <label class="ac-label flex items-center justify-between gap-2" :for="`el-${field.atomCode}`">
                  <span>
                    {{ getFieldLabel(field) }}
                    <span v-if="field.required" class="text-[#e5484d]">*</span>
                  </span>
                  <span v-if="field.presence === 'PROVIDER'" class="text-xs font-medium text-[#8a7795]">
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
                  <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#6f5b7b]" style="width: 16px; height: 16px" />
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

            <div v-else-if="descriptorFailed" class="ac-alert ac-alert--error items-center">
              <UIcon name="i-lucide-circle-alert" />
              <span class="flex-1">{{ $t('productDetail.elementsUnavailable') }}</span>
              <button type="button" class="ac-btn ac-btn--line ac-btn--sm shrink-0" @click="fetchDetail">{{ $t('common.retry') }}</button>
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

          <!-- 选面额 + 数量 -->
          <section class="ac-step" :style="{ order: accountFirst ? 2 : 1 }">
            <div class="ac-step__head">
              <span v-if="!isTelegram" class="ac-step__num">{{ accountFirst ? 2 : 1 }}</span>
              <h2 class="ac-step__title">{{ $t('arcade.step2') }}</h2>
            </div>

            <div v-if="product.skus && product.skus.length > 0" class="grid grid-cols-2 gap-2.5 min-[480px]:grid-cols-3 tab:grid-cols-4 desk:grid-cols-5">
              <button
                v-for="(sku, idx) in product.skus"
                :key="storeSkuIdOf(sku)"
                type="button"
                class="ac-sku min-h-[92px]"
                :aria-pressed="selectedSkuIndex === idx"
                :disabled="!sku.available"
                @click="selectSku(idx)"
              >
                <span class="ac-sku__name text-center">{{ sku.specName }}</span>
                <span class="ac-sku__price">{{ formatMoney(sku.priceAmount, sku.priceCurrency || 'USD') }}</span>
                <span v-if="sku.supplyAvailable === false" class="text-xs opacity-70">{{ $t('productDetail.temporarilyOutOfStock') }}</span>
              </button>
            </div>

            <div v-if="!isTelegram" class="mt-5 flex items-center gap-3 border-t pt-4" style="border-color: var(--ac-step-line)">
              <span class="ac-label mb-0">{{ $t('productDetail.quantity') }}</span>
              <div class="ml-auto flex items-center gap-2">
                <button
                  type="button"
                  class="flex h-9 w-9 items-center justify-center rounded-full bg-[#f1ecff] text-[#1f0b2b] transition-opacity disabled:opacity-40"
                  :disabled="quantity <= 1"
                  :aria-label="$t('productDetail.quantity')"
                  @click="decreaseQuantity"
                >
                  <UIcon name="i-lucide-minus" style="width: 16px; height: 16px" />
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
                  class="flex h-9 w-9 items-center justify-center rounded-full bg-[#f1ecff] text-[#1f0b2b]"
                  :aria-label="$t('productDetail.quantity')"
                  @click="increaseQuantity"
                >
                  <UIcon name="i-lucide-plus" style="width: 16px; height: 16px" />
                </button>
              </div>
            </div>
          </section>

          <!-- 结账：所选面额 + 价格 + 购买按钮放在卡片里（Codashop 第 3 步） -->
          <section v-if="!isTelegram" class="ac-step" style="order: 3">
            <div class="ac-step__head">
              <span class="ac-step__num">3</span>
              <h2 class="ac-step__title">{{ $t('arcade.step3') }}</h2>
            </div>
            <div class="flex flex-wrap items-center gap-x-6 gap-y-3">
              <div class="min-w-0 flex-1">
                <div class="truncate text-xs text-[#6f5b7b]">
                  {{ currentSku?.specName || $t('arcade.ctaPick') }}<template v-if="currentSku"> × {{ quantity }}</template>
                </div>
                <div class="flex items-baseline gap-1.5">
                  <span class="text-xs font-semibold uppercase text-[#6f5b7b]">{{ $t('arcade.summaryTotal') }}</span>
                  <span class="text-2xl font-bold tabular-nums text-[#1f0b2b]">{{ currentPrice }}</span>
                </div>
              </div>
              <button
                v-if="!isTelegram"
                type="button"
                class="ac-btn ac-btn--primary w-full min-[480px]:w-auto"
                :disabled="!currentSku || !currentSku.available || !product.available"
                @click="handleBuyNow"
              >
                <UIcon name="i-lucide-shopping-cart" style="width: 18px; height: 18px" />
                {{ $t('productDetail.buyNow') }}
              </button>
            </div>
          </section>
        </div>
      </div>

      <!-- 相关推荐：整宽 6 列 -->
      <section v-if="relatedProducts.length > 0" class="mt-12">
        <h2 class="ac-title mb-4">{{ $t('productDetail.relatedProducts') }}</h2>
        <div class="grid grid-cols-3 gap-3 tab:grid-cols-4 tab:gap-4 desk:grid-cols-6">
          <ArcadeTile v-for="rp in relatedProducts" :key="storeProductIdOf(rp)" :product="rp" />
        </div>
      </section>

      <!-- 手机：吸底购买栏（桌面在结账卡内购买） -->
      <div v-if="!isTelegram" class="tab:hidden">
        <div class="ac-cta">
          <div class="ac-cta__info">
            <div class="truncate text-xs text-white/80">{{ currentSku?.specName || $t('arcade.ctaPick') }}</div>
            <div class="text-lg font-bold tabular-nums leading-6">{{ currentPrice }}</div>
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
    </div>

    <!-- Not found -->
    <div v-else class="ac-panel mx-auto flex max-w-[480px] flex-col items-center px-6 py-14 text-center">
      <span class="ac-status ac-status--brand h-14 w-14"><UIcon name="i-lucide-package-search" style="width: 26px; height: 26px" /></span>
      <div class="mt-4 text-lg font-bold">{{ $t('productDetail.notFound') }}</div>
      <div class="ac-muted mt-1 text-sm">{{ $t('productDetail.notFoundDesc') }}</div>
      <NuxtLink :to="storeContext.path('/products')" class="ac-btn ac-btn--primary mt-6 no-underline">{{ $t('productDetail.backToProducts') }}</NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ProductDetailPageVM } from '~/composables/useProductDetailPage'
import { formatMoney } from '~/utils/money'
import { storeProductIdOf, storeSkuIdOf } from '~/utils/store-context'
import ArcadeThumb from '../components/ArcadeThumb.vue'
import ArcadeTile from '../components/ArcadeTile.vue'

const props = defineProps<{ vm: ProductDetailPageVM }>()
const {
  cachedCoverImageUrl, product, relatedProducts, loading, selectedSkuIndex, quantity,
  isFavorited, favLoading, descriptorFields, descriptorFailed, dynamicElementValues, hasEmailInDescriptor,
  getFieldOptions, isSelectField, setElementValue, emailInput, selectSku, decreaseQuantity, increaseQuantity,
  validateQuantity, getFieldLabel, getFieldPlaceholder, currentSku, galleryImages, currentPrice,
  fetchDetail, toggleFavorite, handleBuyNow,
} = toRefs(props.vm)

const storeContext = useStoreContext()
const { isTelegram } = useTelegramMode()
const coverImage = computed(() => galleryImages.value[0] || cachedCoverImageUrl.value)

/** 有下单要素（账号、区服等）或要素加载失败时先填信息；纯卡密类先选面额、再填接收邮箱 */
const accountFirst = computed(() => descriptorFields.value.length > 0 || descriptorFailed.value)
</script>

<style scoped>
/* Codashop 面额卡：上半白底面额名、下半浅紫底价格；选中描边沿用 .ac-sku[aria-pressed] */
.ac-sku { background: #ffffff; }
.ac-sku :deep(.ac-sku__price), .ac-sku .ac-sku__price { background: #f4f0ff; }
/* 富文本列表缩进被全局 ul/ol 清零，这里补回 */
.ac-desc :deep(ul), .ac-desc :deep(ol) { padding-left: 1.25rem !important; }
</style>
