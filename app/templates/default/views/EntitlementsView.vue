<template>
  <div>
    <MarketPageHead :title="$t('entitlements.title')" :subtitle="$t('entitlements.subtitle')" />

    <!-- 兑换码：原个人中心「兑换管理」的入口迁到这里 -->
    <section class="card flex flex-col gap-3 p-4 tab:flex-row tab:items-center tab:gap-4 tab:px-5">
      <div class="flex shrink-0 items-center gap-2.5">
        <span class="mk-grad-badge h-8 w-8"><UIcon name="i-lucide-gift" style="width: 16px; height: 16px" /></span>
        <label class="text-sm font-medium text-fg" for="entitlement-redeem-code">{{ $t('entitlements.redeemLabel') }}</label>
      </div>
      <form class="flex min-w-0 flex-1 gap-2" @submit.prevent="submitRedeem">
        <input
          id="entitlement-redeem-code"
          v-model="redeemCode"
          type="text"
          autocomplete="off"
          class="field h-11 min-w-0 flex-1 rounded-lg font-mono desk:h-[38px]"
          :placeholder="$t('entitlements.redeemPlaceholder')"
        >
        <button type="submit" class="btn btn--filled btn--md h-11 shrink-0 gap-1.5 rounded-lg px-5 desk:h-[38px]" :disabled="redeemSubmitting || !redeemCode.trim()">
          <UIcon v-if="redeemSubmitting" name="i-lucide-loader-circle" class="size-4 animate-spin" />
          {{ $t('entitlements.redeemBtn') }}
        </button>
      </form>
    </section>

    <div v-if="!usageEnabled" class="mk-alert mk-alert--info mt-4">
      <UIcon name="i-lucide-info" />
      <span>{{ $t('entitlements.usageDisabled') }}</span>
    </div>

    <!-- 状态标签（下划线式，同订单列表） -->
    <div class="no-scrollbar -mx-4 mt-4 overflow-x-auto border-b border-n8 px-4 tab:mx-0 tab:px-0">
      <div class="flex gap-5">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          type="button"
          class="relative flex h-10 shrink-0 items-center whitespace-nowrap text-sm transition-colors duration-150"
          :class="activeTab === tab.key ? 'font-semibold text-fg' : 'text-n56 hover:text-fg'"
          :aria-pressed="activeTab === tab.key"
          @click="switchTab(tab.key)"
        >
          {{ tab.label }}
          <span v-if="activeTab === tab.key" class="absolute inset-x-0 bottom-0 h-0.5 rounded-full" style="background: var(--mk-grad)" />
        </button>
      </div>
    </div>

    <div v-if="loading" class="mt-4 flex flex-col gap-3">
      <div v-for="i in 3" :key="i" class="card flex items-center gap-3 p-4">
        <div class="skeleton h-14 w-14 rounded-lg" />
        <div class="flex flex-1 flex-col gap-2">
          <div class="skeleton h-4 w-2/3 rounded" />
          <div class="skeleton h-3 w-1/3 rounded" />
        </div>
      </div>
    </div>

    <div v-else-if="error" class="card mt-4 flex flex-col items-center justify-center px-4 py-16 text-center">
      <span class="mk-status mk-status--error mb-4 h-14 w-14"><UIcon name="i-lucide-circle-alert" style="width: 26px; height: 26px" /></span>
      <div class="text-base font-semibold text-fg">{{ error }}</div>
      <button type="button" class="btn btn--outline btn--sm mt-5 h-9 rounded-lg px-5" @click="load()">{{ $t('common.retry') }}</button>
    </div>

    <div v-else-if="items.length" class="mk-stagger mt-4 flex flex-col gap-3">
      <NuxtLink
        v-for="item in items"
        :key="item.id"
        :to="detailPath(item)"
        class="card card--hover flex items-center gap-3 p-4 no-underline"
      >
        <MarketThumb :src="item.coverUrl" :name="item.productName" class="h-14 w-14 rounded-lg" text-class="text-xl" />
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2">
            <span class="truncate text-[15px] font-medium leading-[22px] text-fg">{{ item.productName || '—' }}</span>
            <span class="badge shrink-0" :class="entitlementStatusBadge(item.status)">{{ entitlementStatusText(item.status) }}</span>
          </div>
          <div class="mt-0.5 truncate text-[13px] text-n56">
            {{ [item.skuSpec, item.enterpriseName && $t('entitlements.from', { name: item.enterpriseName })].filter(Boolean).join(' · ') }}
          </div>
          <div class="mt-1 text-xs tabular-nums text-n56">
            <template v-if="item.status === 'unused' || item.status === 'delivery_failed'">
              {{ $t('entitlement.remainingDays', { n: item.remainingDays }) }}
            </template>
            <template v-else-if="item.status === 'expired'">
              {{ $t('entitlements.expiredOn', { time: formatDateTime(item.expiresAt, false) }) }}
            </template>
            <template v-else-if="item.status === 'delivered'">
              {{ $t('entitlements.completedOn', { time: formatDateTime(item.completedAt || item.usedAt) }) }}
            </template>
            <template v-else>
              {{ $t('entitlements.usedOn', { time: formatDateTime(item.usedAt) }) }}
            </template>
          </div>
        </div>
        <div class="flex shrink-0 items-center gap-2">
          <span v-if="valueText(item)" class="mk-price text-base">{{ valueText(item) }}</span>
          <UIcon name="i-lucide-chevron-right" class="text-n32" style="width: 16px; height: 16px" />
        </div>
      </NuxtLink>

      <button v-if="hasMore" type="button" class="btn btn--outline btn--sm h-10 self-center rounded-lg px-6 desk:h-9" :disabled="loadingMore" @click="loadMore">
        <UIcon v-if="loadingMore" name="i-lucide-loader-circle" class="size-4 animate-spin" />
        {{ $t('entitlements.loadMore') }}
      </button>
    </div>

    <div v-else class="card mt-4 flex flex-col items-center justify-center px-4 py-16 text-center">
      <span class="mk-grad-badge mb-4 h-14 w-14"><UIcon name="i-lucide-ticket" style="width: 26px; height: 26px" /></span>
      <div class="text-base font-semibold text-fg">{{ $t(`entitlements.empty.${activeTab}`) }}</div>
      <div class="mt-1 text-sm text-n56">{{ $t('entitlements.emptyHint') }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { EntitlementsPageVM } from '~/composables/useEntitlementsPage'
import { entitlementStatusBadge } from '~/utils/entitlement'
import { formatDateTime } from '~/utils/money'
import MarketPageHead from '../components/MarketPageHead.vue'
import MarketThumb from '../components/MarketThumb.vue'

const props = defineProps<{ vm: EntitlementsPageVM }>()
const {
  tabs, activeTab, items, loading, loadingMore, error, hasMore, usageEnabled,
  redeemCode, redeemSubmitting, switchTab, load, loadMore, valueText, detailPath, submitRedeem,
} = toRefs(props.vm)

const { t, te } = useI18n()
function entitlementStatusText(status: string) {
  return te(`entitlement.status.${status}`) ? t(`entitlement.status.${status}`) : t('entitlement.status.unknown')
}
</script>
