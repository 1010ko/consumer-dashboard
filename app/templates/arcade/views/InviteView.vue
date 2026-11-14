<template>
  <div>
    <ArcadePageHead :title="$t('invite.title')" back="/promote" />

    <div v-if="loading" class="grid gap-4 desk:grid-cols-[minmax(0,1fr)_380px]">
      <div class="skeleton h-56 rounded-xl" />
      <div class="skeleton h-56 rounded-xl" />
    </div>

    <div v-else-if="error" class="ac-panel flex flex-col items-center px-6 py-12 text-center">
      <span class="ac-status ac-status--error h-14 w-14"><UIcon name="i-lucide-circle-x" style="width: 28px; height: 28px" /></span>
      <p class="ac-muted mt-3 text-sm">{{ error }}</p>
      <button type="button" class="ac-btn ac-btn--primary mt-5" @click="fetchInvite">{{ $t('common.retry') }}</button>
    </div>

    <div v-else-if="invite" class="grid items-start gap-4 desk:grid-cols-[minmax(0,1fr)_380px]">
      <div class="flex min-w-0 flex-col gap-4">
        <!-- 活动 + 双方奖励 -->
        <section v-if="invite.activityActive" class="ac-panel overflow-hidden">
          <div class="flex items-start gap-4 p-5" style="background: linear-gradient(135deg, #f3efff 0%, #ffffff 70%)">
            <span class="ac-status ac-status--brand h-12 w-12"><UIcon name="i-lucide-gift" style="width: 24px; height: 24px" /></span>
            <div class="min-w-0">
              <div class="text-lg font-bold leading-7">{{ invite.activityName }}</div>
              <div v-if="invite.activityEndsAt" class="ac-muted mt-1 flex items-center gap-1.5 text-xs">
                <UIcon name="i-lucide-calendar-clock" style="width: 14px; height: 14px" />
                {{ $t('invite.endsAt', { date: formatDateTime(invite.activityEndsAt) }) }}
              </div>
            </div>
          </div>
          <div class="p-5 pt-4">
            <div class="grid gap-3 tab:grid-cols-2">
              <div v-for="side in sides" :key="side" class="rounded-lg border p-4" style="border-color: var(--ac-step-line)">
                <div class="ac-muted text-[13px]">{{ $t(`invite.side.${side}`) }}</div>
                <template v-if="rewardText(side)">
                  <div class="mt-1 text-lg font-bold" style="color: var(--color-accent)">{{ rewardText(side) }}</div>
                  <div class="ac-muted mt-1 text-xs leading-5">{{ rewardWhen(side) }}</div>
                </template>
                <div v-else class="ac-muted mt-1 text-sm">{{ $t('invite.reward.none') }}</div>
              </div>
            </div>
            <p v-if="conditionText" class="ac-muted mt-3 text-xs leading-5">{{ $t('invite.condition', { text: conditionText }) }}</p>
            <p class="ac-muted mt-1 text-xs leading-5">{{ $t('invite.rules') }}</p>
          </div>
        </section>

        <div v-else class="ac-panel flex flex-col items-center px-6 py-12 text-center">
          <span class="ac-status h-14 w-14" style="background: #f1edf4; color: var(--ac-step-muted)"><UIcon name="i-lucide-gift" style="width: 26px; height: 26px" /></span>
          <div class="ac-muted mt-3 text-sm">{{ $t('invite.noActivity') }}</div>
        </div>

        <!-- 分享链接 + 二维码（GrowthShareLink 是深色主题组件，放在深色卡里） -->
        <section v-if="invite.activityActive && shareUrl" class="card p-5">
          <div class="flex flex-col gap-5 tab:flex-row tab:items-center">
            <div class="min-w-0 flex-1">
              <GrowthShareLink :title="$t('invite.shareLink')" :url="shareUrl" :hint="$t('invite.shareHint')" />
            </div>
            <div class="flex shrink-0 flex-col items-center">
              <!-- eslint-disable-next-line vue/no-v-html -- 本地生成的二维码 SVG（uqr），不含外部输入的标记 -->
              <div class="qr size-36 overflow-hidden rounded-lg bg-white p-1.5" v-html="qrSvg" />
              <div class="mt-1.5 text-xs text-secondary">{{ $t('invite.scanHint') }}</div>
            </div>
          </div>
        </section>
      </div>

      <!-- 统计 -->
      <section class="ac-panel p-5">
        <div class="grid grid-cols-3 gap-3 desk:grid-cols-1 desk:gap-4">
          <div>
            <div class="ac-muted text-[13px]">{{ $t('invite.stats.invited') }}</div>
            <div class="mt-1 text-2xl font-bold tabular-nums">{{ invite.invitedCount || 0 }}</div>
          </div>
          <div>
            <div class="ac-muted text-[13px]">{{ $t('invite.stats.rewarded') }}</div>
            <div class="mt-1 text-2xl font-bold tabular-nums">{{ invite.rewardedCount || 0 }}</div>
          </div>
          <div>
            <div class="ac-muted text-[13px]">{{ $t('invite.stats.amount') }}</div>
            <div class="mt-1 text-2xl font-bold tabular-nums" style="color: var(--color-accent)">{{ formatMoney(invite.rewardAmount, invite.currency || 'USD') }}</div>
          </div>
        </div>
        <p class="ac-muted mt-4 border-t pt-3 text-xs leading-5" style="border-color: var(--ac-step-line)">{{ $t('invite.balanceNote') }}</p>
      </section>
    </div>

    <!-- 邀请记录 -->
    <section v-if="!loading && !error" class="mt-8">
      <h2 class="mb-4 text-xl font-bold text-fg">{{ $t('invite.recordsTitle') }}</h2>
      <ul v-if="records.length" class="ac-panel divide-y">
        <li v-for="(it, i) in records" :key="i" class="flex items-start gap-3 px-5 py-4" style="border-color: var(--ac-step-line)">
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="truncate text-sm font-semibold">{{ it.inviteeEmail || $t('invite.anonymous') }}</span>
              <ArcadePill :tone="STATUS_TONE[it.status] || 'muted'">{{ label('status', it.status) }}</ArcadePill>
            </div>
            <div class="ac-muted mt-0.5 text-xs">{{ $t('invite.registeredAt', { date: formatDateTime(it.createdAt) }) }}</div>
          </div>
          <div v-if="recordRewardInfo(it)" class="flex shrink-0 flex-col items-end gap-1 text-right">
            <div
              v-if="recordRewardInfo(it)?.title"
              class="text-sm font-bold tabular-nums"
              :class="recordRewardInfo(it)?.isVoided ? 'ac-muted line-through' : ''"
              :style="recordRewardInfo(it)?.isVoided ? undefined : 'color: var(--color-accent)'"
            >
              {{ recordRewardInfo(it)?.title }}
            </div>
            <div class="flex items-center gap-1.5">
              <span class="ac-muted text-xs">{{ label('rewardStatus', recordRewardInfo(it)?.status || '') }}</span>
              <button
                v-if="recordRewardInfo(it)?.isClaimable"
                type="button"
                :disabled="claimingRewardId === recordRewardInfo(it)?.rewardId"
                class="ac-btn ac-btn--primary ac-btn--sm"
                style="height: 28px; padding: 0 12px"
                @click="claimGoods(recordRewardInfo(it)?.rewardId || '')"
              >
                <UIcon v-if="claimingRewardId === recordRewardInfo(it)?.rewardId" name="i-lucide-loader-circle" class="animate-spin" style="width: 12px; height: 12px" />
                <span v-else>{{ $t('invite.claimGoods') }}</span>
              </button>
            </div>
          </div>
        </li>
      </ul>
      <div v-else-if="recordsLoading" class="skeleton h-32 rounded-xl" />
      <div v-else class="ac-panel flex flex-col items-center px-6 py-10 text-center">
        <span class="ac-status h-12 w-12" style="background: #f1edf4; color: var(--ac-step-muted)"><UIcon name="i-lucide-users" style="width: 22px; height: 22px" /></span>
        <div class="ac-muted mt-3 text-sm">{{ $t('invite.recordsEmpty') }}</div>
      </div>

      <div v-if="hasMore" class="mt-4 flex justify-center">
        <button type="button" class="ac-btn ac-btn--ghost ac-btn--sm" :disabled="recordsLoading" @click="loadMore()">
          {{ $t('common.viewMore') }}
        </button>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { InvitePageVM } from '~/composables/useInvitePage'
import { formatDateTime, formatMoney } from '~/utils/money'
import ArcadePageHead from '../components/ArcadePageHead.vue'
import ArcadePill from '../components/ArcadePill.vue'

const props = defineProps<{ vm: InvitePageVM }>()
const {
  loading, error, invite, shareUrl, qrSvg, conditionText, records, recordsLoading, hasMore, claimingRewardId,
} = toRefs(props.vm)
const { rewardText, rewardWhen, fetchInvite, loadMore, recordRewardInfo, claimGoods } = props.vm

const { t, te } = useI18n()

const sides = ['inviter', 'invitee'] as const

type Tone = 'ok' | 'warn' | 'error' | 'brand' | 'muted'
/** 记录状态色：风控审核中 / 冷却中 / 已发奖 / 作废 */
const STATUS_TONE: Record<string, Tone> = {
  registered: 'muted',
  first_paid: 'brand',
  cooling: 'brand',
  risk_hold: 'warn',
  rewarded: 'ok',
  claimable: 'brand',
  voided: 'muted',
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
