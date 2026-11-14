<template>
  <div>
    <MarketPageHead :title="$t('distribution.title')" parent="/promote" :parent-label="$t('promote.title')" />

    <div v-if="loading" class="flex flex-col gap-4">
      <div class="skeleton h-40 rounded-lg" />
      <div class="skeleton h-24 rounded-lg" />
    </div>

    <div v-else-if="error" class="card flex flex-col items-center px-4 py-12 text-center">
      <span class="mk-status mk-status--error h-12 w-12"><UIcon name="i-lucide-circle-x" style="width: 24px; height: 24px" /></span>
      <p class="mt-3 text-sm text-n56">{{ error }}</p>
      <button type="button" class="btn btn--outline btn--sm mt-4 h-10 rounded-lg px-4 desk:h-8" @click="fetchSummary">{{ $t('common.retry') }}</button>
    </div>

    <div v-else-if="summary" class="mk-rise grid gap-4 desk:grid-cols-[minmax(0,1fr)_360px]">
      <!-- 活动 -->
      <section v-if="summary.activityActive" class="card p-5">
        <div class="flex items-start gap-4">
          <span class="mk-grad-badge h-12 w-12"><UIcon name="i-lucide-megaphone" style="width: 22px; height: 22px" /></span>
          <div class="min-w-0">
            <div class="text-base font-semibold leading-6 text-fg">{{ summary.activityName }}</div>
            <div class="mt-0.5 text-sm font-medium text-accent-pressed">{{ commissionText }}</div>
            <div v-if="summary.activityEndsAt" class="mt-1 flex items-center gap-1.5 text-xs text-n56">
              <UIcon name="i-lucide-calendar-clock" class="shrink-0" style="width: 14px; height: 14px" />
              {{ $t('distribution.endsAt', { date: formatDateTime(summary.activityEndsAt) }) }}
            </div>
          </div>
        </div>

        <div class="mt-5">
          <GrowthShareLink
            v-if="summary.eligible && shareUrl"
            :title="$t('growth.shareLink')"
            :url="shareUrl"
            :hint="$t('distribution.shareHint')"
          />
          <div v-else-if="!summary.eligible" class="mk-alert mk-alert--info flex-wrap items-center">
            <UIcon name="i-lucide-info" />
            <span class="min-w-0 flex-1">{{ $t('distribution.agentNotice') }}</span>
            <NuxtLink :to="storeContext.path('/agent')" class="btn btn--outline btn--sm h-10 rounded-lg no-underline desk:h-8">{{ $t('distribution.gotoAgent') }}</NuxtLink>
          </div>
        </div>
      </section>

      <div v-else class="card flex flex-col items-center px-4 py-12 text-center">
        <span class="mk-status mk-status--muted h-12 w-12"><UIcon name="i-lucide-megaphone-off" style="width: 24px; height: 24px" /></span>
        <div class="mt-3 text-sm text-n56">{{ $t('distribution.noActivity') }}</div>
      </div>

      <!-- 金额 -->
      <section class="card p-5">
        <div class="grid grid-cols-2 gap-4">
          <div>
            <div class="text-[13px] text-n56">{{ $t('growth.pendingAmount') }}</div>
            <div class="mk-price mt-1 text-2xl">{{ formatMoney(summary.pendingAmount, summary.currency || 'USD') }}</div>
          </div>
          <div>
            <div class="text-[13px] text-n56">{{ $t('growth.creditedAmount') }}</div>
            <div class="mk-price mt-1 text-2xl" style="color: var(--color-accent-pressed)">{{ formatMoney(summary.creditedAmount, summary.currency || 'USD') }}</div>
          </div>
        </div>
        <p class="mt-4 border-t border-n8 pt-3 text-xs leading-[18px] text-n56">{{ $t('growth.balanceNote') }}</p>
      </section>
    </div>

    <section v-if="!loading && !error" class="mt-8">
      <h2 class="mk-title mb-4">{{ $t('growth.commissionsTitle') }}</h2>
      <GrowthCommissionList :list="commissions" />
    </section>
  </div>
</template>

<script setup lang="ts">
import type { DistributionPageVM } from '~/composables/useDistributionPage'
import { formatDateTime, formatMoney } from '~/utils/money'
import MarketPageHead from '../components/MarketPageHead.vue'

const props = defineProps<{ vm: DistributionPageVM }>()
const { loading, error, summary, commissions, shareUrl, commissionText, fetchSummary } = toRefs(props.vm)

const storeContext = useStoreContext()
</script>
