<template>
  <div>
    <PageHeader :title="isAgent ? $t('agent.centerTitle') : $t('agent.applyTitle')" back="/promote" />

    <!-- Loading -->
    <div v-if="loading" class="flex flex-col gap-4">
      <div class="skeleton h-40 rounded-md" />
      <div class="skeleton h-56 rounded-md" />
    </div>

    <!-- Error -->
    <div v-else-if="error" class="card px-4 py-10 text-center text-sm font-medium text-n56">
      {{ error }}
      <button type="button" class="btn btn--sm ml-2" @click="fetchAgent">{{ $t('common.retry') }}</button>
    </div>

    <!-- ===== Agent center ===== -->
    <template v-else-if="agent && isAgent">
      <!-- 佣金钱包与代理信息看板 -->
      <section class="card mb-5 p-5">
        <div class="flex items-center justify-between gap-4">
          <div class="flex items-center gap-3 min-w-0">
            <div class="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">
              <UIcon name="i-lucide-handshake" class="size-6" />
            </div>
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <span class="h-card text-fg">{{ $t(`agent.tier${agent.tier === 1 ? 1 : 2}`) }}</span>
                <span class="badge" :class="agent.status === 'active' ? 'badge--green' : 'badge--red'">
                  {{ statusLabel(agent.status) }}
                </span>
              </div>
              <div class="mt-0.5 text-xs text-n56">
                {{ $t('agent.customerCount') }}
                <span class="font-bold tabular-nums text-fg">{{ agent.customerCount || 0 }}</span>
              </div>
            </div>
          </div>

          <!-- 收款账户入口 -->
          <button
            type="button"
            class="btn btn--tonal btn--sm shrink-0"
            @click="showPayoutAccountsModal = true"
          >
            <UIcon name="i-lucide-credit-card" class="size-3.5" />
            {{ $t('agent.btnManageAccounts') }}
          </button>
        </div>

        <div v-if="agent.status === 'frozen'" class="surface mt-4 flex items-start gap-2 p-3 text-xs font-medium text-n72">
          <UIcon name="i-lucide-shield-alert" class="mt-px size-4 shrink-0 text-red-500" />
          {{ $t('agent.frozenNotice') }}
        </div>

        <!-- 佣金钱包核心卡片 -->
        <div class="surface mt-5 rounded-2xl p-4.5 border border-n8">
          <div class="flex flex-wrap items-end justify-between gap-3">
            <div>
              <div class="text-xs font-bold text-n56">{{ $t('agent.availableAmount') }}</div>
              <div class="mt-1 text-2xl tab:text-3xl font-black tabular-nums text-accent">
                {{ formatMoney(wallet?.availableAmount || 0, 'USD') }}
              </div>
            </div>
            <button
              type="button"
              class="btn btn--filled btn--sm shrink-0"
              :disabled="agent.status === 'frozen' || Number(wallet?.availableAmount || 0) <= 0"
              @click="showWithdrawModal = true"
            >
              <UIcon name="i-lucide-arrow-up-right" class="size-3.5" />
              {{ $t('agent.btnWithdraw') }}
            </button>
          </div>

          <!-- 提现中 / 累计已提现 / 待结算统计 -->
          <div class="mt-4 grid grid-cols-3 gap-2 border-t border-n8/60 pt-3.5">
            <div>
              <div class="text-[11px] font-bold text-n48">{{ $t('agent.frozenAmount') }}</div>
              <div class="mt-0.5 text-sm font-black tabular-nums text-fg">
                {{ formatMoney(wallet?.frozenAmount || 0, 'USD') }}
              </div>
            </div>
            <div>
              <div class="text-[11px] font-bold text-n48">{{ $t('agent.withdrawnAmount') }}</div>
              <div class="mt-0.5 text-sm font-black tabular-nums text-fg">
                {{ formatMoney(wallet?.withdrawnAmount || 0, 'USD') }}
              </div>
            </div>
            <div>
              <div class="text-[11px] font-bold text-n48">{{ $t('growth.pendingAmount') }}</div>
              <div class="mt-0.5 text-sm font-black tabular-nums text-fg">
                {{ formatMoney(agent.pendingAmount, agent.currency || 'USD') }}
              </div>
            </div>
          </div>
        </div>

        <p class="mt-3 text-xs font-medium text-n56">{{ $t('agent.walletNote') }}</p>
      </section>

      <!-- Links -->
      <section v-if="inviteUrl || recruitUrl" class="card mb-5 flex flex-col gap-5 p-5">
        <GrowthShareLink v-if="inviteUrl" :title="$t('agent.inviteLink')" :url="inviteUrl" :hint="$t('agent.inviteHint')" />
        <GrowthShareLink v-if="recruitUrl" :title="$t('agent.recruitLink')" :url="recruitUrl" :hint="$t('agent.recruitHint')" />
      </section>

      <!-- Tabs -->
      <div class="no-scrollbar -mx-4 mb-4 overflow-x-auto px-4 tab:mx-0 tab:px-0">
        <div class="tabs">
          <button
            v-for="tab in tabs"
            :key="tab.key"
            type="button"
            class="tab"
            :class="{ 'tab--active': activeTab === tab.key }"
            @click="activeTab = tab.key"
          >
            {{ tab.label }}
          </button>
        </div>
      </div>

      <!-- Tab 1: 佣金明细 -->
      <GrowthCommissionList v-if="activeTab === 'commissions'" :list="commissions" />

      <!-- Tab 2: 提现记录 -->
      <template v-else-if="activeTab === 'withdrawals'">
        <!-- 提现状态筛选 -->
        <div class="no-scrollbar -mx-4 mb-4 overflow-x-auto px-4 tab:mx-0 tab:px-0">
          <div class="tabs">
            <button
              v-for="s in WITHDRAWAL_STATUSES"
              :key="s"
              type="button"
              class="tab"
              :class="{ 'tab--active': withdrawalsStatus === s }"
              @click="setWithdrawalsStatus(s)"
            >
              {{ s ? $t(`agent.withdrawStatus.${s}`) : $t('common.all') }}
            </button>
          </div>
        </div>

        <ul v-if="withdrawals.length" class="card divide-y divide-n8">
          <li v-for="w in withdrawals" :key="w.id" class="flex flex-col gap-2 px-4 py-3.5">
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="font-mono text-xs font-bold text-fg">{{ w.withdrawalNo || '—' }}</span>
                  <span class="badge" :class="WITHDRAWAL_TONE[w.status] || 'badge--neutral'">
                    {{ $t(`agent.withdrawStatus.${w.status}`) }}
                  </span>
                </div>
                <div class="mt-1 text-xs font-medium text-n56">
                  {{ formatDateTime(w.createdAt) }}
                </div>
              </div>
              <div class="shrink-0 text-right">
                <div class="text-base font-black tabular-nums text-fg">
                  -{{ formatMoney(w.amount, 'USD') }}
                </div>
              </div>
            </div>

            <!-- 收款账号信息 -->
            <div class="surface rounded-lg px-2.5 py-1.5 text-xs text-n56 flex flex-wrap items-center justify-between gap-1.5">
              <div class="flex items-center gap-1.5 truncate">
                <span class="font-bold text-fg">{{ w.holderName }}</span>
                <span class="font-mono">{{ w.accountNo }}</span>
              </div>
              <span class="text-n48 shrink-0">{{ accountTypeLabel(w.accountType) }}</span>
            </div>

            <!-- 驳回原因 -->
            <div v-if="w.status === 'rejected' && w.rejectReason" class="text-xs text-red-500 font-medium bg-red-500/10 rounded-md p-2">
              <span class="font-bold">{{ $t('agent.rejectReasonLabel') }}:</span> {{ w.rejectReason }}
            </div>

            <!-- 打款失败原因 -->
            <div v-if="w.status === 'payout_failed' && w.failureReason" class="text-xs text-red-500 font-medium bg-red-500/10 rounded-md p-2">
              <span class="font-bold">{{ $t('agent.failureReasonLabel') }}:</span> {{ w.failureReason }}
            </div>

            <!-- 打款日期 -->
            <div v-if="w.status === 'paid' && w.paidDate" class="text-xs text-emerald-500 font-medium">
              {{ $t('agent.paidDateLabel') }}: {{ w.paidDate }}
            </div>
          </li>
        </ul>

        <div v-else-if="withdrawalsLoading" class="skeleton h-32 rounded-md" />
        <div v-else class="card px-4 py-10 text-center text-sm font-medium text-n56">
          {{ $t('agent.emptyWithdrawals') }}
        </div>

        <div v-if="hasMoreWithdrawals" class="mt-4 flex justify-center">
          <button type="button" class="btn btn--sm" :disabled="withdrawalsLoading" @click="loadMoreWithdrawals">
            {{ $t('common.viewMore') }}
          </button>
        </div>
      </template>

      <!-- Tab 3: 代理订单 -->
      <GrowthCommissionList v-else-if="activeTab === 'orders'" :list="orders" />

      <!-- Tab 4: 我的团队 -->
      <template v-else-if="activeTab === 'team' && isFirstTier">
        <ul v-if="team.length" class="card divide-y divide-n8">
          <li v-for="(m, i) in team" :key="i" class="flex items-center gap-3 px-4 py-3">
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <span class="truncate text-sm font-bold text-fg">{{ m.nickname || '—' }}</span>
                <span class="badge" :class="m.status === 'active' ? 'badge--green' : m.status === 'frozen' ? 'badge--red' : 'badge--neutral'">{{ statusLabel(m.status) }}</span>
              </div>
              <div class="mt-0.5 text-xs font-medium text-n56">{{ $t('agent.joinedAt', { date: formatDateTime(m.joinedAt, false) }) }}</div>
            </div>
            <div class="shrink-0 text-right">
              <div class="text-sm font-black tabular-nums text-accent">{{ formatMoney(m.overrideAmount, m.currency || 'USD') }}</div>
              <div class="mt-0.5 text-xs font-medium text-n56">{{ $t('agent.overrideAmount') }}</div>
            </div>
          </li>
        </ul>
        <div v-else-if="teamLoading" class="skeleton h-32 rounded-md" />
        <div v-else class="card px-4 py-10 text-center text-sm font-medium text-n56">{{ $t('agent.teamEmpty') }}</div>
        <div v-if="hasMoreTeam" class="mt-4 flex justify-center">
          <button type="button" class="btn btn--sm" :disabled="teamLoading" @click="loadMoreTeam">{{ $t('common.viewMore') }}</button>
        </div>
      </template>

      <!-- 提现弹窗 -->
      <AgentWithdrawModal v-model="showWithdrawModal" :vm="vm" />

      <!-- 收款账户管理弹窗 -->
      <AgentPayoutAccountModal v-model="showPayoutAccountsModal" :vm="vm" />
    </template>

    <!-- ===== Apply ===== -->
    <template v-else-if="agent">
      <section class="card mb-5 p-5">
        <div class="flex items-center gap-4">
          <div class="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">
            <UIcon name="i-lucide-handshake" class="size-6" />
          </div>
          <div class="h-card min-w-0 text-fg">{{ $t('agent.introTitle') }}</div>
        </div>
        <ul class="mt-4 list-disc space-y-1.5 pl-5 text-xs font-medium leading-5 text-n56">
          <li>{{ $t('agent.intro.commission') }}</li>
          <li>{{ $t('agent.intro.settle') }}</li>
          <li>{{ $t('agent.intro.review') }}</li>
        </ul>
      </section>

      <!-- Latest application -->
      <div v-if="applicationPending" class="card mb-5 flex items-start gap-3 p-5">
        <UIcon name="i-lucide-clock" class="mt-0.5 size-5 shrink-0 text-yellow" />
        <div class="min-w-0">
          <div class="text-sm font-bold text-fg">{{ $t('agent.pendingTitle') }}</div>
          <div class="mt-0.5 text-xs font-medium text-n56">{{ $t('agent.submittedAt', { date: formatDateTime(latestApplication?.createdAt) }) }}</div>
        </div>
      </div>
      <div v-else-if="latestApplication?.status === 'rejected'" class="card mb-5 flex items-start gap-3 p-5">
        <UIcon name="i-lucide-circle-x" class="mt-0.5 size-5 shrink-0 text-red-hover" />
        <div class="min-w-0">
          <div class="text-sm font-bold text-fg">{{ $t('agent.rejectedTitle') }}</div>
          <div v-if="latestApplication.rejectReason" class="mt-1 whitespace-pre-line text-xs font-medium text-n72">
            {{ $t('agent.rejectReason', { reason: latestApplication.rejectReason }) }}
          </div>
          <div class="mt-1 text-xs font-medium text-n56">{{ $t('agent.reapplyHint') }}</div>
        </div>
      </div>

      <!-- Form -->
      <section v-if="!applicationPending" class="card p-5">
        <div v-if="emailNotVerified" class="surface mb-4 flex flex-wrap items-center gap-2 p-3 text-sm font-medium text-n72">
          <UIcon name="i-lucide-mail-warning" class="size-4 shrink-0" />
          <span class="min-w-0 flex-1">{{ $t('agent.emailNotVerified') }}</span>
          <NuxtLink :to="storeContext.path('/verify-email')" class="btn btn--tonal btn--sm no-underline">{{ $t('agent.gotoVerifyEmail') }}</NuxtLink>
        </div>

        <label class="label" for="agent-recruit-code">{{ $t('agent.recruitCode') }}</label>
        <input
          id="agent-recruit-code"
          v-model="form.recruitCode"
          type="text"
          class="field"
          maxlength="32"
          autocomplete="off"
          :placeholder="$t('agent.recruitCodePlaceholder')"
        >

        <label class="label mt-4" for="agent-remark">{{ $t('agent.remark') }}</label>
        <textarea
          id="agent-remark"
          v-model="form.remark"
          class="field field--textarea"
          maxlength="500"
          :placeholder="$t('agent.remarkPlaceholder')"
        />

        <button type="button" class="btn btn--filled btn--lg mt-5 w-full" :disabled="submitting" @click="apply">
          <UIcon v-if="submitting" name="i-lucide-loader-circle" class="size-4 animate-spin" />
          {{ submitting ? $t('common.submitting') : $t('agent.submit') }}
        </button>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { AgentPageVM } from '~/composables/useAgentPage'
import { formatDateTime, formatMoney } from '~/utils/money'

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
