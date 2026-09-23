<template>
  <div class="flex min-h-dvh flex-col items-center justify-center bg-bg px-4 py-10 text-center">
    <NuxtLink to="/" class="mb-10 inline-flex no-underline">
      <img src="/logo.svg" alt="Giftumo" width="32" height="32" style="width: 32px; height: 32px; max-width: 32px; max-height: 32px; object-fit: contain;" class="h-8 w-auto" />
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
      <!-- 需密码支付时显示立即支付按钮唤起弹窗 -->
      <button v-if="isPasswordRequired" type="button" class="btn btn--filled btn--md w-full" @click="openPasswordModal">
        <UIcon name="i-lucide-lock" class="size-4" />
        {{ $t('orders.btnPayNow') }}
      </button>

      <!-- 三方收银台跳转按钮 -->
      <button v-else-if="!paymentNo || queryMethodCode.toUpperCase() !== 'OKPAY'" type="button" class="btn btn--tonal btn--md w-full" @click="handleGoToCashier">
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

    <!-- Payment password dialog -->
    <UModal
      v-model:open="showPayPasswordModal"
      :title="$t('orderConfirm.payPasswordTitle')"
      :description="$t('orderConfirm.payPasswordDesc')"
      :ui="{ content: 'max-w-sm' }"
    >
      <template #body>
        <input
          v-model="payPassword"
          type="password"
          inputmode="numeric"
          maxlength="6"
          autocomplete="off"
          class="field text-center text-2xl tracking-[0.5em] font-mono"
          @keyup.enter="confirmPasswordPay"
        />
        <div class="mt-3 flex items-center justify-between text-xs font-semibold text-n56">
          <span>{{ $t('paymentProcessing.payAmount') }}</span>
          <span class="tabular-nums text-white">{{ payCurrencySymbol }}{{ payAmountFormatted }}</span>
        </div>
      </template>
      <template #footer>
        <button type="button" class="btn btn--tonal btn--md flex-1" @click="showPayPasswordModal = false">{{ $t('common.cancel') }}</button>
        <button
          type="button"
          class="btn btn--filled btn--md flex-1"
          :disabled="payPassword.length !== 6 || payingWithPassword"
          @click="confirmPasswordPay"
        >
          <UIcon v-if="payingWithPassword" name="i-lucide-loader-circle" class="size-4 animate-spin" />
          <span>{{ $t('common.confirm') }}</span>
        </button>
      </template>
    </UModal>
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
const queryMethodCode = computed(() => (route.query.methodCode as string) || (route.query.paymentMethod as string) || '')

const orderDetail = ref<any>(null)
let pollTimer: any = null

// Payment Password Modal
const showPayPasswordModal = ref(false)
const payPassword = ref('')
const payingWithPassword = ref(false)

watch(payPassword, (v) => {
  const clean = v.replace(/\D/g, '').slice(0, 6)
  if (clean !== v) payPassword.value = clean
})

const isPasswordRequired = computed(() => {
  if (route.query.needPassword === '1') return true
  const pm = (queryMethodCode.value || orderDetail.value?.paymentMethod || '').toUpperCase()
  return pm === 'BALANCE'
})

function openPasswordModal() {
  payPassword.value = ''
  showPayPasswordModal.value = true
}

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

async function confirmPasswordPay() {
  if (payPassword.value.length !== 6) {
    toast.add({ title: t('orderConfirm.payPasswordInvalid'), color: 'warning' })
    return
  }
  if (!orderNo.value) return
  payingWithPassword.value = true
  try {
    const countryCode = orderDetail.value?.region || 'US'
    const methodCode = queryMethodCode.value || orderDetail.value?.paymentMethod || 'BALANCE'
    const payReq = {
      orderNo: orderNo.value,
      methodCode,
      countryCode,
      returnUrl: paymentReturnUrl(window.location.origin, orderNo.value),
      paymentPassword: payPassword.value,
    }
    let payInit: any
    try {
      payInit = await orderApi.initiatePayment(orderNo.value, payReq)
    } catch (err: any) {
      if (['PAY_STATUS_INVALID', 'PAYMENT_EXISTS', 'ALREADY_EXISTS'].some(s => err.reason?.includes(s) || err.message?.includes(s))) {
        payInit = await orderApi.switchPayMethod(orderNo.value, payReq)
      } else {
        throw err
      }
    }
    showPayPasswordModal.value = false
    if (payInit?.clientActionPayload) {
      window.open(payInit.clientActionPayload, '_blank')
    } else {
      if (pollTimer) clearInterval(pollTimer)
      router.replace(paymentResultPath(orderNo.value))
    }
  } catch (err: any) {
    toast.add({
      title: t('orderConfirm.passwordPayFailed'),
      description: err.message || t('orderConfirm.passwordPayFailedDesc'),
      color: 'error',
      icon: 'i-lucide-circle-x',
    })
  } finally {
    payingWithPassword.value = false
  }
}

async function handleGoToCashier() {
  if (!orderNo.value) return

  const countryCode = orderDetail.value?.region || 'US'
  let methodCode: string = queryMethodCode.value || orderDetail.value?.paymentMethod || ''
  if (!methodCode) {
    try {
      const res = await orderApi.listPayMethods(countryCode)
      methodCode = res?.items?.find(m => m.methodCode !== 'BALANCE')?.methodCode || ''
    } catch {}
  }
  if (!methodCode) {
    toast.add({ title: t('paymentProcessing.getCashierFailed'), color: 'error' })
    return
  }

  try {
    const payReq = {
      orderNo: orderNo.value,
      methodCode,
      countryCode,
      returnUrl: methodCode.toUpperCase() === 'OKPAY'
        ? window.location.origin + '/payment-processing?orderNo=' + encodeURIComponent(orderNo.value)
        : paymentReturnUrl(window.location.origin, orderNo.value),
      paymentPassword: '',
    }
    let payInit: any
    try {
      payInit = await orderApi.initiatePayment(orderNo.value, payReq)
    } catch (err: any) {
      if (['PAY_STATUS_INVALID', 'PAYMENT_EXISTS', 'ALREADY_EXISTS'].some(s => err.reason?.includes(s) || err.message?.includes(s))) {
        payInit = await orderApi.switchPayMethod(orderNo.value, payReq)
      } else {
        throw err
      }
    }
    if (methodCode.toUpperCase() === 'OKPAY' && payInit?.clientActionType === 'redirect' && payInit.clientActionPayload) {
      const target = new URL(payInit.clientActionPayload)
      if (!['https:', 'http:'].includes(target.protocol)) {
        throw new Error('Invalid payment redirect URL')
      }
      window.location.assign(target.href)
    } else if (payInit && payInit.clientActionPayload) {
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
      router.replace(paymentResultPath(orderNo.value))
    } else if (['FAILED', 'EXPIRED', 'CANCELED', 'CANCELLED'].includes(status) || ['FAILED', 'EXPIRED', 'CANCELED', 'CANCELLED'].includes(orderStatus)) {
      if (pollTimer) clearInterval(pollTimer)
      router.replace(paymentResultPath(orderNo.value))
    } else if (isManualClick) {
      toast.add({ title: t('paymentProcessing.confirmingToast'), color: 'info' })
    }
  } catch {}
}

async function handleCancelPay() {
  if (orderNo.value) {
    try {
      await orderApi.cancelPayment(orderNo.value)
      toast.add({ title: t('orders.orderCancelledToast'), color: 'neutral' })
    } catch {}
  }
  router.replace('/orders')
}

onMounted(async () => {
  await fetchOrderDetail()
  if (route.query.needPassword === '1' || isPasswordRequired.value) {
    openPasswordModal()
  }
  pollTimer = setInterval(checkStatusManual, 3000)
})

onUnmounted(() => {
  if (pollTimer) clearInterval(pollTimer)
})
</script>
