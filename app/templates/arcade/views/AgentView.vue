<template>
  <div>
    <ArcadePageHead :title="isAgent ? $t('agent.centerTitle') : $t('agent.applyTitle')" back="/promote" />

    <div v-if="loading" class="grid gap-4 desk:grid-cols-[minmax(0,1fr)_380px]">
      <div class="skeleton h-56 rounded-xl" />
      <div class="skeleton h-56 rounded-xl" />
    </div>

    <div v-else-if="error" class="ac-panel flex flex-col items-center px-6 py-12 text-center">
      <span class="ac-status ac-status--error h-14 w-14"><UIcon name="i-lucide-circle-x" style="width: 28px; height: 28px" /></span>
      <p class="ac-muted mt-3 text-sm">{{ error }}</p>
      <button type="button" class="ac-btn ac-btn--primary mt-5" @click="fetchAgent">{{ $t('common.retry') }}</button>
    </div>

    <!-- ===== 代理中心 ===== -->
    <template v-else-if="agent && isAgent">
      <div class="grid items-start gap-4 desk:grid-cols-[minmax(0,1fr)_380px]">
        <!-- 佣金钱包 -->
        <section class="ac-panel overflow-hidden">
          <div class="flex items-center justify-between gap-4 p-5" style="background: linear-gradient(135deg, #f3efff 0%, #ffffff 70%)">
            <div class="flex min-w-0 items-center gap-3">
              <span class="ac-status ac-status--brand h-11 w-11"><UIcon name="i-lucide-handshake" style="width: 22px; height: 22px" /></span>
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="text-base font-bold">{{ $t(`agent.tier${agent.tier === 1 ? 1 : 2}`) }}</span>
                  <ArcadePill :tone="agent.status === 'active' ? 'ok' : 'error'">{{ statusLabel(agent.status) }}</ArcadePill>
                </div>
                <div class="ac-muted mt-0.5 text-xs">
                  {{ $t('agent.customerCount') }}
                  <span class="font-semibold tabular-nums" style="color: var(--ac-step-ink)">{{ agent.customerCount || 0 }}</span>
                </div>
              </div>
            </div>
            <!-- 收款账户入口 -->
            <button type="button" class="ac-btn ac-btn--line ac-btn--sm shrink-0" @click="showPayoutAccountsModal = true">
              <UIcon name="i-lucide-credit-card" style="width: 14px; height: 14px" />
              {{ $t('agent.btnManageAccounts') }}
            </button>
          </div>

          <div class="p-5 pt-4">
            <div v-if="agent.status === 'frozen'" class="ac-alert ac-alert--error mb-4">
              <UIcon name="i-lucide-shield-alert" />
              <span>{{ $t('agent.frozenNotice') }}</span>
            </div>

            <div class="flex flex-wrap items-end justify-between gap-3">
              <div>
                <div class="ac-muted text-[13px]">{{ $t('agent.availableAmount') }}</div>
                <div class="mt-1 text-[32px] font-bold leading-10 tabular-nums" style="color: var(--color-accent)">
                  {{ formatMoney(wallet?.availableAmount || 0, 'USD') }}
                </div>
              </div>
              <button
                type="button"
                class="ac-btn ac-btn--primary shrink-0"
                :disabled="agent.status === 'frozen' || Number(wallet?.availableAmount || 0) <= 0"
                @click="showWithdrawModal = true"
              >
                <UIcon name="i-lucide-arrow-up-right" style="width: 16px; height: 16px" />
                {{ $t('agent.btnWithdraw') }}
              </button>
            </div>

            <!-- 提现中 / 累计已提现 / 待结算 -->
            <div class="mt-5 grid grid-cols-3 gap-3 border-t pt-4" style="border-color: var(--ac-step-line)">
              <div>
                <div class="ac-muted text-xs">{{ $t('agent.frozenAmount') }}</div>
                <div class="mt-0.5 text-base font-semibold tabular-nums">{{ formatMoney(wallet?.frozenAmount || 0, 'USD') }}</div>
              </div>
              <div>
                <div class="ac-muted text-xs">{{ $t('agent.withdrawnAmount') }}</div>
                <div class="mt-0.5 text-base font-semibold tabular-nums">{{ formatMoney(wallet?.withdrawnAmount || 0, 'USD') }}</div>
              </div>
              <div>
                <div class="ac-muted text-xs">{{ $t('growth.pendingAmount') }}</div>
                <div class="mt-0.5 text-base font-semibold tabular-nums">{{ formatMoney(agent.pendingAmount, agent.currency || 'USD') }}</div>
              </div>
            </div>
            <p class="ac-muted mt-4 text-xs leading-5">{{ $t('agent.walletNote') }}</p>
          </div>
        </section>

        <!-- 推广 / 招募链接（GrowthShareLink 是深色主题组件，放在深色卡里） -->
        <section v-if="inviteUrl || recruitUrl" class="card flex flex-col gap-5 p-5">
          <GrowthShareLink v-if="inviteUrl" :title="$t('agent.inviteLink')" :url="inviteUrl" :hint="$t('agent.inviteHint')" />
          <GrowthShareLink v-if="recruitUrl" :title="$t('agent.recruitLink')" :url="recruitUrl" :hint="$t('agent.recruitHint')" />
        </section>
      </div>

      <!-- 主标签：下划线式 -->
      <div class="no-scrollbar -mx-4 mb-4 mt-8 overflow-x-auto px-4 tab:mx-0 tab:px-0">
        <div class="flex gap-6 border-b border-white/10">
          <button
            v-for="tab in tabs"
            :key="tab.key"
            type="button"
            class="relative h-11 shrink-0 whitespace-nowrap text-[15px] transition-colors"
            :class="activeTab === tab.key ? 'font-bold text-fg' : 'font-medium text-secondary hover:text-fg'"
            :aria-pressed="activeTab === tab.key"
            @click="activeTab = tab.key"
          >
            {{ tab.label }}
            <span v-if="activeTab === tab.key" class="absolute inset-x-0 -bottom-px h-[3px] rounded-full" style="background: var(--color-accent)" />
          </button>
        </div>
      </div>

      <!-- 佣金明细 -->
      <GrowthCommissionList v-if="activeTab === 'commissions'" :list="commissions" />

      <!-- 提现记录 -->
      <template v-else-if="activeTab === 'withdrawals'">
        <div class="no-scrollbar -mx-4 mb-4 overflow-x-auto px-4 tab:mx-0 tab:px-0">
          <div class="flex gap-2">
            <button
              v-for="s in WITHDRAWAL_STATUSES"
              :key="s"
              type="button"
              class="h-9 shrink-0 whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-colors"
              :class="withdrawalsStatus === s ? 'bg-white text-[var(--ac-step-ink)]' : 'bg-white/10 text-fg hover:bg-white/15'"
              @click="setWithdrawalsStatus(s)"
            >
              {{ s ? $t(`agent.withdrawStatus.${s}`) : $t('common.all') }}
            </button>
          </div>
        </div>

        <ul v-if="withdrawals.length" class="ac-panel divide-y">
          <li v-for="w in withdrawals" :key="w.id" class="flex flex-col gap-2.5 px-5 py-4" style="border-color: var(--ac-step-line)">
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="font-mono text-xs font-semibold">{{ w.withdrawalNo || '—' }}</span>
                  <ArcadePill :tone="WITHDRAWAL_TONE[w.status] || 'muted'">{{ $t(`agent.withdrawStatus.${w.status}`) }}</ArcadePill>
                </div>
                <div class="ac-muted mt-1 text-xs">{{ formatDateTime(w.createdAt) }}</div>
              </div>
              <div class="shrink-0 text-right text-base font-bold tabular-nums">-{{ formatMoney(w.amount, 'USD') }}</div>
            </div>

            <!-- 收款账号 -->
            <div class="flex flex-wrap items-center justify-between gap-1.5 rounded-lg px-3 py-2 text-xs" style="background: #f7f4f9">
              <div class="flex items-center gap-1.5 truncate">
                <span class="font-semibold">{{ w.holderName }}</span>
                <span class="ac-muted font-mono">{{ w.accountNo }}</span>
              </div>
              <span class="ac-muted shrink-0">{{ accountTypeLabel(w.accountType) }}</span>
            </div>

            <div v-if="w.status === 'rejected' && w.rejectReason" class="ac-alert ac-alert--error">
              <UIcon name="i-lucide-circle-x" />
              <span><span class="font-semibold">{{ $t('agent.rejectReasonLabel') }}:</span> {{ w.rejectReason }}</span>
            </div>
            <div v-if="w.status === 'payout_failed' && w.failureReason" class="ac-alert ac-alert--error">
              <UIcon name="i-lucide-circle-x" />
              <span><span class="font-semibold">{{ $t('agent.failureReasonLabel') }}:</span> {{ w.failureReason }}</span>
            </div>
            <div v-if="w.status === 'paid' && w.paidDate" class="text-xs font-medium" style="color: #15803d">
              {{ $t('agent.paidDateLabel') }}: {{ w.paidDate }}
            </div>
          </li>
        </ul>
        <div v-else-if="withdrawalsLoading" class="skeleton h-32 rounded-xl" />
        <div v-else class="ac-panel flex flex-col items-center px-6 py-10 text-center">
          <span class="ac-status h-12 w-12" style="background: #f1edf4; color: var(--ac-step-muted)"><UIcon name="i-lucide-wallet" style="width: 22px; height: 22px" /></span>
          <div class="ac-muted mt-3 text-sm">{{ $t('agent.emptyWithdrawals') }}</div>
        </div>

        <div v-if="hasMoreWithdrawals" class="mt-4 flex justify-center">
          <button type="button" class="ac-btn ac-btn--ghost ac-btn--sm" :disabled="withdrawalsLoading" @click="loadMoreWithdrawals">
            {{ $t('common.viewMore') }}
          </button>
        </div>
      </template>

      <!-- 代理订单 -->
      <GrowthCommissionList v-else-if="activeTab === 'orders'" :list="orders" />

      <!-- 我的团队 -->
      <template v-else-if="activeTab === 'team' && isFirstTier">
        <ul v-if="team.length" class="ac-panel divide-y">
          <li v-for="(m, i) in team" :key="i" class="flex items-center gap-3 px-5 py-4" style="border-color: var(--ac-step-line)">
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <span class="truncate text-sm font-semibold">{{ m.nickname || '—' }}</span>
                <ArcadePill :tone="m.status === 'active' ? 'ok' : m.status === 'frozen' ? 'error' : 'muted'">{{ statusLabel(m.status) }}</ArcadePill>
              </div>
              <div class="ac-muted mt-0.5 text-xs">{{ $t('agent.joinedAt', { date: formatDateTime(m.joinedAt, false) }) }}</div>
            </div>
            <div class="shrink-0 text-right">
              <div class="text-sm font-bold tabular-nums" style="color: var(--color-accent)">{{ formatMoney(m.overrideAmount, m.currency || 'USD') }}</div>
              <div class="ac-muted mt-0.5 text-xs">{{ $t('agent.overrideAmount') }}</div>
            </div>
          </li>
        </ul>
        <div v-else-if="teamLoading" class="skeleton h-32 rounded-xl" />
        <div v-else class="ac-panel flex flex-col items-center px-6 py-10 text-center">
          <span class="ac-status h-12 w-12" style="background: #f1edf4; color: var(--ac-step-muted)"><UIcon name="i-lucide-users" style="width: 22px; height: 22px" /></span>
          <div class="ac-muted mt-3 text-sm">{{ $t('agent.teamEmpty') }}</div>
        </div>
        <div v-if="hasMoreTeam" class="mt-4 flex justify-center">
          <button type="button" class="ac-btn ac-btn--ghost ac-btn--sm" :disabled="teamLoading" @click="loadMoreTeam">{{ $t('common.viewMore') }}</button>
        </div>
      </template>

      <AgentWithdrawModal v-model="showWithdrawModal" :vm="vm" />
      <AgentPayoutAccountModal v-model="showPayoutAccountsModal" :vm="vm" />
    </template>

    <!-- ===== 申请成为代理 ===== -->
    <div v-else-if="agent" class="grid items-start gap-4 desk:grid-cols-[minmax(0,1fr)_420px]">
      <div class="flex min-w-0 flex-col gap-4">
        <section class="ac-panel overflow-hidden">
          <div class="flex items-center gap-4 p-5" style="background: linear-gradient(135deg, #f3efff 0%, #ffffff 70%)">
            <span class="ac-status ac-status--brand h-12 w-12"><UIcon name="i-lucide-handshake" style="width: 24px; height: 24px" /></span>
            <div class="min-w-0 text-lg font-bold leading-7">{{ $t('agent.introTitle') }}</div>
          </div>
          <div class="flex flex-col gap-3 p-5 pt-4">
            <div v-for="text in introPoints" :key="text" class="flex items-start gap-2.5 text-sm leading-[22px]">
              <UIcon name="i-lucide-circle-check" class="mt-0.5 shrink-0" style="width: 18px; height: 18px; color: var(--color-accent)" />
              <span>{{ text }}</span>
            </div>
          </div>
        </section>

        <!-- 最近一次申请 -->
        <div v-if="applicationPending" class="ac-panel flex items-start gap-3 p-5">
          <span class="ac-status ac-status--warn h-10 w-10"><UIcon name="i-lucide-clock" style="width: 20px; height: 20px" /></span>
          <div class="min-w-0">
            <div class="text-sm font-bold">{{ $t('agent.pendingTitle') }}</div>
            <div class="ac-muted mt-0.5 text-xs">{{ $t('agent.submittedAt', { date: formatDateTime(latestApplication?.createdAt) }) }}</div>
          </div>
        </div>
        <div v-else-if="latestApplication?.status === 'rejected'" class="ac-panel flex items-start gap-3 p-5">
          <span class="ac-status ac-status--error h-10 w-10"><UIcon name="i-lucide-circle-x" style="width: 20px; height: 20px" /></span>
          <div class="min-w-0">
            <div class="text-sm font-bold">{{ $t('agent.rejectedTitle') }}</div>
            <div v-if="latestApplication.rejectReason" class="mt-1 whitespace-pre-line text-xs leading-5">
              {{ $t('agent.rejectReason', { reason: latestApplication.rejectReason }) }}
            </div>
            <div class="ac-muted mt-1 text-xs">{{ $t('agent.reapplyHint') }}</div>
          </div>
        </div>
      </div>

      <!-- 申请表单 -->
      <section v-if="!applicationPending" class="ac-panel p-5">
        <div v-if="emailNotVerified" class="ac-alert ac-alert--warn mb-4 flex-wrap items-center">
          <UIcon name="i-lucide-mail-warning" />
          <span class="min-w-0 flex-1">{{ $t('agent.emailNotVerified') }}</span>
          <NuxtLink :to="storeContext.path('/verify-email')" class="ac-btn ac-btn--line ac-btn--sm no-underline">{{ $t('agent.gotoVerifyEmail') }}</NuxtLink>
        </div>

        <label class="ac-label" for="agent-recruit-code">{{ $t('agent.recruitCode') }}</label>
        <input
          id="agent-recruit-code"
          v-model="form.recruitCode"
          type="text"
          class="ac-input"
          maxlength="32"
          autocomplete="off"
          :placeholder="$t('agent.recruitCodePlaceholder')"
        >

        <label class="ac-label mt-4" for="agent-remark">{{ $t('agent.remark') }}</label>
        <textarea
          id="agent-remark"
          v-model="form.remark"
          class="ac-input"
          maxlength="500"
          :placeholder="$t('agent.remarkPlaceholder')"
        />

        <button type="button" class="ac-btn ac-btn--primary mt-5 w-full" :disabled="submitting" @click="apply">
          <UIcon v-if="submitting" name="i-lucide-loader-circle" class="animate-spin" style="width: 16px; height: 16px" />
          {{ submitting ? $t('common.submitting') : $t('agent.submit') }}
        </button>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { AgentPageVM } from '~/composables/useAgentPage'
import { formatDateTime, formatMoney } from '~/utils/money'
import ArcadePageHead from '../components/ArcadePageHead.vue'
import ArcadePill from '../components/ArcadePill.vue'

const props = defineProps<{ vm: AgentPageVM }>()
const {
  loading,
  error,
  agent,
  isAgent,
  isFirstTier,
  latestApplication,
  applicationPending,
  form,
  submitting,
  emailNotVerified,
  apply,
  inviteUrl,
  recruitUrl,
  activeTab,
  commissions,
  orders,
  team,
  teamLoading,
  hasMoreTeam,
  loadMoreTeam,
  fetchAgent,
  wallet,
  withdrawals,
  withdrawalsLoading,
  withdrawalsStatus,
  hasMoreWithdrawals,
  loadMoreWithdrawals,
  setWithdrawalsStatus,
  showWithdrawModal,
  showPayoutAccountsModal,
} = toRefs(props.vm)

const { t, te } = useI18n()
const storeContext = useStoreContext()

const tabs = computed(() => [
  { key: 'commissions' as const, label: t('agent.tabCommissions') },
  { key: 'withdrawals' as const, label: t('agent.tabWithdrawals') },
  { key: 'orders' as const, label: t('agent.tabOrders') },
  ...(isFirstTier.value ? [{ key: 'team' as const, label: t('agent.tabTeam') }] : []),
])

const introPoints = computed(() => [t('agent.intro.commission'), t('agent.intro.settle'), t('agent.intro.review')])

const WITHDRAWAL_STATUSES = [
  '',
  'merchant_review',
  'platform_review',
  'payout_pending',
  'paid',
  'rejected',
  'payout_failed',
]

type Tone = 'ok' | 'warn' | 'error' | 'brand' | 'muted'
const WITHDRAWAL_TONE: Record<string, Tone> = {
  merchant_review: 'warn',
  platform_review: 'warn',
  payout_pending: 'brand',
  paid: 'ok',
  rejected: 'error',
  payout_failed: 'error',
}

function accountTypeLabel(type: string): string {
  if (type === 'bank_card') return t('agent.typeBankCard')
  if (type === 'paypal') return t('agent.typePaypal')
  if (type === 'stripe') return t('agent.typeStripe')
  return type
}

function statusLabel(status: string): string {
  const key = `agent.status.${status}`
  return te(key) ? t(key) : status
}
</script>
