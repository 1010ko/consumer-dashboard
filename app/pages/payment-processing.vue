<template>
  <div class="flex min-h-screen flex-col items-center justify-center bg-bg px-4 py-10 text-center">
    <NuxtLink to="/" class="mb-10 inline-flex no-underline">
      <img src="/logo.png" alt="FuloMax" width="32" height="32" style="width: 32px; height: 32px; max-width: 32px; max-height: 32px; object-fit: contain;" class="h-8 w-auto" />
    </NuxtLink>

    <UIcon name="i-lucide-loader-circle" class="size-10 animate-spin text-accent" />

    <h1 class="h-section mt-6 text-white">{{ $t('paymentProcessing.title') }}</h1>
    <p class="sub mt-2 max-w-sm">{{ $t('paymentProcessing.subTitle') }}</p>

    <span v-if="orderNo" class="badge badge--neutral mt-4 h-6 px-2 font-mono text-xs">{{ orderNo }}</span>

    <!-- Order summary -->
    <div v-if="orderDetail" class="card mt-6 w-full max-w-sm p-4 text-left">
      <div class="flex flex-col gap-2 text-sm">
        <div class="flex justify-between gap-4">
          <span class="text-n56">{{ $t('paymentProcessing.productName') }}</span>
          <span class="truncate font-semibold text-white">{{ productName }}</span>
        </div>
        <div class="flex justify-between gap-4">
          <span class="text-n56">{{ $t('paymentProcessing.payAmount') }}</span>
          <span class="font-extrabold tabular-nums tracking-tight text-white">{{ payCurrencySymbol }}{{ payAmountFormatted }}</span>
        </div>
        <div class="flex justify-between gap-4">
          <span class="text-n56">{{ $t('paymentProcessing.accountInfo') }}</span>
          <span class="truncate font-semibold text-white">{{ orderDetail.accountInfo || $t('paymentProcessing.none') }}</span>
        </div>
      </div>
    </div>

    <p class="mt-6 max-w-sm text-xs font-semibold leading-4 text-n56">{{ $t('paymentProcessing.paidTip') }}</p>

    <!-- Actions -->
    <div class="mt-6 flex w-full max-w-sm flex-col gap-2">
      <button type="button" class="btn btn--tonal btn--md w-full" @click="handleGoToCashier">
        <UIcon name="i-lucide-external-link" class="size-4" />
        {{ $t('paymentProcessing.goToCashier') }}
      </button>
      <button type="button" class="btn btn--tonal btn--md w-full" @click="checkStatusManual(true)">
        <UIcon name="i-lucide-refresh-cw" class="size-4" />
        {{ $t('paymentProcessing.refreshStatus') }}
      </button>
      <button type="button" class="btn btn--ghost btn--md w-full" @click="handleCancelPay">
        {{ $t('paymentProcessing.cancelPay') }}
      </button>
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
    const first = orderDetail.value.items[0]
    return first.productName || first.name || first.title || t('common.details')
  }
  return orderDetail.value?.brief?.productName || orderDetail.value?.brief?.name || t('common.details')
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
      // 余额支付当场扣款，没有外部收银台；其它需要密码的方式仍可能有收银台。
      methodCode = res?.items?.find(m => m.methodCode !== 'BALANCE')?.methodCode || ''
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
      paymentPassword: '',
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
