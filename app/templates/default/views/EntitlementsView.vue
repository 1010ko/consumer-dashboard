<template>
  <div>
    <PageHeader :title="$t('entitlements.title')" :subtitle="$t('entitlements.subtitle')" back="/profile" />

    <!-- 兑换码：原个人中心「兑换管理」的入口迁到这里 -->
    <section class="card mb-4 flex flex-col gap-2 p-4">
      <label class="text-xs font-bold text-n56" for="entitlement-redeem-code">{{ $t('entitlements.redeemLabel') }}</label>
      <form class="flex gap-2" @submit.prevent="submitRedeem">
        <input
          id="entitlement-redeem-code"
          v-model="redeemCode"
          type="text"
          autocomplete="off"
          class="field field--sm flex-1 font-mono"
          :placeholder="$t('entitlements.redeemPlaceholder')"
        >
        <button type="submit" class="btn btn--filled btn--sm shrink-0 gap-1.5" :disabled="redeemSubmitting || !redeemCode.trim()">
          <UIcon v-if="redeemSubmitting" name="i-lucide-loader-circle" class="size-4 animate-spin" />
          {{ $t('entitlements.redeemBtn') }}
        </button>
      </form>
    </section>

    <div v-if="!usageEnabled" class="mb-4 flex items-start gap-2 rounded-xl bg-n4 px-4 py-3 text-xs font-semibold text-n56">
      <UIcon name="i-lucide-info" class="mt-0.5 size-4 shrink-0" />
      {{ $t('entitlements.usageDisabled') }}
    </div>

    <div class="no-scrollbar -mx-4 mb-4 overflow-x-auto px-4 tab:mx-0 tab:px-0">
      <div class="tabs">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          class="tab"
          :class="{ 'tab--active': activeTab === tab.key }"
          @click="switchTab(tab.key)"
        >
          {{ tab.label }}
        </button>
      </div>
    </div>

    <div v-if="loading" class="flex flex-col gap-3">
      <div v-for="i in 3" :key="i" class="card flex items-center gap-3 p-4">
        <div class="skeleton h-14 w-14 rounded-xl" />
        <div class="flex flex-1 flex-col gap-2">
          <div class="skeleton h-4 w-2/3" />
          <div class="skeleton h-3 w-1/3" />
        </div>
      </div>
    </div>

    <div v-else-if="error" class="card flex flex-col items-center justify-center px-4 py-14 text-center">
      <UIcon name="i-lucide-circle-alert" class="mb-3 size-8 text-n32" />
      <div class="text-sm font-bold text-fg">{{ error }}</div>
      <button class="btn btn--tonal btn--sm mt-5" @click="load()">{{ $t('common.retry') }}</button>
    </div>

    <div v-else-if="items.length" class="flex flex-col gap-3">
      <NuxtLink
        v-for="item in items"
        :key="item.id"
        :to="detailPath(item)"
        class="card flex items-center gap-3 p-4 no-underline transition hover:bg-n4"
      >
        <img v-if="item.coverUrl" :src="item.coverUrl" :alt="item.productName" class="h-14 w-14 shrink-0 rounded-xl object-cover">
        <span v-else class="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-n12 text-fg">
          <UIcon name="i-lucide-gift" class="size-6" />
        </span>
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2">
            <span class="truncate text-sm font-extrabold text-fg">{{ item.productName || '—' }}</span>
            <span class="badge shrink-0" :class="entitlementStatusBadge(item.status)">{{ entitlementStatusText(item.status) }}</span>
          </div>
          <div class="mt-0.5 truncate text-xs font-semibold text-n56">
            {{ [item.skuSpec, item.enterpriseName && $t('entitlements.from', { name: item.enterpriseName })].filter(Boolean).join(' · ') }}
          </div>
          <div class="mt-1 text-xs font-semibold tabular-nums text-n56">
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
        <div class="flex shrink-0 flex-col items-end gap-1">
          <span v-if="valueText(item)" class="text-sm font-bold tabular-nums text-fg">{{ valueText(item) }}</span>
          <UIcon name="i-lucide-chevron-right" class="size-4 text-n48" />
        </div>
      </NuxtLink>

      <button v-if="hasMore" class="btn btn--tonal btn--sm self-center" :disabled="loadingMore" @click="loadMore">
        <UIcon v-if="loadingMore" name="i-lucide-loader-circle" class="size-4 animate-spin" />
        {{ $t('entitlements.loadMore') }}
      </button>
    </div>

    <div v-else class="card flex flex-col items-center justify-center px-4 py-14 text-center">
      <UIcon name="i-lucide-ticket" class="mb-3 size-8 text-n32" />
      <div class="text-sm font-bold text-fg">{{ $t(`entitlements.empty.${activeTab}`) }}</div>
      <div class="mt-1 text-xs font-semibold text-n56">{{ $t('entitlements.emptyHint') }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { EntitlementsPageVM } from '~/composables/useEntitlementsPage'
import { entitlementStatusBadge } from '~/utils/entitlement'
import { formatDateTime } from '~/utils/money'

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
