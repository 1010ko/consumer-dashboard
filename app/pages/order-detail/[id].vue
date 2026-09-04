<template>
  <div class="pb-[100px]">
    <PageHeader :title="$t('orderDetail.title')" back="/orders">
      <template #right>
        <NuxtLink
          to="/orders"
          class="w-9 h-9 flex items-center justify-center bg-white/5 border border-white/10 rounded-xl text-white/70 hover:text-white hover:border-white/20 no-underline hover:bg-white/10 transition-all"
        >
          <UIcon name="i-heroicons-clipboard-document-list" class="w-4 h-4" />
        </NuxtLink>
      </template>
    </PageHeader>

    <!-- Loading Skeleton -->
    <div v-if="loading" class="max-w-[720px] mx-auto p-5 animate-pulse space-y-4">
      <div class="h-28 bg-white/5 rounded-2xl"></div>
      <div class="h-20 bg-white/5 rounded-2xl"></div>
      <div class="h-40 bg-white/5 rounded-2xl"></div>
    </div>

    <div v-else-if="orderDetail && orderDetail.brief" class="max-w-[720px] mx-auto p-5">
      <!-- Status Banner -->
      <div
        :class="[
          'rounded-2xl p-6 mb-4 relative overflow-hidden border',
          statusBannerClass,
        ]"
      >
        <div class="flex items-center gap-3 mb-1">
          <span class="text-xl font-extrabold text-white">{{ statusTextMap[orderDetail.brief.status] || orderDetail.brief.status }}</span>
          <UBadge
            :color="badgeColor"
            variant="subtle"
            size="md"
          >
            {{ orderDetail.brief.status }}
          </UBadge>
        </div>
        <div class="text-[13px] text-gray-400">{{ statusDesc }}</div>
      </div>

      <!-- Timeline -->
      <div class="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5 mb-4 overflow-x-auto">
        <div class="flex min-w-max">
          <div
            v-for="(step, idx) in timelineSteps"
            :key="idx"
            class="relative flex flex-col items-center min-w-[100px]"
          >
            <!-- Connecting line -->
            <div
              v-if="idx < timelineSteps.length - 1"
              :class="[
                'absolute top-2 left-1/2 w-full h-[2px] z-0',
                step.state === 'completed' ? 'bg-gold-400' : 'bg-white/10',
              ]"
            />
            <!-- Dot -->
            <div
              :class="[
                'w-4 h-4 rounded-full border-2 mb-2 relative z-1',
                step.state === 'completed'
                  ? 'bg-gold-400 border-gold-400'
                  : step.state === 'active'
                    ? 'bg-gold-400 border-gold-400 animate-pulse'
                    : 'bg-white/10 border-white/20',
              ]"
            />
            <!-- Label -->
            <span
              :class="[
                'text-xs mb-1',
                step.state === 'completed'
                  ? 'text-gold-400'
                  : step.state === 'active'
                    ? 'text-gold-400 font-semibold'
                    : 'text-gray-500',
              ]"
            >
              {{ step.label }}
            </span>
            <!-- Time -->
            <span class="text-[11px] text-gray-600">{{ step.time }}</span>
          </div>
        </div>
      </div>

      <!-- Product Info -->
      <div class="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5 mb-4">
        <div class="text-[15px] font-bold text-white mb-4">{{ $t('orderDetail.productInfoTitle') }}</div>
        <div
          v-for="(item, idx) in (orderDetail.items && orderDetail.items.length > 0 ? orderDetail.items : [{ itemId: '', productName: orderDetail.brief.productName, skuName: orderDetail.brief.skuSpec, qty: orderDetail.brief.quantity, unitPrice: orderDetail.brief.totalAmount, currency: orderDetail.brief.totalCurrency, cardSecretViewStatus: '' }])"
          :key="item.itemId || idx"
          class="flex flex-col gap-3 py-2 border-b border-white/6 last:border-b-0"
        >
          <div class="flex items-center gap-3.5">
            <div class="w-[72px] h-[72px] rounded-[10px] overflow-hidden flex-shrink-0">
              <img :src="orderDetail.brief.productImage" class="w-full h-full object-cover" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="text-sm font-semibold text-white mb-1 truncate">{{ item.productName || orderDetail.brief.productName }}</div>
              <div class="text-xs text-gray-500">{{ item.skuName || orderDetail.brief.skuSpec }}</div>
            </div>
            <div class="text-right flex-shrink-0">
              <span class="block text-sm font-bold text-gold-400">{{ formatAmount(item.unitPrice || orderDetail.brief.totalAmount, item.currency || orderDetail.brief.totalCurrency) }}</span>
              <span class="text-xs text-gray-600">×{{ item.qty || orderDetail.brief.quantity }}</span>
            </div>
          </div>

          <!-- 卡密展示区块 -->
          <div v-if="item.cardSecretViewStatus" class="bg-gold-400/10 border border-gold-400/20 rounded-xl p-3 flex justify-between items-center">
            <div class="text-xs text-gray-300">
              <span class="text-gray-400">{{ $t('orderDetail.cardSecretLabel') }} </span>
              <strong class="text-gold-400 font-mono">{{ cardSecrets[item.itemId] || (item.cardSecretViewStatus === 'unviewed' ? $t('orderDetail.cardSecretClickToView') : $t('orderDetail.cardSecretViewed')) }}</strong>
            </div>
            <UButton
              v-if="item.cardSecretViewStatus === 'unviewed' && !cardSecrets[item.itemId]"
              size="xs"
              color="primary"
              :loading="cardLoading[item.itemId]"
              @click="viewCardSecret(item.itemId)"
            >
              {{ $t('orderDetail.viewCardSecret') }}
            </UButton>
          </div>
        </div>
      </div>

      <!-- Order Info -->
      <div class="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5 mb-4">
        <div class="text-[15px] font-bold text-white mb-4">{{ $t('orderDetail.orderInfoTitle') }}</div>
        <div class="grid grid-cols-[120px_1fr] gap-3 text-[13px]">
          <div class="text-gray-500">{{ $t('orderDetail.orderNo') }}</div>
          <div class="text-white font-mono">{{ orderDetail.brief.orderNo }}</div>

          <div class="text-gray-500">{{ $t('orderDetail.orderTime') }}</div>
          <div class="text-white">{{ formatDate(orderDetail.brief.createdAt) }}</div>

          <div class="text-gray-500">{{ $t('orderDetail.receiverAccount') }}</div>
          <div class="text-white">{{ orderDetail.accountInfo || '-' }}</div>

          <div class="text-gray-500">{{ $t('orderDetail.payMethod') }}</div>
          <div class="text-white">{{ orderDetail.paymentMethod || $t('orderDetail.unpaid') }}</div>
        </div>
      </div>

      <!-- Price Detail -->
      <div class="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5 mb-4">
        <div class="text-[15px] font-bold text-white mb-4">{{ $t('orderDetail.priceDetailTitle') }}</div>

        <div class="flex justify-between py-2 text-sm text-gray-500">
          <span>{{ $t('orderDetail.productTotal') }}</span>
          <span>{{ formatAmount(orderDetail.brief.totalAmount, orderDetail.brief.totalCurrency) }}</span>
        </div>
        <div v-if="Number(orderDetail.couponDiscountAmount) > 0" class="flex justify-between py-2 text-sm text-amber-400">
          <span>{{ $t('orderDetail.couponDiscount') }}</span>
          <span>-{{ formatAmount(orderDetail.couponDiscountAmount, orderDetail.brief.totalCurrency) }}</span>
        </div>

        <div class="flex justify-between pt-4 mt-2 text-sm border-t-2 border-gold-400/20">
          <span class="text-gray-500">{{ $t('orderDetail.payableAmount') }}</span>
          <span class="text-[22px] font-extrabold text-gold-400">
            {{ formatAmount(orderDetail.payAmount || orderDetail.brief.totalAmount, orderDetail.payCurrency || orderDetail.brief.totalCurrency) }}
          </span>
        </div>
      </div>
    </div>

    <!-- Bottom Actions -->
    <div
      v-if="orderDetail && orderDetail.brief"
      class="fixed bottom-0 left-0 right-0 bg-dark-700/95 backdrop-blur-xl border-t border-white/[0.08] flex gap-3 justify-end px-5 py-4 z-90"
    >
      <UButton
        v-if="isWaitPay"
        variant="solid"
        color="primary"
        size="md"
        class="bg-gold-400 text-dark-800 font-bold"
        @click="handlePayNow"
      >
        {{ $t('orders.btnPayNow') }}
      </UButton>
      <UButton
        v-if="isWaitPay"
        variant="outline"
        color="error"
        size="md"
        @click="handleCancelOrder"
      >
        {{ $t('orders.btnCancelOrder') }}
      </UButton>
      <UButton
        v-if="isCompleted"
        variant="solid"
        size="md"
        @click="handleBuyAgain"
      >
        {{ $t('orders.btnBuyAgain') }}
      </UButton>
      <UButton
        v-if="isCompleted"
        variant="outline"
        color="warning"
        size="md"
        @click="handleApplyAfterSale"
      >
        {{ $t('orders.btnApplyAfterSale') }}
      </UButton>
      <UButton
        variant="outline"
        color="neutral"
        size="md"
        @click="handleContactCS"
      >
        {{ $t('orders.btnContactService') }}
      </UButton>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ConsumerPayMethodItem, OrderDetailReply } from '~/generated/api/consumer_bff.pb'

definePageMeta({ middleware: 'auth' })

const { t } = useI18n()
const route = useRoute()
const orderApi = useOrderApi()
const toast = useToast()

const orderId = computed(() => route.params.id as string)

const orderDetail = ref<OrderDetailReply | null>(null)
const loading = ref(true)

// 卡密逻辑
const cardSecrets = ref<Record<string, string>>({})
const cardLoading = ref<Record<string, boolean>>({})

const statusDesc = computed(() => {
  if (!orderDetail.value?.brief) return ''
  const s = orderDetail.value.brief.status
  const map: Record<string, string> = {
    wait_pay: t('orderDetail.waitPayDesc'),
    paid: t('orderDetail.paidDesc'),
    completed: t('orderDetail.completedDesc'),
    cancelled: t('orderDetail.cancelledDesc'),
    refunding: t('orderDetail.refundingDesc'),
    refunded: t('orderDetail.refundedDesc'),
  }
  return map[s] || t('orderDetail.processingDesc')
})

const statusTextMap = computed<Record<string, string>>(() => ({
  wait_pay: t('orders.statusPendingPayment'),
  paid: t('orders.statusPaid'),
  completed: t('orders.statusCompleted'),
  cancelled: t('orders.statusCancelled'),
  refunding: t('afterSale.statusRefunding'),
  refunded: t('afterSale.statusRefunded'),
}))

const statusBannerClass = computed(() => {
  if (!orderDetail.value?.brief) return ''
  const s = orderDetail.value.brief.status
  const map: Record<string, string> = {
    wait_pay: 'bg-amber-500/15 border-amber-500/30',
    paid: 'bg-green-500/15 border-green-500/30',
    completed: 'bg-gray-500/15 border-gray-500/30',
    cancelled: 'bg-red-500/15 border-red-500/30',
    refunding: 'bg-orange-500/15 border-orange-500/30',
    refunded: 'bg-purple-500/15 border-purple-500/30',
  }
  return map[s] || 'bg-white/5 border-white/10'
})

const badgeColor = computed(() => {
  if (!orderDetail.value?.brief) return 'neutral'
  const s = orderDetail.value.brief.status
  const map: Record<string, "warning" | "success" | "neutral" | "error" | "info"> = {
    wait_pay: 'warning',
    paid: 'info',
    completed: 'success',
    cancelled: 'error',
    refunding: 'warning',
    refunded: 'neutral',
  }
  return map[s] || 'neutral'
})

const timelineSteps = computed(() => {
  if (!orderDetail.value?.brief) return []
  const brief = orderDetail.value.brief
  const s = brief.status
  return [
    { label: t('orderDetail.stepSubmit'), time: formatDate(brief.createdAt), state: 'completed' },
    { label: t('orderDetail.stepPayConfirm'), time: orderDetail.value.payExpireAt ? formatDate(orderDetail.value.payExpireAt) : '', state: s === 'wait_pay' ? 'active' : 'completed' },
    { label: t('orderDetail.stepFulfillment'), time: '', state: ['paid', 'completed'].includes(s) ? (s === 'completed' ? 'completed' : 'active') : '' },
    { label: t('orderDetail.stepCompleted'), time: '', state: s === 'completed' ? 'completed' : '' },
  ]
})

async function fetchOrderDetail() {
  loading.value = true
  try {
    const res = await orderApi.getOrderDetail(orderId.value)
    orderDetail.value = res
  } catch (err: any) {
    toast.add({ title: err.message || t('orderDetail.fetchDetailFailed'), color: 'error' })
  } finally {
    loading.value = false
  }
}

async function viewCardSecret(itemId: string) {
  if (cardLoading.value[itemId]) return
  cardLoading.value[itemId] = true
  try {
    const res = await orderApi.getCardSecret(orderId.value, itemId)
    cardSecrets.value[itemId] = res.cardSecret || '******'
  } catch (err: any) {
    toast.add({ title: err.message || t('orderDetail.getCardFailed'), color: 'error' })
  } finally {
    cardLoading.value[itemId] = false
  }
}

async function handleCancelOrder() {
  if (!orderDetail.value?.brief) return
  try {
    await orderApi.cancelOrder(orderDetail.value.brief.orderId)
    toast.add({ title: t('orders.orderCancelledToast'), color: 'neutral' })
    await fetchOrderDetail()
  } catch (err: any) {
    toast.add({ title: err.message || t('orderDetail.cancelOrderFailed'), color: 'error' })
  }
}

const isWaitPay = computed(() => {
  const s = (orderDetail.value?.brief?.status || '').toLowerCase()
  return ['wait_pay', 'unpaid', 'created', 'pending'].includes(s)
})

const isCompleted = computed(() => {
  const s = (orderDetail.value?.brief?.status || '').toLowerCase()
  return ['completed', 'delivered', 'paid'].includes(s)
})

async function handlePayNow() {
  if (!orderDetail.value?.brief) return
  const orderNo = orderDetail.value.brief.orderNo
  const countryCode = orderDetail.value.region || 'US'

  // 顺带取一次方式表：既用于补 methodCode，也用于判断该方式要不要支付密码。
  let payMethods: ConsumerPayMethodItem[] = []
  try {
    const res = await orderApi.listPayMethods(countryCode)
    payMethods = res?.items || []
  } catch {}

  // 订单里存的方式码和方式表的大小写未必一致（后端现在返大写 BALANCE），匹配一律
  // 不分大小写；匹配上之后改用方式表里的原值去发起，别把对不上的串继续往下游传。
  const rawCode = orderDetail.value.paymentMethod || ''
  const chosen = rawCode
    ? payMethods.find(m => m.methodCode.toLowerCase() === rawCode.toLowerCase())
    : payMethods[0]
  let methodCode = chosen?.methodCode || rawCode
  if (!methodCode) {
    // 一个可用方式都取不到时，硬塞一个写死的方式码只会换来后端一句看不懂的报错
    toast.add({ title: t('orderDetail.noPayMethod'), color: 'error' })
    return
  }

  /**
   * 需要支付密码的方式（余额）不在本页发起：本页没有密码输入，而下面那串 fallback
   * 会在发起失败后**自动换成另一个方式**——用户以为在用余额付，实际刷了别的渠道。
   * 跳回结算页，那里有密码弹窗。带上订单号复用原单不重复建单；商品/数量/地区/方式码
   * 也要一起带，否则结算页取不到商品会渲染成一张空单、支付方式也会被顶回默认那个。
   */
  if (chosen?.requiresPaymentPassword) {
    const firstItem = orderDetail.value.items?.[0]
    const query: Record<string, string> = { orderNo, methodCode, countryCode }
    if (firstItem) {
      query.productId = firstItem.productId
      query.skuId = firstItem.skuId
      query.quantity = String(firstItem.qty || 1)
      // 下单要素快照原样带回去：结算页对必填要素有校验，不带的话用户会被
      // 「请填写XX」拦在支付按钮前，而这些值他下单时早就填过了。
      if (firstItem.elementValues) query.elements = firstItem.elementValues
    }
    await navigateTo(`/order-confirm?${new URLSearchParams(query).toString()}`)
    return
  }

  const returnUrl = window.location.origin + '/payment-result?orderNo=' + orderNo + '&status=success'

  try {
    let payInit: any = null

    try {
      payInit = await orderApi.switchPayMethod(orderNo, {
        orderNo,
        methodCode,
        countryCode,
        returnUrl,
      })
    } catch {
      try {
        payInit = await orderApi.initiatePayment(orderNo, {
          orderNo,
          methodCode,
          countryCode,
          returnUrl,
        })
      } catch (err: any) {
        // 兜底换方式时要排掉需要支付密码的方式：本页收不到密码，换过去必然还是失败，
        // 白白把订单的支付方式改成了用户没选的那个。
        const fallbackCode = payMethods.find(m => !m.requiresPaymentPassword)?.methodCode || ''
        if (fallbackCode && fallbackCode !== methodCode) {
          methodCode = fallbackCode
          payInit = await orderApi.switchPayMethod(orderNo, {
            orderNo,
            methodCode,
            countryCode,
            returnUrl,
          })
        } else {
          throw err
        }
      }
    }

    const paymentNo = payInit?.paymentNo || ''
    if (payInit && payInit.clientActionPayload) {
      window.open(payInit.clientActionPayload, '_blank')
    }
    navigateTo({
      path: '/payment-processing',
      query: { orderNo, paymentNo },
    })
  } catch (err: any) {
    toast.add({ title: err.message || t('orderDetail.payInitFailed'), color: 'error' })
  }
}

function handleBuyAgain() {
  const prodId = orderDetail.value?.items?.[0]?.productId || ''
  navigateTo(`/product-detail/${prodId}`)
}

function handleContactCS() {
  navigateTo('/customer-service')
}

function handleApplyAfterSale() {
  const oId = orderDetail.value?.brief?.orderId || orderDetail.value?.brief?.orderNo || ''
  navigateTo({ path: '/after-sale', query: { afterSaleOrderId: oId } })
}

function formatAmount(amount?: string, currency?: string): string {
  if (!amount) return '0.00'
  const num = Number(amount) / 100
  return `${currency ?? '$'} ${num.toFixed(2)}`
}

function formatDate(dateStr?: string): string {
  if (!dateStr) return '-'
  return dateStr.replace('T', ' ').slice(0, 16)
}

onMounted(() => {
  fetchOrderDetail()
})
</script>
