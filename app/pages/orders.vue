<template>
  <div class="pb-10">
    <PageHeader title="我的订单" back="/profile" />

    <div class="max-w-300 mx-auto px-5 pt-5">
      <!-- Tabs -->
      <div class="flex gap-2 mb-4 overflow-x-auto">
        <UButton
          v-for="tab in tabs"
          :key="tab.key"
          :label="tab.label"
          :variant="activeTab === tab.key ? 'solid' : 'subtle'"
          :color="activeTab === tab.key ? 'primary' : 'neutral'"
          size="sm"
          class="rounded-full whitespace-nowrap"
          :class="{ 'bg-gold-400 text-dark-800 font-semibold': activeTab === tab.key }"
          @click="activeTab = tab.key"
        />
      </div>

      <!-- Search -->
      <UInput
        v-model="searchQuery"
        size="lg"
        placeholder="搜索订单号 / 商品名称..."
        icon="i-heroicons-magnifying-glass"
        class="mb-4"
        :ui="{
          base: 'bg-white/3 border-white/10 focus:border-gold-400/40 focus:ring-1 focus:ring-gold-400/20 shadow-none',
          leading: 'text-gray-500',
        }"
      />

      <!-- Order List -->
      <div class="flex flex-col gap-3">
        <div
          v-for="order in filteredOrders"
          :key="order.id"
          class="bg-white/[0.03] border border-white/[0.06] rounded-2xl overflow-hidden cursor-pointer transition-all hover:border-gold-400/20"
          @click="navigateTo(`/order-detail/${order.id}`)"
        >
          <!-- Card Header -->
          <div class="flex justify-between items-center px-5 py-4 border-b border-white/[0.06]">
            <div class="flex flex-col gap-1">
              <span class="text-sm font-bold text-white">{{ order.id }}</span>
              <span class="text-xs text-gray-500">{{ order.createdAt }}</span>
            </div>
            <UBadge
              :color="statusColorMap[order.status]"
              variant="subtle"
              size="sm"
              class="rounded-full"
            >
              {{ order.statusText }}
            </UBadge>
          </div>

          <!-- Card Body -->
          <div class="px-5 py-4">
            <div
              v-for="(p, idx) in order.products"
              :key="idx"
              class="flex items-center gap-3.5"
              :class="{ 'mb-2.5': idx < order.products.length - 1 }"
            >
              <div class="w-[72px] h-[72px] rounded-xl overflow-hidden shrink-0">
                <img :src="p.image" class="w-full h-full object-cover" />
              </div>
              <div class="flex-1 min-w-0">
                <div class="text-sm font-semibold text-white mb-1">{{ p.name }}</div>
                <div class="text-xs text-gray-500">{{ p.spec }}</div>
              </div>
              <div class="text-right shrink-0">
                <span class="text-sm font-bold text-gold-400 block">${{ p.price.toFixed(2) }}</span>
                <span class="text-xs text-gray-500">×{{ p.quantity }}</span>
              </div>
            </div>
          </div>

          <!-- Card Footer -->
          <div class="flex justify-between items-center px-5 py-4 border-t border-white/[0.06]">
            <div class="text-sm text-gray-400">
              合计: <span class="text-lg font-extrabold text-gold-400">${{ order.total.toFixed(2) }}</span>
            </div>
            <div class="flex gap-2">
              <UButton
                v-if="order.status === 'pending'"
                size="sm"
                color="primary"
                class="bg-gold-400 text-dark-800 font-bold hover:bg-gold-500"
                @click.stop="navigateTo(`/order-detail/${order.id}`)"
              >
                去支付
              </UButton>
              <UButton
                v-else-if="order.status === 'completed'"
                size="sm"
                variant="outline"
                color="neutral"
                class="border-white/15 text-gray-300 hover:border-gold-400/30 hover:text-gold-400"
                @click.stop="navigateTo(`/order-detail/${order.id}`)"
              >
                再次购买
              </UButton>
              <UButton
                size="sm"
                variant="outline"
                color="neutral"
                class="border-white/15 text-gray-300 hover:border-gold-400/30 hover:text-gold-400"
                @click.stop
              >
                联系客服
              </UButton>
            </div>
          </div>
        </div>
      </div>

      <!-- Empty State -->
      <div v-if="filteredOrders.length === 0" class="text-center py-20 px-5">
        <div class="text-6xl mb-4 opacity-50">📦</div>
        <div class="text-lg font-semibold text-gray-400 mb-2">暂无相关订单</div>
        <div class="text-sm text-gray-500 mb-6">快去选购心仪的商品吧</div>
        <NuxtLink to="/products">
          <UButton
            color="primary"
            size="lg"
            class="bg-gold-400 text-dark-800 font-bold hover:bg-gold-500 rounded-xl px-7"
          >
            去逛逛
          </UButton>
        </NuxtLink>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const { orders } = useMockData()
const activeTab = ref('all')
const searchQuery = ref('')

const tabs = [
  { key: 'all', label: '全部' },
  { key: 'pending', label: '待付款' },
  { key: 'paid', label: '待发货' },
  { key: 'shipping', label: '已发货' },
  { key: 'completed', label: '已完成' },
  { key: 'cancelled', label: '已取消' },
]

const statusColorMap: Record<string, string> = {
  pending: 'warning',
  paid: 'info',
  shipping: 'success',
  completed: 'neutral',
  cancelled: 'error',
}

const filteredOrders = computed(() => {
  let result = [...orders]
  if (activeTab.value !== 'all') result = result.filter(o => o.status === activeTab.value)
  if (searchQuery.value) {
    const q = searchQuery.value.toLowerCase()
    result = result.filter(o => o.id.toLowerCase().includes(q) || o.products.some(p => p.name.toLowerCase().includes(q)))
  }
  return result
})
</script>
