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

    <div class="max-w-[720px] mx-auto p-5">
      <!-- Status Banner -->
      <div
        :class="[
          'rounded-2xl p-6 mb-4 relative overflow-hidden border',
          statusBannerClass,
        ]"
      >
        <div class="flex items-center gap-3 mb-1">
          <span class="text-xl font-extrabold text-white">{{ order.statusText }}</span>
          <UBadge
            :color="badgeColor"
            variant="subtle"
            size="md"
          >
            {{ order.status }}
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
          v-for="(p, idx) in order.products"
          :key="idx"
          class="flex items-center gap-3.5 mb-2.5 last:mb-0"
        >
          <div class="w-[72px] h-[72px] rounded-[10px] overflow-hidden flex-shrink-0">
            <img :src="p.image" class="w-full h-full object-cover" />
          </div>
          <div class="flex-1 min-w-0">
            <div class="text-sm font-semibold text-white mb-1 truncate">{{ p.name }}</div>
            <div class="text-xs text-gray-500">{{ p.spec }}</div>
          </div>
          <div class="text-right flex-shrink-0">
            <span class="block text-sm font-bold text-gold-400">${{ p.price.toFixed(2) }}</span>
            <span class="text-xs text-gray-600">×{{ p.quantity }}</span>
          </div>
        </div>
      </div>

      <!-- Order Info -->
      <div class="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5 mb-4">
        <div class="text-[15px] font-bold text-white mb-4">📋 订单信息</div>
        <div class="grid grid-cols-[120px_1fr] gap-3 text-[13px]">
          <div class="text-gray-500">订单编号</div>
          <div class="text-white">{{ order.id }}</div>

          <div class="text-gray-500">下单时间</div>
          <div class="text-white">{{ order.createdAt }}</div>

          <div class="text-gray-500">支付时间</div>
          <div class="text-white">{{ order.paidAt || '-' }}</div>

          <div class="text-gray-500">支付方式</div>
          <div class="text-white">{{ order.paymentMethod || '未支付' }}</div>

          <div class="text-gray-500">充值方式</div>
          <div class="text-white">即时到账</div>
        </div>
      </div>

      <!-- Price Detail -->
      <div class="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5 mb-4">
        <div class="text-[15px] font-bold text-white mb-4">💰 费用明细</div>

        <div class="flex justify-between py-2 text-sm text-gray-500">
          <span>商品总额</span>
          <span>${{ order.total.toFixed(2) }}</span>
        </div>
        <div class="flex justify-between py-2 text-sm text-gray-500">
          <span>手续费</span>
          <span>$0.00</span>
        </div>
        <div class="flex justify-between py-2 text-sm text-gray-500">
          <span>优惠券</span>
          <span>-$0.00</span>
        </div>

        <div class="flex justify-between pt-4 mt-2 text-sm border-t-2 border-gold-400/20">
          <span class="text-gray-500">实付金额</span>
          <span class="text-[22px] font-extrabold text-gold-400">${{ order.total.toFixed(2) }}</span>
        </div>
      </div>
    </div>

    <!-- Bottom Actions -->
    <div
      class="fixed bottom-0 left-0 right-0 bg-dark-700/95 backdrop-blur-xl border-t border-white/[0.08] flex gap-3 justify-end px-5 py-4 z-90"
    >
      <UButton
        v-if="order.status === 'pending'"
        variant="solid"
        size="md"
      >
        去支付
      </UButton>
      <UButton
        v-if="order.status === 'pending'"
        variant="outline"
        color="error"
        size="md"
      >
        取消订单
      </UButton>
      <UButton
        v-if="order.status === 'completed'"
        variant="solid"
        size="md"
      >
        再次购买
      </UButton>
      <UButton
        variant="outline"
        color="neutral"
        size="md"
      >
        联系客服
      </UButton>
    </div>
  </div>
</template>

<script setup lang="ts">
const route = useRoute()
const { getOrder } = useMockData()
const order = getOrder(route.params.id as string)

const statusDesc = computed(() => {
  const map: Record<string, string> = {
    pending: '请尽快完成支付，超时订单将自动取消',
    paid: '商家正在处理您的订单，请耐心等待',
    shipping: '商品已发出，请注意查收',
    completed: '交易已完成，感谢您的购买',
    cancelled: '订单已取消',
    dispute: '售后申请已提交，请等待处理',
  }
  return map[order.status] || ''
})

const statusBannerClass = computed(() => {
  const map: Record<string, string> = {
    pending: 'bg-amber-500/15 border-amber-500/30',
    paid: 'bg-green-500/15 border-green-500/30',
    shipping: 'bg-green-500/15 border-green-500/30',
    completed: 'bg-gray-500/15 border-gray-500/30',
    cancelled: 'bg-red-500/15 border-red-500/30',
    dispute: 'bg-orange-500/15 border-orange-500/30',
  }
  return map[order.status] || ''
})

const badgeColor = computed(() => {
  const map = {
    pending: 'warning',
    paid: 'success',
    shipping: 'success',
    completed: 'neutral',
    cancelled: 'error',
    dispute: 'warning',
  } as const
  return map[order.status as keyof typeof map] || 'neutral'
})

const timelineSteps = computed(() => {
  const steps = [
    { label: '提交订单', time: order.createdAt, state: 'completed' },
    { label: '支付确认', time: order.paidAt || '', state: order.status === 'pending' ? 'active' : 'completed' },
    { label: '充值处理', time: '', state: ['shipping', 'completed'].includes(order.status) ? 'completed' : order.status === 'paid' ? 'active' : '' },
    { label: '充值完成', time: '', state: order.status === 'completed' ? 'completed' : order.status === 'shipping' ? 'active' : '' },
    { label: '交易完成', time: '', state: order.status === 'completed' ? 'completed' : '' },
  ]
  return steps
})
</script>
