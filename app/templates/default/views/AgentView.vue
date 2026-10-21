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
      <section class="card mb-5 p-5">
        <div class="flex items-center gap-4">
          <div class="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">
            <UIcon name="i-lucide-handshake" class="size-6" />
          </div>
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <span class="h-card text-fg">{{ $t(`agent.tier${agent.tier === 1 ? 1 : 2}`) }}</span>
              <span class="badge" :class="agent.status === 'active' ? 'badge--green' : 'badge--red'">{{ statusLabel(agent.status) }}</span>
            </div>
            <div class="mt-0.5 text-sm text-n56">
              {{ $t('agent.customerCount') }}
              <span class="font-bold tabular-nums text-fg">{{ agent.customerCount || 0 }}</span>
            </div>
          </div>
        </div>

        <div v-if="agent.status === 'frozen'" class="surface mt-4 flex items-start gap-2 p-3 text-xs font-medium text-n72">
          <UIcon name="i-lucide-shield-alert" class="mt-px size-4 shrink-0" />
          {{ $t('agent.frozenNotice') }}
        </div>

        <div class="mt-5 grid grid-cols-2 gap-4">
          <div>
            <div class="text-xs font-bold text-n56">{{ $t('growth.pendingAmount') }}</div>
            <div class="mt-1 text-xl font-black tabular-nums text-fg">{{ formatMoney(agent.pendingAmount, agent.currency || 'USD') }}</div>
          </div>
          <div>
            <div class="text-xs font-bold text-n56">{{ $t('growth.creditedAmount') }}</div>
            <div class="mt-1 text-xl font-black tabular-nums text-accent">{{ formatMoney(agent.creditedAmount, agent.currency || 'USD') }}</div>
          </div>
        </div>
        <p class="mt-3 text-xs font-medium text-n56">{{ $t('growth.balanceNote') }}</p>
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

      <GrowthCommissionList v-if="activeTab === 'commissions'" :list="commissions" />
      <GrowthCommissionList v-else-if="activeTab === 'orders'" :list="orders" />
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
  loading, error, agent, isAgent, isFirstTier, latestApplication, applicationPending,
  form, submitting, emailNotVerified, apply,
  inviteUrl, recruitUrl, activeTab, commissions, orders,
  team, teamLoading, hasMoreTeam, loadMoreTeam, fetchAgent,
} = toRefs(props.vm)

const { t, te } = useI18n()
const storeContext = useStoreContext()

const tabs = computed(() => [
  { key: 'commissions' as const, label: t('agent.tabCommissions') },
  { key: 'orders' as const, label: t('agent.tabOrders') },
  ...(isFirstTier.value ? [{ key: 'team' as const, label: t('agent.tabTeam') }] : []),
])

function statusLabel(status: string): string {
  const key = `agent.status.${status}`
  return te(key) ? t(key) : status
}
</script>
