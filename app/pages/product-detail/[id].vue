<template>
  <div class="pb-10">
    <PageHeader :title="$t('productDetail.title')" back="/products" />

    <!-- Loading Skeleton -->
    <div v-if="loading" class="max-w-275 mx-auto p-5 animate-pulse">
      <div class="bg-white/3 border border-white/6 rounded-2xl p-7 flex flex-col md:flex-row gap-7">
        <div class="w-full md:w-105 h-95 bg-white/5 rounded-xl"></div>
        <div class="flex-1 space-y-4">
          <div class="h-6 bg-white/8 rounded w-3/4"></div>
          <div class="h-4 bg-white/5 rounded w-1/2"></div>
          <div class="h-24 bg-white/5 rounded-xl"></div>
          <div class="h-10 bg-white/5 rounded"></div>
        </div>
      </div>
    </div>

    <!-- Main Content -->
    <div v-else-if="product" class="max-w-275 mx-auto p-5">
      <!-- Product Detail Card -->
      <div
        class="rounded-2xl overflow-hidden mb-4"
        style="background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06)"
      >
        <div class="flex flex-col md:flex-row gap-7 p-7">
          <!-- Gallery -->
          <div class="w-full md:w-105 shrink-0">
            <!-- Main Image -->
            <div class="relative w-full h-70 md:h-95 rounded-xl overflow-hidden">
              <img
                :src="activeImage"
                :alt="product.name"
                class="w-full h-full object-cover"
              />
              <UBadge
                v-if="product.tags && product.tags[0]"
                :label="product.tags[0]"
                class="absolute top-3 left-3 bg-gold-400 text-dark-800 rounded-full px-3.5 py-1.5 text-xs font-semibold"
              />
            </div>

            <!-- Thumbnails -->
            <div v-if="product.images && product.images.length > 1" class="flex gap-2.5 mt-3 justify-center">
              <div
                v-for="(img, idx) in product.images"
                :key="idx"
                class="w-17.5 h-17.5 rounded-lg overflow-hidden cursor-pointer transition-all duration-300 shrink-0"
                :class="idx === activeImageIndex
                  ? 'border-2 border-gold-400 scale-105'
                  : 'border-2 border-transparent hover:border-gold-400/50'"
                @click="activeImageIndex = idx"
              >
                <img :src="img" class="w-full h-full object-cover" />
              </div>
            </div>
          </div>

          <!-- Info Section -->
          <div class="flex-1 min-w-0">
            <h1 class="text-xl md:text-[22px] font-bold text-white leading-relaxed mb-3">
              {{ product.name }}
            </h1>
            <p class="text-sm text-gray-400 leading-relaxed mb-4">
              {{ product.description || ('productDetail.defaultDesc') }}
            </p>

            <!-- Price Box -->
            <div class="bg-gold-400/8 border border-gold-400/15 rounded-xl p-4 mb-4">
              <div class="text-xs text-gray-400 mb-1.5">{{ $t('productDetail.price') }}</div>
              <div class="flex items-baseline gap-3">
                <span class="text-4xl font-extrabold text-gold-400">
                  <small class="text-base">{{ currentSku?.priceCurrency || 'USD' }}</small>
                  {{ currentSku ? (Number(currentSku.priceAmount) / 100).toFixed(2) : '0.00' }}
                </span>
                <UBadge
                  v-if="currentSku?.soldOut"
                  :label="$t('productDetail.soldOut')"
                  color="error"
                  class="rounded-md px-2.5 py-1 text-xs font-semibold"
                />
              </div>
              <div class="text-xs text-gray-400 mt-2">
                {{ $t('productDetail.category') }}: <span class="text-gold-400">{{ product.category }}</span> | {{ $t('productDetail.stock') }}:
                <span class="text-gold-400">{{ currentSku?.stock ?? ('productDetail.stockAmple') }}</span>
              </div>
            </div>

            <!-- SKU Spec Select -->
            <div v-if="product.skus && product.skus.length > 0" class="mb-4">
              <div class="text-[13px] text-gray-400 font-medium mb-2.5">
                {{ $t('productDetail.selectSpec') }}
              </div>
              <div class="flex flex-wrap gap-2.5">
                <UButton
                  v-for="(sku, idx) in product.skus"
                  :key="sku.skuId"
                  :label="`${sku.specName} (${sku.priceCurrency} ${(Number(sku.priceAmount)/100).toFixed(2)})`"
                  :variant="selectedSkuIndex === idx ? 'solid' : 'subtle'"
                  :color="selectedSkuIndex === idx ? 'primary' : 'neutral'"
                  size="md"
                  class="rounded-lg"
                  @click="selectSku(idx)"
                />
              </div>
            </div>

            <!-- Dynamic Order Element Form (getOrderElementDescriptor 驱动) -->
            <div v-if="descriptorFields.length > 0" class="space-y-4 mb-4">
              <div v-for="field in descriptorFields" :key="field.atomCode">
                <div class="text-[13px] text-gray-400 font-medium mb-2 flex items-center justify-between">
                  <span>{{ getFieldLabel(field) }} <span v-if="field.required" class="text-red-400">*</span></span>
                  <span v-if="field.presence === 'PROVIDER'" class="text-[11px] text-zinc-500">{{ $t('productDetail.providerVerification') }}</span>
                </div>

                <!-- SELECT Control -->
                <div v-if="field.control === 'SELECT' || (elementOptionsMap[field.atomCode] && (elementOptionsMap[field.atomCode]?.length ?? 0) > 0)">
                  <USelect
                    v-model="dynamicElementValues[field.atomCode]"
                    :items="getFieldOptions(field)"
                    :placeholder="field.required ? ('productDetail.selectPlaceholder') : ('productDetail.selectOptionalPlaceholder')"
                    class="w-full"
                  />
                </div>

                <!-- TEXTAREA Control -->
                <div v-else-if="field.control === 'TEXTAREA'">
                  <textarea
                    v-model="dynamicElementValues[field.atomCode]"
                    rows="3"
                    :placeholder="getFieldPlaceholder(field)"
                    class="w-full bg-white/5 border border-white/15 rounded-[10px] p-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-gold-400"
                  />
                </div>

                <!-- Default TEXT Input Control -->
                <div v-else>
                  <UInput
                    v-model="dynamicElementValues[field.atomCode]"
                    :placeholder="getFieldPlaceholder(field)"
                    size="lg"
                    class="w-full"
                    :ui="{
                      base: 'bg-white/5 border-white/15 text-white placeholder:text-gray-500 focus:border-gold-400 focus:ring-gold-400/20 rounded-[10px]',
                    }"
                  />
                </div>
              </div>
            </div>

            <!-- Fallback Inputs when no descriptor fields returned -->
            <div v-else class="space-y-4 mb-4">
              <div>
                <div class="text-[13px] text-gray-400 font-medium mb-2.5">{{ $t('productDetail.gameAccount') }} <span class="text-red-400">*</span></div>
                <UInput
                  v-model="gameAccount"
                  :placeholder="$t('productDetail.accountPlaceholder')"
                  size="lg"
                  class="w-full"
                  :ui="{
                    base: 'bg-white/5 border-white/15 text-white placeholder:text-gray-500 focus:border-gold-400 focus:ring-gold-400/20 rounded-[10px]',
                  }"
                />
                <div class="text-xs text-orange-400 mt-1.5">
                  {{ $t('productDetail.accountNotice') }}
                </div>
              </div>

              <div>
                <div class="text-[13px] text-gray-400 font-medium mb-2.5">{{ $t('productDetail.emailOptional') }}</div>
                <UInput
                  v-model="emailInput"
                  :placeholder="$t('productDetail.emailPlaceholder')"
                  size="lg"
                  class="w-full"
                  :ui="{
                    base: 'bg-white/5 border-white/15 text-white placeholder:text-gray-500 focus:border-gold-400 focus:ring-gold-400/20 rounded-[10px]',
                  }"
                />
                <div class="text-xs text-orange-400 mt-1.5">
                  {{ $t('productDetail.emailNotice') }}
                </div>
              </div>
            </div>

            <!-- Quantity Selector -->
            <div class="flex items-center gap-4 mb-5">
              <span class="text-[13px] text-gray-400 font-medium shrink-0">{{ $t('productDetail.quantity') }}</span>
              <div class="inline-flex items-center bg-white/[0.04] border border-white/10 rounded-xl p-1 shadow-inner">
                <button
                  type="button"
                  class="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 text-white/80 hover:text-white flex items-center justify-center transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-white/5"
                  :disabled="quantity <= 1"
                  @click="decreaseQuantity"
                >
                  <UIcon name="i-lucide-minus" class="w-4 h-4" />
                </button>
                <input
                  v-model.number="quantity"
                  type="number"
                  min="1"
                  max="99"
                  class="w-12 text-center text-[15px] font-bold text-white bg-transparent border-none outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  @blur="validateQuantity"
                />
                <button
                  type="button"
                  class="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 text-white/80 hover:text-white flex items-center justify-center transition-all cursor-pointer"
                  @click="increaseQuantity"
                >
                  <UIcon name="i-lucide-plus" class="w-4 h-4" />
                </button>
              </div>
              <span class="inline-flex items-center gap-1 text-xs text-gold-400/90 font-medium bg-gold-400/10 border border-gold-400/20 px-2.5 py-1 rounded-lg">
                <UIcon name="i-lucide-zap" class="w-3.5 h-3.5 text-gold-400" />
                {{ $t('productDetail.instantDelivery') }}
              </span>
            </div>

            <!-- Action Buttons -->
            <div class="flex gap-3 mt-5">
              <UButton
                :label="$t('productDetail.buyNow')"
                size="xl"
                :disabled="currentSku?.soldOut"
                class="flex-1 h-12.5 justify-center text-center rounded-[14px] text-base font-semibold bg-linear-to-r from-gold-400 to-yellow-500 text-dark-800 hover:shadow-[0_6px_20px_rgba(255,215,0,0.35)] hover:-translate-y-0.5 transition-all cursor-pointer"
                @click="handleBuyNow"
              />
              <button
                :class="[
                  'w-12.5 h-12.5 rounded-[14px] border flex items-center justify-center cursor-pointer transition-all',
                  isFavorited
                    ? 'bg-red-500/15 border-red-500/40 text-red-400'
                    : 'bg-white/5 border-white/10 text-white/50 hover:border-gold-400 hover:bg-gold-400/10 hover:text-gold-400'
                ]"
                :title="$t('productDetail.addToFavorites')"
                @click="toggleFavorite"
              >
                <UIcon :name="isFavorited ? 'i-lucide-heart-handshake' : 'i-lucide-heart'" class="w-5 h-5" />
              </button>
            </div>

            <!-- Service Tags -->
            <div class="flex items-center gap-3 pt-4 mt-4 border-t border-white/6 text-xs text-gray-500">
              <span class="flex items-center gap-1">
                <img src="/img/Frame@2x.png" class="w-4 h-4 object-contain" :alt="$t('productDetail.tagOfficial')" />
                {{ $t('productDetail.tagOfficial') }}
              </span>
              <span class="flex items-center gap-1">
                <img src="/img/Frame@2x(1).png" class="w-4 h-4 object-contain" :alt="$t('productDetail.tagInstant')" />
                {{ $t('productDetail.tagInstant') }}
              </span>
              <span class="flex items-center gap-1">
                <img src="/img/Frame@2x(2).png" class="w-4 h-4 object-contain" :alt="$t('productDetail.tagSecure')" />
                {{ $t('productDetail.tagSecure') }}
              </span>
              <span class="flex items-center gap-1">
                <img src="/img/Frame@2x(3).png" class="w-4 h-4 object-contain" :alt="$t('productDetail.tagPromo')" />
                {{ $t('productDetail.tagPromo') }}
              </span>
              <span class="flex items-center gap-1">
                <img src="/img/Frame@2x(4).png" class="w-4 h-4 object-contain" :alt="$t('productDetail.tagSupport')" />
                {{ $t('productDetail.tagSupport') }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Related Products (相关推荐 listRelatedProducts) -->
      <div
        v-if="relatedProducts.length > 0"
        class="rounded-2xl p-5"
        style="background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06)"
      >
        <div class="text-[17px] font-bold text-white mb-4">{{ $t('productDetail.relatedProducts') }}</div>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div
            v-for="rp in relatedProducts"
            :key="rp.productId"
            class="rounded-xl overflow-hidden cursor-pointer transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(0,0,0,0.4)]"
            style="background: rgba(255,255,255,0.02); border: 1px solid rgba(255,255,255,0.06)"
            @click="navigateTo(`/product-detail/${rp.productId}`)"
          >
            <div class="h-30 overflow-hidden">
              <img :src="rp.coverImageUrl" class="w-full h-full object-cover" />
            </div>
            <div class="p-3">
              <div class="text-[13px] font-medium text-white mb-1.5 truncate">{{ rp.name }}</div>
              <div class="text-base font-bold text-red-400">
                <small class="text-[11px]">{{ rp.priceCurrency }}</small>
                {{ (Number(rp.priceAmount) / 100).toFixed(2) }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ConsumerProductDetailReply, DescriptorField, ElementOption, ProductCard, SkuInfo } from '~/generated/api/consumer_bff.pb'

const { t } = useI18n()
const route = useRoute()
const productApi = useProductApi()
const authStore = useAuthStore()
const toast = useToast()

const productId = computed(() => route.params.id as string)

const product = ref<ConsumerProductDetailReply | null>(null)
const relatedProducts = ref<ProductCard[]>([])
const loading = ref(true)
const selectedSkuIndex = ref(0)
const activeImageIndex = ref(0)
const quantity = ref(1)
const isFavorited = ref(false)
const favLoading = ref(false)

// 动态下单要素描述符 state (getOrderElementDescriptor & getElementOptions)
const descriptorFields = ref<DescriptorField[]>([])
const elementOptionsMap = ref<Record<string, ElementOption[]>>({})
const dynamicElementValues = ref<Record<string, string>>({})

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

// 静态兜底表单输入
const gameAccount = ref('')
const emailInput = ref('')

function selectSku(idx: number) {
  selectedSkuIndex.value = idx
}

function decreaseQuantity() {
  if (quantity.value > 1) quantity.value--
}

function increaseQuantity() {
  quantity.value++
}

function validateQuantity() {
  if (!quantity.value || quantity.value < 1) {
    quantity.value = 1
  }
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

const activeImage = computed(() => {
  if (!product.value) return ''
  if (product.value.images && product.value.images.length > activeImageIndex.value) {
    return product.value.images[activeImageIndex.value]
  }
  return product.value.coverImageUrl || ''
})

async function fetchDetail() {
  loading.value = true
  try {
    const [detailRes, relatedRes, elementDescRes] = await Promise.all([
      productApi.getProductDetail(productId.value),
      productApi.listRelatedProducts(productId.value),
      productApi.getOrderElementDescriptor(productId.value).catch(() => null),
    ])
    product.value = detailRes
    relatedProducts.value = relatedRes.items ?? []
    isFavorited.value = detailRes.isFavorited ?? false
    selectedSkuIndex.value = 0

    // 处理动态要素描述符 (getOrderElementDescriptor)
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
  } catch (err: any) {
    toast.add({ title: err.message || t('productDetail.loadFailed'), color: 'error' })
  } finally {
    loading.value = false
  }
}

async function toggleFavorite() {
  if (!authStore.isLoggedIn) {
    toast.add({ title: t('productDetail.loginFirstForFavorite'), color: 'warning' })
    navigateTo('/login')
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
    if (err.statusCode === 401 || (err.message && (err.message.includes('401') || err.message.includes('未登录') || err.message.toLowerCase().includes('unauthorized')))) {
      toast.add({ title: t('productDetail.loginFirstForFavorite'), color: 'warning' })
      navigateTo('/login')
    } else {
      toast.add({ title: err.message || t('productDetail.operationFailed'), color: 'error' })
    }
  } finally {
    favLoading.value = false
  }
}

function handleBuyNow() {
  if (!currentSku.value) return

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
      elements: JSON.stringify(dynamicElementValues.value),
    },
  })
}

onMounted(() => {
  fetchDetail()
})

watch(productId, () => {
  fetchDetail()
})
</script>

<style scoped>
</style>
