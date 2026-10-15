<template>
  <div>
    <PageHeader :title="$t('distribution.title')" back="/profile" />

    <!-- Loading -->
    <div v-if="loading" class="flex flex-col gap-4">
      <div class="skeleton h-40 rounded-md" />
      <div class="skeleton h-24 rounded-md" />
    </div>

    <!-- Error -->
    <div v-else-if="error" class="card px-4 py-10 text-center text-sm font-medium text-n56">
      {{ error }}
      <button type="button" class="btn btn--sm ml-2" @click="fetchSummary">{{ $t('common.retry') }}</button>
    </div>

    <template v-else-if="summary">
      <!-- Activity -->
      <section v-if="summary.activityActive" class="card mb-5 p-5">
        <div class="flex items-start gap-4">
          <div class="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">
            <UIcon name="i-lucide-megaphone" class="size-6" />
          </div>
          <div class="min-w-0">
            <div class="h-card text-fg">{{ summary.activityName }}</div>
            <div class="mt-0.5 text-sm font-bold text-accent">{{ commissionText }}</div>
            <div v-if="summary.activityEndsAt" class="mt-1 flex items-center gap-1.5 text-xs font-medium text-n56">
              <UIcon name="i-lucide-calendar-clock" class="size-3.5 shrink-0" />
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
          <div v-else-if="!summary.eligible" class="surface flex flex-wrap items-center gap-2 p-3 text-sm font-medium text-n72">
            <UIcon name="i-lucide-info" class="size-4 shrink-0" />
            <span class="min-w-0 flex-1">{{ $t('distribution.agentNotice') }}</span>
            <NuxtLink :to="storeContext.path('/agent')" class="btn btn--tonal btn--sm no-underline">{{ $t('distribution.gotoAgent') }}</NuxtLink>
          </div>
        </div>
      </section>

      <div v-else class="card mb-5 px-4 py-10 text-center">
        <UIcon name="i-lucide-megaphone-off" class="mx-auto size-8 text-n56" />
        <div class="mt-2 text-sm font-medium text-n56">{{ $t('distribution.noActivity') }}</div>
      </div>

      <!-- Amounts -->
      <section class="card mb-5 p-5">
        <div class="grid grid-cols-2 gap-4">
          <div>
            <div class="text-xs font-bold text-n56">{{ $t('growth.pendingAmount') }}</div>
            <div class="mt-1 text-xl font-black tabular-nums text-fg">{{ formatMoney(summary.pendingAmount, summary.currency || 'USD') }}</div>
          </div>
          <div>
            <div class="text-xs font-bold text-n56">{{ $t('growth.creditedAmount') }}</div>
            <div class="mt-1 text-xl font-black tabular-nums text-accent">{{ formatMoney(summary.creditedAmount, summary.currency || 'USD') }}</div>
          </div>
        </div>
        <p class="mt-3 text-xs font-medium text-n56">{{ $t('growth.balanceNote') }}</p>
      </section>
    </template>

    <!-- Commissions -->
    <section v-if="!loading && !error">
      <SectionHeading :title="$t('growth.commissionsTitle')" />
      <GrowthCommissionList :list="commissions" />
    </section>
  </div>
</template>

<script setup lang="ts">
import type { DistributionPageVM } from '~/composables/useDistributionPage'
import { formatDateTime, formatMoney } from '~/utils/money'

const props = defineProps<{ vm: DistributionPageVM }>()
const { loading, error, summary, commissions, shareUrl, commissionText, fetchSummary } = toRefs(props.vm)

const storeContext = useStoreContext()
</script>
