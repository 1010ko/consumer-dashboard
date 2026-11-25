<template>
  <div>
    <ArcadePageHead :title="$t('balance.title')" back="/profile" />

    <!-- 加载中 -->
    <div v-if="loading" class="flex flex-col gap-4">
      <div class="skeleton h-36 rounded-xl" />
      <div class="skeleton h-10 w-72 rounded-full" />
      <div class="skeleton h-64 rounded-xl" />
    </div>

    <!-- 出错 -->
    <div v-else-if="error" class="ac-panel flex flex-col items-center justify-center px-4 py-16 text-center">
      <span class="ac-status ac-status--error mb-3 h-12 w-12"><UIcon name="i-lucide-circle-alert" style="width: 24px; height: 24px" /></span>
      <div class="text-sm font-bold">{{ error }}</div>
      <button type="button" class="ac-btn ac-btn--primary ac-btn--sm mt-5" @click="fetchData">{{ $t('balance.reload') }}</button>
    </div>

    <div v-else class="flex flex-col gap-6">
      <!-- 余额卡：紫色渐变 + 充值按钮 -->
      <section class="ac-panel overflow-hidden">
        <div class="flex flex-col gap-5 px-5 py-6 tab:flex-row tab:items-center tab:justify-between tab:px-6" style="background: linear-gradient(120deg, #6242fc 0%, #8b3dd9 100%); color: #fff">
          <div class="min-w-0">
            <div class="flex items-center gap-1.5 text-sm" style="color: rgb(255 255 255 / 0.82)">
              <UIcon name="i-lucide-wallet" style="width: 16px; height: 16px" />
              {{ $t('balance.title') }}
            </div>
            <div class="mt-1 text-[32px] font-bold leading-10 tabular-nums tab:text-[40px] tab:leading-[48px]" data-testid="balance-amount">
              {{ formatMoney(balanceAmount, currency) }}
            </div>
            <div v-if="currency !== 'USD' && totalAmountUsd && totalAmountUsd !== '0'" class="mt-1 text-xs tabular-nums" style="color: rgb(255 255 255 / 0.75)">
              {{ $t('balance.approxUsd', { total: formatMoney(totalAmountUsd, 'USD') }) }}
            </div>
          </div>
          <button type="button" class="ac-btn w-full shrink-0 bg-white tab:w-auto" style="color: #6242fc" @click="openRechargeModal">
            <UIcon name="i-lucide-plus" style="width: 18px; height: 18px" />
            {{ $t('balance.recharge') }}
          </button>
        </div>

        <!-- 其他店铺的钱包 -->
        <div v-if="otherWallets && otherWallets.length" class="flex flex-col gap-2 px-5 py-4 tab:px-6">
          <div class="ac-muted text-xs">{{ $t('balance.otherWallets') }}</div>
          <div class="grid grid-cols-1 gap-2 tab:grid-cols-2">
            <div v-for="w in otherWallets" :key="w.storeId" class="flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm" style="background: #f6f3ff">
              <span class="truncate">{{ w.storeName }} ({{ w.region }})</span>
              <span class="shrink-0 font-bold tabular-nums">{{ formatMoney(w.balanceAmount, w.currency) }}</span>
            </div>
          </div>
        </div>
      </section>

      <!-- 收支明细 -->
      <section>
        <h2 class="mb-3 text-lg font-bold text-fg">{{ $t('balance.txHistory') }}</h2>

        <!-- 胶囊标签：选中紫色实心 -->
        <div class="no-scrollbar -mx-4 mb-3 overflow-x-auto px-4 tab:mx-0 tab:px-0">
          <div class="flex gap-2">
            <button
              v-for="tab in txTabs"
              :key="tab.key"
              type="button"
              class="h-9 shrink-0 whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-colors duration-150"
              :class="txFilter === tab.key ? 'bg-accent text-white' : 'bg-white/10 text-fg hover:bg-white/15'"
              :aria-pressed="txFilter === tab.key"
              @click="switchTxFilter(tab.key)"
            >
              {{ tab.label }}
            </button>
          </div>
        </div>

        <div v-if="txLoading" class="ac-panel divide-y divide-[color:var(--ac-step-line)]">
          <div v-for="i in 4" :key="i" class="flex items-center gap-3 px-4 py-3.5">
            <div class="h-10 w-10 animate-pulse rounded-full" style="background: #f1edf5" />
            <div class="flex-1">
              <div class="h-4 w-32 animate-pulse rounded" style="background: #f1edf5" />
              <div class="mt-1.5 h-3 w-44 animate-pulse rounded" style="background: #f1edf5" />
            </div>
            <div class="h-4 w-16 animate-pulse rounded" style="background: #f1edf5" />
          </div>
        </div>

        <div v-else-if="txList.length" class="ac-panel divide-y divide-[color:var(--ac-step-line)]">
          <div v-for="tx in txList" :key="tx.id" class="flex items-center gap-3 px-4 py-3.5 tab:px-5">
            <span
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
              :style="isIncome(tx) ? 'background: #dcfce7; color: #15803d' : 'background: #f1edff; color: #6242fc'"
            >
              <UIcon :name="isIncome(tx) ? 'i-lucide-arrow-down-left' : 'i-lucide-arrow-up-right'" style="width: 20px; height: 20px" />
            </span>
            <div class="min-w-0 flex-1">
              <div class="truncate text-sm font-semibold">{{ bizTypeLabel(tx.bizType) }}</div>
              <div class="ac-muted truncate text-xs">
                <span v-if="tx.relatedNo" class="font-mono">{{ tx.relatedNo }}</span>
                <span v-if="tx.relatedNo"> · </span>
                <span>{{ formatDateTime(tx.createdAt) }}</span>
              </div>
            </div>
            <div class="shrink-0 text-right">
              <div class="font-bold tabular-nums" :style="{ color: isIncome(tx) ? '#15803d' : 'var(--ac-step-ink)' }">
                {{ isIncome(tx) ? '+' : '-' }}{{ formatMoney(tx.amount, tx.currency || currency) }}
              </div>
              <div class="ac-muted text-xs tabular-nums">
                {{ $t('balance.balanceAfter') }} {{ formatMoney(tx.balanceAfter, tx.currency || currency) }}
              </div>
            </div>
          </div>
        </div>

        <div v-else class="ac-panel flex flex-col items-center justify-center px-4 py-14 text-center">
          <span class="mb-3 flex h-14 w-14 items-center justify-center rounded-full" style="background: #f1edff; color: #6242fc">
            <UIcon name="i-lucide-receipt" style="width: 26px; height: 26px" />
          </span>
          <div class="text-sm font-semibold">{{ $t('balance.noTxRecords') }}</div>
        </div>
      </section>
    </div>

    <!-- 充值弹窗 -->
    <UModal v-model:open="showRechargeModal" :title="$t('balance.rechargeModalTitle')" :ui="{ content: 'max-w-lg' }">
      <template #body>
        <!-- 等待支付 -->
        <div v-if="rechargeStage === 'polling'" class="flex flex-col items-center py-10 text-center">
          <UIcon name="i-lucide-loader-circle" class="mb-4 animate-spin text-accent" style="width: 32px; height: 32px" />
          <div class="text-sm font-semibold text-fg">{{ $t('balance.waitingPayment') }}</div>
          <div class="mt-1 text-xs text-n56">
            {{ $t('balance.rechargeNo') }} <span class="font-mono">{{ rechargeResult.orderNo }}</span>
          </div>
        </div>

        <!-- 成功 -->
        <div v-else-if="rechargeStage === 'success'" class="flex flex-col items-center py-4 text-center">
          <span class="ac-status ac-status--ok mb-4 h-14 w-14">
            <UIcon name="i-lucide-check" style="width: 28px; height: 28px" />
          </span>
          <div class="text-base font-bold text-fg">{{ $t('balance.rechargeSuccess') }}</div>
          <div class="mt-1 text-2xl font-bold tabular-nums text-green">
            +{{ formatMoney(rechargeResult.creditedAmount, currency) }}
          </div>

          <div class="mt-5 flex w-full flex-col gap-2 rounded-xl p-4 text-left text-sm" style="background: rgb(255 255 255 / 0.06)">
            <div class="flex justify-between gap-4">
              <span class="text-n56">{{ $t('balance.rechargeNo') }}</span>
              <span class="font-mono text-fg">{{ rechargeResult.orderNo }}</span>
            </div>
            <div v-if="rechargeResult.payMethodName" class="flex justify-between gap-4">
              <span class="text-n56">{{ $t('balance.payMethod') }}</span>
              <span class="text-fg">{{ rechargeResult.payMethodName }}</span>
            </div>
            <div class="flex justify-between gap-4">
              <span class="text-n56">{{ $t('balance.payAmount') }}</span>
              <span class="tabular-nums text-fg">{{ formatMoney(rechargeResult.chargedAmount || rechargeResult.payAmount, rechargeResult.payCurrency) }}</span>
            </div>
            <div class="flex justify-between gap-4">
              <span class="text-n56">{{ $t('balance.feeAmount') }}</span>
              <span class="tabular-nums text-fg">{{ formatMoney(rechargeResult.feeAmount || '0', rechargeResult.payCurrency) }}</span>
            </div>
            <div class="divider" />
            <div class="flex justify-between gap-4">
              <span class="text-n56">{{ $t('balance.creditedAmount') }}</span>
              <span class="font-bold tabular-nums text-fg">{{ formatMoney(rechargeResult.creditedAmount, currency) }}</span>
            </div>
          </div>
        </div>

        <!-- 失败 -->
        <div v-else-if="rechargeStage === 'failed'" class="flex flex-col items-center py-6 text-center">
          <span class="ac-status ac-status--error mb-4 h-14 w-14">
            <UIcon name="i-lucide-x" style="width: 28px; height: 28px" />
          </span>
          <div class="text-base font-bold text-fg">{{ $t('balance.paymentFailed') }}</div>
          <div class="mt-1 text-xs text-n56">
            {{ $t('balance.rechargeNo') }} <span class="font-mono">{{ rechargeResult.orderNo }}</span>
          </div>
        </div>

        <!-- 充值表单 -->
        <div v-else class="flex flex-col gap-5">
          <!-- 金额：Codashop 式面额卡（上白下浅色价格区，选中紫色描边） -->
          <div>
            <div class="label">{{ $t('balance.selectRechargeAmount') }}</div>
            <div class="grid grid-cols-3 gap-2">
              <button
                v-for="amt in presets"
                :key="amt"
                type="button"
                class="ac-sku"
                :aria-pressed="selectedAmount === amt && !customAmountInput"
                @click="selectPresetAmount(amt)"
              >
                <span class="ac-sku__name py-3 text-center tabular-nums">{{ formatMoney(amt, currency) }}</span>
              </button>
            </div>
            <div class="field mt-2 flex items-center gap-2">
              <span class="pointer-events-none shrink-0 select-none text-sm font-semibold text-n56">{{ currencySymbol }}</span>
              <input
                v-model="customAmountInput"
                type="number"
                inputmode="decimal"
                min="1"
                step="any"
                class="min-w-0 flex-1 border-none bg-transparent p-0 text-sm tabular-nums text-fg outline-none ring-0 placeholder:text-n56 focus:outline-none focus:ring-0"
                :placeholder="$t('balance.customAmountPlaceholder')"
                :aria-label="$t('balance.customAmountPlaceholder')"
                @input="handleCustomInput"
              />
            </div>
            <div class="mt-1.5 text-xs text-n56">
              {{ $t('balance.minAmountTip', { amount: formatMoney(minAmount, currency) }) }}
            </div>
          </div>

          <!-- 支付国家：默认商城所属国家，换国家重拉支付方式与扣款币种 -->
          <div v-if="rechargeCountries.length">
            <label class="label" for="recharge-country">{{ $t('balance.selectRegionTitle') }}</label>
            <div class="relative">
              <select id="recharge-country" v-model="selectedCountry" class="field appearance-none pr-10" @change="onCountryChange">
                <option v-for="c in rechargeCountries" :key="c.code" :value="c.code">{{ c.name }} · {{ c.payCurrency }}</option>
              </select>
              <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-n56" style="width: 16px; height: 16px" />
            </div>
          </div>

          <!-- 支付方式：单选列表 -->
          <div>
            <div class="label">{{ $t('balance.selectPaymentChannel') }}</div>
            <div v-if="payMethodLoading" class="flex flex-col gap-2">
              <div v-for="i in 2" :key="i" class="skeleton h-16 rounded-xl" />
            </div>
            <div v-else-if="currentPaymentMethods.length" class="flex flex-col gap-2" role="radiogroup" :aria-label="$t('balance.selectPaymentChannel')">
              <button
                v-for="pm in currentPaymentMethods"
                :key="pm.methodCode"
                type="button"
                role="radio"
                :aria-checked="selectedPaymentMethod === pm.methodCode"
                class="flex items-center gap-3 rounded-xl p-3 text-left ring-inset transition-colors duration-150"
                :class="selectedPaymentMethod === pm.methodCode ? 'bg-accent-16 ring-2 ring-accent' : 'bg-white/5 ring-1 ring-white/10 hover:bg-white/10'"
                @click="selectedPaymentMethod = pm.methodCode"
              >
                <span class="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white" style="color: #6242fc">
                  <img v-if="pm.icon?.url" :src="pm.icon.url" alt="" class="h-6 w-6 object-contain" />
                  <UIcon v-else :name="payMethodIcon(pm.methodCode)" style="width: 20px; height: 20px" />
                </span>
                <span class="flex-1 truncate text-sm font-semibold text-fg">{{ pm.name || payMethodLabel(pm.methodCode) }}</span>
                <span class="badge badge--neutral">{{ pm.payCurrency }}</span>
                <span v-if="Number(pm.feeRateBps || 0) > 0" class="badge badge--neutral">
                  +{{ Number(pm.feeRateBps) / 100 }}% {{ $t('balance.fee') }}
                </span>
                <UIcon
                  :name="selectedPaymentMethod === pm.methodCode ? 'i-lucide-circle-check' : 'i-lucide-circle'"
                  class="shrink-0"
                  :class="selectedPaymentMethod === pm.methodCode ? 'text-accent-hover' : 'text-n32'"
                  style="width: 20px; height: 20px"
                />
              </button>
            </div>
            <div v-else class="rounded-xl px-4 py-6 text-center text-sm text-n56" style="background: rgb(255 255 255 / 0.06)">
              {{ $t('balance.noPayMethods') }}
            </div>
          </div>

          <!-- 汇总 -->
          <div class="flex flex-col gap-2 rounded-xl p-4 text-sm" style="background: rgb(255 255 255 / 0.06)">
            <div class="flex justify-between gap-4">
              <span class="text-n56">{{ $t('balance.creditedAmount') }}</span>
              <span class="tabular-nums text-fg">{{ formatMoney(finalAmountMinor, currency) }}</span>
            </div>
            <div class="flex justify-between gap-4">
              <span class="text-n56">
                {{ $t('balance.feeAmount') }}
                <template v-if="Number(selectedMethod?.feeRateBps || 0) > 0">({{ feeRatePercent }})</template>
              </span>
              <span class="tabular-nums text-fg">
                {{ estimatedFeeAmountMinor > 0 ? `+${estimatedFeeAmount}` : estimatedFeeAmount }}
              </span>
            </div>
            <div v-if="payCurrency !== currency" class="flex justify-between gap-4">
              <span class="text-n56">{{ $t('balance.fxRate') }}</span>
              <span class="tabular-nums text-fg">
                {{ fxRate ? `1 ${currency} ≈ ${fxRate.toFixed(4)} ${payCurrency}` : '—' }}
              </span>
            </div>
            <div class="divider" />
            <div class="flex items-baseline justify-between gap-4">
              <span class="text-n56">{{ $t('balance.payAmount') }}</span>
              <span class="text-xl font-bold tabular-nums" style="color: var(--ac-price)">{{ estimatedPayAmount }}</span>
            </div>
          </div>
        </div>
      </template>

      <template #footer>
        <template v-if="rechargeStage === 'form'">
          <button
            type="button"
            class="ac-btn ac-btn--primary w-full"
            :disabled="submitting || !selectedPaymentMethod || finalUsdMinor <= 0"
            @click="submitRecharge"
          >
            <UIcon v-if="submitting" name="i-lucide-loader-circle" class="animate-spin" style="width: 18px; height: 18px" />
            {{ $t('balance.confirmPay') }}
          </button>
        </template>
        <template v-else-if="rechargeStage === 'failed'">
          <button type="button" class="ac-btn ac-btn--ghost flex-1" @click="showRechargeModal = false">{{ $t('common.close') }}</button>
          <button type="button" class="ac-btn ac-btn--primary flex-1" @click="rechargeStage = 'form'">{{ $t('common.retry') }}</button>
        </template>
        <template v-else-if="rechargeStage === 'success'">
          <button type="button" class="ac-btn ac-btn--primary w-full" @click="showRechargeModal = false">{{ $t('balance.doneAndClose') }}</button>
        </template>
        <template v-else>
          <button type="button" class="ac-btn ac-btn--ghost w-full" @click="showRechargeModal = false">{{ $t('common.close') }}</button>
        </template>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import type { BalancePageVM } from '~/composables/useBalancePage'
import ArcadePageHead from '../components/ArcadePageHead.vue'

const props = defineProps<{ vm: BalancePageVM }>()
const {
  loading, error, balanceAmount, currency, otherWallets, totalAmountUsd, presets, minAmount, rechargeCountries, selectedCountry,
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
