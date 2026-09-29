<template>
  <div class="flex min-h-dvh flex-col items-center justify-center bg-bg px-4 py-10">
    <NuxtLink to="/" class="mb-8 inline-flex no-underline">
      <img src="/logo.svg" alt="Giftumo" width="32" height="32" style="width: 32px; height: 32px; max-width: 32px; max-height: 32px; object-fit: contain;" class="h-8 w-auto" />
    </NuxtLink>

    <div class="card w-full max-w-md p-8 text-center">
      <!-- Status icon -->
      <div
        class="mx-auto flex h-16 w-16 items-center justify-center rounded-full"
        :class="{
          'bg-green-16 text-green': resultStatus === 'success',
          'bg-red-16 text-red-hover': resultStatus === 'fail',
          'bg-yellow-16 text-yellow': resultStatus === 'pending',
        }"
      >
        <UIcon
          :name="resultStatus === 'success' ? 'i-lucide-check' : resultStatus === 'fail' ? 'i-lucide-x' : 'i-lucide-clock'"
          class="size-8"
        />
      </div>

      <h1 class="h-section mt-5 text-white">
        <template v-if="resultStatus === 'success'">{{ $t('paymentResult.successTitle') }}</template>
        <template v-else-if="resultStatus === 'fail'">{{ $t('paymentResult.failTitle') }}</template>
        <template v-else>{{ $t('paymentResult.pendingTitle') }}</template>
      </h1>
      <p class="sub mt-2">
        <template v-if="resultStatus === 'success'">{{ $t('paymentResult.successDesc') }}</template>
        <template v-else-if="resultStatus === 'fail'">{{ $t('paymentResult.failDesc') }}</template>
        <template v-else>{{ $t('paymentResult.pendingDesc') }}</template>
      </p>

      <p v-if="resultStatus === 'success'" class="mt-3 text-xs font-semibold text-n56">{{ $t('paymentResult.instantProcessing') }}</p>

      <!-- Key / value rows -->
      <div class="surface mt-6 flex flex-col gap-2.5 p-4 text-left text-sm">
        <div class="flex items-center justify-between gap-4">
          <span class="text-n56">{{ $t('paymentResult.orderNo') }}</span>
          <span class="font-mono font-semibold text-white">{{ orderNo || '—' }}</span>
        </div>
        <div v-if="orderDetail?.accountInfo" class="flex items-center justify-between gap-4">
          <span class="text-n56">{{ $t('paymentResult.accountInfo') }}</span>
          <span class="truncate font-semibold text-white">{{ orderDetail.accountInfo }}</span>
        </div>
        <div v-if="orderDetail?.paymentMethod" class="flex items-center justify-between gap-4">
          <span class="text-n56">{{ $t('paymentResult.payMethod') }}</span>
          <span class="font-semibold capitalize text-white">{{ orderDetail.paymentMethod }}</span>
        </div>

        <template v-if="orderDetail?.items?.length">
          <div class="divider" />
          <div
            v-for="item in orderDetail.items"
            :key="item.itemId || item.productId"
            class="flex items-center justify-between gap-4"
          >
            <span class="truncate text-n72">{{ item.productName || item.name || $t('common.details') }} × {{ item.qty || item.quantity || 1 }}</span>
            <span class="font-semibold tabular-nums text-white">{{ formatMoney(item.unitPrice ?? item.priceAmount, item.currency || item.priceCurrency || 'USD') }}</span>
          </div>
        </template>

        <div class="divider" />
        <div class="flex items-center justify-between gap-4">
          <span class="text-n56">{{ $t('paymentResult.actualPay') }}</span>
          <span class="text-2xl font-extrabold tabular-nums tracking-tight text-white">{{ payAmountDisplay }}</span>
        </div>
      </div>

      <!-- Failure troubleshooting -->
      <div v-if="resultStatus === 'fail'" class="mt-4 rounded-xl bg-n4 p-4 text-left ring-1 ring-inset ring-n8">
        <div class="text-sm font-bold text-white">{{ $t('paymentResult.solutionTitle') }}</div>
        <ol class="mt-2 flex list-decimal flex-col gap-1 pl-5 text-xs font-semibold leading-4 text-n72">
          <li>{{ $t('paymentResult.solution1') }}</li>
          <li>{{ $t('paymentResult.solution2') }}</li>
          <li>{{ $t('paymentResult.solution3') }}</li>
        </ol>
      </div>

      <!-- Actions -->
      <div class="mt-6 flex flex-col gap-2">
        <template v-if="resultStatus === 'fail'">
          <button type="button" class="btn btn--filled btn--lg w-full" @click="handleRetryPay">{{ $t('paymentResult.retryPay') }}</button>
          <NuxtLink to="/orders" class="btn btn--tonal btn--lg w-full no-underline">{{ $t('paymentResult.gotoOrders') }}</NuxtLink>
        </template>
        <template v-else>
          <NuxtLink :to="orderNo ? `/order-detail/${orderNo}` : '/orders'" class="btn btn--filled btn--lg w-full no-underline">
            {{ $t('paymentResult.viewOrder') }}
          </NuxtLink>
          <NuxtLink to="/" class="btn btn--tonal btn--lg w-full no-underline">{{ $t('paymentResult.backHome') }}</NuxtLink>
        </template>
      </div>
    </div>

    <p class="mt-6 flex items-center gap-1.5 text-xs font-semibold text-n56">
      <UIcon name="i-lucide-shield-check" class="size-3.5" />
      {{ $t('paymentResult.securityGuarantee') }}
    </p>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'blank' })

const route = useRoute()
const router = useRouter()
const orderApi = useOrderApi()

const orderNo = computed(() => (route.query.orderNo as string) || (route.query.orderId as string) || '')

const orderDetail = ref<any>(null)
const resultStatus = computed(() => paymentResultStatus(orderDetail.value?.brief?.status))
let pollTimer: ReturnType<typeof setInterval> | undefined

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

const payAmountDisplay = computed(() => {
  const curr = orderDetail.value?.payCurrency || orderDetail.value?.brief?.currency || 'USD'
  const minor = orderDetail.value?.payAmount || orderDetail.value?.brief?.totalAmount
  if (minor !== undefined && minor !== null && minor !== '') return formatMoney(minor, curr)
  return `${payCurrencySymbol.value}${payAmountFormatted.value}`
})

async function fetchOrderDetail() {
  if (!orderNo.value) return
  try {
    const res = await orderApi.getOrderDetail(orderNo.value)
    orderDetail.value = res
    if (resultStatus.value !== 'pending' && pollTimer) {
      clearInterval(pollTimer)
      pollTimer = undefined
    }
  } catch {}
}

function handleRetryPay() {
  if (orderNo.value) {
    router.replace(`/payment-processing?orderNo=${orderNo.value}`)
  } else {
    router.replace('/products')
  }
}

onMounted(async () => {
  await fetchOrderDetail()
  if (orderNo.value && resultStatus.value === 'pending') {
    pollTimer = setInterval(fetchOrderDetail, 3000)
  }
})

onUnmounted(() => {
  if (pollTimer) clearInterval(pollTimer)
})
</script>
