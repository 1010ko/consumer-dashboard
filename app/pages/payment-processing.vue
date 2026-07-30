<template>
  <div class="min-h-screen bg-[#0a0a0f] flex items-center justify-center p-5 relative overflow-hidden">
    <!-- Decorative glow orbs -->
    <div class="absolute -top-[100px] -right-[100px] w-[400px] h-[400px] rounded-full bg-[radial-gradient(circle,rgba(255,215,0,0.06),transparent_70%)]" />
    <div class="absolute -bottom-[80px] -left-[80px] w-[300px] h-[300px] rounded-full bg-[radial-gradient(circle,rgba(255,215,0,0.06),transparent_70%)]" />

    <div class="w-full max-w-[520px] relative z-[1] text-center">
      <!-- ── Step Indicator ── -->
      <div class="flex items-center justify-center mb-10">
        <div class="flex flex-col items-center gap-2">
          <div class="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold border-2 bg-emerald-500 border-emerald-500 text-white">
            ✓
          </div>
          <span class="text-xs text-white/50">提交订单</span>
        </div>

        <div class="w-15 h-0.5 bg-gold-400 mx-2 mb-6" />

        <div class="flex flex-col items-center gap-2">
          <div class="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold border-2 bg-gold-400/20 border-gold-400 text-gold-400 shadow-[0_0_20px_rgba(255,215,0,0.3)]">
            2
          </div>
          <span class="text-xs text-gold-400">等待支付确认</span>
        </div>

        <div class="w-15 h-0.5 bg-white/10 mx-2 mb-6" />

        <div class="flex flex-col items-center gap-2">
          <div class="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold border-2 bg-white/8 border-white/15 text-white/50">
            3
          </div>
          <span class="text-xs text-white/50">完成</span>
        </div>
      </div>

      <!-- Spinner -->
      <div class="w-[120px] h-[120px] relative mx-auto mb-6">
        <div class="absolute inset-0 rounded-full border-[3px] border-transparent border-t-gold-400 animate-[spin_1s_linear_infinite]" />
        <div class="absolute inset-3 rounded-full border-[3px] border-transparent border-b-gold-400 animate-[spin_1.5s_linear_infinite_reverse]" />
        <div class="absolute inset-6 rounded-full border-[3px] border-transparent border-l-gold-400 animate-[spin_2s_linear_infinite]" />
        <div class="absolute inset-9 flex items-center justify-center text-xl font-black text-gold-400">
          支付
        </div>
      </div>

      <div class="text-xl font-bold text-white mb-2">正在进行支付确认...</div>
      <div class="text-sm text-white/50 mb-6">请勿关闭页面，正在与支付网关进行状态同步</div>

      <!-- Real Order Info -->
      <div v-if="orderDetail" class="bg-white/[0.03] border border-white/[0.08] rounded-2xl p-4 text-left mb-6 space-y-2 text-xs">
        <div class="flex justify-between text-zinc-400">
          <span>订单编号:</span>
          <span class="text-white font-mono font-bold">{{ orderNo }}</span>
        </div>
        <div class="flex justify-between text-zinc-400">
          <span>商品名称:</span>
          <span class="text-white font-medium truncate max-w-[200px]">{{ productName }}</span>
        </div>
        <div class="flex justify-between text-zinc-400">
          <span>支付金额:</span>
          <span class="text-gold-400 font-extrabold text-sm">{{ payCurrencySymbol }} {{ payAmountFormatted }}</span>
        </div>
        <div class="flex justify-between text-zinc-400">
          <span>充值信息:</span>
          <span class="text-white font-medium">{{ orderDetail.accountInfo || '无' }}</span>
        </div>
      </div>

      <div class="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 text-xs text-amber-400 mb-6">
        ⚠️ 如您已完成扣款，请稍候片刻，后台处理完成后将自动跳转。
      </div>

      <!-- Actions -->
      <div class="space-y-3">
        <UButton
          block
          size="lg"
          class="bg-gradient-to-br from-gold-400 to-[#ffaa00] text-[#0a0a0f] font-extrabold rounded-xl cursor-pointer shadow-lg"
          @click="handleGoToCashier"
        >
          💳 直接前往三方收银台支付
        </UButton>
        <UButton
          block
          variant="outline"
          color="neutral"
          size="lg"
          class="rounded-xl cursor-pointer text-white border-white/20"
          @click="checkStatusManual(true)"
        >
          🔄 刷新查询支付结果
        </UButton>
        <UButton
          block
          variant="subtle"
          color="neutral"
          size="lg"
          class="rounded-xl cursor-pointer"
          @click="handleCancelPay"
        >
          ✕ 取消支付 / 返回订单
        </UButton>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'blank' })

const route = useRoute()
const router = useRouter()
const orderApi = useOrderApi()
const toast = useToast()

const orderNo = computed(() => (route.query.orderNo as string) || (route.query.orderId as string) || '')
const paymentNo = computed(() => (route.query.paymentNo as string) || '')

const orderDetail = ref<any>(null)
let pollTimer: any = null

const currencySymbolMap: Record<string, string> = {
  PHP: '₱', MYR: 'RM', THB: '฿', VND: '₫', SGD: 'S$', CNY: '¥', HKD: 'HK$',
  TWD: 'NT$', JPY: '¥', KRW: '₩', USD: '$', IDR: 'Rp', GBP: '£', EUR: '€',
}

const productName = computed(() => {
  if (orderDetail.value?.items && orderDetail.value.items.length > 0) {
    return orderDetail.value.items[0].name || orderDetail.value.items[0].title || '充值商品'
  }
  return orderDetail.value?.brief?.name || '充值商品'
})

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

async function handleGoToCashier() {
  if (!orderNo.value) return
  try {
    const payInit = await orderApi.initiatePayment(orderNo.value, {
      orderNo: orderNo.value,
      methodCode: 'stripe',
      countryCode: 'US',
      returnUrl: window.location.origin + '/payment-result?orderNo=' + orderNo.value + '&status=success',
    })
    if (payInit && payInit.clientActionType === 'redirect' && payInit.clientActionPayload) {
      window.location.href = payInit.clientActionPayload
    } else {
      toast.add({ title: '无法获取收银台地址', color: 'error' })
    }
  } catch (err: any) {
    toast.add({ title: '获取收银台地址失败: ' + (err.message || ''), color: 'error' })
  }
}

async function checkStatusManual(isManualClick = false) {
  if (!paymentNo.value && !orderNo.value) return
  try {
    let status = ''
    let orderStatus = ''
    if (paymentNo.value) {
      const res = await orderApi.queryPaymentStatus(paymentNo.value)
      status = (res.status || '').toUpperCase()
      orderStatus = (res.orderStatus || '').toUpperCase()
    } else {
      await fetchOrderDetail()
      orderStatus = (orderDetail.value?.brief?.status || (orderDetail.value as any)?.status || '').toUpperCase()
    }

    if (['SUCCEEDED', 'PAID', 'DELIVERED', 'COMPLETED', 'SUCCESS'].includes(status) || ['PAID', 'DELIVERED', 'COMPLETED', 'SUCCESS'].includes(orderStatus)) {
      if (pollTimer) clearInterval(pollTimer)
      router.push(`/payment-result?orderNo=${orderNo.value}&status=success`)
    } else if (['FAILED', 'EXPIRED', 'CANCELED', 'CANCELLED'].includes(status) || ['FAILED', 'EXPIRED', 'CANCELED', 'CANCELLED'].includes(orderStatus)) {
      if (pollTimer) clearInterval(pollTimer)
      router.push(`/payment-result?orderNo=${orderNo.value}&status=fail`)
    } else if (isManualClick) {
      toast.add({ title: '订单确认中，请稍候...', color: 'info' })
    }
  } catch {}
}

async function handleCancelPay() {
  if (orderNo.value) {
    try {
      await orderApi.cancelPayment(orderNo.value)
    } catch {}
  }
  router.push('/orders')
}

onMounted(() => {
  fetchOrderDetail()
  pollTimer = setInterval(checkStatusManual, 3000)
})

onUnmounted(() => {
  if (pollTimer) clearInterval(pollTimer)
})
</script>

<style scoped>
</style>
