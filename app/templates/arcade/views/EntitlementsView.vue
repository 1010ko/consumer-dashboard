<template>
  <div>
    <ArcadePageHead :title="$t('entitlements.title')" :subtitle="$t('entitlements.subtitle')" back="/profile" />

    <!-- 兑换码：原个人中心「兑换管理」的入口迁到这里 -->
    <section class="ac-panel mb-4 p-4 tab:p-5">
      <label class="ac-label" for="entitlement-redeem-code">{{ $t('entitlements.redeemLabel') }}</label>
      <form class="flex gap-2" @submit.prevent="submitRedeem">
        <input
          id="entitlement-redeem-code"
          v-model="redeemCode"
          type="text"
          autocomplete="off"
          class="ac-input min-w-0 flex-1 font-mono"
          :placeholder="$t('entitlements.redeemPlaceholder')"
        >
        <button type="submit" class="ac-btn ac-btn--primary h-12 shrink-0" :disabled="redeemSubmitting || !redeemCode.trim()">
          <UIcon v-if="redeemSubmitting" name="i-lucide-loader-circle" class="animate-spin" style="width: 16px; height: 16px" />
          {{ $t('entitlements.redeemBtn') }}
        </button>
      </form>
    </section>

    <div v-if="!usageEnabled" class="ac-panel mb-4 p-1">
      <div class="ac-alert ac-alert--info">
        <UIcon name="i-lucide-info" />
        <span>{{ $t('entitlements.usageDisabled') }}</span>
      </div>
    </div>

    <!-- 状态胶囊分段 -->
    <div class="no-scrollbar -mx-4 mb-4 overflow-x-auto px-4 tab:mx-0 tab:px-0">
      <div class="seg">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          type="button"
          class="seg__btn"
          :aria-pressed="activeTab === tab.key"
          @click="switchTab(tab.key)"
        >
          {{ tab.label }}
        </button>
      </div>
    </div>

    <div v-if="loading" class="flex flex-col gap-3">
      <div v-for="i in 3" :key="i" class="ac-panel flex items-center gap-3 p-4">
        <div class="h-14 w-14 shrink-0 animate-pulse rounded-lg bg-[#efe9f3]" />
        <div class="flex flex-1 flex-col gap-2">
          <div class="h-4 w-2/3 animate-pulse rounded bg-[#efe9f3]" />
          <div class="h-3 w-1/3 animate-pulse rounded bg-[#efe9f3]" />
        </div>
      </div>
    </div>

    <div v-else-if="error" class="ac-panel flex flex-col items-center justify-center px-4 py-14 text-center">
      <span class="ac-status ac-status--error mb-4 h-14 w-14"><UIcon name="i-lucide-circle-alert" style="width: 26px; height: 26px" /></span>
      <div class="text-base font-bold">{{ error }}</div>
      <button type="button" class="ac-btn ac-btn--primary mt-5" @click="load()">{{ $t('common.retry') }}</button>
    </div>

    <div v-else-if="items.length" class="flex flex-col gap-3">
      <NuxtLink
        v-for="item in items"
        :key="item.id"
        :to="detailPath(item)"
        class="ac-panel ent-row flex items-center gap-3 p-4 no-underline"
      >
        <ArcadeThumb :src="item.coverUrl" :name="item.productName" class="h-14 w-14 rounded-lg" text-class="text-xl" />
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2">
            <span class="truncate text-[15px] font-bold">{{ item.productName || '—' }}</span>
            <span class="badge shrink-0" :class="entitlementStatusBadge(item.status)">{{ entitlementStatusText(item.status) }}</span>
          </div>
          <div class="ac-muted mt-0.5 truncate text-[13px]">
            {{ [item.skuSpec, item.enterpriseName && $t('entitlements.from', { name: item.enterpriseName })].filter(Boolean).join(' · ') }}
          </div>
          <div class="ac-muted mt-1 text-xs tabular-nums">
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
        <div class="flex shrink-0 items-center gap-1">
          <span v-if="valueText(item)" class="text-[15px] font-bold tabular-nums">{{ valueText(item) }}</span>
          <UIcon name="i-lucide-chevron-right" class="ac-muted" style="width: 18px; height: 18px" />
        </div>
      </NuxtLink>

      <button v-if="hasMore" type="button" class="ac-btn ac-btn--ghost self-center" :disabled="loadingMore" @click="loadMore">
        <UIcon v-if="loadingMore" name="i-lucide-loader-circle" class="animate-spin" style="width: 16px; height: 16px" />
        {{ $t('entitlements.loadMore') }}
      </button>
    </div>

    <div v-else class="ac-panel flex flex-col items-center justify-center px-4 py-14 text-center">
      <span class="ac-status ac-status--brand mb-4 h-14 w-14"><UIcon name="i-lucide-ticket" style="width: 26px; height: 26px" /></span>
      <div class="text-base font-bold">{{ $t(`entitlements.empty.${activeTab}`) }}</div>
      <div class="ac-muted mt-1 text-sm">{{ $t('entitlements.emptyHint') }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { EntitlementsPageVM } from '~/composables/useEntitlementsPage'
import { entitlementStatusBadge } from '~/utils/entitlement'
import { formatDateTime } from '~/utils/money'
import ArcadePageHead from '../components/ArcadePageHead.vue'
import ArcadeThumb from '../components/ArcadeThumb.vue'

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

<style scoped>
/* 状态胶囊分段：深色底上的半透明槽，选中项紫色实心（Codashop 筛选同款） */
.seg { display: inline-flex; gap: 4px; padding: 4px; border-radius: 9999px; background: rgb(255 255 255 / 0.08); }
.seg__btn {
  display: inline-flex; height: 36px; align-items: center; padding: 0 16px; border-radius: 9999px;
  font-size: 14px; font-weight: 600; white-space: nowrap; color: var(--color-secondary);
  transition: background-color 0.15s ease, color 0.15s ease;
}
.seg__btn:hover { color: var(--color-fg); }
.seg__btn[aria-pressed="true"] { background: var(--color-accent); color: #fff; }

/* 白卡行是 <a>：首屏内联 CSS 的 a { color: inherit !important } 会继承深色底的浅色字，这里压回深色 */
.ent-row { color: var(--ac-step-ink) !important; transition: transform 0.15s ease, box-shadow 0.15s ease; }
@media (hover: hover) and (pointer: fine) {
  .ent-row:hover { transform: translateY(-1px); box-shadow: 0 10px 24px rgb(0 0 0 / 0.3); }
}

</style>
