<template>
  <div class="pb-10">
    <PageHeader :title="$t('coupons.title')" back="/profile" />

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

      <!-- Loading State -->
      <div v-if="loading" class="flex flex-col items-center justify-center py-16 text-center">
        <UIcon name="i-heroicons-arrow-path" class="w-8 h-8 text-gold-400 animate-spin mb-3" />
        <div class="text-sm text-zinc-400">{{ $t('coupons.loading') }}</div>
      </div>

      <template v-else>
        <!-- Coupon List -->
        <div class="mb-7">
          <div v-if="filteredCoupons.length > 0" class="flex flex-col gap-3">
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
                  {{ Number(c.minOrderAmount) > 0 ? $t('coupons.minSpend', { amount: formatValue(c.minOrderAmount, c.discountCurrency) }) : $t('coupons.noThreshold') }}
                </div>
              </div>
              <div class="flex-1 p-4 bg-white/[0.03] flex flex-col gap-1">
                <div class="text-sm font-bold text-white">{{ c.name }}</div>
                <UBadge color="neutral" variant="subtle" size="xs" class="w-fit">{{ c.type === 'discount' ? $t('coupons.typeDiscount') : c.type === 'percentage' ? $t('coupons.typePercentage') : $t('coupons.typeFree') }}</UBadge>
                <div :class="['text-[11px] mt-1', c.status === 'available' ? 'text-amber-500' : 'text-[#666]']">
                  {{ $t('coupons.validUntil') }} {{ formatExpiry(c.expiresAt) }}
                </div>
                <div class="mt-2">
                  <UButton v-if="c.status === 'available'" color="primary" size="xs">{{ $t('coupons.useNow') }}</UButton>
                  <span v-else-if="c.status === 'used'" class="text-xs text-[#666] font-semibold">{{ $t('coupons.statusUsed') }}</span>
                  <span v-else class="text-xs text-[#666] font-semibold">{{ $t('coupons.statusExpired') }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Empty State Placeholder for Coupon List -->
          <div v-else class="flex flex-col items-center justify-center py-12 px-4 border border-dashed border-white/10 rounded-2xl bg-white/[0.01] text-center">
            <div class="w-14 h-14 rounded-2xl bg-gold-400/10 border border-gold-400/20 flex items-center justify-center mb-3.5 text-gold-400">
              <UIcon name="i-heroicons-ticket" class="w-7 h-7" />
            </div>
            <div class="text-sm font-bold text-white mb-1">
              {{ activeTab === 'available' ? $t('coupons.emptyAvailable') : activeTab === 'used' ? $t('coupons.emptyUsed') : $t('coupons.emptyExpired') }}
            </div>
            <div class="text-xs text-zinc-400 max-w-xs">
              {{ activeTab === 'available' ? $t('coupons.emptyAvailableDesc') : $t('coupons.emptyHistoryDesc') }}
            </div>
          </div>
        </div>

        <!-- Claim Center -->
        <div class="mb-7">
          <h3 class="text-base font-bold text-white mb-4">{{ $t('coupons.claimCenter') }}</h3>
          <div v-if="availableCoupons.length > 0" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div
              v-for="item in availableCoupons"
              :key="item.couponId"
              class="border border-dashed border-gold-400/30 rounded-2xl p-5 text-center bg-white/[0.02] hover:border-gold-400 hover:bg-gold-400/[0.03] transition-all"
            >
              <div class="text-[28px] font-black text-gold-400">{{ formatValue(item.discountAmount, item.discountCurrency) }}</div>
              <div class="text-[11px] text-[#888] my-1">
                {{ Number(item.minOrderAmount) > 0 ? $t('coupons.minSpend', { amount: formatValue(item.minOrderAmount, item.discountCurrency) }) : $t('coupons.noThreshold') }}
              </div>
              <div class="text-[13px] text-white font-semibold mb-3">{{ item.name || (item.type === 'discount' ? $t('coupons.typeDiscount') : $t('coupons.typePercentage')) }}</div>
              <UButton
                :loading="claimingId === item.couponId"
                color="primary"
                size="xs"
                class="w-full"
                @click="claimCoupon(item.couponId)"
              >
                {{ $t('coupons.claim') }}
              </UButton>
            </div>
          </div>
          <div v-else class="flex flex-col items-center justify-center py-8 border border-dashed border-white/10 rounded-2xl bg-white/[0.01] text-center">
            <UIcon name="i-heroicons-inbox" class="w-6 h-6 text-zinc-500 mb-1.5" />
            <div class="text-xs text-zinc-500">{{ $t('coupons.noMoreClaimable') }}</div>
          </div>
        </div>
      </template>

      <!-- Rules -->
      <div class="mb-5">
        <h3 class="text-base font-bold text-white mb-3">{{ $t('coupons.rulesTitle') }}</h3>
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

const { t } = useI18n()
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
  { key: 'available', label: t('coupons.tabAvailable'), count: availableCount.value },
  { key: 'used', label: t('coupons.tabUsed'), count: usedCount.value },
  { key: 'expired', label: t('coupons.tabExpired'), count: expiredCount.value },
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
    toast.add({ title: t('coupons.claimSuccess'), color: 'success', icon: 'i-heroicons-check-circle' })
    // 刷新列表
    await fetchCoupons()
  } catch (err: any) {
    toast.add({ title: err.message || t('coupons.claimFailed'), color: 'error', icon: 'i-heroicons-x-circle' })
  } finally {
    claimingId.value = null
  }
}

async function fetchCoupons() {
  loading.value = true
  try {
    const [myRes, availRes] = await Promise.all([
      couponApi.listCoupons(),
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

const rules = computed(() => [
  t('coupons.rule1'),
  t('coupons.rule2'),
  t('coupons.rule3'),
  t('coupons.rule4'),
  t('coupons.rule5'),
])

onMounted(() => {
  fetchCoupons()
})
</script>
