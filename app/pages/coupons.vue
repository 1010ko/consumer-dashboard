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
      <div v-for="i in 4" :key="i" class="skeleton h-36 rounded-2xl" />
    </div>

    <template v-else>
      <!-- My coupons -->
      <section class="mb-10">
        <div v-if="currentTabCoupons.length" class="grid grid-cols-1 gap-4 desk:grid-cols-2">
          <div
            v-for="c in currentTabCoupons"
            :key="c.couponId || c.code"
            class="group relative flex min-h-[142px] overflow-hidden rounded-2xl bg-n4 ring-1 ring-inset ring-n8 transition-all duration-200"
            :class="[
              isAvailable(c) ? 'hover:ring-n16' : 'opacity-60'
            ]"
          >
            <!-- Left: Value & Tag section (original theme) -->
            <div
              class="flex w-36 shrink-0 flex-col items-center justify-center p-3 text-center transition-colors tab:w-40"
              :class="isAvailable(c) ? 'bg-accent-16 text-accent' : 'bg-n8 text-n48'"
            >
              <!-- Amount / Rate -->
              <div class="flex items-baseline justify-center font-extrabold tracking-tight">
                <template v-if="getValueInfo(c).isPercent">
                  <span class="text-4xl font-black leading-none">{{ getValueInfo(c).val }}</span>
                  <span class="ml-1 text-sm font-bold">{{ getValueInfo(c).unit }}</span>
                </template>
                <template v-else>
                  <span v-if="getValueInfo(c).currency" class="mr-1 text-xs font-bold uppercase tracking-wider">
                    {{ getValueInfo(c).currency }}
                  </span>
                  <span class="text-4xl font-black leading-none">{{ getValueInfo(c).val }}</span>
                </template>
              </div>

              <!-- Threshold condition (无门槛 / 满 100 可用) -->
              <div
                class="mt-1.5 text-xs font-medium leading-tight"
                :class="isAvailable(c) ? 'text-accent/80' : 'text-n48'"
              >
                {{ getThresholdText(c) }}
              </div>

              <!-- Tag pill (满减券 / 折扣券 / 无门槛券) -->
              <div
                class="mt-2.5 rounded-full px-3 py-0.5 text-xs font-bold shadow-sm"
                :class="isAvailable(c) ? 'bg-accent-24 text-accent ring-1 ring-inset ring-accent/30' : 'bg-n12 text-n48'"
              >
                {{ getCouponTag(c) }}
              </div>
            </div>

            <!-- Right: Details & Action -->
            <div class="flex min-w-0 flex-1 flex-col justify-between p-4">
              <div>
                <!-- Title & description -->
                <div class="flex items-baseline gap-1.5 truncate">
                  <h3 class="truncate text-base font-bold text-white transition-colors group-hover:text-accent">
                    {{ c.name || getCouponTag(c) }}
                  </h3>
                  <span v-if="(c as any).description" class="shrink-0 text-xs text-n56">
                    ({{ (c as any).description }})
                  </span>
                </div>

                <!-- Scope Tag (全场通用) -->
                <div class="mt-2">
                  <span class="inline-flex items-center rounded-full bg-blue-500/15 px-2.5 py-0.5 text-xs font-medium text-blue-400 ring-1 ring-inset ring-blue-500/20">
                    {{ $t('coupons.allUniversal') }}
                  </span>
                </div>
              </div>

              <!-- Bottom Row: Validity & Action button -->
              <div class="mt-3 flex items-center justify-between gap-2 pt-2">
                <div class="text-xs text-n56">
                  {{ $t('coupons.validUntil') }} {{ formatDateTime(c.expiresAt, false) }}
                </div>

                <div class="shrink-0">
                  <NuxtLink
                    v-if="isAvailable(c)"
                    to="/products"
                    class="btn btn--tonal btn--sm no-underline"
                  >
                    {{ $t('coupons.useNow') }}
                  </NuxtLink>
                  <span v-else-if="getStatus(c) === 'used'" class="badge badge--neutral">
                    {{ $t('coupons.statusUsed') }}
                  </span>
                  <span v-else class="badge badge--neutral">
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

/**
 * 面值显示：与后台完全保持一致
 * - 满减/无门槛券：USD 12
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
    }
  }

  // 满减/无门槛券
  const rawAmt = c.discountAmount ?? c.valueAmount ?? '0'
  const currency = (c.discountCurrency ?? c.valueCurrency ?? 'USD').toUpperCase()
  const major = toMajor(rawAmt, currency)
  const formatted = Number.isInteger(major) ? String(major) : major.toFixed(2)
  return {
    isPercent: false,
    currency,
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
