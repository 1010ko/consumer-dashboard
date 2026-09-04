<template>
  <div>
    <PageHeader :title="$t('balance.title')" back="/profile" />

    <!-- Loading -->
    <div v-if="loading" class="flex flex-col gap-6">
      <div class="skeleton h-32 rounded-2xl" />
      <div class="skeleton h-10 w-72" />
      <div class="skeleton h-64 rounded-2xl" />
    </div>

    <!-- Error -->
    <div v-else-if="error" class="card flex flex-col items-center justify-center px-4 py-16 text-center">
      <UIcon name="i-lucide-circle-alert" class="mb-3 size-8 text-n32" />
      <div class="text-sm font-bold text-white">{{ error }}</div>
      <button class="btn btn--tonal btn--sm mt-5" @click="fetchData">{{ $t('balance.reload') }}</button>
    </div>

    <div v-else class="flex flex-col gap-8">
      <!-- Balance -->
      <section class="card grid items-center gap-6 p-5 tab:grid-cols-[1fr_auto] tab:p-6">
        <div class="min-w-0">
          <div class="text-xs font-bold text-n56">{{ $t('balance.totalBalanceUsd') }}</div>
          <div class="mt-1 text-4xl font-extrabold tabular-nums tracking-tighter text-white">
            {{ formatMoney(balanceAmount, 'USD') }}
          </div>
          <div class="mt-1 text-xs text-n56 tabular-nums">
            {{ $t('balance.frozen') }} {{ formatMoney(frozenAmount, 'USD') }}
          </div>
        </div>
        <button class="btn btn--filled btn--lg w-full tab:w-auto" @click="openRechargeModal">
          <UIcon name="i-lucide-plus" class="size-5" />
          {{ $t('balance.recharge') }}
        </button>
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
              :class="tx.direction === 'in' ? 'text-green' : 'text-n72'"
            >
              <UIcon :name="tx.direction === 'in' ? 'i-lucide-arrow-down-left' : 'i-lucide-arrow-up-right'" class="size-5" />
            </span>
            <div class="min-w-0 flex-1">
              <div class="truncate text-sm font-bold text-white">{{ bizTypeLabel(tx.bizType) }}</div>
              <div class="truncate text-xs text-n56">
                <span v-if="tx.relatedNo" class="font-mono">{{ tx.relatedNo }}</span>
                <span v-if="tx.relatedNo"> · </span>
                <span>{{ formatDateTime(tx.createdAt) }}</span>
              </div>
            </div>
            <div class="shrink-0 text-right">
              <div
                class="font-extrabold tabular-nums tracking-tight"
                :class="tx.direction === 'in' ? 'text-green' : 'text-white'"
              >
                {{ tx.direction === 'in' ? '+' : '-' }}{{ formatMoney(tx.amount, tx.currency || 'USD') }}
              </div>
              <div class="text-xs text-n56 tabular-nums">
                {{ $t('balance.balanceAfter') }} {{ formatMoney(tx.balanceAfter, 'USD') }}
              </div>
            </div>
          </div>
        </div>

        <div v-else class="card flex flex-col items-center justify-center px-4 py-12 text-center">
          <UIcon name="i-lucide-receipt" class="mb-3 size-8 text-n32" />
          <div class="text-sm font-bold text-white">{{ $t('balance.noTxRecords') }}</div>
        </div>
      </section>

      <!-- Recharge orders -->
      <section>
        <SectionHeading :title="$t('balance.rechargeRecords')" />

        <div v-if="rechargeLoading" class="card divide-y divide-n8">
          <div v-for="i in 3" :key="i" class="flex items-center gap-3 px-4 py-3">
            <div class="skeleton h-10 w-10" />
            <div class="flex-1">
              <div class="skeleton h-4 w-32" />
              <div class="skeleton mt-1.5 h-3 w-24" />
            </div>
            <div class="skeleton h-4 w-16" />
          </div>
        </div>

        <div v-else-if="rechargeOrders.length" class="card divide-y divide-n8">
          <div v-for="o in rechargeOrders" :key="o.rechargeNo" class="flex items-center gap-3 px-4 py-3">
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-n8 text-n72">
              <UIcon name="i-lucide-wallet" class="size-5" />
            </span>
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2">
                <span class="truncate font-mono text-sm font-bold text-white">{{ o.rechargeNo }}</span>
                <span class="badge shrink-0" :class="rechargeStatusBadge(o.status)">{{ rechargeStatusLabel(o.status) }}</span>
              </div>
              <div class="text-xs text-n56">{{ formatDateTime(o.paidAt || o.createdAt) }}</div>
            </div>
            <div class="shrink-0 text-right">
              <div
                class="font-extrabold tabular-nums tracking-tight"
                :class="isRechargeSucceeded(o.status) ? 'text-white' : 'text-n56'"
              >
                {{ formatMoney(o.creditedAmount, o.creditedCurrency || 'USD') }}
              </div>
              <div class="text-xs text-n56 tabular-nums">
                {{ $t('balance.payAmount') }} {{ formatMoney(o.payAmount, o.payCurrency || 'USD') }}
              </div>
            </div>
          </div>
        </div>

        <div v-else class="card flex flex-col items-center justify-center px-4 py-12 text-center">
          <UIcon name="i-lucide-wallet" class="mb-3 size-8 text-n32" />
          <div class="text-sm font-bold text-white">{{ $t('balance.noTxRecords') }}</div>
          <button class="btn btn--tonal btn--sm mt-5" @click="openRechargeModal">{{ $t('balance.recharge') }}</button>
        </div>
      </section>
    </div>

    <!-- Recharge modal -->
    <UModal v-model:open="showRechargeModal" :title="$t('balance.rechargeModalTitle')" :ui="{ content: 'max-w-lg' }">
      <template #body>
        <!-- Waiting for payment -->
        <div v-if="rechargeStage === 'polling'" class="flex flex-col items-center py-10 text-center">
          <UIcon name="i-lucide-loader-circle" class="mb-4 size-8 animate-spin text-accent" />
          <div class="text-sm font-bold text-white">{{ $t('balance.waitingPayment') }}</div>
          <div class="mt-1 text-xs font-semibold text-n56">
            {{ $t('balance.rechargeNo') }} <span class="font-mono">{{ rechargeResult.orderNo }}</span>
          </div>
        </div>

        <!-- Success -->
        <div v-else-if="rechargeStage === 'success'" class="flex flex-col items-center py-4 text-center">
          <span class="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-16 text-green">
            <UIcon name="i-lucide-check" class="size-7" />
          </span>
          <div class="text-base font-extrabold tracking-tight text-white">{{ $t('balance.rechargeSuccess') }}</div>
          <div class="mt-1 text-2xl font-extrabold tabular-nums tracking-tighter text-green">
            +{{ formatMoney(rechargeResult.creditedAmount, 'USD') }}
          </div>

          <div class="surface mt-5 flex w-full flex-col gap-2 p-4 text-left text-sm">
            <div class="flex justify-between gap-4">
              <span class="text-n56">{{ $t('balance.rechargeNo') }}</span>
              <span class="font-mono font-semibold text-white">{{ rechargeResult.orderNo }}</span>
            </div>
            <div class="flex justify-between gap-4">
              <span class="text-n56">{{ $t('balance.payMethod') }}</span>
              <span class="font-semibold text-white">{{ rechargeResult.payMethodName }}</span>
            </div>
            <div class="flex justify-between gap-4">
              <span class="text-n56">{{ $t('balance.payAmount') }}</span>
              <span class="font-semibold tabular-nums text-white">{{ formatMoney(rechargeResult.payAmount, rechargeResult.payCurrency) }}</span>
            </div>
            <div class="divider" />
            <div class="flex justify-between gap-4">
              <span class="text-n56">{{ $t('balance.creditedUsd') }}</span>
              <span class="font-extrabold tabular-nums text-white">{{ formatMoney(rechargeResult.creditedAmount, 'USD') }}</span>
            </div>
          </div>
        </div>

        <!-- Failed -->
        <div v-else-if="rechargeStage === 'failed'" class="flex flex-col items-center py-6 text-center">
          <span class="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-16 text-red-hover">
            <UIcon name="i-lucide-x" class="size-7" />
          </span>
          <div class="text-base font-extrabold tracking-tight text-white">{{ $t('balance.paymentFailed') }}</div>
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
                  : 'bg-n4 text-white ring-n8 hover:bg-n8'"
                @click="selectPresetAmount(amt)"
              >
                {{ formatMoney(amt, 'USD') }}
              </button>
            </div>
            <div class="relative mt-2">
              <span class="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-n56">$</span>
              <input
                v-model="customAmountInput"
                type="number"
                inputmode="decimal"
                min="1"
                step="1"
                class="field pl-8 tabular-nums"
                :placeholder="$t('balance.customAmountPlaceholder')"
                @input="handleCustomInput"
              />
            </div>
            <div class="mt-1.5 text-xs font-semibold text-n56">
              {{ $t('balance.minAmountTip', { amount: formatMoney(minAmount, 'USD') }) }}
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
                  :class="selectedPaymentMethod === pm.methodCode ? 'text-accent' : 'text-white'"
                >
                  {{ pm.name || payMethodLabel(pm.methodCode) }}
                </span>
                <span class="badge badge--neutral">{{ pm.payCurrency }}</span>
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
              <span class="text-n56">{{ $t('balance.creditedUsd') }}</span>
              <span class="font-semibold tabular-nums text-white">{{ formatMoney(finalUsdMinor, 'USD') }}</span>
            </div>
            <div class="flex justify-between gap-4">
              <span class="text-n56">{{ $t('balance.payAmount') }}</span>
              <span class="font-extrabold tabular-nums text-white">{{ estimatedPayAmount }}</span>
            </div>
            <div v-if="payCurrency !== 'USD'" class="flex justify-between gap-4">
              <span class="text-n56">{{ $t('balance.fxRate') }}</span>
              <span class="font-semibold tabular-nums text-white">
                {{ fxRate ? `1 USD ≈ ${fxRate.toFixed(4)} ${payCurrency}` : '—' }}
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
import type {
  ConsumerPayMethodItem,
  ConsumerRechargeOrderItem,
  ConsumerWalletTransactionItem,
} from '~/generated/api/consumer_bff.pb'

definePageMeta({ middleware: 'auth' })

const { t } = useI18n()
const balanceApi = useBalanceApi()
const globalApi = useGlobalApi()
const orderApi = useOrderApi()
const regionLangStore = useRegionLangStore()
const toast = useToast()

const loading = ref(true)
const error = ref('')

// Balance (USD minor units)
const balanceAmount = ref('0')
const frozenAmount = ref('0')

// Recharge options (USD minor units, API driven with fallback)
const presets = ref<number[]>([1000, 2000, 5000, 10000, 20000, 50000])
const minAmount = ref(500)

// Countries (API driven with fallback)
const regionOptions = ref<{ code: string; name: string; currency: string }[]>([
  { code: 'HK', name: 'Hong Kong', currency: 'HKD' },
  { code: 'SG', name: 'Singapore', currency: 'SGD' },
  { code: 'MY', name: 'Malaysia', currency: 'MYR' },
  { code: 'PH', name: 'Philippines', currency: 'PHP' },
  { code: 'US', name: 'United States', currency: 'USD' },
])
const selectedCountry = ref(regionOptions.value[0]!.code)
let countryTouched = false
const selectedRegion = computed(() => regionOptions.value.find(r => r.code === selectedCountry.value) ?? regionOptions.value[0]!)

// FX rates: USD → currency
const fxRates = ref<Record<string, number>>({})

// Pay methods
const payMethods = ref<ConsumerPayMethodItem[]>([])
const payMethodLoading = ref(false)
const selectedPaymentMethod = ref('')
// 充值是往余额里打钱，所以不能再用「从余额扣款」的方式来付——那是拿自己的钱补自己。
// 判据用 requiresPaymentPassword 而不是方式码：方式码由运营在路由总台自由填写（后端只校验
// 形如 ^[A-Z][\dA-Z_]{0,49}$），写死 'balance' 既漏掉大写 BALANCE，也拦不住运营新建的
// 其它从账户直接扣款的方式。这个字段是后端按 Provider.RequiresPayerAuth() 给的，跟着能力走。
const currentPaymentMethods = computed(() => payMethods.value.filter(m => !m.requiresPaymentPassword))
const selectedMethod = computed(() => currentPaymentMethods.value.find(m => m.methodCode === selectedPaymentMethod.value))
const payCurrency = computed(() => selectedMethod.value?.payCurrency || selectedRegion.value.currency || 'USD')
const fxRate = computed(() => (payCurrency.value === 'USD' ? 1 : fxRates.value[payCurrency.value] ?? 0))

const payMethodNames: Record<string, string> = {
  alipay: 'Alipay',
  alipay_hk: 'Alipay HK',
  wechat: 'WeChat Pay',
  wechat_pay: 'WeChat Pay',
  card: 'Credit / Debit Card',
  stripe: 'Stripe',
  paypal: 'PayPal',
  paynow: 'PayNow',
  fpx: 'FPX',
  gcash: 'GCash',
  maya: 'Maya',
  applepay: 'Apple Pay',
  googlepay: 'Google Pay',
}

// 兜底用：后端没给 name 时才走这张表。方式名是运营在后台逐语言配的**业务内容**
// （契约 ConsumerPayMethodItem.name 已按请求语言取好），优先用它——运营新配的方式
// 不可能出现在这张写死的表里，只查表的话会显示成一串裸方式码。
function payMethodLabel(code: string) {
  return payMethodNames[code.toLowerCase()] ?? code.replace(/_/g, ' ').toUpperCase()
}

function payMethodIcon(code: string) {
  const c = code.toLowerCase()
  if (c === 'card' || c === 'stripe') return 'i-lucide-credit-card'
  if (c === 'applepay' || c === 'googlepay' || c.includes('pay')) return 'i-lucide-smartphone'
  return 'i-lucide-wallet'
}

// Amount (USD minor units)
const selectedAmount = ref(0)
const customAmountInput = ref('')

const finalUsdMinor = computed(() => {
  if (customAmountInput.value) {
    const val = parseFloat(customAmountInput.value)
    return isNaN(val) || val <= 0 ? 0 : Math.round(val * 100)
  }
  return selectedAmount.value
})

const estimatedPayAmount = computed(() => {
  if (payCurrency.value === 'USD') return formatMoney(finalUsdMinor.value, 'USD')
  if (!fxRate.value) return '—'
  const major = toMajor(finalUsdMinor.value, 'USD') * fxRate.value
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: payCurrency.value, currencyDisplay: 'narrowSymbol' }).format(major)
  } catch {
    return `${payCurrency.value} ${major.toFixed(2)}`
  }
})

function selectPresetAmount(amt: number) {
  selectedAmount.value = amt
  customAmountInput.value = ''
}

function handleCustomInput() {
  if (customAmountInput.value) selectedAmount.value = 0
}

// Recharge modal
const showRechargeModal = ref(false)
const rechargeStage = ref<'form' | 'polling' | 'success' | 'failed'>('form')
const submitting = ref(false)
const rechargeResult = reactive({
  orderNo: '',
  paymentNo: '',
  payAmount: '',
  payCurrency: 'USD',
  creditedAmount: '',
  payMethodName: '',
})

let pollTimer: ReturnType<typeof setTimeout> | null = null
let pollStartedAt = 0
const POLL_INTERVAL = 2000
const POLL_TIMEOUT = 120_000

async function fetchPayMethodsForCountry(countryCode: string) {
  payMethodLoading.value = true
  try {
    const res = await orderApi.listPayMethods(countryCode)
    payMethods.value = res?.items ?? []
  } catch {
    payMethods.value = []
  } finally {
    payMethodLoading.value = false
    if (!currentPaymentMethods.value.find(m => m.methodCode === selectedPaymentMethod.value)) {
      selectedPaymentMethod.value = currentPaymentMethods.value[0]?.methodCode ?? ''
    }
  }
}

function onCountryChange() {
  countryTouched = true
  fetchPayMethodsForCountry(selectedCountry.value)
}

function openRechargeModal() {
  rechargeStage.value = 'form'
  if (!selectedAmount.value && !customAmountInput.value) {
    selectedAmount.value = presets.value[1] ?? presets.value[0] ?? 0
  }
  showRechargeModal.value = true
  fetchPayMethodsForCountry(selectedCountry.value)
}

function stopPolling() {
  if (pollTimer) clearTimeout(pollTimer)
  pollTimer = null
}

function startPolling() {
  stopPolling()
  pollStartedAt = Date.now()
  const tick = async () => {
    if (rechargeStage.value !== 'polling' || !showRechargeModal.value) return
    try {
      const res = await orderApi.queryPaymentStatus(rechargeResult.paymentNo)
      if (res.status === 'succeeded') {
        rechargeStage.value = 'success'
        refreshAll()
        return
      }
      if (['failed', 'expired', 'canceled', 'cancelled'].includes(res.status)) {
        rechargeStage.value = 'failed'
        fetchRechargeOrders()
        return
      }
    } catch {
      // Keep polling until timeout
    }
    if (Date.now() - pollStartedAt > POLL_TIMEOUT) {
      rechargeStage.value = 'failed'
      fetchRechargeOrders()
      return
    }
    pollTimer = setTimeout(tick, POLL_INTERVAL)
  }
  pollTimer = setTimeout(tick, POLL_INTERVAL)
}

async function submitRecharge() {
  if (finalUsdMinor.value <= 0 || finalUsdMinor.value < minAmount.value) {
    toast.add({ title: t('balance.inputValidAmountToast'), description: t('balance.minAmountTip', { amount: formatMoney(minAmount.value, 'USD') }), color: 'warning', icon: 'i-lucide-triangle-alert' })
    return
  }
  if (!selectedPaymentMethod.value) {
    toast.add({ title: t('balance.noPayMethods'), color: 'warning', icon: 'i-lucide-triangle-alert' })
    return
  }

  submitting.value = true
  try {
    const res = await balanceApi.createRecharge({
      usdAmount: String(finalUsdMinor.value),
      countryCode: selectedCountry.value,
      methodCode: selectedPaymentMethod.value,
      returnUrl: window.location.href,
    })

    // Third-party cashier redirect (Stripe / PayPal / Cashier URL)
    if (res.clientActionType === 'redirect' && res.clientActionPayload) {
      window.location.href = res.clientActionPayload
      return
    }

    rechargeResult.orderNo = res.rechargeNo
    rechargeResult.paymentNo = res.paymentNo
    rechargeResult.payAmount = res.payAmount || String(finalUsdMinor.value)
    rechargeResult.payCurrency = res.payCurrency || payCurrency.value
    rechargeResult.creditedAmount = String(finalUsdMinor.value)
    rechargeResult.payMethodName = selectedMethod.value?.name || payMethodLabel(selectedPaymentMethod.value)

    if (res.paymentNo) {
      rechargeStage.value = 'polling'
      startPolling()
    } else {
      rechargeStage.value = 'success'
      refreshAll()
    }
  } catch (err: any) {
    toast.add({ title: t('balance.rechargeFailedToast'), description: err.message || t('common.networkError'), color: 'error', icon: 'i-lucide-circle-x' })
  } finally {
    submitting.value = false
  }
}

watch(showRechargeModal, (open) => {
  if (open) return
  stopPolling()
  if (rechargeStage.value !== 'form') {
    fetchRechargeOrders()
    rechargeStage.value = 'form'
    customAmountInput.value = ''
  }
})

// Transactions
const txFilter = ref('all')
const txLoading = ref(false)
const txList = ref<ConsumerWalletTransactionItem[]>([])

const txTabs = computed(() => [
  { key: 'all', label: t('common.all') },
  { key: 'recharge', label: t('balance.typeRecharge') },
  { key: 'consume', label: t('balance.typeConsume') },
  { key: 'refund', label: t('balance.typeRefund') },
])

const bizTypeKeys: Record<string, string> = {
  recharge: 'balance.typeRecharge',
  consume: 'balance.typeConsume',
  refund: 'balance.typeRefund',
}

function bizTypeLabel(type: string) {
  const key = bizTypeKeys[type]
  return key ? t(key) : type || t('balance.allDetails')
}

function switchTxFilter(filter: string) {
  txFilter.value = filter
  fetchTxList()
}

async function fetchTxList() {
  txLoading.value = true
  try {
    const res = await balanceApi.listWalletTransactions({ tab: txFilter.value, page: 1, pageSize: 50 })
    txList.value = res?.items ?? []
  } catch {
    txList.value = []
  } finally {
    txLoading.value = false
  }
}

// Recharge orders
const rechargeOrders = ref<ConsumerRechargeOrderItem[]>([])
const rechargeLoading = ref(false)

// 'success' 是充值单实际落库的值（payment.recharge_orders.status），漏了它会让
// 充值成功的记录走到下面 rechargeStatusLabel 的兜底 return status，把枚举原值直接
// 印到页面上（违反「后端只返枚举原值、展示文案全在前端语言包」）。
function isRechargeSucceeded(status: string) {
  return ['success', 'succeeded', 'completed', 'paid'].includes(status)
}

function rechargeStatusBadge(status: string) {
  if (isRechargeSucceeded(status)) return 'badge--green'
  if (status === 'pending' || status === 'created' || status === 'processing') return 'badge--yellow'
  if (status === 'failed') return 'badge--red'
  return 'badge--neutral'
}

function rechargeStatusLabel(status: string) {
  if (isRechargeSucceeded(status)) return t('balance.txCompleted')
  if (status === 'pending' || status === 'created' || status === 'processing') return t('balance.txProcessing')
  if (status === 'failed') return t('balance.statusFailed')
  if (status === 'expired') return t('balance.statusExpired')
  if (status === 'canceled' || status === 'cancelled') return t('balance.statusCanceled')
  // 兜底不能 return status：那是把后端枚举原值印到界面上。后端加一个没覆盖到的状态时，
  // 用户看到的应该是一句人话，而不是 'partially_refunded' 这种码。
  return t('balance.statusUnknown')
}

async function fetchRechargeOrders() {
  rechargeLoading.value = true
  try {
    const res = await balanceApi.listRechargeOrders({ page: 1, pageSize: 20 })
    rechargeOrders.value = res?.items ?? []
  } catch {
    rechargeOrders.value = []
  } finally {
    rechargeLoading.value = false
  }
}

async function fetchBalance() {
  const bal = await balanceApi.getBalance()
  balanceAmount.value = bal?.balanceAmount ?? '0'
  frozenAmount.value = bal?.frozenAmount ?? '0'
}

function refreshAll() {
  fetchBalance().catch(() => {})
  fetchTxList()
  fetchRechargeOrders()
}

async function fetchData() {
  loading.value = true
  error.value = ''
  try {
    await fetchBalance()
  } catch (err: any) {
    error.value = err?.message || t('common.networkError')
  }

  // Recharge presets & minimum
  try {
    const opts = await balanceApi.getRechargeOptions()
    if (opts?.presets?.length) presets.value = opts.presets.map(p => Number(p)).filter(n => n > 0)
    if (opts?.minAmount) minAmount.value = Number(opts.minAmount) || minAmount.value
  } catch {}

  // Countries
  try {
    const regRes = await globalApi.listRegions()
    if (regRes?.items?.length) {
      regionOptions.value = regRes.items.map(r => ({ code: r.code, name: r.name, currency: r.currency || 'USD' }))
      const preferred = regionOptions.value.find(r => r.code === regionLangStore.region)
      if (preferred && !countryTouched) {
        selectedCountry.value = preferred.code
      } else if (!regionOptions.value.find(r => r.code === selectedCountry.value)) {
        selectedCountry.value = regionOptions.value[0]!.code
      }
    }
  } catch {}

  // FX rates
  try {
    const fxRes = await globalApi.getFxRates()
    const map: Record<string, number> = {}
    for (const f of fxRes?.items ?? []) {
      const rate = Number(f.rateE8 || 0) / 1e8
      if (rate <= 0) continue
      if (f.fromCurrency === 'USD') map[f.toCurrency] = rate
      else if (f.toCurrency === 'USD' && !map[f.fromCurrency]) map[f.fromCurrency] = 1 / rate
    }
    fxRates.value = map
  } catch {}

  loading.value = false
}

onMounted(() => {
  if (regionLangStore.region && regionOptions.value.find(r => r.code === regionLangStore.region)) {
    selectedCountry.value = regionLangStore.region
  }
  fetchData()
  fetchTxList()
  fetchRechargeOrders()
})

onBeforeUnmount(stopPolling)
</script>
