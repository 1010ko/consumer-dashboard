<template>
  <div class="pb-10">
    <PageHeader title="我的优惠券" back="/profile" />

    <div class="max-w-[720px] mx-auto p-5">
      <!-- Tabs -->
      <div class="flex gap-2 mb-5 overflow-x-auto">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          :class="[
            'px-4 py-2 rounded-full text-[13px] font-semibold cursor-pointer whitespace-nowrap transition-all',
            activeTab === tab.key
              ? 'bg-gold-400 text-dark-800'
              : 'bg-white/5 border border-white/10 text-[#aaa]'
          ]"
          @click="activeTab = tab.key"
        >
          {{ tab.label }}({{ tab.count }})
        </button>
      </div>

      <!-- Coupon List -->
      <div class="flex flex-col gap-3 mb-7">
        <div
          v-for="c in filteredCoupons"
          :key="c.id"
          :class="[
            'flex rounded-2xl overflow-hidden border border-white/[0.06]',
            { 'opacity-55 grayscale-[0.6]': c.used || c.expired }
          ]"
        >
          <div
            class="w-[150px] flex-shrink-0 flex flex-col items-center justify-center p-5 relative before:content-[''] before:absolute before:w-5 before:h-5 before:bg-[#0a0a0f] before:rounded-full before:top-[-10px] before:left-1/2 before:-translate-x-1/2 after:content-[''] after:absolute after:w-5 after:h-5 after:bg-[#0a0a0f] after:rounded-full after:bottom-[-10px] after:left-1/2 after:-translate-x-1/2"
            :style="{ background: `linear-gradient(135deg, ${c.color}, ${c.color}cc)` }"
          >
            <div class="text-3xl font-black text-white">${{ c.value }}</div>
            <div class="text-[11px] text-white/80 mt-1">{{ c.condition }}</div>
          </div>
          <div class="flex-1 p-4 bg-white/[0.03] flex flex-col gap-1">
            <div class="text-sm font-bold text-white">{{ c.name }}</div>
            <UBadge color="neutral" variant="subtle" size="xs" class="w-fit">{{ c.scope }}</UBadge>
            <div :class="['text-[11px] mt-1', !c.used && !c.expired ? 'text-amber-500' : 'text-[#666]']">
              有效期至 {{ c.expiry }}
            </div>
            <div class="mt-2">
              <UButton v-if="!c.used && !c.expired" color="primary" size="xs">立即使用</UButton>
              <span v-else-if="c.used" class="text-xs text-[#666] font-semibold">已使用</span>
              <span v-else class="text-xs text-[#666] font-semibold">已过期</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Claim Center -->
      <div class="mb-7">
        <h3 class="text-base font-bold text-white mb-4">🎫 领券中心</h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div
            v-for="item in claimable"
            :key="item.id"
            class="border border-dashed border-gold-400/30 rounded-2xl p-5 text-center bg-white/[0.02] hover:border-gold-400 hover:bg-gold-400/[0.03] transition-all"
          >
            <div class="text-[28px] font-black text-gold-400">${{ item.value }}</div>
            <div class="text-[11px] text-[#888] my-1">{{ item.condition }}</div>
            <div class="text-[13px] text-white font-semibold mb-3">{{ item.name }}</div>
            <UButton
              :color="item.claimed ? 'neutral' : 'primary'"
              size="xs"
              :disabled="item.claimed"
              class="w-full"
            >
              {{ item.claimed ? '已抢光' : '领取' }}
            </UButton>
          </div>
        </div>
      </div>

      <!-- Rules -->
      <div class="mb-5">
        <h3 class="text-base font-bold text-white mb-3">📖 使用规则</h3>
        <ul class="list-none">
          <li
            v-for="(rule, i) in rules"
            :key="i"
            class="relative pl-5 py-2 text-[13px] text-zinc-400 leading-relaxed before:content-['•'] before:absolute before:left-0 before:text-gold-400 before:font-bold"
          >
            {{ rule }}
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const { coupons } = useMockData()
const activeTab = ref('available')
const tabs = computed(() => [
  { key: 'available', label: '可使用', count: coupons.filter(c => !c.used && !c.expired).length },
  { key: 'used', label: '已使用', count: coupons.filter(c => c.used).length },
  { key: 'expired', label: '已过期', count: coupons.filter(c => c.expired).length },
])
const filteredCoupons = computed(() => {
  if (activeTab.value === 'available') return coupons.filter(c => !c.used && !c.expired)
  if (activeTab.value === 'used') return coupons.filter(c => c.used)
  return coupons.filter(c => c.expired)
})
const claimable = [
  { id: 'G001', value: 30, condition: '满300可用', name: '限时福利券', claimed: false },
  { id: 'G002', value: 25, condition: '满200可用', name: '周末狂欢券', claimed: false },
  { id: 'G003', value: 100, condition: '满1000可用', name: '超级神券', claimed: true },
]
const rules = [
  '每张优惠券仅限使用一次，不可叠加使用',
  '优惠券需在有效期内使用，过期自动失效',
  '满减券需订单金额满足门槛方可使用',
  '优惠券不可兑换现金或找零',
  '平台保留优惠券使用规则最终解释权',
]
</script>
