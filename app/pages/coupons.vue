<template>
  <div>
    <PageHeader :title="$t('coupons.title')" back="/profile" />

    <!-- Tabs -->
    <div class="no-scrollbar -mx-4 mb-4 overflow-x-auto px-4 tab:mx-0 tab:px-0">
      <div class="tabs">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          class="tab"
          :class="{ 'tab--active': activeTab === tab.key }"
          @click="activeTab = tab.key"
        >
          {{ tab.label }}
          <span class="ml-1 text-xs tabular-nums" :class="activeTab === tab.key ? 'text-n72' : 'text-n56'">{{ tab.count }}</span>
        </button>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="flex flex-col gap-3">
      <div v-for="i in 3" :key="i" class="skeleton h-28 rounded-2xl" />
    </div>

    <template v-else>
      <!-- My coupons -->
      <section class="mb-10">
        <div v-if="filteredCoupons.length" class="flex flex-col gap-3">
          <div
            v-for="c in filteredCoupons"
            :key="c.couponId"
            class="card flex items-stretch gap-4 p-4"
            :class="{ 'opacity-50': c.status !== 'available' }"
          >
            <div
              class="flex w-28 shrink-0 flex-col items-center justify-center rounded-xl px-2 py-4 text-center"
              :class="c.status === 'available' ? 'bg-accent-16 text-accent' : 'bg-n8 text-n56'"
            >
              <div class="text-2xl font-extrabold tabular-nums tracking-tighter">{{ formatValue(c) }}</div>
              <div class="mt-1 text-[10px] font-bold uppercase tracking-tight">{{ typeLabel(c.type) }}</div>
            </div>
            <div class="flex min-w-0 flex-1 flex-col justify-center gap-1">
              <div class="truncate text-sm font-bold text-white">{{ c.name || typeLabel(c.type) }}</div>
              <div class="text-xs text-n56">{{ thresholdText(c) }}</div>
              <div class="text-xs text-n56">{{ $t('coupons.validUntil') }} {{ formatDateTime(c.expiresAt, false) }}</div>
              <div class="mt-1 flex flex-wrap items-center gap-2">
                <span v-if="c.code" class="badge badge--neutral font-mono">{{ c.code }}</span>
                <span v-if="c.status === 'used'" class="badge badge--neutral">{{ $t('coupons.statusUsed') }}</span>
                <span v-else-if="c.status === 'expired'" class="badge badge--neutral">{{ $t('coupons.statusExpired') }}</span>
              </div>
            </div>
            <div v-if="c.status === 'available'" class="hidden shrink-0 items-center tab:flex">
              <NuxtLink to="/products" class="btn btn--tonal btn--sm no-underline">{{ $t('coupons.useNow') }}</NuxtLink>
            </div>
          </div>
        </div>

        <!-- Empty -->
        <div v-else class="card flex flex-col items-center justify-center px-4 py-16 text-center">
          <UIcon name="i-lucide-ticket-percent" class="mb-3 size-8 text-n32" />
          <div class="text-sm font-bold text-white">
            {{ activeTab === 'available' ? $t('coupons.emptyAvailable') : activeTab === 'used' ? $t('coupons.emptyUsed') : $t('coupons.emptyExpired') }}
          </div>
          <div class="mt-1 text-sm font-medium text-n56">
            {{ activeTab === 'available' ? $t('coupons.emptyAvailableDesc') : $t('coupons.emptyHistoryDesc') }}
          </div>
        </div>
      </section>

      <!-- Claim center -->
      <section class="mb-10">
        <SectionHeading :title="$t('coupons.claimCenter')" />

        <div v-if="availableCoupons.length" class="grid gap-3 desk:grid-cols-2">
          <div
            v-for="item in availableCoupons"
            :key="item.couponId"
            class="card flex items-stretch gap-4 p-4"
          >
            <div class="flex w-28 shrink-0 flex-col items-center justify-center rounded-xl bg-accent-16 px-2 py-4 text-center text-accent">
              <div class="text-2xl font-extrabold tabular-nums tracking-tighter">{{ formatValue(item) }}</div>
              <div class="mt-1 text-[10px] font-bold uppercase tracking-tight">{{ typeLabel(item.type) }}</div>
            </div>
            <div class="flex min-w-0 flex-1 flex-col justify-center gap-1">
              <div class="truncate text-sm font-bold text-white">{{ item.name || typeLabel(item.type) }}</div>
              <div class="text-xs text-n56">{{ thresholdText(item) }}</div>
              <div class="text-xs text-n56">{{ $t('coupons.validUntil') }} {{ formatDateTime(item.expiresAt, false) }}</div>
              <div class="mt-1 flex items-center justify-between gap-2">
                <span v-if="item.code" class="badge badge--neutral font-mono">{{ item.code }}</span>
                <button
                  class="btn btn--filled btn--sm ml-auto"
                  :disabled="claimingId !== null"
                  @click="claimCoupon(item.couponId)"
                >
                  <UIcon v-if="claimingId === item.couponId" name="i-lucide-loader-circle" class="size-3.5 animate-spin" />
                  {{ $t('coupons.claim') }}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div v-else class="card flex flex-col items-center justify-center px-4 py-12 text-center">
          <UIcon name="i-lucide-ticket-percent" class="mb-3 size-8 text-n32" />
          <div class="text-sm font-bold text-white">{{ $t('coupons.noMoreClaimable') }}</div>
        </div>
      </section>
    </template>

    <!-- Rules -->
    <section>
      <SectionHeading :title="$t('coupons.rulesTitle')" />
      <ul class="card divide-y divide-n8">
        <li v-for="(rule, i) in rules" :key="i" class="flex items-start gap-3 px-4 py-3 text-sm font-medium text-n72">
          <UIcon name="i-lucide-check" class="mt-0.5 size-4 shrink-0 text-n56" />
          <span>{{ rule }}</span>
        </li>
      </ul>
    </section>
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

/** 券面值：discount 为最小货币单位金额；percentage 为折扣千分比；free 免单 */
function formatValue(c: CouponItem): string {
  if (c.type === 'percentage') {
    const pct = Number(c.discountAmount) / 10
    return `${Number.isInteger(pct) ? pct : pct.toFixed(1)}%`
  }
  if (c.type === 'free') return 'FREE'
  return formatMoney(c.discountAmount, c.discountCurrency || 'USD')
}

function typeLabel(type: string): string {
  if (type === 'percentage') return t('coupons.typePercentage')
  if (type === 'free') return t('coupons.typeFree')
  return t('coupons.typeDiscount')
}

function thresholdText(c: CouponItem): string {
  return Number(c.minOrderAmount) > 0
    ? t('coupons.minSpend', { amount: formatMoney(c.minOrderAmount, c.discountCurrency || 'USD') })
    : t('coupons.noThreshold')
}

/** 领取优惠券 */
async function claimCoupon(couponId: string) {
  if (claimingId.value) return
  claimingId.value = couponId
  try {
    await couponApi.claimCoupon(couponId)
    toast.add({ title: t('coupons.claimSuccess'), color: 'success', icon: 'i-lucide-circle-check' })
    // 刷新列表
    await fetchCoupons()
  } catch (err: any) {
    toast.add({ title: err.message || t('coupons.claimFailed'), color: 'error', icon: 'i-lucide-circle-x' })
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
