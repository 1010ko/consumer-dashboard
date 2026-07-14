<template>
  <div class="min-h-screen bg-[#0a0a0f] pb-25">
    <PageHeader title="确认订单" back="/products" />

    <div class="max-w-[720px] mx-auto p-5">
      <!-- Product Info -->
      <div class="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5 mb-4">
        <div class="text-[15px] font-bold text-white mb-4">📦 商品信息</div>
        <div v-for="item in items" :key="item.productId" class="flex items-center gap-3.5 mb-3 last:mb-0">
          <div class="w-20 h-20 rounded-[10px] overflow-hidden shrink-0">
            <img :src="item.image" class="w-full h-full object-cover" />
          </div>
          <div class="flex-1 min-w-0">
            <div class="text-sm font-semibold text-white mb-1 truncate">{{ item.name }}</div>
            <div class="text-xs text-neutral-500">{{ item.spec }}</div>
          </div>
          <div class="text-right shrink-0">
            <span class="text-[15px] font-bold text-gold-400 block">${{ item.price.toFixed(2) }}</span>
            <span class="text-xs text-neutral-600">×{{ item.quantity }}</span>
          </div>
        </div>
      </div>

      <!-- Account Info -->
      <div class="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5 mb-4">
        <div class="text-[15px] font-bold text-white mb-4">🔑 充值账号</div>
        <UInput
          v-model="gameAccount"
          placeholder="请输入游戏账号"
          size="lg"
          class="w-full"
          :ui="{ base: 'bg-white/5 border-white/15 text-white placeholder:text-neutral-600 focus:border-gold-400 rounded-[10px]' }"
        />
        <div class="text-xs text-amber-500 mt-2">⚠️ 请确保账号输入正确</div>
      </div>

      <!-- Coupon -->
      <div
        class="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5 mb-4 cursor-pointer"
        @click="showCouponModal = true"
      >
        <div class="flex justify-between items-center">
          <span class="text-sm text-white font-semibold">🎫 优惠券</span>
          <div class="flex items-center gap-2">
            <UBadge v-if="selectedCoupon" color="warning" variant="subtle" size="md">
              -{{ selectedCoupon.name }}
            </UBadge>
            <span class="text-[13px] text-neutral-500">选择 ›</span>
          </div>
        </div>
      </div>

      <!-- Price Detail -->
      <div class="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5 mb-4">
        <div class="text-[15px] font-bold text-white mb-4">💰 费用明细</div>
        <div class="flex justify-between py-2 text-sm text-neutral-400">
          <span>商品总额</span>
          <span>${{ subtotal.toFixed(2) }}</span>
        </div>
        <div class="flex justify-between py-2 text-sm text-neutral-400">
          <span>优惠券</span>
          <span>-${{ couponDiscount.toFixed(2) }}</span>
        </div>
        <div class="flex justify-between pt-4 mt-2 border-t-2 border-gold-400/20">
          <span class="text-sm text-neutral-400">应付金额</span>
          <span class="text-[22px] font-extrabold text-gold-400">${{ finalTotal.toFixed(2) }}</span>
        </div>
      </div>

      <!-- Payment Methods -->
      <div class="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5 mb-4">
        <div class="text-[15px] font-bold text-white mb-4">💳 支付方式</div>
        <div
          v-for="method in paymentMethods"
          :key="method.key"
          class="flex items-center gap-3.5 p-3.5 border border-white/[0.08] rounded-xl cursor-pointer mb-2.5 last:mb-0 transition-all duration-300"
          :class="selectedPayment === method.key ? 'border-gold-400/30 bg-gold-400/5' : ''"
          @click="selectedPayment = method.key"
        >
          <div
            class="w-11 h-11 rounded-xl flex items-center justify-center text-lg font-extrabold text-white shrink-0"
            :style="{ background: method.color }"
          >
            {{ method.icon }}
          </div>
          <div class="flex-1 min-w-0">
            <div class="text-sm font-semibold text-white">{{ method.name }}</div>
            <div class="text-xs text-neutral-500">{{ method.desc }}</div>
          </div>
          <div
            class="w-[22px] h-[22px] rounded-full border-2 flex items-center justify-center transition-all duration-300"
            :class="selectedPayment === method.key ? 'border-gold-400' : 'border-white/20'"
          >
            <div
              v-if="selectedPayment === method.key"
              class="w-3 h-3 rounded-full bg-gold-400"
            />
          </div>
        </div>
      </div>

      <!-- Remark -->
      <div class="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5 mb-4">
        <div class="text-[15px] font-bold text-white mb-4">📝 订单备注</div>
        <UTextarea
          v-model="remark"
          placeholder="选填，如有特殊需求请备注"
          :rows="3"
          autoresize
          class="w-full"
          :ui="{ base: 'bg-white/5 border-white/10 text-white placeholder:text-neutral-600 focus:border-gold-400 rounded-[10px] resize-none' }"
        />
      </div>
    </div>

    <!-- Bottom Submit Bar -->
    <div class="fixed bottom-0 left-0 right-0 bg-dark-700/95 backdrop-blur-xl border-t border-white/8 px-5 py-4 z-90">
      <div class="max-w-[720px] mx-auto flex items-center gap-4">
        <div class="flex items-baseline gap-1.5 shrink-0">
          <span class="text-sm text-neutral-400">应付:</span>
          <span class="text-[24px] font-extrabold text-gold-400">${{ finalTotal.toFixed(2) }}</span>
        </div>
        <button
          class="flex-1 h-12 bg-gradient-to-br from-gold-400 to-gold-500 text-dark-800 rounded-2xl text-base font-extrabold cursor-pointer hover:shadow-[0_6px_20px_rgba(255,215,0,0.35)] hover:-translate-y-0.5 transition-all duration-200"
          @click="navigateTo('/payment-processing')"
        >
          确认支付
        </button>
      </div>
    </div>


    <!-- Coupon Modal -->
    <UModal
      v-model:open="showCouponModal"
      :close="false"
      :ui="{
        content: 'bg-[#0f0f19] border border-white/10 max-w-[480px]',
        header: 'p-5 border-b border-white/8',
        body: 'p-5 max-h-[65vh] overflow-y-auto',
      }"
    >
      <template #header>
        <div class="flex justify-between items-center w-full">
          <h3 class="text-base font-bold text-white m-0">🎫 选择优惠券</h3>
          <button
            class="w-8 h-8 flex items-center justify-center rounded-lg bg-white/5 border border-white/8 text-white/40 hover:bg-white/10 hover:text-white transition-all cursor-pointer text-sm"
            @click="showCouponModal = false"
          >
            ✕
          </button>
        </div>
      </template>

      <template #body>
        <div
          v-for="c in availableCoupons"
          :key="c.id"
          class="flex items-center gap-3.5 p-3.5 mb-2.5 last:mb-0 border-2 rounded-xl cursor-pointer transition-all duration-200"
          :class="selectedCoupon?.id === c.id
            ? 'border-gold-400/55 bg-gold-400/8 shadow-[0_0_12px_rgba(255,215,0,0.06)]'
            : 'border-transparent bg-white/[0.03] hover:bg-white/5 hover:border-white/12'"
          @click="selectCoupon(c)"
        >
          <div
            class="w-20 h-14 rounded-[10px] flex items-center justify-center shrink-0"
            :style="{ background: c.color }"
          >
            <span class="text-2xl font-black text-white">${{ c.value }}</span>
          </div>
          <div class="flex-1 min-w-0">
            <div class="text-sm font-semibold text-white mb-1">{{ c.name }}</div>
            <div class="text-xs text-neutral-500">{{ c.condition }} · {{ c.scope }}</div>
            <div class="text-[11px] text-neutral-600 mt-0.5">有效期至 {{ c.expiry }}</div>
          </div>
          <div v-if="selectedCoupon?.id === c.id" class="text-gold-400 font-extrabold shrink-0 text-lg">
            ✓
          </div>
        </div>
        <div v-if="availableCoupons.length === 0" class="text-center py-10 text-neutral-500 text-sm">
          暂无可用优惠券
        </div>
      </template>
    </UModal>

  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'blank' })
const { products, coupons } = useMockData()
const items = ref([
  { productId: products[0]!.id, name: products[0]!.name, price: products[0]!.price, quantity: 2, image: products[0]!.image, game: products[0]!.desc, spec: products[0]!.specs.options[1]! },
  { productId: products[2]!.id, name: products[2]!.name, price: products[2]!.price, quantity: 1, image: products[2]!.image, game: products[2]!.desc, spec: products[2]!.specs.options[0]! },
])
const gameAccount = ref('')
const remark = ref('')
const showCouponModal = ref(false)
const selectedCoupon = ref<typeof coupons[0] | null>(null)
const selectedPayment = ref('gopay')

const subtotal = computed(() => items.value.reduce((sum, i) => sum + i.price * i.quantity, 0))
const couponDiscount = computed(() => selectedCoupon.value ? selectedCoupon.value.value : 0)
const finalTotal = computed(() => Math.max(0, subtotal.value - couponDiscount.value))

const availableCoupons = coupons.filter(c => !c.used && !c.expired)
const selectCoupon = (c: typeof coupons[0]) => { selectedCoupon.value = c; showCouponModal.value = false }

const paymentMethods = [
  { key: 'gopay', name: 'GoPay', icon: 'G', desc: '印尼电子钱包', color: '#00AAD2' },
  { key: 'alipay', name: '支付宝', icon: '支', desc: 'Alipay', color: '#1677FF' },
  { key: 'wechat', name: '微信支付', icon: '微', desc: 'WeChat Pay', color: '#07C160' },
  { key: 'balance', name: '余额支付', icon: '余', desc: '使用账户余额', color: '#F59E00' },
]
</script>
