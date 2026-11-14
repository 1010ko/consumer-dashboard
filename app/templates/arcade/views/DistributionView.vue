<template>
  <div>
    <ArcadePageHead :title="$t('distribution.title')" back="/promote" />

    <div v-if="loading" class="grid gap-4 desk:grid-cols-[minmax(0,1fr)_380px]">
      <div class="skeleton h-48 rounded-xl" />
      <div class="skeleton h-48 rounded-xl" />
    </div>

    <div v-else-if="error" class="ac-panel flex flex-col items-center px-6 py-12 text-center">
      <span class="ac-status ac-status--error h-14 w-14"><UIcon name="i-lucide-circle-x" style="width: 28px; height: 28px" /></span>
      <p class="ac-muted mt-3 text-sm">{{ error }}</p>
      <button type="button" class="ac-btn ac-btn--primary mt-5" @click="fetchSummary">{{ $t('common.retry') }}</button>
    </div>

    <div v-else-if="summary" class="grid items-start gap-4 desk:grid-cols-[minmax(0,1fr)_380px]">
      <!-- 活动 + 推广链接 -->
      <section v-if="summary.activityActive" class="ac-panel overflow-hidden">
        <div class="flex items-start gap-4 p-5" style="background: linear-gradient(135deg, #f3efff 0%, #ffffff 70%)">
          <span class="ac-status ac-status--brand h-12 w-12"><UIcon name="i-lucide-megaphone" style="width: 24px; height: 24px" /></span>
          <div class="min-w-0">
            <div class="text-lg font-bold leading-7">{{ summary.activityName }}</div>
            <div class="mt-0.5 text-sm font-semibold" style="color: var(--color-accent)">{{ commissionText }}</div>
            <div v-if="summary.activityEndsAt" class="ac-muted mt-1 flex items-center gap-1.5 text-xs">
              <UIcon name="i-lucide-calendar-clock" style="width: 14px; height: 14px" />
              {{ $t('distribution.endsAt', { date: formatDateTime(summary.activityEndsAt) }) }}
            </div>
          </div>
        </div>

        <div class="p-5 pt-4">
          <!-- GrowthShareLink 是深色主题组件，放在深色底条里 -->
          <div v-if="summary.eligible && shareUrl" class="rounded-xl p-4" style="background: var(--color-surface-card)">
            <GrowthShareLink :title="$t('growth.shareLink')" :url="shareUrl" :hint="$t('distribution.shareHint')" />
          </div>
          <div v-else-if="!summary.eligible" class="ac-alert ac-alert--info flex-wrap items-center">
            <UIcon name="i-lucide-info" />
            <span class="min-w-0 flex-1">{{ $t('distribution.agentNotice') }}</span>
            <NuxtLink :to="storeContext.path('/agent')" class="ac-btn ac-btn--line ac-btn--sm no-underline">{{ $t('distribution.gotoAgent') }}</NuxtLink>
          </div>
        </div>
      </section>

      <div v-else class="ac-panel flex flex-col items-center px-6 py-12 text-center">
        <span class="ac-status h-14 w-14" style="background: #f1edf4; color: var(--ac-step-muted)"><UIcon name="i-lucide-megaphone-off" style="width: 26px; height: 26px" /></span>
        <div class="ac-muted mt-3 text-sm">{{ $t('distribution.noActivity') }}</div>
      </div>

      <!-- 佣金金额 -->
      <section class="ac-panel p-5">
        <div class="grid grid-cols-2 gap-4">
          <div>
            <div class="ac-muted text-[13px]">{{ $t('growth.pendingAmount') }}</div>
            <div class="mt-1 text-2xl font-bold tabular-nums">{{ formatMoney(summary.pendingAmount, summary.currency || 'USD') }}</div>
          </div>
          <div>
            <div class="ac-muted text-[13px]">{{ $t('growth.creditedAmount') }}</div>
            <div class="mt-1 text-2xl font-bold tabular-nums" style="color: var(--color-accent)">{{ formatMoney(summary.creditedAmount, summary.currency || 'USD') }}</div>
          </div>
        </div>
        <p class="ac-muted mt-4 border-t pt-3 text-xs leading-5" style="border-color: var(--ac-step-line)">{{ $t('growth.balanceNote') }}</p>
      </section>
    </div>

    <!-- 佣金明细 -->
    <section v-if="!loading && !error" class="mt-8">
      <h2 class="mb-4 text-xl font-bold text-fg">{{ $t('growth.commissionsTitle') }}</h2>
      <GrowthCommissionList :list="commissions" />
    </section>
  </div>
</template>

<script setup lang="ts">
import type { DistributionPageVM } from '~/composables/useDistributionPage'
import { formatDateTime, formatMoney } from '~/utils/money'
import ArcadePageHead from '../components/ArcadePageHead.vue'

const props = defineProps<{ vm: DistributionPageVM }>()
const { loading, error, summary, commissions, shareUrl, commissionText, fetchSummary } = toRefs(props.vm)

const storeContext = useStoreContext()
</script>
