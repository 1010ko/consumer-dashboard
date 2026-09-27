<template>
  <div>
    <PageHeader :title="$t('coupons.title')" back="/profile" />

    <!-- Tabs -->
    <div class="no-scrollbar -mx-4 mb-5 overflow-x-auto px-4 tab:mx-0 tab:px-0">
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
    <div v-if="loading" class="grid grid-cols-1 gap-4 desk:grid-cols-2">
      <div v-for="i in 4" :key="i" class="skeleton h-36 rounded-md" />
    </div>

    <template v-else>
      <!-- My coupons -->
      <section class="mb-10">
        <div v-if="currentTabCoupons.length" class="grid grid-cols-1 gap-4 desk:grid-cols-2">
          <div
            v-for="c in currentTabCoupons"
            :key="c.couponId || c.code"
            class="group relative flex flex-col tab:flex-row overflow-hidden rounded-md bg-[#121316] border border-white/[0.08] transition-all duration-200"
            :class="[
              isAvailable(c)
                ? 'hover:border-white/20 hover:shadow-lg hover:shadow-black/40'
                : 'opacity-60 grayscale-[30%]'
            ]"
          >
            <!-- Left: Value & Threshold section (Ticket Stub) -->
            <div
              class="relative flex w-full tab:w-36 shrink-0 flex-col items-center justify-center py-3.5 px-3 text-center border-b tab:border-b-0 tab:border-r border-dashed border-white/10 transition-colors"
              :class="isAvailable(c) ? 'bg-gradient-to-br from-accent/[0.08] via-accent/[0.02] to-transparent' : 'bg-white/[0.02]'"
            >
              <!-- Perforation notches (Ticket cutouts) -->
              <div class="hidden tab:block absolute -top-2 -right-2 size-4 rounded-full bg-[#070708] border border-white/[0.08] z-10" />
              <div class="hidden tab:block absolute -bottom-2 -right-2 size-4 rounded-full bg-[#070708] border border-white/[0.08] z-10" />
              <div class="tab:hidden absolute -left-2 -bottom-2 size-4 rounded-full bg-[#070708] border border-white/[0.08] z-10" />
              <div class="tab:hidden absolute -right-2 -bottom-2 size-4 rounded-full bg-[#070708] border border-white/[0.08] z-10" />

              <!-- Amount / Rate -->
              <div class="flex items-baseline justify-center font-extrabold tracking-tight">
                <template v-if="getValueInfo(c).isPercent">
                  <span class="text-2xl tab:text-3xl font-black tabular-nums text-accent leading-none">{{ getValueInfo(c).val }}</span>
                  <span class="ml-0.5 text-xs font-bold text-accent/90">{{ getValueInfo(c).unit }}</span>
                </template>
                <template v-else>
                  <span class="mr-0.5 text-sm font-black text-accent/90 leading-none">
                    {{ getValueInfo(c).symbol }}
                  </span>
                  <span class="text-2xl tab:text-3xl font-black tabular-nums text-accent leading-none">{{ getValueInfo(c).val }}</span>
                </template>
              </div>

              <!-- Threshold condition (无门槛 / 满 100 可用) -->
              <div
                class="mt-1 text-[11px] font-medium leading-tight"
                :class="isAvailable(c) ? 'text-n56' : 'text-n48'"
              >
                {{ getThresholdText(c) }}
              </div>
            </div>

            <!-- Right: Details & Action -->
            <div class="flex min-w-0 flex-1 flex-col justify-between p-3 tab:p-3.5">
              <div>
                <!-- Title & description -->
                <div class="flex items-baseline gap-1.5 truncate">
                  <h3 class="truncate text-sm font-bold text-white transition-colors group-hover:text-accent">
                    {{ c.name || getCouponTag(c) }}
                  </h3>
                  <span v-if="(c as any).description" class="shrink-0 text-xs text-n56">
                    ({{ (c as any).description }})
                  </span>
                </div>

                <!-- Badges: Type & Scope -->
                <div class="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span
                    class="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                    :class="isAvailable(c) ? 'bg-accent/15 text-accent border border-accent/25' : 'bg-white/5 text-n48 border border-white/10'"
                  >
                    {{ getCouponTag(c) }}
                  </span>
                  <span class="inline-flex items-center gap-1 rounded bg-blue-500/10 px-1.5 py-0.5 text-[10px] font-medium text-blue-400 border border-blue-500/20">
                    <UIcon name="i-lucide-badge-percent" class="size-2.5" />
                    {{ $t('coupons.allUniversal') }}
                  </span>
                </div>
              </div>

              <!-- Bottom Row: Validity & Action button -->
              <div class="mt-2.5 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-2">
                <div class="flex items-center gap-1 text-[11px] font-medium text-n56">
                  <UIcon name="i-lucide-clock" class="size-3 text-n48 shrink-0" />
                  <span>{{ $t('coupons.validUntil') }} {{ formatDateTime(c.expiresAt, false) }}</span>
                </div>

                <div class="shrink-0">
                  <NuxtLink
                    v-if="isAvailable(c)"
                    :to="storeContext.path('/products')"
                    class="btn btn--filled btn--sm h-7 px-3 text-xs font-bold rounded-md shadow-sm hover:brightness-110 active:scale-95 transition-all no-underline"
                  >
                    {{ $t('coupons.useNow') }}
                  </NuxtLink>
                  <span v-else-if="getStatus(c) === 'used'" class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-white/5 text-n48 border border-white/5">
                    <UIcon name="i-lucide-check-circle-2" class="size-3" />
                    {{ $t('coupons.statusUsed') }}
                  </span>
                  <span v-else class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-white/5 text-n48 border border-white/5">
                    <UIcon name="i-lucide-alert-circle" class="size-3" />
                    {{ $t('coupons.statusExpired') }}
                  </span>
                </div>
              </div>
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
import { toMajor, formatMoney, formatDateTime } from '~/utils/money'

definePageMeta({ middleware: 'auth' })

const { t } = useI18n()
const storeContext = useStoreContext()
const couponApi = useCouponApi()

const activeTab = ref('available')
const loading = ref(true)

const availableList = ref<CouponItem[]>([])
const usedList = ref<CouponItem[]>([])
const expiredList = ref<CouponItem[]>([])

const tabs = computed(() => [
  { key: 'available', label: t('coupons.tabAvailable'), count: availableList.value.length },
  { key: 'used', label: t('coupons.tabUsed'), count: usedList.value.length },
  { key: 'expired', label: t('coupons.tabExpired'), count: expiredList.value.length },
])

const currentTabCoupons = computed(() => {
  if (activeTab.value === 'available') return availableList.value
  if (activeTab.value === 'used') return usedList.value
  return expiredList.value
})

function isPercentage(c: any): boolean {
  const raw = String(c.type || c.couponType || '').toLowerCase()
  return raw.includes('percent')
}

function getStatus(c: any): 'available' | 'used' | 'expired' {
  const s = String(c.status || '').toLowerCase()
  if (s.includes('used')) return 'used'
  if (s.includes('expire')) return 'expired'
  return 'available'
}

function isAvailable(c: any): boolean {
  return getStatus(c) === 'available'
}

/**
 * 标签文案：与后台完全保持一致
 * 1. 折扣券
 * 2. 满减券（门槛 > 0）
 * 3. 无门槛券（门槛 == 0）
 */
function getCouponTag(c: any): string {
  if (isPercentage(c)) {
    return t('coupons.typePercentage')
  }
  const min = Number(c.minOrderAmount ?? c.thresholdAmount ?? 0)
  if (min > 0) {
    return t('coupons.typeDiscount')
  }
  return t('coupons.typeNoThreshold')
}

const currencySymbolMap: Record<string, string> = {
  PHP: '₱', MYR: 'RM', THB: '฿', VND: '₫', SGD: 'S$', CNY: '¥', HKD: 'HK$',
  TWD: 'NT$', JPY: '¥', KRW: '₩', USD: '$', IDR: 'Rp', GBP: '£', EUR: '€',
  AUD: 'A$', CAD: 'C$',
}

/**
 * 面值显示：
 * - 满减/无门槛券：$12
 * - 折扣券：8 折
 */
function getValueInfo(c: any) {
  if (isPercentage(c)) {
    const rawVal = Number(c.discountAmount ?? c.valueAmount ?? 0)
    let pct = rawVal
    if (rawVal > 100) {
      pct = rawVal / 10
    }
    const formatted = Number.isInteger(pct) ? String(pct) : pct.toFixed(1)
    return {
      isPercent: true,
      val: formatted,
      unit: t('coupons.discountOff'),
      symbol: '',
    }
  }

  // 满减/无门槛券
  const rawAmt = c.discountAmount ?? c.valueAmount ?? '0'
  const currency = (c.discountCurrency ?? c.valueCurrency ?? 'USD').toUpperCase()
  const major = toMajor(rawAmt, currency)
  const formatted = Number.isInteger(major) ? String(major) : major.toFixed(2)
  const symbol = currencySymbolMap[currency] || currency
  return {
    isPercent: false,
    currency,
    symbol,
    val: formatted,
  }
}

/** 门槛说明：与后台一致展示「无门槛」或「满 100 可用」 */
function getThresholdText(c: any): string {
  const min = Number(c.minOrderAmount ?? c.thresholdAmount ?? 0)
  const currency = (c.discountCurrency ?? c.valueCurrency ?? 'USD').toUpperCase()
  if (min > 0) {
    return t('coupons.minSpend', { amount: formatMoney(min, currency) })
  }
  return t('coupons.noThreshold')
}

async function fetchCoupons() {
  loading.value = true
  try {
    const [availRes, usedRes, expiredRes] = await Promise.allSettled([
      couponApi.listCoupons('available'),
      couponApi.listCoupons('used'),
      couponApi.listCoupons('expired'),
    ])

    const avail = availRes.status === 'fulfilled' ? (availRes.value?.items ?? []) : []
    const used = usedRes.status === 'fulfilled' ? (usedRes.value?.items ?? []) : []
    const expired = expiredRes.status === 'fulfilled' ? (expiredRes.value?.items ?? []) : []

    availableList.value = avail.map(c => ({ ...c, status: c.status || 'available' }))
    usedList.value = used.map(c => ({ ...c, status: c.status || 'used' }))
    expiredList.value = expired.map(c => ({ ...c, status: c.status || 'expired' }))
  } catch {
    availableList.value = []
    usedList.value = []
    expiredList.value = []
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
