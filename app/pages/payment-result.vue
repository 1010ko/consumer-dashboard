<template>
  <div
    :class="[
      'min-h-screen flex items-center justify-center p-5 relative overflow-hidden bg-gradient-to-b from-[#0a0a0f]',
      success ? 'to-emerald-950/20' : 'to-red-950/20'
    ]"
  >
    <!-- Decorative blob -->
    <div
      :class="[
        'absolute w-[500px] h-[500px] rounded-full -top-[200px] -right-[200px]',
        success
          ? 'bg-[radial-gradient(circle,rgba(16,185,129,0.08),transparent_70%)]'
          : 'bg-[radial-gradient(circle,rgba(255,68,68,0.08),transparent_70%)]'
      ]"
    />

    <div class="w-full max-w-[480px] relative z-[1]">
      <!-- ===== Success ===== -->
      <div v-if="success" class="text-center">
        <div
          class="w-[120px] h-[120px] rounded-full bg-emerald-500/20 border-3 border-emerald-500/40 text-emerald-500 text-6xl font-black mx-auto mb-6 flex items-center justify-center"
        >
          ✓
        </div>

        <h1 class="text-3xl font-black bg-clip-text text-transparent bg-gradient-to-r from-emerald-500 to-emerald-400 mb-2">
          支付成功！
        </h1>
        <p class="text-[15px] text-gray-400 mb-5">您的订单已成功确认，感谢您的购买</p>

        <div class="inline-block px-5 py-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-sm text-emerald-500 mb-6">
          电子商品即时处理中，请前往订单中心查收
        </div>

        <!-- Real Order card -->
        <div class="bg-white/[0.03] border border-white/[0.08] rounded-2xl p-5 text-left mb-6">
          <div class="flex justify-between items-center pb-4 border-b border-white/[0.06] mb-3 text-[15px] font-bold text-white">
            <span class="flex items-center gap-2">
              <UIcon name="i-heroicons-document-text" class="w-4 h-4 text-[#ffd700]" />
              订单详情
            </span>
            <UBadge color="success" variant="subtle" class="rounded-full flex items-center gap-1">
              <UIcon name="i-heroicons-check-circle" class="w-3.5 h-3.5" />
              已支付
            </UBadge>
          </div>

          <div class="flex justify-between py-1.5 text-[13px] text-gray-400">
            <span>订单编号</span>
            <span class="text-white font-mono font-bold">{{ orderNo || 'ORD-NONE' }}</span>
          </div>
          <div v-if="orderDetail?.accountInfo" class="flex justify-between py-1.5 text-[13px] text-gray-400">
            <span>充值信息</span>
            <span class="text-gold-400 font-bold">{{ orderDetail.accountInfo }}</span>
          </div>
          <div v-if="orderDetail?.paymentMethod" class="flex justify-between py-1.5 text-[13px] text-gray-400">
            <span>支付方式</span>
            <span class="text-white capitalize">{{ orderDetail.paymentMethod }}</span>
          </div>

          <!-- Items list -->
          <div v-if="orderDetail?.items && orderDetail.items.length > 0" class="mt-3 pt-3 border-t border-white/[0.06] space-y-1.5">
            <div
              v-for="item in orderDetail.items"
              :key="item.itemId || item.productId"
              class="flex justify-between text-[13px] text-gray-300"
            >
              <span class="truncate max-w-[240px]">{{ item.name || '商品' }} × {{ item.quantity || 1 }}</span>
              <span class="font-semibold text-white">${{ (Number(item.priceAmount || 0) / 100).toFixed(2) }}</span>
            </div>
          </div>

          <!-- Total -->
          <div class="flex justify-between items-center pt-3 mt-3 border-t border-gold-500/20 text-sm text-gray-400">
            <span>实付金额</span>
            <span class="text-2xl font-extrabold text-gold-400">{{ payCurrencySymbol }} {{ payAmountFormatted }}</span>
          </div>
        </div>

        <!-- Actions -->
        <div class="flex flex-col gap-2.5 mb-5">
          <UButton to="/orders" block color="warning" variant="solid" size="lg" class="rounded-xl cursor-pointer">
            查看我的订单
          </UButton>
          <UButton to="/products" block color="neutral" variant="subtle" size="lg" class="rounded-xl cursor-pointer">
            继续购物
          </UButton>
          <UButton to="/" block color="neutral" variant="subtle" size="lg" class="rounded-xl cursor-pointer">
           返回首页
          </UButton>
        </div>
      </div>

      <!-- ===== Failure ===== -->
      <div v-else class="text-center">
        <div
          class="w-[120px] h-[120px] rounded-full bg-red-500/20 border-3 border-red-500/40 text-red-500 text-6xl font-black mx-auto mb-6 flex items-center justify-center"
        >
          ✕
        </div>

        <h1 class="text-3xl font-black bg-clip-text text-transparent bg-gradient-to-r from-red-500 to-red-400 mb-2">
          支付未完成
        </h1>
        <p class="text-[15px] text-gray-400 mb-5">很抱歉，您的支付未完成或已被取消</p>

        <div class="inline-block px-5 py-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-sm text-amber-500 mb-6">
          支付超时或取消，请重新尝试
        </div>

        <!-- Solution notice -->
        <div class="bg-amber-500/[0.08] border border-amber-500/20 border-l-4 border-l-amber-500 rounded-xl p-5 mb-6 text-left">
          <div class="text-sm font-bold text-amber-500 mb-2">解决方案</div>
          <ol class="list-decimal pl-5 m-0 space-y-1">
            <li class="text-[13px] text-gray-300">确认支付账户余额充足</li>
            <li class="text-[13px] text-gray-300">检查网络连接是否正常</li>
            <li class="text-[13px] text-gray-300">重新发起支付或更换其它支付渠道</li>
          </ol>
        </div>

        <!-- Actions -->
        <div class="flex flex-col gap-2.5 mb-5">
          <UButton block color="warning" variant="solid" size="lg" class="rounded-xl cursor-pointer" @click="handleRetryPay">
            重新支付
          </UButton>
          <UButton to="/orders" block color="neutral" variant="subtle" size="lg" class="rounded-xl cursor-pointer">
            前往订单列表
          </UButton>
        </div>
      </div>

      <div class="text-center mt-8 text-xs text-gray-600"> SSL加密传输 · 资金安全保障</div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'blank' })

const route = useRoute()
const router = useRouter()
const orderApi = useOrderApi()

const success = computed(() => route.query.status !== 'fail' && route.query.status !== 'failed')
const orderNo = computed(() => (route.query.orderNo as string) || (route.query.orderId as string) || '')

const orderDetail = ref<any>(null)

const currencySymbolMap: Record<string, string> = {
  PHP: '₱', MYR: 'RM', THB: '฿', VND: '₫', SGD: 'S$', CNY: '¥', HKD: 'HK$',
  TWD: 'NT$', JPY: '¥', KRW: '₩', USD: '$', IDR: 'Rp', GBP: '£', EUR: '€',
}

const payAmountFormatted = computed(() => {
  if (orderDetail.value?.payAmount) {
    return (Number(orderDetail.value.payAmount) / 100).toFixed(2)
  }
  if (orderDetail.value?.brief?.totalAmount) {
    return (Number(orderDetail.value.brief.totalAmount) / 100).toFixed(2)
  }
  return '0.00'
})

const payCurrencySymbol = computed(() => {
  const curr = orderDetail.value?.payCurrency || orderDetail.value?.brief?.currency || 'USD'
  return currencySymbolMap[curr] || curr
})

async function fetchOrderDetail() {
  if (!orderNo.value) return
  try {
    const res = await orderApi.getOrderDetail(orderNo.value)
    orderDetail.value = res
  } catch {}
}

function handleRetryPay() {
  if (orderNo.value) {
    router.push(`/payment-processing?orderNo=${orderNo.value}`)
  } else {
    router.push('/products')
  }
}

onMounted(() => {
  fetchOrderDetail()
})
</script>

<style scoped>
</style>
