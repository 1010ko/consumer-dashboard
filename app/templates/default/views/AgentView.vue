<template>
  <div>
    <MarketPageHead :title="isAgent ? $t('agent.centerTitle') : $t('agent.applyTitle')" parent="/promote" :parent-label="$t('promote.title')" />

    <div v-if="loading" class="flex flex-col gap-4">
      <div class="skeleton h-40 rounded-lg" />
      <div class="skeleton h-56 rounded-lg" />
    </div>

    <div v-else-if="error" class="card flex flex-col items-center px-4 py-12 text-center">
      <span class="mk-status mk-status--error h-12 w-12"><UIcon name="i-lucide-circle-x" style="width: 24px; height: 24px" /></span>
      <p class="mt-3 text-sm text-n56">{{ error }}</p>
      <button type="button" class="btn btn--outline btn--sm mt-4 h-10 rounded-lg px-4 desk:h-8" @click="fetchAgent">{{ $t('common.retry') }}</button>
    </div>

    <!-- ===== 代理中心 ===== -->
    <template v-else-if="agent && isAgent">
      <div class="mk-rise grid gap-4 desk:grid-cols-[minmax(0,1fr)_360px]">
        <!-- 佣金钱包 -->
        <section class="card p-5">
          <div class="flex items-center justify-between gap-4">
            <div class="flex min-w-0 items-center gap-3">
              <span class="mk-grad-badge h-11 w-11"><UIcon name="i-lucide-handshake" style="width: 22px; height: 22px" /></span>
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="text-base font-semibold leading-6 text-fg">{{ $t(`agent.tier${agent.tier === 1 ? 1 : 2}`) }}</span>
                  <span class="badge" :class="agent.status === 'active' ? 'badge--green' : 'badge--red'">
                    {{ statusLabel(agent.status) }}
                  </span>
                </div>
                <div class="mt-0.5 text-xs text-n56">
                  {{ $t('agent.customerCount') }}
                  <span class="font-medium tabular-nums text-fg">{{ agent.customerCount || 0 }}</span>
                </div>
              </div>
            </div>

            <!-- 收款账户入口 -->
            <button
              type="button"
              class="btn btn--outline btn--sm h-10 shrink-0 rounded-lg desk:h-8"
              @click="showPayoutAccountsModal = true"
            >
              <UIcon name="i-lucide-credit-card" style="width: 14px; height: 14px" />
              {{ $t('agent.btnManageAccounts') }}
            </button>
          </div>

          <div v-if="agent.status === 'frozen'" class="mk-alert mk-alert--error mt-4">
            <UIcon name="i-lucide-shield-alert" />
            <span>{{ $t('agent.frozenNotice') }}</span>
          </div>

          <div class="mt-5 rounded-lg p-4 ring-1 ring-inset ring-n8" style="background: var(--mk-grad-soft)">
            <div class="flex flex-wrap items-end justify-between gap-3">
              <div>
                <div class="text-[13px] text-n72">{{ $t('agent.availableAmount') }}</div>
                <div class="mk-price mk-grad-text mt-1 text-[28px] leading-9 tab:text-[32px] tab:leading-10">
                  {{ formatMoney(wallet?.availableAmount || 0, 'USD') }}
                </div>
              </div>
              <button
                type="button"
                class="btn btn--filled btn--md h-10 shrink-0 rounded-lg px-5"
                :disabled="agent.status === 'frozen' || Number(wallet?.availableAmount || 0) <= 0"
                @click="showWithdrawModal = true"
              >
                <UIcon name="i-lucide-arrow-up-right" style="width: 16px; height: 16px" />
                {{ $t('agent.btnWithdraw') }}
              </button>
            </div>
          </div>

          <!-- 提现中 / 累计已提现 / 待结算 -->
          <div class="mt-4 grid grid-cols-3 gap-3">
            <div>
              <div class="text-xs text-n56">{{ $t('agent.frozenAmount') }}</div>
              <div class="mk-price mt-0.5 text-base">{{ formatMoney(wallet?.frozenAmount || 0, 'USD') }}</div>
            </div>
            <div>
              <div class="text-xs text-n56">{{ $t('agent.withdrawnAmount') }}</div>
              <div class="mk-price mt-0.5 text-base">{{ formatMoney(wallet?.withdrawnAmount || 0, 'USD') }}</div>
            </div>
            <div>
              <div class="text-xs text-n56">{{ $t('growth.pendingAmount') }}</div>
              <div class="mk-price mt-0.5 text-base">{{ formatMoney(agent.pendingAmount, agent.currency || 'USD') }}</div>
            </div>
          </div>

          <p class="mt-4 border-t border-n8 pt-3 text-xs leading-[18px] text-n56">{{ $t('agent.walletNote') }}</p>
        </section>

        <!-- 推广链接 -->
        <section v-if="inviteUrl || recruitUrl" class="card flex flex-col gap-5 self-start p-5">
          <GrowthShareLink v-if="inviteUrl" :title="$t('agent.inviteLink')" :url="inviteUrl" :hint="$t('agent.inviteHint')" />
          <GrowthShareLink v-if="recruitUrl" :title="$t('agent.recruitLink')" :url="recruitUrl" :hint="$t('agent.recruitHint')" />
        </section>
      </div>

      <!-- 标签页：下划线式，与订单列表一致 -->
      <div class="no-scrollbar -mx-4 mb-4 mt-8 overflow-x-auto border-b border-n8 px-4 tab:mx-0 tab:px-0">
        <div class="flex gap-6">
          <button
            v-for="tab in tabs"
            :key="tab.key"
            type="button"
            class="relative flex h-11 shrink-0 items-center whitespace-nowrap text-[15px] transition-colors duration-150"
            :class="activeTab === tab.key ? 'font-semibold text-fg' : 'text-n56 hover:text-fg'"
            :aria-pressed="activeTab === tab.key"
            @click="activeTab = tab.key"
          >
            {{ tab.label }}
            <span v-if="activeTab === tab.key" class="absolute inset-x-0 bottom-0 h-0.5 rounded-full" style="background: var(--mk-grad)" />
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
              class="h-9 shrink-0 whitespace-nowrap rounded-full px-3.5 text-[13px] transition-colors duration-150"
              :class="withdrawalsStatus === s ? 'bg-fg font-medium text-white' : 'bg-white text-n72 ring-1 ring-inset ring-n16 hover:text-fg'"
              :aria-pressed="withdrawalsStatus === s"
              @click="setWithdrawalsStatus(s)"
            >
              {{ s ? $t(`agent.withdrawStatus.${s}`) : $t('common.all') }}
            </button>
          </div>
        </div>

        <div v-if="withdrawals.length" class="card divide-y divide-n8">
          <div v-for="w in withdrawals" :key="w.id" class="flex flex-col gap-2.5 px-4 py-3.5">
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="text-[13px] font-medium tabular-nums text-fg">{{ w.withdrawalNo || '—' }}</span>
                  <span class="badge" :class="WITHDRAWAL_TONE[w.status] || 'badge--neutral'">
                    {{ $t(`agent.withdrawStatus.${w.status}`) }}
                  </span>
                </div>
                <div class="mt-0.5 text-xs tabular-nums text-n56">{{ formatDateTime(w.createdAt) }}</div>
              </div>
              <div class="mk-price shrink-0 text-base">-{{ formatMoney(w.amount, 'USD') }}</div>
            </div>

            <!-- 收款账号 -->
            <div class="flex flex-wrap items-center justify-between gap-1.5 rounded-md bg-n4 px-3 py-2 text-xs text-n56">
              <div class="flex min-w-0 items-center gap-1.5 truncate">
                <span class="font-medium text-fg">{{ w.holderName }}</span>
                <span class="tabular-nums">{{ w.accountNo }}</span>
              </div>
              <span class="shrink-0">{{ accountTypeLabel(w.accountType) }}</span>
            </div>

            <div v-if="w.status === 'rejected' && w.rejectReason" class="mk-alert mk-alert--error">
              <span><span class="font-medium">{{ $t('agent.rejectReasonLabel') }}:</span> {{ w.rejectReason }}</span>
            </div>
            <div v-if="w.status === 'payout_failed' && w.failureReason" class="mk-alert mk-alert--error">
              <span><span class="font-medium">{{ $t('agent.failureReasonLabel') }}:</span> {{ w.failureReason }}</span>
            </div>
            <div v-if="w.status === 'paid' && w.paidDate" class="text-xs text-green">
              {{ $t('agent.paidDateLabel') }}: {{ w.paidDate }}
            </div>
          </div>
        </div>

        <div v-else-if="withdrawalsLoading" class="skeleton h-32 rounded-lg" />
        <div v-else class="card flex flex-col items-center px-4 py-12 text-center">
          <span class="mk-status mk-status--muted h-12 w-12"><UIcon name="i-lucide-wallet" style="width: 24px; height: 24px" /></span>
          <div class="mt-3 text-sm text-n56">{{ $t('agent.emptyWithdrawals') }}</div>
        </div>

        <div v-if="hasMoreWithdrawals" class="mt-4 flex justify-center">
          <button type="button" class="btn btn--outline btn--sm h-10 rounded-lg px-5 desk:h-8" :disabled="withdrawalsLoading" @click="loadMoreWithdrawals">
            {{ $t('common.viewMore') }}
          </button>
        </div>
      </template>

      <!-- 代理订单 -->
      <GrowthCommissionList v-else-if="activeTab === 'orders'" :list="orders" />

      <!-- 我的团队 -->
      <template v-else-if="activeTab === 'team' && isFirstTier">
        <div v-if="team.length" class="card divide-y divide-n8">
          <div v-for="(m, i) in team" :key="i" class="flex items-center gap-3 px-4 py-3.5">
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <span class="truncate text-sm font-medium text-fg">{{ m.nickname || '—' }}</span>
                <span class="badge" :class="m.status === 'active' ? 'badge--green' : m.status === 'frozen' ? 'badge--red' : 'badge--neutral'">{{ statusLabel(m.status) }}</span>
              </div>
              <div class="mt-0.5 text-xs text-n56">{{ $t('agent.joinedAt', { date: formatDateTime(m.joinedAt, false) }) }}</div>
            </div>
            <div class="shrink-0 text-right">
              <div class="mk-price text-sm" style="color: var(--color-accent-pressed)">{{ formatMoney(m.overrideAmount, m.currency || 'USD') }}</div>
              <div class="mt-0.5 text-xs text-n56">{{ $t('agent.overrideAmount') }}</div>
            </div>
          </div>
        </div>
        <div v-else-if="teamLoading" class="skeleton h-32 rounded-lg" />
        <div v-else class="card flex flex-col items-center px-4 py-12 text-center">
          <span class="mk-status mk-status--muted h-12 w-12"><UIcon name="i-lucide-users" style="width: 24px; height: 24px" /></span>
          <div class="mt-3 text-sm text-n56">{{ $t('agent.teamEmpty') }}</div>
        </div>
        <div v-if="hasMoreTeam" class="mt-4 flex justify-center">
          <button type="button" class="btn btn--outline btn--sm h-10 rounded-lg px-5 desk:h-8" :disabled="teamLoading" @click="loadMoreTeam">{{ $t('common.viewMore') }}</button>
        </div>
      </template>

      <!-- 提现弹窗 -->
      <AgentWithdrawModal v-model="showWithdrawModal" :vm="vm" />

      <!-- 收款账户管理弹窗 -->
      <AgentPayoutAccountModal v-model="showPayoutAccountsModal" :vm="vm" />
    </template>

    <!-- ===== 申请成为代理 ===== -->
    <div v-else-if="agent" class="mk-rise grid gap-4 desk:grid-cols-[360px_minmax(0,1fr)]">
      <div class="flex flex-col gap-4">
        <section class="card overflow-hidden">
          <div class="flex items-center gap-4 p-5" style="background: var(--mk-grad-soft)">
            <span class="mk-grad-badge h-12 w-12"><UIcon name="i-lucide-handshake" style="width: 22px; height: 22px" /></span>
            <div class="min-w-0 text-base font-semibold leading-6 text-fg">{{ $t('agent.introTitle') }}</div>
          </div>
          <div class="flex flex-col gap-2.5 p-5 text-sm leading-[22px] text-n72">
            <div v-for="key in INTRO_KEYS" :key="key" class="flex items-start gap-2">
              <UIcon name="i-lucide-check" class="mt-[3px] shrink-0 text-green" style="width: 16px; height: 16px" />
              <span>{{ $t(`agent.intro.${key}`) }}</span>
            </div>
          </div>
        </section>

        <!-- 最近一次申请 -->
        <div v-if="applicationPending" class="card flex items-start gap-3 p-5">
          <span class="mk-status mk-status--warn h-10 w-10"><UIcon name="i-lucide-clock" style="width: 20px; height: 20px" /></span>
          <div class="min-w-0">
            <div class="text-sm font-semibold text-fg">{{ $t('agent.pendingTitle') }}</div>
            <div class="mt-0.5 text-xs text-n56">{{ $t('agent.submittedAt', { date: formatDateTime(latestApplication?.createdAt) }) }}</div>
          </div>
        </div>
        <div v-else-if="latestApplication?.status === 'rejected'" class="card flex items-start gap-3 p-5">
          <span class="mk-status mk-status--error h-10 w-10"><UIcon name="i-lucide-circle-x" style="width: 20px; height: 20px" /></span>
          <div class="min-w-0">
            <div class="text-sm font-semibold text-fg">{{ $t('agent.rejectedTitle') }}</div>
            <div v-if="latestApplication.rejectReason" class="mt-1 whitespace-pre-line text-[13px] text-n72">
              {{ $t('agent.rejectReason', { reason: latestApplication.rejectReason }) }}
            </div>
            <div class="mt-1 text-xs text-n56">{{ $t('agent.reapplyHint') }}</div>
          </div>
        </div>
      </div>

      <!-- 申请表单 -->
      <section v-if="!applicationPending" class="card self-start p-5 desk:p-6">
        <div v-if="emailNotVerified" class="mk-alert mk-alert--warn mb-5 flex-wrap items-center">
          <UIcon name="i-lucide-mail-warning" />
          <span class="min-w-0 flex-1">{{ $t('agent.emailNotVerified') }}</span>
          <NuxtLink :to="storeContext.path('/verify-email')" class="btn btn--outline btn--sm h-10 rounded-lg bg-white no-underline desk:h-8">{{ $t('agent.gotoVerifyEmail') }}</NuxtLink>
        </div>

        <label class="label" for="agent-recruit-code">{{ $t('agent.recruitCode') }}</label>
        <input
          id="agent-recruit-code"
          v-model="form.recruitCode"
          type="text"
          class="field h-11 rounded-lg desk:h-[38px]"
          maxlength="32"
          autocomplete="off"
          :placeholder="$t('agent.recruitCodePlaceholder')"
        >

        <label class="label mt-4" for="agent-remark">{{ $t('agent.remark') }}</label>
        <textarea
          id="agent-remark"
          v-model="form.remark"
          class="field field--textarea rounded-lg"
          maxlength="500"
          :placeholder="$t('agent.remarkPlaceholder')"
        />

        <button type="button" class="btn btn--filled btn--md mt-5 h-11 w-full rounded-lg" :disabled="submitting" @click="apply">
          <UIcon v-if="submitting" name="i-lucide-loader-circle" class="size-4 animate-spin" />
          {{ submitting ? $t('common.submitting') : $t('agent.submit') }}
        </button>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { AgentPageVM } from '~/composables/useAgentPage'
import { formatDateTime, formatMoney } from '~/utils/money'
import MarketPageHead from '../components/MarketPageHead.vue'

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

const INTRO_KEYS = ['commission', 'settle', 'review'] as const

const tabs = computed(() => [
  { key: 'commissions' as const, label: t('agent.tabCommissions') },
  { key: 'withdrawals' as const, label: t('agent.tabWithdrawals') },
  { key: 'orders' as const, label: t('agent.tabOrders') },
  ...(isFirstTier.value ? [{ key: 'team' as const, label: t('agent.tabTeam') }] : []),
])

const WITHDRAWAL_STATUSES = [
  '',
  'merchant_review',
  'platform_review',
  'payout_pending',
  'paid',
  'rejected',
  'payout_failed',
]

const WITHDRAWAL_TONE: Record<string, string> = {
  merchant_review: 'badge--yellow',
  platform_review: 'badge--yellow',
  payout_pending: 'badge--violet',
  paid: 'badge--green',
  rejected: 'badge--red',
  payout_failed: 'badge--red',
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
