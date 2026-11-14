<template>
  <div>
    <MarketPageHead :title="$t('coupons.title')" />

    <!-- 状态标签（下划线式，同订单列表） -->
    <div class="no-scrollbar -mx-4 -mt-1 overflow-x-auto px-4 tab:mx-0 tab:px-0">
      <div class="flex gap-5">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          type="button"
          class="relative flex h-10 shrink-0 items-center gap-1 whitespace-nowrap text-sm transition-colors duration-150"
          :class="activeTab === tab.key ? 'font-semibold text-fg' : 'text-n56 hover:text-fg'"
          :aria-pressed="activeTab === tab.key"
          @click="activeTab = tab.key"
        >
          {{ tab.label }}
          <span class="text-xs tabular-nums" :class="activeTab === tab.key ? 'text-n72' : 'text-n32'">{{ tab.count }}</span>
          <span v-if="activeTab === tab.key" class="absolute inset-x-0 bottom-0 h-0.5 rounded-full" style="background: var(--mk-grad)" />
        </button>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="mt-4 grid grid-cols-1 gap-3 tab:grid-cols-2">
      <div v-for="i in 4" :key="i" class="skeleton h-[112px] rounded-lg" />
    </div>

    <template v-else>
      <div v-if="currentTabCoupons.length" class="mk-stagger mt-4 grid grid-cols-1 gap-3 tab:grid-cols-2">
        <!-- 券面：左侧面额存根（主色柔光）+ 虚线齿孔 + 右侧说明 -->
        <div
          v-for="c in currentTabCoupons"
          :key="c.userCouponId || c.couponId || c.code"
          class="card relative flex overflow-hidden"
          :class="isAvailable(c) ? '' : 'opacity-60'"
        >
          <div
            class="relative flex w-28 shrink-0 flex-col items-center justify-center px-2 py-4 text-center tab:w-32"
            :style="isAvailable(c) ? 'background: var(--mk-grad-soft)' : 'background: var(--color-n4)'"
          >
            <div class="flex items-baseline justify-center" :class="isAvailable(c) ? 'text-accent-pressed' : 'text-n56'">
              <template v-if="getValueInfo(c).isPercent">
                <span class="text-[28px] font-bold leading-none tabular-nums">{{ getValueInfo(c).val }}</span>
                <span class="ml-0.5 text-sm font-semibold">{{ getValueInfo(c).unit }}</span>
              </template>
              <template v-else>
                <span class="mr-0.5 text-sm font-semibold">{{ getValueInfo(c).symbol }}</span>
                <span class="text-[28px] font-bold leading-none tabular-nums">{{ getValueInfo(c).val }}</span>
              </template>
            </div>
            <div class="mt-1.5 text-xs text-n56">{{ getThresholdText(c) }}</div>
            <!-- 齿孔：上下两个半圆缺口 + 虚线 -->
            <span class="absolute -right-2 -top-2 size-4 rounded-full bg-bg ring-1 ring-inset ring-n8" />
            <span class="absolute -bottom-2 -right-2 size-4 rounded-full bg-bg ring-1 ring-inset ring-n8" />
            <span class="absolute inset-y-3 right-0 border-r border-dashed border-n16" />
          </div>

          <div class="flex min-w-0 flex-1 flex-col justify-between gap-2 p-3.5">
            <div class="min-w-0">
              <h3 class="truncate text-[15px] font-semibold leading-[22px] text-fg">{{ c.name || getCouponTag(c) }}</h3>
              <p v-if="(c as any).description" class="truncate text-xs text-n56">{{ (c as any).description }}</p>
              <div class="mt-1.5 flex flex-wrap items-center gap-1.5">
                <span class="badge" :class="isAvailable(c) ? 'badge--accent' : 'badge--neutral'">{{ getCouponTag(c) }}</span>
                <span class="badge badge--neutral">{{ getScopeLabel(c) }}</span>
                <span v-if="c.source === 'merchant_grant'" class="badge badge--neutral">{{ $t('coupons.sourceMerchantGrant') }}</span>
              </div>
            </div>

            <div class="flex items-center justify-between gap-2">
              <div class="flex min-w-0 items-center gap-1 text-xs text-n56">
                <UIcon name="i-lucide-clock" class="shrink-0" style="width: 12px; height: 12px" />
                <span v-if="c.expiresAt" class="truncate tabular-nums">{{ $t('coupons.validUntil') }} {{ formatDateTime(c.expiresAt, false) }}</span>
                <span v-else class="truncate">{{ $t('coupons.validAfterClaim') }}</span>
              </div>
              <NuxtLink
                v-if="isAvailable(c)"
                :to="storeContext.path('/products')"
                class="btn btn--filled btn--sm h-10 shrink-0 rounded-md px-4 no-underline desk:h-8"
              >
                {{ $t('coupons.useNow') }}
              </NuxtLink>
              <span v-else-if="getStatus(c) === 'used'" class="badge badge--neutral shrink-0 gap-1">
                <UIcon name="i-lucide-check-circle-2" style="width: 12px; height: 12px" />
                {{ $t('coupons.statusUsed') }}
              </span>
              <span v-else class="badge badge--neutral shrink-0 gap-1">
                <UIcon name="i-lucide-alert-circle" style="width: 12px; height: 12px" />
                {{ $t('coupons.statusExpired') }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Empty -->
      <div v-else class="card mt-4 flex flex-col items-center justify-center px-4 py-16 text-center">
        <span class="mk-grad-badge mb-4 h-14 w-14"><UIcon name="i-lucide-ticket-percent" style="width: 26px; height: 26px" /></span>
        <div class="text-base font-semibold text-fg">
          {{ activeTab === 'available' ? $t('coupons.emptyAvailable') : activeTab === 'used' ? $t('coupons.emptyUsed') : $t('coupons.emptyExpired') }}
        </div>
        <div class="mt-1 text-sm text-n56">
          {{ activeTab === 'available' ? $t('coupons.emptyAvailableDesc') : $t('coupons.emptyHistoryDesc') }}
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { CouponsPageVM } from '~/composables/useCouponsPage'
import { formatDateTime } from '~/utils/money'
import MarketPageHead from '../components/MarketPageHead.vue'

const props = defineProps<{ vm: CouponsPageVM }>()
const {
  activeTab, loading, tabs, currentTabCoupons,
  getStatus, isAvailable, getCouponTag, getValueInfo, getThresholdText, getScopeLabel,
} = toRefs(props.vm)

const storeContext = useStoreContext()
</script>
