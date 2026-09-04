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
          <span class="text-xs text-white/50">{{ $t('paymentProcessing.stepSubmit') }}</span>
        </div>

        <div class="w-15 h-0.5 bg-gold-400 mx-2 mb-6" />

        <div class="flex flex-col items-center gap-2">
          <div class="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold border-2 bg-gold-400/20 border-gold-400 text-gold-400 shadow-[0_0_20px_rgba(255,215,0,0.3)]">
            2
          </div>
          <span class="text-xs text-gold-400">{{ $t('paymentProcessing.stepWaiting') }}</span>
        </div>

        <div class="w-15 h-0.5 bg-white/10 mx-2 mb-6" />

        <div class="flex flex-col items-center gap-2">
          <div class="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold border-2 bg-white/8 border-white/15 text-white/50">
            3
          </div>
          <span class="text-xs text-white/50">{{ $t('paymentProcessing.stepDone') }}</span>
        </div>
      </div>

      <!-- Spinner -->
      <div class="w-[120px] h-[120px] relative mx-auto mb-6">
        <div class="absolute inset-0 rounded-full border-[3px] border-transparent border-t-gold-400 animate-[spin_1s_linear_infinite]" />
        <div class="absolute inset-3 rounded-full border-[3px] border-transparent border-b-gold-400 animate-[spin_1.5s_linear_infinite_reverse]" />
        <div class="absolute inset-6 rounded-full border-[3px] border-transparent border-l-gold-400 animate-[spin_2s_linear_infinite]" />
        <div class="absolute inset-9 flex items-center justify-center text-xl font-black text-gold-400">
          <UIcon name="i-heroicons-credit-card" class="w-8 h-8 text-gold-400" />
        </div>
      </div>

      <div class="text-xl font-bold text-white mb-2">{{ $t('paymentProcessing.title') }}</div>
      <div class="text-sm text-white/50 mb-6">{{ $t('paymentProcessing.subTitle') }}</div>

      <!-- Real Order Info -->
      <div v-if="orderDetail" class="bg-white/[0.03] border border-white/[0.08] rounded-2xl p-4 text-left mb-6 space-y-2 text-xs">
        <div class="flex justify-between text-zinc-400">
          <span>{{ $t('paymentProcessing.orderNo') }}</span>
          <span class="text-white font-mono font-bold">{{ orderNo }}</span>
        </div>
        <div class="flex justify-between text-zinc-400">
          <span>{{ $t('paymentProcessing.productName') }}</span>
          <span class="text-white font-medium truncate max-w-[200px]">{{ productName }}</span>
        </div>
        <div class="flex justify-between text-zinc-400">
          <span>{{ $t('paymentProcessing.payAmount') }}</span>
          <span class="text-gold-400 font-extrabold text-sm">{{ payCurrencySymbol }} {{ payAmountFormatted }}</span>
        </div>
        <div class="flex justify-between text-zinc-400">
          <span>{{ $t('paymentProcessing.accountInfo') }}</span>
          <span class="text-white font-medium">{{ orderDetail.accountInfo || $t('paymentProcessing.none') }}</span>
        </div>
      </div>

      <div class="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 text-xs text-amber-400 mb-6">
        {{ $t('paymentProcessing.paidTip') }}
      </div>

      <!-- Actions -->
      <div class="space-y-3">
        <UButton
          block
          size="lg"
          class="bg-gradient-to-br from-gold-400 to-[#ffaa00] text-[#0a0a0f] font-extrabold rounded-xl cursor-pointer shadow-lg"
          @click="handleGoToCashier"
        >
          {{ $t('paymentProcessing.goToCashier') }}
        </UButton>
        <UButton
          block
          variant="outline"
          color="neutral"
          size="lg"
          class="rounded-xl cursor-pointer text-white border-white/20"
          @click="checkStatusManual(true)"
        >
          {{ $t('paymentProcessing.refreshStatus') }}
        </UButton>
        <UButton
          block
          variant="subtle"
          color="neutral"
          size="lg"
          class="rounded-xl cursor-pointer"
          @click="handleCancelPay"
        >
          {{ $t('paymentProcessing.cancelPay') }}
        </UButton>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'blank' })

const { t } = useI18n()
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
    return orderDetail.value.items[0].name || orderDetail.value.items[0].title || t('common.details')
  }
  return orderDetail.value?.brief?.name || t('common.details')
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

  // 重新拿收银台地址要用**这张订单自己的**支付方式和地区。原先写死 'stripe'/'US'：
  // PayPal 下的单点一次"重新获取"就被悄悄改成了 Stripe，用户看到的收银台不是他选的那个。
  const countryCode = orderDetail.value?.region || 'US'
  let methodCode: string = orderDetail.value?.paymentMethod || ''
  if (!methodCode) {
    try {
      const res = await orderApi.listPayMethods(countryCode)
      // 排掉要支付密码的方式（余额）：那类方式当场扣款、根本没有收银台可跳
      methodCode = res?.items?.find(m => !m.requiresPaymentPassword)?.methodCode || ''
    } catch {}
  }
  if (!methodCode) {
    toast.add({ title: t('paymentProcessing.getCashierFailed'), color: 'error' })
    return
  }

  try {
    const payInit = await orderApi.initiatePayment(orderNo.value, {
      orderNo: orderNo.value,
      methodCode,
      countryCode,
      returnUrl: window.location.origin + '/payment-result?orderNo=' + orderNo.value + '&status=success',
    })
    if (payInit && payInit.clientActionPayload) {
      window.open(payInit.clientActionPayload, '_blank')
    } else {
      toast.add({ title: t('paymentProcessing.getCashierFailed'), color: 'error' })
    }
  } catch (err: any) {
    toast.add({ title: t('paymentProcessing.getCashierError') + (err.message || ''), color: 'error' })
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
      toast.add({ title: t('paymentProcessing.confirmingToast'), color: 'info' })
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
