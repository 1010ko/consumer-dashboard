<template>
  <div class="pb-10">
    <PageHeader title="商品详情" back="/products" />

    <!-- Main Content -->
    <div class="max-w-275 mx-auto p-5">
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
                :src="product.image"
                :alt="product.name"
                class="w-full h-full object-cover"
              />
              <UBadge
                label="热卖爆款"
                class="absolute top-3 left-3 bg-gold-400 text-dark-800 rounded-full px-3.5 py-1.5 text-xs font-semibold"
              />
            </div>

            <!-- Thumbnails -->
            <div class="flex gap-2.5 mt-3 justify-center">
              <div
                v-for="i in 4"
                :key="i"
                class="w-17.5 h-17.5 rounded-lg overflow-hidden cursor-pointer transition-all duration-300 shrink-0"
                :class="i === 1
                  ? 'border-2 border-gold-400 scale-105'
                  : 'border-2 border-transparent hover:border-gold-400/50'"
              >
                <img :src="product.image" class="w-full h-full object-cover" />
              </div>
            </div>
          </div>

          <!-- Info Section -->
          <div class="flex-1 min-w-0">
            <h1 class="text-xl md:text-[22px] font-bold text-white leading-relaxed mb-3">
              {{ product.name }}
            </h1>
            <p class="text-sm text-gray-400 leading-relaxed mb-4">
              {{ product.desc }} 官方充值，即时到账，支持多平台账号，安全便捷
            </p>

            <!-- Price Box -->
            <div class="bg-gold-400/8 border border-gold-400/15 rounded-xl p-4 mb-4">
              <div class="text-xs text-gray-400 mb-1.5">限时特惠价</div>
              <div class="flex items-baseline gap-3">
                <span class="text-4xl font-extrabold text-gold-400">
                  <small class="text-base">${{ product.price.toFixed(2) }}</small>
                </span>
                <span class="text-base text-gray-500 line-through">
                  ${{ product.originalPrice.toFixed(2) }}
                </span>
                <UBadge
                  :label="product.discount"
                  class="bg-gold-400 text-dark-800 rounded-md px-2.5 py-1 text-xs font-semibold"
                />
              </div>
              <div class="text-xs text-gray-400 mt-2">
                已售 <span class="text-gold-400">{{ product.sold }}</span> 件 | 好评率
                <span class="text-gold-400">{{ product.rating }}</span> | 即时到账
              </div>
            </div>

            <!-- Spec: Label -->
            <div class="mb-4">
              <div class="text-[13px] text-gray-400 font-medium mb-2.5">
                {{ product.specs.label }}
              </div>
              <div class="flex flex-wrap gap-2.5">
                <UButton
                  v-for="(opt, idx) in product.specs.options"
                  :key="idx"
                  :label="opt"
                  :variant="selectedSpec === idx ? 'solid' : 'subtle'"
                  :color="selectedSpec === idx ? 'primary' : 'neutral'"
                  size="md"
                  class="rounded-lg"
                  @click="selectedSpec = idx"
                />
              </div>
            </div>

            <!-- Spec: Account Type -->
            <div class="mb-4">
              <div class="text-[13px] text-gray-400 font-medium mb-2.5">
                {{ product.accountType.label }}
              </div>
              <div class="flex flex-wrap gap-2.5">
                <UButton
                  v-for="(opt, idx) in product.accountType.options"
                  :key="idx"
                  :label="opt"
                  :variant="selectedAccountType === idx ? 'solid' : 'subtle'"
                  :color="selectedAccountType === idx ? 'primary' : 'neutral'"
                  size="md"
                  class="rounded-lg"
                  @click="selectedAccountType = idx"
                />
              </div>
            </div>

            <!-- Game Account Input -->
            <div class="mb-4">
              <div class="text-[13px] text-gray-400 font-medium mb-2.5">游戏账号</div>
              <UInput
                v-model="gameAccount"
                placeholder="请输入您的游戏账号"
                size="lg"
                class="w-full"
                :ui="{
                  base: 'bg-white/5 border-white/15 text-white placeholder:text-gray-500 focus:border-gold-400 focus:ring-gold-400/20 rounded-[10px]',
                }"
              />
              <div class="text-xs text-orange-400 mt-2">
                请确保账号输入正确，充值将发送至该账号
              </div>
            </div>

             <!-- email Input -->
            <div class="mb-4">
              <div class="text-[13px] text-gray-400 font-medium mb-2.5">发送方式</div>
              <UInput
                v-model="gameAccount"
                placeholder="请输入邮箱地址"
                size="lg"
                class="w-full"
                :ui="{
                  base: 'bg-white/5 border-white/15 text-white placeholder:text-gray-500 focus:border-gold-400 focus:ring-gold-400/20 rounded-[10px]',
                }"
              />
              <div class="text-xs text-orange-400 mt-2">
                选填，订单确认信息将发送到此邮箱
              </div>
            </div>

            <!-- Quantity Selector -->
            <div class="flex items-center gap-4 mb-5">
              <span class="text-[13px] text-gray-400 font-medium">购买数量</span>
              <div class="flex items-center gap-3">
                <UButton
                  variant="subtle"
                  color="neutral"
                  icon="i-lucide-minus"
                  size="md"
                  class="w-11 h-11 rounded-lg"
                  :disabled="quantity <= 1"
                  @click="quantity > 1 && quantity--"
                />
                <span class="text-lg font-semibold min-w-10 text-center text-white">
                  {{ quantity }}
                </span>
                <UButton
                  variant="subtle"
                  color="neutral"
                  icon="i-lucide-plus"
                  size="md"
                  class="w-11 h-11 rounded-lg"
                  @click="quantity++"
                />
              </div>
              <span class="text-xs text-gray-400">
                <span class="text-gold-400">即时到账</span>
              </span>
            </div>

            <!-- Action Buttons -->
            <div class="flex gap-3 mt-5">
              <UButton
                label="立即购买"
                size="xl"
                class="flex-1 h-12.5 justify-center text-center rounded-[14px] text-base font-semibold bg-linear-to-r from-gold-400 to-yellow-500 text-dark-800 hover:shadow-[0_6px_20px_rgba(255,215,0,0.35)] hover:-translate-y-0.5 transition-all"
                @click="navigateTo('/order-confirm')"
              />
              <button
                class="w-12.5 h-12.5 rounded-[14px] bg-white/5 border border-white/10 flex items-center justify-center text-white/50 cursor-pointer transition-all hover:border-gold-400 hover:bg-gold-400/10 hover:text-gold-400"
              >
                <UIcon name="i-lucide-heart" class="w-5 h-5" />
              </button>

            </div>

            <!-- Service Tags -->
            <div class="flex items-center gap-3 pt-4 mt-4 border-t border-white/6 text-xs text-gray-500">
              <span class="flex items-center gap-1">
                <img src="/img/Frame@2x.png" class="w-4 h-4 object-contain" alt="官方授权" />
                官方授权
              </span>
              <span class="flex items-center gap-1">
                <img src="/img/Frame@2x(1).png" class="w-4 h-4 object-contain" alt="即时到账" />
                即时到账
              </span>
              <span class="flex items-center gap-1">
                <img src="/img/Frame@2x(2).png" class="w-4 h-4 object-contain" alt="安全充值" />
                安全充值
              </span>
              <span class="flex items-center gap-1">
                <img src="/img/Frame@2x(3).png" class="w-4 h-4 object-contain" alt="充值优惠" />
                充值优惠
              </span>
              <span class="flex items-center gap-1">
                <img src="/img/Frame@2x(4).png" class="w-4 h-4 object-contain" alt="24/7客服" />
                24/7客服
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Related Products -->
      <div
        class="rounded-2xl p-5"
        style="background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06)"
      >
        <div class="text-[17px] font-bold text-white mb-4">相关推荐</div>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div
            v-for="rp in relatedProducts"
            :key="rp.id"
            class="rounded-xl overflow-hidden cursor-pointer transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(0,0,0,0.4)]"
            style="background: rgba(255,255,255,0.02); border: 1px solid rgba(255,255,255,0.06)"
            @click="navigateTo(`/product-detail/${rp.id}`)"
          >
            <div class="h-30 overflow-hidden">
              <img :src="rp.image" class="w-full h-full object-cover" />
            </div>
            <div class="p-3">
              <div class="text-[13px] font-medium text-white mb-1.5">{{ rp.name }}</div>
              <div class="text-base font-bold text-red-400">
                <small class="text-[11px]">$</small>{{ rp.price.toFixed(2) }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const route = useRoute()
const { getProduct, products } = useMockData()
const product = getProduct(route.params.id as string)
const selectedSpec = ref(1)
const selectedAccountType = ref(0)
const gameAccount = ref('')
const quantity = ref(1)
const relatedProducts = products.filter(p => p.id !== product.id).slice(0, 4)
</script>
