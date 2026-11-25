<template>
  <div>
    <MarketPageHead :title="$t('balance.title')" />

    <!-- Loading -->
    <div v-if="loading" class="flex flex-col gap-4">
      <div class="skeleton h-40 rounded-lg" />
      <div class="skeleton h-10 w-72 rounded-md" />
      <div class="skeleton h-64 rounded-lg" />
    </div>

    <!-- Error -->
    <div v-else-if="error" class="card flex flex-col items-center justify-center px-4 py-16 text-center">
      <span class="mk-status mk-status--error mb-4 h-14 w-14"><UIcon name="i-lucide-circle-alert" style="width: 26px; height: 26px" /></span>
      <div class="text-base font-semibold text-fg">{{ error }}</div>
      <button type="button" class="btn btn--outline btn--sm mt-5 h-10 rounded-lg px-5 desk:h-8" @click="fetchData">{{ $t('balance.reload') }}</button>
    </div>

    <div v-else class="mk-stagger flex flex-col gap-6">
      <!-- 余额卡：柔光底 + 大号金额 + 充值 -->
      <section class="card overflow-hidden">
        <div class="flex flex-col gap-5 p-5 tab:flex-row tab:items-center tab:justify-between desk:p-6" style="background: var(--mk-grad-soft)">
          <div class="flex min-w-0 items-center gap-4">
            <span class="mk-grad-badge h-12 w-12 desk:h-14 desk:w-14"><UIcon name="i-lucide-wallet" style="width: 24px; height: 24px" /></span>
            <div class="min-w-0">
              <div class="text-sm text-n72">{{ $t('balance.title') }}</div>
              <div class="mk-price mt-0.5 text-[32px] leading-10 desk:text-[40px] desk:leading-[48px]" data-testid="balance-amount">
                {{ formatMoney(balanceAmount, currency) }}
              </div>
              <div v-if="currency !== 'USD' && totalAmountUsd && totalAmountUsd !== '0'" class="mt-0.5 text-[13px] tabular-nums text-n56">
                {{ $t('balance.approxUsd', { total: formatMoney(totalAmountUsd, 'USD') }) }}
              </div>
            </div>
          </div>
          <button type="button" class="btn btn--filled btn--md h-11 w-full shrink-0 rounded-lg px-6 tab:w-auto" @click="openRechargeModal">
            <UIcon name="i-lucide-plus" class="size-5" />
            {{ $t('balance.recharge') }}
          </button>
        </div>

        <!-- 其他店铺钱包 -->
        <div v-if="otherWallets && otherWallets.length" class="border-t border-n8 px-5 py-4 desk:px-6">
          <div class="text-[13px] text-n56">{{ $t('balance.otherWallets') }}</div>
          <div class="mt-2 grid grid-cols-1 gap-2 tab:grid-cols-2 desk:grid-cols-3">
            <div v-for="w in otherWallets" :key="w.storeId" class="flex items-center justify-between gap-3 rounded-lg bg-n2 px-3 py-2.5 text-sm ring-1 ring-inset ring-n8">
              <span class="truncate text-n72">{{ w.storeName }} ({{ w.region }})</span>
              <span class="mk-price shrink-0">{{ formatMoney(w.balanceAmount, w.currency) }}</span>
            </div>
          </div>
        </div>
      </section>

      <!-- 收支明细 -->
      <section>
        <h2 class="mk-title">{{ $t('balance.txHistory') }}</h2>

        <div class="no-scrollbar -mx-4 mt-3 overflow-x-auto border-b border-n8 px-4 tab:mx-0 tab:px-0">
          <div class="flex gap-5">
            <button
              v-for="tab in txTabs"
              :key="tab.key"
              type="button"
              class="relative flex h-10 shrink-0 items-center whitespace-nowrap text-sm transition-colors duration-150"
              :class="txFilter === tab.key ? 'font-semibold text-fg' : 'text-n56 hover:text-fg'"
              :aria-pressed="txFilter === tab.key"
              @click="switchTxFilter(tab.key)"
            >
              {{ tab.label }}
              <span v-if="txFilter === tab.key" class="absolute inset-x-0 bottom-0 h-0.5 rounded-full" style="background: var(--mk-grad)" />
            </button>
          </div>
        </div>

        <div v-if="txLoading" class="card mt-4 divide-y divide-n8">
          <div v-for="i in 4" :key="i" class="flex items-center gap-3 px-4 py-3.5">
            <div class="skeleton h-10 w-10 rounded-full" />
            <div class="flex-1">
              <div class="skeleton h-4 w-32 rounded" />
              <div class="skeleton mt-1.5 h-3 w-44 rounded" />
            </div>
            <div class="skeleton h-4 w-16 rounded" />
          </div>
        </div>

        <div v-else-if="txList.length" class="card mt-4 divide-y divide-n8">
          <div v-for="tx in txList" :key="tx.id" class="flex items-center gap-3 px-4 py-3.5">
            <span
              class="mk-status h-10 w-10"
              :class="isIncome(tx) ? 'mk-status--ok' : 'mk-status--muted'"
            >
              <UIcon :name="isIncome(tx) ? 'i-lucide-arrow-down-left' : 'i-lucide-arrow-up-right'" style="width: 18px; height: 18px" />
            </span>
            <div class="min-w-0 flex-1">
              <div class="truncate text-sm font-medium text-fg">{{ bizTypeLabel(tx.bizType) }}</div>
              <div class="truncate text-xs text-n56">
                <span v-if="tx.relatedNo" class="tabular-nums">{{ tx.relatedNo }}</span>
                <span v-if="tx.relatedNo"> · </span>
                <span class="tabular-nums">{{ formatDateTime(tx.createdAt) }}</span>
              </div>
            </div>
            <div class="shrink-0 text-right">
              <div class="mk-price text-[15px]" :class="isIncome(tx) ? 'text-green' : ''">
                {{ isIncome(tx) ? '+' : '-' }}{{ formatMoney(tx.amount, tx.currency || currency) }}
              </div>
              <div class="text-xs tabular-nums text-n56">
                {{ $t('balance.balanceAfter') }} {{ formatMoney(tx.balanceAfter, tx.currency || currency) }}
              </div>
            </div>
          </div>
        </div>

        <div v-else class="card mt-4 flex flex-col items-center justify-center px-4 py-14 text-center">
          <span class="mk-status mk-status--muted mb-3 h-12 w-12"><UIcon name="i-lucide-receipt" style="width: 22px; height: 22px" /></span>
          <div class="text-sm text-n56">{{ $t('balance.noTxRecords') }}</div>
        </div>
      </section>
    </div>

    <!-- 充值弹窗 -->
    <UModal v-model:open="showRechargeModal" :title="$t('balance.rechargeModalTitle')" :ui="{ content: 'max-w-lg' }">
      <template #body>
        <!-- 等待支付 -->
        <div v-if="rechargeStage === 'polling'" class="flex flex-col items-center py-10 text-center">
          <span class="mk-status mk-status--muted mb-4 h-14 w-14"><UIcon name="i-lucide-loader-circle" class="animate-spin text-accent" style="width: 26px; height: 26px" /></span>
          <div class="text-base font-semibold text-fg">{{ $t('balance.waitingPayment') }}</div>
          <div class="mt-1 text-[13px] text-n56">
            {{ $t('balance.rechargeNo') }} <span class="tabular-nums">{{ rechargeResult.orderNo }}</span>
          </div>
        </div>

        <!-- 成功 -->
        <div v-else-if="rechargeStage === 'success'" class="flex flex-col items-center py-4 text-center">
          <span class="mk-status mk-status--ok mb-4 h-14 w-14"><UIcon name="i-lucide-check" style="width: 28px; height: 28px" /></span>
          <div class="text-base font-semibold text-fg">{{ $t('balance.rechargeSuccess') }}</div>
          <div class="mk-price mt-1 text-2xl text-green">+{{ formatMoney(rechargeResult.creditedAmount, currency) }}</div>

          <dl class="mt-5 flex w-full flex-col gap-2.5 rounded-lg bg-n2 p-4 text-left text-sm ring-1 ring-inset ring-n8">
            <div class="flex justify-between gap-4">
              <dt class="text-n56">{{ $t('balance.rechargeNo') }}</dt>
              <dd class="truncate font-medium tabular-nums text-fg">{{ rechargeResult.orderNo }}</dd>
            </div>
            <div v-if="rechargeResult.payMethodName" class="flex justify-between gap-4">
              <dt class="text-n56">{{ $t('balance.payMethod') }}</dt>
              <dd class="font-medium text-fg">{{ rechargeResult.payMethodName }}</dd>
            </div>
            <div class="flex justify-between gap-4">
              <dt class="text-n56">{{ $t('balance.payAmount') }}</dt>
              <dd class="font-medium tabular-nums text-fg">{{ formatMoney(rechargeResult.chargedAmount || rechargeResult.payAmount, rechargeResult.payCurrency) }}</dd>
            </div>
            <div class="flex justify-between gap-4">
              <dt class="text-n56">{{ $t('balance.feeAmount') }}</dt>
              <dd class="font-medium tabular-nums text-fg">{{ formatMoney(rechargeResult.feeAmount || '0', rechargeResult.payCurrency) }}</dd>
            </div>
            <div class="flex justify-between gap-4 border-t border-n8 pt-2.5">
              <dt class="text-n56">{{ $t('balance.creditedAmount') }}</dt>
              <dd class="mk-price">{{ formatMoney(rechargeResult.creditedAmount, currency) }}</dd>
            </div>
          </dl>
        </div>

        <!-- 失败 -->
        <div v-else-if="rechargeStage === 'failed'" class="flex flex-col items-center py-6 text-center">
          <span class="mk-status mk-status--error mb-4 h-14 w-14"><UIcon name="i-lucide-x" style="width: 28px; height: 28px" /></span>
          <div class="text-base font-semibold text-fg">{{ $t('balance.paymentFailed') }}</div>
          <div class="mt-1 text-[13px] text-n56">
            {{ $t('balance.rechargeNo') }} <span class="tabular-nums">{{ rechargeResult.orderNo }}</span>
          </div>
        </div>

        <!-- 表单 -->
        <div v-else class="flex flex-col gap-5">
          <!-- 金额：面额卡同商品详情页 .mk-sku 规格 -->
          <div>
            <label class="label">{{ $t('balance.selectRechargeAmount') }}</label>
            <div class="grid grid-cols-3 gap-2">
              <button
                v-for="amt in presets"
                :key="amt"
                type="button"
                class="mk-sku min-h-0 items-center justify-center py-3 text-center"
                :aria-pressed="selectedAmount === amt && !customAmountInput"
                @click="selectPresetAmount(amt)"
              >
                <span class="text-base font-semibold tabular-nums text-fg">{{ formatMoney(amt, currency) }}</span>
                <span v-if="selectedAmount === amt && !customAmountInput" class="mk-sku__check"><UIcon name="i-lucide-check" style="width: 12px; height: 12px" /></span>
              </button>
            </div>
            <div class="field mt-2 flex h-11 items-center gap-2 rounded-lg">
              <span class="pointer-events-none shrink-0 select-none text-sm font-medium text-n56">{{ currencySymbol }}</span>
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
              <select id="recharge-country" v-model="selectedCountry" class="field h-11 appearance-none rounded-lg pr-10" @change="onCountryChange">
                <option v-for="c in rechargeCountries" :key="c.code" :value="c.code">{{ c.name }} · {{ c.payCurrency }}</option>
              </select>
              <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-n56" />
            </div>
          </div>

          <!-- 支付方式：同下单页 .mk-pay -->
          <div>
            <label class="label">{{ $t('balance.selectPaymentChannel') }}</label>
            <div v-if="payMethodLoading" class="flex flex-col gap-2">
              <div v-for="i in 2" :key="i" class="skeleton h-16 rounded-lg" />
            </div>
            <div v-else-if="currentPaymentMethods.length" class="flex flex-col gap-2">
              <button
                v-for="pm in currentPaymentMethods"
                :key="pm.methodCode"
                type="button"
                class="mk-pay"
                :aria-pressed="selectedPaymentMethod === pm.methodCode"
                @click="selectedPaymentMethod = pm.methodCode"
              >
                <span class="mk-pay__icon">
                  <img v-if="pm.icon?.url" :src="pm.icon.url" alt="" class="h-6 w-6 object-contain" />
                  <UIcon v-else :name="payMethodIcon(pm.methodCode)" style="width: 20px; height: 20px" />
                </span>
                <span class="min-w-0 flex-1 truncate text-sm font-medium text-fg">
                  {{ pm.name || payMethodLabel(pm.methodCode) }}
                </span>
                <span class="badge badge--neutral">{{ pm.payCurrency }}</span>
                <span v-if="Number(pm.feeRateBps || 0) > 0" class="badge badge--neutral">
                  +{{ Number(pm.feeRateBps) / 100 }}% {{ $t('balance.fee') }}
                </span>
                <span class="mk-pay__radio" />
              </button>
            </div>
            <div v-else class="mk-alert mk-alert--info">
              <UIcon name="i-lucide-info" />
              <span>{{ $t('balance.noPayMethods') }}</span>
            </div>
          </div>

          <!-- 汇总 -->
          <dl class="flex flex-col gap-2.5 rounded-lg bg-n2 p-4 text-sm ring-1 ring-inset ring-n8">
            <div class="flex justify-between gap-4">
              <dt class="text-n56">{{ $t('balance.creditedAmount') }}</dt>
              <dd class="font-medium tabular-nums text-fg">{{ formatMoney(finalAmountMinor, currency) }}</dd>
            </div>
            <div class="flex justify-between gap-4">
              <dt class="text-n56">
                {{ $t('balance.feeAmount') }}
                <template v-if="Number(selectedMethod?.feeRateBps || 0) > 0">({{ feeRatePercent }})</template>
              </dt>
              <dd class="font-medium tabular-nums text-fg">
                {{ estimatedFeeAmountMinor > 0 ? `+${estimatedFeeAmount}` : estimatedFeeAmount }}
              </dd>
            </div>
            <div v-if="payCurrency !== currency" class="flex justify-between gap-4">
              <dt class="text-n56">{{ $t('balance.fxRate') }}</dt>
              <dd class="font-medium tabular-nums text-fg">
                {{ fxRate ? `1 ${currency} ≈ ${fxRate.toFixed(4)} ${payCurrency}` : '—' }}
              </dd>
            </div>
            <div class="flex items-center justify-between gap-4 border-t border-n8 pt-2.5">
              <dt class="text-n56">{{ $t('balance.payAmount') }}</dt>
              <dd class="mk-price text-xl">{{ estimatedPayAmount }}</dd>
            </div>
          </dl>
        </div>
      </template>

      <template #footer>
        <template v-if="rechargeStage === 'form'">
          <button
            type="button"
            class="btn btn--filled btn--md h-11 w-full rounded-lg"
            :disabled="submitting || !selectedPaymentMethod || finalUsdMinor <= 0"
            @click="submitRecharge"
          >
            <UIcon v-if="submitting" name="i-lucide-loader-circle" class="size-5 animate-spin" />
            {{ $t('balance.confirmPay') }}
          </button>
        </template>
        <template v-else-if="rechargeStage === 'failed'">
          <button type="button" class="btn btn--outline btn--md flex-1 rounded-lg" @click="showRechargeModal = false">{{ $t('common.close') }}</button>
          <button type="button" class="btn btn--filled btn--md flex-1 rounded-lg" @click="rechargeStage = 'form'">{{ $t('common.retry') }}</button>
        </template>
        <template v-else-if="rechargeStage === 'success'">
          <button type="button" class="btn btn--filled btn--md w-full rounded-lg" @click="showRechargeModal = false">{{ $t('balance.doneAndClose') }}</button>
        </template>
        <template v-else>
          <button type="button" class="btn btn--outline btn--md w-full rounded-lg" @click="showRechargeModal = false">{{ $t('common.close') }}</button>
        </template>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import type { BalancePageVM } from '~/composables/useBalancePage'
import MarketPageHead from '../components/MarketPageHead.vue'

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
