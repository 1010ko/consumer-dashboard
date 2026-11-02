<template>
  <div>
    <PageHeader :title="$t('invite.title')" back="/promote" />

    <!-- Loading -->
    <div v-if="loading" class="flex flex-col gap-4">
      <div class="skeleton h-40 rounded-md" />
      <div class="skeleton h-24 rounded-md" />
    </div>

    <!-- Error -->
    <div v-else-if="error" class="card px-4 py-10 text-center text-sm font-medium text-n56">
      {{ error }}
      <button type="button" class="btn btn--sm ml-2" @click="fetchInvite">{{ $t('common.retry') }}</button>
    </div>

    <template v-else-if="invite">
      <!-- Activity + rewards -->
      <section v-if="invite.activityActive" class="card mb-5 p-5">
        <div class="flex items-start gap-4">
          <div class="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">
            <UIcon name="i-lucide-gift" class="size-6" />
          </div>
          <div class="min-w-0">
            <div class="h-card text-fg">{{ invite.activityName }}</div>
            <div v-if="invite.activityEndsAt" class="mt-1 flex items-center gap-1.5 text-xs font-medium text-n56">
              <UIcon name="i-lucide-calendar-clock" class="size-3.5 shrink-0" />
              {{ $t('invite.endsAt', { date: formatDateTime(invite.activityEndsAt) }) }}
            </div>
          </div>
        </div>

        <div class="mt-5 grid gap-3 tab:grid-cols-2">
          <div v-for="side in sides" :key="side" class="surface p-4">
            <div class="text-xs font-bold text-n56">{{ $t(`invite.side.${side}`) }}</div>
            <template v-if="rewardText(side)">
              <div class="mt-1 text-base font-black text-accent">{{ rewardText(side) }}</div>
              <div class="mt-1 text-xs font-medium text-n56">{{ rewardWhen(side) }}</div>
            </template>
            <div v-else class="mt-1 text-sm font-medium text-n56">{{ $t('invite.reward.none') }}</div>
          </div>
        </div>
        <p v-if="conditionText" class="mt-3 text-xs font-medium text-n56">{{ $t('invite.condition', { text: conditionText }) }}</p>
        <p class="mt-1 text-xs font-medium text-n56">{{ $t('invite.rules') }}</p>
      </section>

      <div v-else class="card mb-5 px-4 py-10 text-center">
        <UIcon name="i-lucide-gift" class="mx-auto size-8 text-n56" />
        <div class="mt-2 text-sm font-medium text-n56">{{ $t('invite.noActivity') }}</div>
      </div>

      <!-- Share link + QR -->
      <section v-if="invite.activityActive && shareUrl" class="card mb-5 p-5">
        <div class="flex flex-col gap-5 tab:flex-row tab:items-center">
          <div class="min-w-0 flex-1">
            <GrowthShareLink :title="$t('invite.shareLink')" :url="shareUrl" :hint="$t('invite.shareHint')" />
          </div>
          <div class="flex shrink-0 flex-col items-center">
            <!-- eslint-disable-next-line vue/no-v-html -- 本地生成的二维码 SVG（uqr），不含外部输入的标记 -->
            <div class="qr size-36 overflow-hidden rounded-md bg-white p-1" v-html="qrSvg" />
            <div class="mt-1.5 text-xs font-medium text-n56">{{ $t('invite.scanHint') }}</div>
          </div>
        </div>
      </section>

      <!-- Stats -->
      <section class="card mb-5 p-5">
        <div class="grid grid-cols-3 gap-4">
          <div>
            <div class="text-xs font-bold text-n56">{{ $t('invite.stats.invited') }}</div>
            <div class="mt-1 text-xl font-black tabular-nums text-fg">{{ invite.invitedCount || 0 }}</div>
          </div>
          <div>
            <div class="text-xs font-bold text-n56">{{ $t('invite.stats.rewarded') }}</div>
            <div class="mt-1 text-xl font-black tabular-nums text-fg">{{ invite.rewardedCount || 0 }}</div>
          </div>
          <div>
            <div class="text-xs font-bold text-n56">{{ $t('invite.stats.amount') }}</div>
            <div class="mt-1 text-xl font-black tabular-nums text-accent">{{ formatMoney(invite.rewardAmount, invite.currency || 'USD') }}</div>
          </div>
        </div>
        <p class="mt-3 text-xs font-medium text-n56">{{ $t('invite.balanceNote') }}</p>
      </section>
    </template>

    <!-- Records -->
    <section v-if="!loading && !error">
      <SectionHeading :title="$t('invite.recordsTitle')" />
      <ul v-if="records.length" class="card divide-y divide-n8">
        <li v-for="(it, i) in records" :key="i" class="flex items-start gap-3 px-4 py-3">
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="truncate text-sm font-bold text-fg">{{ it.inviteeEmail || $t('invite.anonymous') }}</span>
              <span class="badge" :class="STATUS_TONE[it.status] || 'badge--neutral'">{{ label('status', it.status) }}</span>
            </div>
            <div class="mt-0.5 text-xs font-medium text-n56">{{ $t('invite.registeredAt', { date: formatDateTime(it.createdAt) }) }}</div>
          </div>
          <div v-if="recordRewardInfo(it)" class="shrink-0 text-right flex flex-col items-end gap-1">
            <div
              v-if="recordRewardInfo(it)?.title"
              class="text-sm font-black tabular-nums"
              :class="recordRewardInfo(it)?.isVoided ? 'text-n56 line-through' : 'text-accent'"
            >
              {{ recordRewardInfo(it)?.title }}
            </div>
            <div class="flex items-center gap-1.5">
              <span class="text-xs font-medium text-n56">
                {{ label('rewardStatus', recordRewardInfo(it)?.status || '') }}
              </span>
              <button
                v-if="recordRewardInfo(it)?.isClaimable"
                type="button"
                :disabled="claimingRewardId === recordRewardInfo(it)?.rewardId"
                class="btn btn--filled btn--xs h-6 px-2 text-xs font-bold rounded-md shadow-sm"
                @click="claimGoods(recordRewardInfo(it)?.rewardId || '')"
              >
                <UIcon
                  v-if="claimingRewardId === recordRewardInfo(it)?.rewardId"
                  name="i-lucide-loader-circle"
                  class="size-3 animate-spin"
                />
                <span v-else>{{ $t('invite.claimGoods') }}</span>
              </button>
            </div>
          </div>
        </li>
      </ul>
      <div v-else-if="recordsLoading" class="skeleton h-32 rounded-md" />
      <div v-else class="card px-4 py-10 text-center text-sm font-medium text-n56">{{ $t('invite.recordsEmpty') }}</div>

      <div v-if="hasMore" class="mt-4 flex justify-center">
        <button type="button" class="btn btn--sm" :disabled="recordsLoading" @click="loadMore()">
          {{ $t('common.viewMore') }}
        </button>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { InvitePageVM } from '~/composables/useInvitePage'
import { formatDateTime, formatMoney } from '~/utils/money'

const props = defineProps<{ vm: InvitePageVM }>()
const {
  loading, error, invite, shareUrl, qrSvg, conditionText, records, recordsLoading, hasMore, claimingRewardId,
} = toRefs(props.vm)
const { rewardText, rewardWhen, fetchInvite, loadMore, recordRewardInfo, claimGoods } = props.vm

const { t, te } = useI18n()

const sides = ['inviter', 'invitee'] as const

/** 记录状态色：风控审核中 / 冷却中 / 已发奖 / 作废 */
const STATUS_TONE: Record<string, string> = {
  registered: 'badge--neutral',
  first_paid: 'badge--accent',
  cooling: 'badge--violet',
  risk_hold: 'badge--yellow',
  rewarded: 'badge--green',
  claimable: 'badge--accent',
  voided: 'badge--neutral',
}

function label(group: 'rewardStatus' | 'status', value: string): string {
  const key = `invite.${group}.${value}`
  return te(key) ? t(key) : value
}
</script>

<style scoped>
.qr :deep(svg) {
  width: 100%;
  height: 100%;
}
</style>
