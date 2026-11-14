<template>
  <div>
    <MarketPageHead :title="$t('invite.title')" parent="/promote" :parent-label="$t('promote.title')" />

    <div v-if="loading" class="flex flex-col gap-4">
      <div class="skeleton h-40 rounded-lg" />
      <div class="skeleton h-24 rounded-lg" />
    </div>

    <div v-else-if="error" class="card flex flex-col items-center px-4 py-12 text-center">
      <span class="mk-status mk-status--error h-12 w-12"><UIcon name="i-lucide-circle-x" style="width: 24px; height: 24px" /></span>
      <p class="mt-3 text-sm text-n56">{{ error }}</p>
      <button type="button" class="btn btn--outline btn--sm mt-4 h-10 rounded-lg px-4 desk:h-8" @click="fetchInvite">{{ $t('common.retry') }}</button>
    </div>

    <div v-else-if="invite" class="mk-rise grid gap-4 desk:grid-cols-[minmax(0,1fr)_360px]">
      <div class="flex min-w-0 flex-col gap-4">
        <!-- 活动 + 双方奖励 -->
        <section v-if="invite.activityActive" class="card overflow-hidden">
          <div class="flex items-start gap-4 px-5 pb-4 pt-5" style="background: var(--mk-grad-soft)">
            <span class="mk-grad-badge h-12 w-12"><UIcon name="i-lucide-gift" style="width: 22px; height: 22px" /></span>
            <div class="min-w-0">
              <div class="text-base font-semibold leading-6 text-fg">{{ invite.activityName }}</div>
              <div v-if="invite.activityEndsAt" class="mt-1 flex items-center gap-1.5 text-xs text-n56">
                <UIcon name="i-lucide-calendar-clock" class="shrink-0" style="width: 14px; height: 14px" />
                {{ $t('invite.endsAt', { date: formatDateTime(invite.activityEndsAt) }) }}
              </div>
            </div>
          </div>

          <div class="p-5 pt-4">
            <div class="grid gap-3 tab:grid-cols-2">
              <div v-for="side in sides" :key="side" class="rounded-lg bg-n2 p-4 ring-1 ring-inset ring-n8">
                <div class="text-[13px] text-n56">{{ $t(`invite.side.${side}`) }}</div>
                <template v-if="rewardText(side)">
                  <div class="mt-1 text-lg font-semibold leading-7" style="color: var(--color-accent-pressed)">{{ rewardText(side) }}</div>
                  <div class="mt-0.5 text-xs text-n56">{{ rewardWhen(side) }}</div>
                </template>
                <div v-else class="mt-1 text-sm text-n56">{{ $t('invite.reward.none') }}</div>
              </div>
            </div>
            <p v-if="conditionText" class="mt-3 text-xs leading-[18px] text-n56">{{ $t('invite.condition', { text: conditionText }) }}</p>
            <p class="mt-1 text-xs leading-[18px] text-n56">{{ $t('invite.rules') }}</p>
          </div>
        </section>

        <div v-else class="card flex flex-col items-center px-4 py-12 text-center">
          <span class="mk-status mk-status--muted h-12 w-12"><UIcon name="i-lucide-gift" style="width: 24px; height: 24px" /></span>
          <div class="mt-3 text-sm text-n56">{{ $t('invite.noActivity') }}</div>
        </div>

        <!-- 分享链接 + 二维码 -->
        <section v-if="invite.activityActive && shareUrl" class="card p-5">
          <div class="flex flex-col gap-5 tab:flex-row tab:items-center">
            <div class="min-w-0 flex-1">
              <GrowthShareLink :title="$t('invite.shareLink')" :url="shareUrl" :hint="$t('invite.shareHint')" />
            </div>
            <div class="flex shrink-0 flex-col items-center">
              <!-- eslint-disable-next-line vue/no-v-html -- 本地生成的二维码 SVG（uqr），不含外部输入的标记 -->
              <div class="qr size-36 overflow-hidden rounded-lg bg-white p-1.5 ring-1 ring-inset ring-n8" v-html="qrSvg" />
              <div class="mt-1.5 text-xs text-n56">{{ $t('invite.scanHint') }}</div>
            </div>
          </div>
        </section>
      </div>

      <!-- 统计 -->
      <section class="card self-start p-5">
        <div class="grid grid-cols-3 gap-4 desk:grid-cols-2">
          <div>
            <div class="text-[13px] text-n56">{{ $t('invite.stats.invited') }}</div>
            <div class="mk-price mt-1 text-2xl">{{ invite.invitedCount || 0 }}</div>
          </div>
          <div>
            <div class="text-[13px] text-n56">{{ $t('invite.stats.rewarded') }}</div>
            <div class="mk-price mt-1 text-2xl">{{ invite.rewardedCount || 0 }}</div>
          </div>
          <div class="desk:col-span-2">
            <div class="text-[13px] text-n56">{{ $t('invite.stats.amount') }}</div>
            <div class="mk-price mt-1 text-2xl" style="color: var(--color-accent-pressed)">{{ formatMoney(invite.rewardAmount, invite.currency || 'USD') }}</div>
          </div>
        </div>
        <p class="mt-4 border-t border-n8 pt-3 text-xs leading-[18px] text-n56">{{ $t('invite.balanceNote') }}</p>
      </section>
    </div>

    <!-- 邀请记录 -->
    <section v-if="!loading && !error" class="mt-8">
      <h2 class="mk-title mb-4">{{ $t('invite.recordsTitle') }}</h2>
      <div v-if="records.length" class="card divide-y divide-n8">
        <div v-for="(it, i) in records" :key="i" class="flex items-start gap-3 px-4 py-3.5">
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="truncate text-sm font-medium text-fg">{{ it.inviteeEmail || $t('invite.anonymous') }}</span>
              <span class="badge" :class="STATUS_TONE[it.status] || 'badge--neutral'">{{ label('status', it.status) }}</span>
            </div>
            <div class="mt-0.5 text-xs tabular-nums text-n56">{{ $t('invite.registeredAt', { date: formatDateTime(it.createdAt) }) }}</div>
          </div>
          <div v-if="recordRewardInfo(it)" class="flex shrink-0 flex-col items-end gap-1 text-right">
            <div
              v-if="recordRewardInfo(it)?.title"
              class="mk-price text-sm"
              :class="recordRewardInfo(it)?.isVoided ? 'text-n56 line-through' : ''"
              :style="recordRewardInfo(it)?.isVoided ? undefined : 'color: var(--color-accent-pressed)'"
            >
              {{ recordRewardInfo(it)?.title }}
            </div>
            <div class="flex items-center gap-2">
              <span class="text-xs text-n56">{{ label('rewardStatus', recordRewardInfo(it)?.status || '') }}</span>
              <button
                v-if="recordRewardInfo(it)?.isClaimable"
                type="button"
                :disabled="claimingRewardId === recordRewardInfo(it)?.rewardId"
                class="btn btn--filled btn--sm h-10 rounded-lg px-3 desk:h-8"
                @click="claimGoods(recordRewardInfo(it)?.rewardId || '')"
              >
                <UIcon
                  v-if="claimingRewardId === recordRewardInfo(it)?.rewardId"
                  name="i-lucide-loader-circle"
                  class="animate-spin"
                  style="width: 14px; height: 14px"
                />
                <span v-else>{{ $t('invite.claimGoods') }}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
      <div v-else-if="recordsLoading" class="skeleton h-32 rounded-lg" />
      <div v-else class="card flex flex-col items-center px-4 py-12 text-center">
        <span class="mk-status mk-status--muted h-12 w-12"><UIcon name="i-lucide-users" style="width: 24px; height: 24px" /></span>
        <div class="mt-3 text-sm text-n56">{{ $t('invite.recordsEmpty') }}</div>
      </div>

      <div v-if="hasMore" class="mt-4 flex justify-center">
        <button type="button" class="btn btn--outline btn--sm h-10 rounded-lg px-5 desk:h-8" :disabled="recordsLoading" @click="loadMore()">
          {{ $t('common.viewMore') }}
        </button>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { InvitePageVM } from '~/composables/useInvitePage'
import { formatDateTime, formatMoney } from '~/utils/money'
import MarketPageHead from '../components/MarketPageHead.vue'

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
