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
          :key="c.couponId"
          :class="[
            'flex rounded-2xl overflow-hidden border border-white/[0.06]',
            { 'opacity-55 grayscale-[0.6]': c.status !== 'available' }
          ]"
        >
          <div
            class="w-[150px] flex-shrink-0 flex flex-col items-center justify-center p-5 relative before:content-[''] before:absolute before:w-5 before:h-5 before:bg-[#0a0a0f] before:rounded-full before:top-[-10px] before:left-1/2 before:-translate-x-1/2 after:content-[''] after:absolute after:w-5 after:h-5 after:bg-[#0a0a0f] after:rounded-full after:bottom-[-10px] after:left-1/2 after:-translate-x-1/2"
            :style="{ background: c.type === 'percentage' ? 'linear-gradient(135deg,#6366f1,#818cf8cc)' : 'linear-gradient(135deg,#ffd700,#ffaa00cc)' }"
          >
            <div class="text-3xl font-black text-white">{{ formatValue(c.discountAmount, c.discountCurrency) }}</div>
            <div class="text-[11px] text-white/80 mt-1">
              {{ Number(c.minOrderAmount) > 0 ? `满${formatValue(c.minOrderAmount, c.discountCurrency)}可用` : '无门槛' }}
            </div>
          </div>
          <div class="flex-1 p-4 bg-white/[0.03] flex flex-col gap-1">
            <div class="text-sm font-bold text-white">{{ c.name }}</div>
            <UBadge color="neutral" variant="subtle" size="xs" class="w-fit">{{ c.type === 'discount' ? '满减券' : c.type === 'percentage' ? '折扣券' : '免费券' }}</UBadge>
            <div :class="['text-[11px] mt-1', c.status === 'available' ? 'text-amber-500' : 'text-[#666]']">
              有效期至 {{ formatExpiry(c.expiresAt) }}
            </div>
            <div class="mt-2">
              <UButton v-if="c.status === 'available'" color="primary" size="xs">立即使用</UButton>
              <span v-else-if="c.status === 'used'" class="text-xs text-[#666] font-semibold">已使用</span>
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
            v-for="item in availableCoupons"
            :key="item.couponId"
            class="border border-dashed border-gold-400/30 rounded-2xl p-5 text-center bg-white/[0.02] hover:border-gold-400 hover:bg-gold-400/[0.03] transition-all"
          >
            <div class="text-[28px] font-black text-gold-400">{{ formatValue(item.discountAmount, item.discountCurrency) }}</div>
            <div class="text-[11px] text-[#888] my-1">
              {{ Number(item.minOrderAmount) > 0 ? `满${formatValue(item.minOrderAmount, item.discountCurrency)}可用` : '无门槛' }}
            </div>
            <div class="text-[13px] text-white font-semibold mb-3">{{ item.name || (item.type === 'discount' ? '满减券' : '折扣券') }}</div>
            <UButton
              :loading="claimingId === item.couponId"
              color="primary"
              size="xs"
              class="w-full"
              @click="claimCoupon(item.couponId)"
            >
              领取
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
import type { CouponItem } from '~/generated/api/consumer_bff.pb'

definePageMeta({ middleware: 'auth' })

const couponApi = useCouponApi()
const toast = useToast()

const activeTab = ref('available')
const myCoupons = ref<CouponItem[]>([])
const availableCoupons = ref<CouponItem[]>([])
const loading = ref(true)
const claimingId = ref<string | null>(null)

// 计数（用于 tab 徽标）
const availableCount = computed(() => myCoupons.value.filter(c => c.status === 'available').length)
const usedCount = computed(() => myCoupons.value.filter(c => c.status === 'used').length)
const expiredCount = computed(() => myCoupons.value.filter(c => c.status === 'expired').length)

const tabs = computed(() => [
  { key: 'available', label: '可使用', count: availableCount.value },
  { key: 'used', label: '已使用', count: usedCount.value },
  { key: 'expired', label: '已过期', count: expiredCount.value },
])

const filteredCoupons = computed(() => {
  if (activeTab.value === 'available') return myCoupons.value.filter(c => c.status === 'available')
  if (activeTab.value === 'used') return myCoupons.value.filter(c => c.status === 'used')
  return myCoupons.value.filter(c => c.status === 'expired')
})

/** 格式化券面值（最小货币单位整数 → 展示值） */
function formatValue(amount: string, currency: string): string {
  const num = Number(amount) / 100
  return `${currency} ${num.toFixed(0)}`
}

/** 格式化过期时间 */
function formatExpiry(dateStr: string): string {
  if (!dateStr) return '-'
  return dateStr.slice(0, 10)
}

/** 领取优惠券 */
async function claimCoupon(couponId: string) {
  if (claimingId.value) return
  claimingId.value = couponId
  try {
    await couponApi.claimCoupon(couponId)
    toast.add({ title: '领取成功！', color: 'success', icon: 'i-heroicons-check-circle' })
    // 刷新列表
    await fetchCoupons()
  } catch (err: any) {
    toast.add({ title: err.message || '领取失败，请稍后重试', color: 'error', icon: 'i-heroicons-x-circle' })
  } finally {
    claimingId.value = null
  }
}

async function fetchCoupons() {
  loading.value = true
  try {
    const [myRes, availRes] = await Promise.all([
      couponApi.listCoupons(), // 拉全部，前端按状态过滤
      couponApi.listAvailableCoupons(),
    ])
    myCoupons.value = myRes.items ?? []
    availableCoupons.value = availRes.items ?? []
  } catch {
    myCoupons.value = []
    availableCoupons.value = []
  } finally {
    loading.value = false
  }
}

const rules = [
  '每张优惠券仅限使用一次，不可叠加使用',
  '优惠券需在有效期内使用，过期自动失效',
  '满减券需订单金额满足门槛方可使用',
  '优惠券不可兑换现金或找零',
  '平台保留优惠券使用规则最终解释权',
]

onMounted(() => {
  fetchCoupons()
})
</script>
