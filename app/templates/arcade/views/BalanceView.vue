<template>
  <div>
    <PageHeader :title="$t('balance.title')" back="/profile" />

    <!-- Loading -->
    <div v-if="loading" class="flex flex-col gap-6">
      <div class="skeleton h-32 rounded-xl" />
      <div class="skeleton h-10 w-72" />
      <div class="skeleton h-64 rounded-xl" />
    </div>

    <!-- Error -->
    <div v-else-if="error" class="card flex flex-col items-center justify-center px-4 py-16 text-center">
      <UIcon name="i-lucide-circle-alert" class="mb-3 size-8 text-n32" />
      <div class="text-sm font-bold text-fg">{{ error }}</div>
      <button class="btn btn--tonal btn--sm mt-5" @click="fetchData">{{ $t('balance.reload') }}</button>
    </div>

    <div v-else class="flex flex-col gap-8">
      <!-- Balance -->
      <section class="card flex flex-col gap-4 p-5 tab:p-6">
        <div class="grid items-center gap-6 tab:grid-cols-[1fr_auto]">
          <div class="min-w-0">
            <div class="text-xs font-bold text-n56">{{ $t('balance.title') }}</div>
            <div class="mt-1 text-4xl font-extrabold tabular-nums tracking-tighter text-fg" data-testid="balance-amount">
              {{ formatMoney(balanceAmount, currency) }}
            </div>
            <div v-if="currency !== 'USD' && totalAmountUsd && totalAmountUsd !== '0'" class="mt-1 text-xs text-n56 tabular-nums">
              {{ $t('balance.approxUsd', { total: formatMoney(totalAmountUsd, 'USD') }) }}
            </div>
          </div>
          <button class="btn btn--filled btn--lg w-full tab:w-auto" @click="openRechargeModal">
            <UIcon name="i-lucide-plus" class="size-5" />
            {{ $t('balance.recharge') }}
          </button>
        </div>

        <!-- Wallets in other stores (if any) -->
        <div v-if="otherWallets && otherWallets.length" class="mt-2 flex flex-col gap-2 pt-4 border-t border-n8">
          <div class="text-xs font-semibold text-n56">{{ $t('balance.otherWallets') }}</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div v-for="w in otherWallets" :key="w.storeId" class="flex items-center justify-between rounded-lg bg-n4 px-3 py-2 text-xs">
              <span class="font-medium text-fg truncate">{{ w.storeName }} ({{ w.region }})</span>
              <span class="font-bold tabular-nums text-fg shrink-0">{{ formatMoney(w.balanceAmount, w.currency) }}</span>
            </div>
          </div>
        </div>
      </section>

      <!-- Transactions -->
      <section>
        <SectionHeading :title="$t('balance.txHistory')" />

        <div class="no-scrollbar -mx-4 mb-4 overflow-x-auto px-4 tab:mx-0 tab:px-0">
          <div class="tabs">
            <button
              v-for="tab in txTabs"
              :key="tab.key"
              class="tab"
              :class="{ 'tab--active': txFilter === tab.key }"
              @click="switchTxFilter(tab.key)"
            >
              {{ tab.label }}
            </button>
          </div>
        </div>

        <div v-if="txLoading" class="card divide-y divide-n8">
          <div v-for="i in 4" :key="i" class="flex items-center gap-3 px-4 py-3">
            <div class="skeleton h-10 w-10" />
            <div class="flex-1">
              <div class="skeleton h-4 w-32" />
              <div class="skeleton mt-1.5 h-3 w-44" />
            </div>
            <div class="skeleton h-4 w-16" />
          </div>
        </div>

        <div v-else-if="txList.length" class="card divide-y divide-n8">
          <div v-for="tx in txList" :key="tx.id" class="flex items-center gap-3 px-4 py-3">
            <span
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-n8"
              :class="isIncome(tx) ? 'text-green' : 'text-n72'"
            >
              <UIcon :name="isIncome(tx) ? 'i-lucide-arrow-down-left' : 'i-lucide-arrow-up-right'" class="size-5" />
            </span>
            <div class="min-w-0 flex-1">
              <div class="truncate text-sm font-bold text-fg">{{ bizTypeLabel(tx.bizType) }}</div>
              <div class="truncate text-xs text-n56">
                <span v-if="tx.relatedNo" class="font-mono">{{ tx.relatedNo }}</span>
                <span v-if="tx.relatedNo"> · </span>
                <span>{{ formatDateTime(tx.createdAt) }}</span>
              </div>
            </div>
            <div class="shrink-0 text-right">
              <div
                class="font-extrabold tabular-nums tracking-tight"
                :class="isIncome(tx) ? 'text-green' : 'text-fg'"
              >
                {{ isIncome(tx) ? '+' : '-' }}{{ formatMoney(tx.amount, tx.currency || currency) }}
              </div>
              <div class="text-xs text-n56 tabular-nums">
                {{ $t('balance.balanceAfter') }} {{ formatMoney(tx.balanceAfter, tx.currency || currency) }}
              </div>
            </div>
          </div>
        </div>

        <div v-else class="card flex flex-col items-center justify-center px-4 py-12 text-center">
          <UIcon name="i-lucide-receipt" class="mb-3 size-8 text-n32" />
          <div class="text-sm font-bold text-fg">{{ $t('balance.noTxRecords') }}</div>
        </div>
      </section>

    </div>

    <!-- Recharge modal -->
    <UModal v-model:open="showRechargeModal" :title="$t('balance.rechargeModalTitle')" :ui="{ content: 'max-w-lg' }">
      <template #body>
        <!-- Waiting for payment -->
        <div v-if="rechargeStage === 'polling'" class="flex flex-col items-center py-10 text-center">
          <UIcon name="i-lucide-loader-circle" class="mb-4 size-8 animate-spin text-accent" />
          <div class="text-sm font-bold text-fg">{{ $t('balance.waitingPayment') }}</div>
          <div class="mt-1 text-xs font-semibold text-n56">
            {{ $t('balance.rechargeNo') }} <span class="font-mono">{{ rechargeResult.orderNo }}</span>
          </div>
        </div>

        <!-- Success -->
        <div v-else-if="rechargeStage === 'success'" class="flex flex-col items-center py-4 text-center">
          <span class="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-16 text-green">
            <UIcon name="i-lucide-check" class="size-7" />
          </span>
          <div class="text-base font-extrabold tracking-tight text-fg">{{ $t('balance.rechargeSuccess') }}</div>
          <div class="mt-1 text-2xl font-extrabold tabular-nums tracking-tighter text-green">
            +{{ formatMoney(rechargeResult.creditedAmount, currency) }}
          </div>

          <div class="surface mt-5 flex w-full flex-col gap-2 p-4 text-left text-sm">
            <div class="flex justify-between gap-4">
              <span class="text-n56">{{ $t('balance.rechargeNo') }}</span>
              <span class="font-mono font-semibold text-fg">{{ rechargeResult.orderNo }}</span>
            </div>
            <div v-if="rechargeResult.payMethodName" class="flex justify-between gap-4">
              <span class="text-n56">{{ $t('balance.payMethod') }}</span>
              <span class="font-semibold text-fg">{{ rechargeResult.payMethodName }}</span>
            </div>
            <div class="flex justify-between gap-4">
              <span class="text-n56">{{ $t('balance.payAmount') }}</span>
              <span class="font-semibold tabular-nums text-fg">{{ formatMoney(rechargeResult.chargedAmount || rechargeResult.payAmount, rechargeResult.payCurrency) }}</span>
            </div>
            <div class="flex justify-between gap-4">
              <span class="text-n56">{{ $t('balance.feeAmount') }}</span>
              <span class="font-semibold tabular-nums text-fg">{{ formatMoney(rechargeResult.feeAmount || '0', rechargeResult.payCurrency) }}</span>
            </div>
            <div class="divider" />
            <div class="flex justify-between gap-4">
              <span class="text-n56">{{ $t('balance.creditedAmount') }}</span>
              <span class="font-extrabold tabular-nums text-fg">{{ formatMoney(rechargeResult.creditedAmount, currency) }}</span>
            </div>
          </div>
        </div>

        <!-- Failed -->
        <div v-else-if="rechargeStage === 'failed'" class="flex flex-col items-center py-6 text-center">
          <span class="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-16 text-red-hover">
            <UIcon name="i-lucide-x" class="size-7" />
          </span>
          <div class="text-base font-extrabold tracking-tight text-fg">{{ $t('balance.paymentFailed') }}</div>
          <div class="mt-1 text-xs font-semibold text-n56">
            {{ $t('balance.rechargeNo') }} <span class="font-mono">{{ rechargeResult.orderNo }}</span>
          </div>
        </div>

        <!-- Form -->
        <div v-else class="flex flex-col gap-5">
          <!-- Amount -->
          <div>
            <label class="label">{{ $t('balance.selectRechargeAmount') }}</label>
            <div class="grid grid-cols-3 gap-2">
              <button
                v-for="amt in presets"
                :key="amt"
                type="button"
                class="rounded-xl py-3 text-sm font-bold tabular-nums ring-1 ring-inset transition-colors duration-150"
                :class="selectedAmount === amt && !customAmountInput
                  ? 'bg-accent-16 text-accent ring-accent-56'
                  : 'bg-n4 text-fg ring-n8 hover:bg-n8'"
                @click="selectPresetAmount(amt)"
              >
                {{ formatMoney(amt, currency) }}
              </button>
            </div>
            <div class="field mt-2 flex items-center gap-2 focus-within:bg-n12 focus-within:ring-n20">
              <span class="pointer-events-none shrink-0 select-none text-sm font-bold text-n56">{{ currencySymbol }}</span>
              <input
                v-model="customAmountInput"
                type="number"
                inputmode="decimal"
                min="1"
                step="any"
                class="min-w-0 flex-1 border-none bg-transparent p-0 text-sm font-medium tabular-nums text-fg outline-none ring-0 placeholder:text-n56 focus:outline-none focus:ring-0"
                :placeholder="$t('balance.customAmountPlaceholder')"
                :aria-label="$t('balance.customAmountPlaceholder')"
                @input="handleCustomInput"
              />
            </div>
            <div class="mt-1.5 text-xs font-semibold text-n56">
              {{ $t('balance.minAmountTip', { amount: formatMoney(minAmount, currency) }) }}
            </div>
          </div>

          <!-- Country -->
          <div>
            <label class="label" for="recharge-country">{{ $t('balance.selectRegionTitle') }}</label>
            <div class="relative">
              <select id="recharge-country" v-model="selectedCountry" class="field appearance-none pr-10" @change="onCountryChange">
                <option v-for="r in regionOptions" :key="r.code" :value="r.code">{{ r.name }} · {{ r.currency }}</option>
              </select>
              <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-n56" />
            </div>
          </div>

          <!-- Pay method -->
          <div>
            <label class="label">{{ $t('balance.selectPaymentChannel') }}</label>
            <div v-if="payMethodLoading" class="flex flex-col gap-2">
              <div v-for="i in 2" :key="i" class="skeleton h-16" />
            </div>
            <div v-else-if="currentPaymentMethods.length" class="flex flex-col gap-2">
              <button
                v-for="pm in currentPaymentMethods"
                :key="pm.methodCode"
                type="button"
                class="flex items-center gap-3 rounded-xl p-3 text-left ring-1 ring-inset transition-colors duration-150"
                :class="selectedPaymentMethod === pm.methodCode
                  ? 'bg-accent-16 ring-accent-56'
                  : 'bg-n4 ring-n8 hover:bg-n8'"
                @click="selectedPaymentMethod = pm.methodCode"
              >
                <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-n8 text-n72">
                  <img v-if="pm.icon?.url" :src="pm.icon.url" alt="" class="h-6 w-6 object-contain" />
                  <UIcon v-else :name="payMethodIcon(pm.methodCode)" class="size-5" />
                </span>
                <span
                  class="flex-1 truncate text-sm font-bold"
                  :class="selectedPaymentMethod === pm.methodCode ? 'text-accent' : 'text-fg'"
                >
                  {{ pm.name || payMethodLabel(pm.methodCode) }}
                </span>
                <span class="badge badge--neutral">{{ pm.payCurrency }}</span>
                <span v-if="Number(pm.feeRateBps || 0) > 0" class="badge badge--neutral">
                  +{{ Number(pm.feeRateBps) / 100 }}% {{ $t('balance.fee') }}
                </span>
                <UIcon
                  :name="selectedPaymentMethod === pm.methodCode ? 'i-lucide-circle-check' : 'i-lucide-circle'"
                  class="size-5 shrink-0"
                  :class="selectedPaymentMethod === pm.methodCode ? 'text-accent' : 'text-n32'"
                />
              </button>
            </div>
            <div v-else class="surface px-4 py-6 text-center text-sm font-semibold text-n56">
              {{ $t('balance.noPayMethods') }}
            </div>
          </div>

          <!-- Summary -->
          <div class="surface flex flex-col gap-2 p-4 text-sm">
            <div class="flex justify-between gap-4">
              <span class="text-n56">{{ $t('balance.creditedAmount') }}</span>
              <span class="font-semibold tabular-nums text-fg">{{ formatMoney(finalAmountMinor, currency) }}</span>
            </div>
            <div class="flex justify-between gap-4">
              <span class="text-n56">
                {{ $t('balance.feeAmount') }}
                <template v-if="Number(selectedMethod?.feeRateBps || 0) > 0">({{ feeRatePercent }})</template>
              </span>
              <span class="font-semibold tabular-nums text-fg">
                {{ estimatedFeeAmountMinor > 0 ? `+${estimatedFeeAmount}` : estimatedFeeAmount }}
              </span>
            </div>
            <div class="flex justify-between gap-4">
              <span class="text-n56">{{ $t('balance.payAmount') }}</span>
              <span class="font-extrabold tabular-nums text-fg">{{ estimatedPayAmount }}</span>
            </div>
            <div v-if="payCurrency !== currency" class="flex justify-between gap-4">
              <span class="text-n56">{{ $t('balance.fxRate') }}</span>
              <span class="font-semibold tabular-nums text-fg">
                {{ fxRate ? `1 ${currency} ≈ ${fxRate.toFixed(4)} ${payCurrency}` : '—' }}
              </span>
            </div>
          </div>
        </div>
      </template>

      <template #footer>
        <template v-if="rechargeStage === 'form'">
          <button
            class="btn btn--filled btn--lg w-full"
            :disabled="submitting || !selectedPaymentMethod || finalUsdMinor <= 0"
            @click="submitRecharge"
          >
            <UIcon v-if="submitting" name="i-lucide-loader-circle" class="size-5 animate-spin" />
            {{ $t('balance.confirmPay') }}
          </button>
        </template>
        <template v-else-if="rechargeStage === 'failed'">
          <button class="btn btn--tonal btn--md flex-1" @click="showRechargeModal = false">{{ $t('common.close') }}</button>
          <button class="btn btn--filled btn--md flex-1" @click="rechargeStage = 'form'">{{ $t('common.retry') }}</button>
        </template>
        <template v-else-if="rechargeStage === 'success'">
          <button class="btn btn--filled btn--md w-full" @click="showRechargeModal = false">{{ $t('balance.doneAndClose') }}</button>
        </template>
        <template v-else>
          <button class="btn btn--tonal btn--md w-full" @click="showRechargeModal = false">{{ $t('common.close') }}</button>
        </template>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import type { BalancePageVM } from '~/composables/useBalancePage'

const props = defineProps<{ vm: BalancePageVM }>()
const {
  loading, error, balanceAmount, frozenAmount, currency, otherWallets, totalAmountUsd, presets, minAmount, regionOptions, selectedCountry,
  payMethodLoading, selectedPaymentMethod, currentPaymentMethods, selectedMethod, payCurrency, fxRate, payMethodLabel,
  selectedAmount, customAmountInput, currencySymbol, finalAmountMinor, finalUsdMinor,
  estimatedPayAmount, estimatedFeeAmount, estimatedFeeAmountMinor, feeRatePercent, selectPresetAmount, handleCustomInput,
  showRechargeModal, rechargeStage, submitting, rechargeResult, onCountryChange, openRechargeModal, submitRecharge,
  txFilter, txLoading, txList, txTabs, bizTypeLabel, isIncome, switchTxFilter, fetchData,
} = toRefs(props.vm)

function payMethodIcon(code: string) {
  const c = code.toLowerCase()
  if (c === 'card' || c === 'stripe') return 'i-lucide-credit-card'
  if (c === 'applepay' || c === 'googlepay' || c.includes('pay')) return 'i-lucide-smartphone'
  return 'i-lucide-wallet'
}
</script>
