<template>
  <div class="pb-[100px]">
    <PageHeader title="订单详情" back="/orders">
      <template #right>
        <NuxtLink
          to="/orders"
          class="w-9 h-9 flex items-center justify-center bg-white/5 border border-white/10 rounded-xl text-sm no-underline hover:bg-white/10 transition-all"
        >
          📋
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
        <div class="text-[15px] font-bold text-white mb-4">📦 商品信息</div>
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
              <span class="text-gray-400">卡密信息: </span>
              <strong class="text-gold-400 font-mono">{{ cardSecrets[item.itemId] || (item.cardSecretViewStatus === 'unviewed' ? '点击可一次性显示' : '已查看过(已掩码)') }}</strong>
            </div>
            <UButton
              v-if="item.cardSecretViewStatus === 'unviewed' && !cardSecrets[item.itemId]"
              size="xs"
              color="primary"
              :loading="cardLoading[item.itemId]"
              @click="viewCardSecret(item.itemId)"
            >
              查看卡密
            </UButton>
          </div>
        </div>
      </div>

      <!-- Order Info -->
      <div class="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5 mb-4">
        <div class="text-[15px] font-bold text-white mb-4">📋 订单信息</div>
        <div class="grid grid-cols-[120px_1fr] gap-3 text-[13px]">
          <div class="text-gray-500">订单编号</div>
          <div class="text-white font-mono">{{ orderDetail.brief.orderNo }}</div>

          <div class="text-gray-500">下单时间</div>
          <div class="text-white">{{ formatDate(orderDetail.brief.createdAt) }}</div>

          <div class="text-gray-500">接收账号</div>
          <div class="text-white">{{ orderDetail.accountInfo || '-' }}</div>

          <div class="text-gray-500">支付方式</div>
          <div class="text-white">{{ orderDetail.paymentMethod || '未支付' }}</div>
        </div>
      </div>

      <!-- Price Detail -->
      <div class="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5 mb-4">
        <div class="text-[15px] font-bold text-white mb-4">💰 费用明细</div>

        <div class="flex justify-between py-2 text-sm text-gray-500">
          <span>商品总额</span>
          <span>{{ formatAmount(orderDetail.brief.totalAmount, orderDetail.brief.totalCurrency) }}</span>
        </div>
        <div v-if="Number(orderDetail.couponDiscountAmount) > 0" class="flex justify-between py-2 text-sm text-amber-400">
          <span>优惠券抵扣</span>
          <span>-{{ formatAmount(orderDetail.couponDiscountAmount, orderDetail.brief.totalCurrency) }}</span>
        </div>

        <div class="flex justify-between pt-4 mt-2 text-sm border-t-2 border-gold-400/20">
          <span class="text-gray-500">实付金额</span>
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
        去支付
      </UButton>
      <UButton
        v-if="isWaitPay"
        variant="outline"
        color="error"
        size="md"
        @click="handleCancelOrder"
      >
        取消订单
      </UButton>
      <UButton
        v-if="isCompleted"
        variant="solid"
        size="md"
        @click="handleBuyAgain"
      >
        再次购买
      </UButton>
      <UButton
        v-if="isCompleted"
        variant="outline"
        color="warning"
        size="md"
        @click="handleApplyAfterSale"
      >
        申请售后
      </UButton>
      <UButton
        variant="outline"
        color="neutral"
        size="md"
        @click="handleContactCS"
      >
        联系客服
      </UButton>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { OrderDetailReply, CardSecretReply } from '~/generated/api/consumer_bff.pb'

definePageMeta({ middleware: 'auth' })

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
    wait_pay: '请尽快完成支付，超时订单将自动取消',
    paid: '商家正在处理您的订单，请耐心等待',
    completed: '交易已完成，感谢您的购买',
    cancelled: '订单已取消',
    refunding: '退款申请处理中',
    refunded: '退款成功',
  }
  return map[s] || '订单处理中'
})

const statusTextMap: Record<string, string> = {
  wait_pay: '待付款',
  paid: '已付款',
  completed: '已完成',
  cancelled: '已取消',
  refunding: '退款中',
  refunded: '已退款',
}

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
    { label: '提交订单', time: formatDate(brief.createdAt), state: 'completed' },
    { label: '支付确认', time: orderDetail.value.payExpireAt ? formatDate(orderDetail.value.payExpireAt) : '', state: s === 'wait_pay' ? 'active' : 'completed' },
    { label: '履约处理', time: '', state: ['paid', 'completed'].includes(s) ? (s === 'completed' ? 'completed' : 'active') : '' },
    { label: '交易完成', time: '', state: s === 'completed' ? 'completed' : '' },
  ]
})

async function fetchOrderDetail() {
  loading.value = true
  try {
    const res = await orderApi.getOrderDetail(orderId.value)
    orderDetail.value = res
  } catch (err: any) {
    toast.add({ title: err.message || '获取订单详情失败', color: 'error' })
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
    toast.add({ title: err.message || '获取卡密失败', color: 'error' })
  } finally {
    cardLoading.value[itemId] = false
  }
}

async function handleCancelOrder() {
  if (!orderDetail.value?.brief) return
  try {
    await orderApi.cancelOrder(orderDetail.value.brief.orderId)
    toast.add({ title: '订单已取消', color: 'neutral' })
    await fetchOrderDetail()
  } catch (err: any) {
    toast.add({ title: err.message || '取消订单失败', color: 'error' })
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
  let methodCode = orderDetail.value.paymentMethod

  if (!methodCode) {
    try {
      const res = await orderApi.listPayMethods(countryCode)
      const methods = res?.items || []
      if (methods.length > 0 && methods[0]?.methodCode) {
        methodCode = methods[0].methodCode
      }
    } catch {}
  }
  if (!methodCode) methodCode = 'stripe'

  const returnUrl = window.location.origin + '/payment-result?orderNo=' + orderNo + '&status=success'

  try {
    let payInit: any = null

    // 对已存在的待支付订单，优先调用换支付方式 / 重试 API (POST /v1/consumer/orders/{orderNo}/payments/switch)
    try {
      payInit = await orderApi.switchPayMethod(orderNo, {
        orderNo,
        methodCode,
        countryCode,
        returnUrl,
      })
    } catch {
      // 容错降级：若 switch 不可用则尝试 initiatePayment
      try {
        payInit = await orderApi.initiatePayment(orderNo, {
          orderNo,
          methodCode,
          countryCode,
          returnUrl,
        })
      } catch (err: any) {
        // 自动拉取该国家可用渠道重试
        const res = await orderApi.listPayMethods(countryCode)
        const methods = res?.items || []
        const fallbackCode = methods[0]?.methodCode || ''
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

    // 直接跳收银台 / 三方 SDK 支付地址
    if (payInit && payInit.clientActionPayload) {
      window.location.href = payInit.clientActionPayload
      return
    }

    const paymentNo = payInit?.paymentNo || ''
    navigateTo({
      path: '/payment-processing',
      query: { orderNo, paymentNo },
    })
  } catch (err: any) {
    toast.add({ title: err.message || '发起支付失败', color: 'error' })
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
