<template>
  <div>
    <PageHeader :title="$t('orderConfirm.title')" back="/products" />

    <!-- Loading skeleton -->
    <div v-if="loading" class="grid gap-4 desk:grid-cols-[1fr_380px]">
      <div class="flex flex-col gap-4">
        <div class="skeleton h-28" />
        <div class="skeleton h-64" />
        <div class="skeleton h-56" />
      </div>
      <div class="skeleton h-72" />
    </div>

    <!-- No product -->
    <div v-else-if="!items.length" class="card flex flex-col items-center justify-center px-4 py-16 text-center">
      <UIcon name="i-lucide-shopping-cart" class="mb-3 size-8 text-n32" />
      <div class="text-sm font-bold text-white">{{ $t('common.noData') }}</div>
      <NuxtLink to="/products" class="btn btn--tonal btn--sm mt-5 no-underline">{{ $t('orders.goShopping') }}</NuxtLink>
    </div>

    <div v-else class="grid gap-4 desk:grid-cols-[1fr_380px] desk:items-start">
      <!-- ── Left column ─────────────────────────────────────────────── -->
      <div class="flex min-w-0 flex-col gap-4">
        <!-- 1. Product -->
        <div v-for="item in items" :key="item.productId" class="card flex gap-4 p-4">
          <img
            v-if="item.image && item.image !== '/logo.png' && item.image !== '/logo.svg'"
            :src="item.image"
            :alt="item.name"
            class="h-20 w-20 shrink-0 rounded-md object-cover"
          />
          <div v-else class="surface flex h-20 w-20 shrink-0 items-center justify-center rounded-md text-n32">
            <UIcon name="i-lucide-package" class="size-7" />
          </div>

          <div class="min-w-0 flex-1">
            <div class="truncate text-sm font-bold tracking-tight text-white">{{ item.name }}</div>
            <div class="mt-0.5 text-xs font-semibold text-n56">{{ item.spec }}</div>

            <div class="mt-3 flex flex-wrap items-end justify-between gap-3">
              <div>
                <div class="text-xs font-semibold text-n56">{{ $t('common.unitPrice') }}</div>
                <div class="text-sm font-extrabold tabular-nums tracking-tight text-white">{{ fmtBase(item.price) }}</div>
              </div>

              <div class="flex items-center gap-2">
                <button
                  type="button"
                  class="btn btn--tonal btn--icon h-9 w-9"
                  :disabled="isExistingOrder || item.quantity <= 1"
                  :aria-label="$t('common.qty')"
                  @click="setItemQty(item, item.quantity - 1)"
                >
                  <UIcon name="i-lucide-minus" class="size-4" />
                </button>
                <input
                  type="number"
                  min="1"
                  :disabled="isExistingOrder"
                  :value="item.quantity"
                  class="field field--sm w-16 px-0 text-center font-bold tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none disabled:opacity-60"
                  @change="onQtyInput(item, $event)"
                />
                <button
                  type="button"
                  class="btn btn--tonal btn--icon h-9 w-9"
                  :disabled="isExistingOrder"
                  :aria-label="$t('common.qty')"
                  @click="setItemQty(item, item.quantity + 1)"
                >
                  <UIcon name="i-lucide-plus" class="size-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- 2. Order details (dynamic element fields) -->
        <div class="card p-5">
          <h2 class="h-card mb-4 text-white">{{ $t('orderConfirm.rechargeInfoTitle') }}</h2>

          <p v-if="descriptorFailed && !isExistingOrder" class="mb-4 text-sm text-red-hover">
            {{ $t('orderConfirm.elementsUnavailable') }}
            <button type="button" class="btn btn--tonal btn--sm ml-2" @click="loadData">
              {{ $t('common.retry') }}
            </button>
          </p>
          <div class="flex flex-col gap-4">
            <div v-for="field in activeFields" :key="field.atomCode">
              <label class="label">
                {{ field.label }}
                <span v-if="field.required" class="text-red-hover">*</span>
              </label>

              <!-- SELECT / LOOKUP -->
              <div v-if="isSelectField(field)" class="relative">
                <select
                  class="field appearance-none pr-10"
                  :value="getFieldValue(field.atomCode)"
                  @change="setFieldValue(field.atomCode, ($event.target as HTMLSelectElement).value)"
                >
                  <option value="" disabled>
                    {{ field.required ? $t('orderConfirm.pleaseSelect') : $t('orderConfirm.pleaseSelectOptional') }}
                  </option>
                  <option v-for="opt in getFieldOptions(field)" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
                </select>
                <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-n56" />
              </div>

              <!-- TEXTAREA -->
              <textarea
                v-else-if="field.control === 'TEXTAREA'"
                :value="getFieldValue(field.atomCode)"
                :placeholder="getFieldPlaceholder(field.atomCode)"
                class="field field--textarea min-h-20"
                @input="setFieldValue(field.atomCode, ($event.target as HTMLTextAreaElement).value)"
              />

              <!-- TEXT -->
              <input
                v-else
                type="text"
                :value="getFieldValue(field.atomCode)"
                :placeholder="getFieldPlaceholder(field.atomCode)"
                class="field"
                @input="setFieldValue(field.atomCode, ($event.target as HTMLInputElement).value)"
              />
            </div>

            <!-- Notify email: required for guests, optional when logged in -->
            <div>
              <label class="label flex items-center gap-1.5">
                {{ $t('orderConfirm.notifyEmailTitle') }}
                <span v-if="isGuest" class="text-red-hover">*</span>
                <span v-else class="badge badge--neutral">{{ $t('common.optional') }}</span>
              </label>
              <input
                v-model="notifyEmail"
                type="email"
                autocomplete="email"
                :placeholder="$t('orderConfirm.notifyEmailPlaceholder')"
                class="field"
              />
              <p class="mt-1.5 text-xs font-semibold text-n56">
                {{ isGuest ? $t('orderConfirm.guestEmailNotice') : $t('orderConfirm.notifyEmailDesc') }}
              </p>
            </div>

            <!-- Remark -->
            <div>
              <label class="label flex items-center gap-1.5">
                {{ $t('orderConfirm.orderRemarkTitle') }}
                <span class="badge badge--neutral">{{ $t('common.optional') }}</span>
              </label>
              <textarea
                v-model="remark"
                :placeholder="$t('orderConfirm.orderRemarkPlaceholder')"
                class="field field--textarea min-h-20"
              />
            </div>
          </div>

          <p class="mt-4 flex items-start gap-2 text-xs font-semibold leading-4 text-n56">
            <UIcon name="i-lucide-info" class="mt-0.5 size-3.5 shrink-0" />
            <span>{{ $t('orderConfirm.confirmNotice') }}</span>
          </p>
        </div>

        <!-- 3. Payment -->
        <div class="card p-5">
          <h2 class="h-card mb-4 text-white">{{ $t('orderConfirm.payMethodTitle') }}</h2>

          <div class="mb-4">
            <label class="label">{{ $t('orderConfirm.selectCountryRegion') }}</label>
            <div class="relative">
              <select
                class="field appearance-none pr-10"
                :value="selectedCountry?.code || ''"
                :disabled="!checkoutCountries.length"
                @change="onCountryChange"
              >
                <option v-if="!checkoutCountries.length" value="" disabled>{{ $t('orderConfirm.selectSettlementCountry') }}</option>
                <option v-for="c in checkoutCountries" :key="c.code" :value="c.code">{{ c.name }} · {{ c.payCurrency }}</option>
              </select>
              <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-n56" />
            </div>
          </div>

          <div v-if="paymentMethods.length" class="flex flex-col gap-2">
            <button
              v-for="method in paymentMethods"
              :key="method.key"
              type="button"
              class="flex w-full items-center gap-3 rounded-xl p-3 text-left ring-1 ring-inset transition-colors duration-150"
              :class="selectedPayment === method.key ? 'bg-accent-16 ring-accent-56' : 'ring-n8 hover:bg-n8'"
              @click="onSelectPaymentMethod(method.key)"
            >
              <span class="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-n8 text-white">
                <img v-if="method.iconUrl" :src="method.iconUrl" :alt="method.name" class="h-full w-full object-cover" />
                <UIcon v-else :name="method.key === 'BALANCE' ? 'i-lucide-wallet' : 'i-lucide-credit-card'" class="size-5" />
              </span>
              <span class="min-w-0 flex-1">
                <span class="block truncate text-sm font-bold tracking-tight text-white">{{ method.name }}</span>
                <span v-if="method.key === 'BALANCE'" class="block text-xs font-semibold text-n56">
                  {{ $t('orderConfirm.balanceNote', { balance: (userBalance / 100).toFixed(2) }) }}
                </span>
              </span>
              <span v-if="method.payCurrency" class="badge badge--neutral">{{ method.payCurrency }}</span>
              <span
                class="flex size-4 shrink-0 items-center justify-center rounded-full ring-1 ring-inset"
                :class="selectedPayment === method.key ? 'bg-accent ring-accent' : 'ring-n20'"
              >
                <span v-if="selectedPayment === method.key" class="size-1.5 rounded-full bg-ink" />
              </span>
            </button>
          </div>
          <div v-else class="surface py-8 text-center text-sm font-semibold text-n56">
            {{ $t('orderConfirm.noPayMethods') }}
          </div>
        </div>

        <!-- 4. Coupon (logged-in users only) -->
        <button
          v-if="!isGuest"
          type="button"
          class="card flex w-full items-center gap-3 p-4 text-left transition-colors"
          :class="isExistingOrder ? 'opacity-70 cursor-not-allowed' : 'card--hover'"
          :disabled="isExistingOrder"
          @click="!isExistingOrder && (showCouponModal = true)"
        >
          <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-n8 text-white">
            <UIcon name="i-lucide-ticket" class="size-5" />
          </span>
          <span class="min-w-0 flex-1">
            <span class="block text-sm font-bold tracking-tight text-white">{{ $t('orderConfirm.couponTitle') }}</span>
            <span class="block truncate text-xs font-semibold text-n56">
              <template v-if="selectedCoupon">{{ selectedCoupon.name }}</template>
              <template v-else-if="availableCoupons.length">{{ $t('orderConfirm.couponAvailableCount', { count: availableCoupons.length }) }}</template>
              <template v-else>{{ $t('orderConfirm.noCouponAvailable') }}</template>
            </span>
          </span>
          <span v-if="selectedCoupon" class="badge badge--green tabular-nums">-{{ fmtBase(selectedCoupon.value) }}</span>
          <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-n56" />
        </button>
      </div>

      <!-- ── Right column: summary ───────────────────────────────────── -->
      <aside class="card p-5 desk:sticky desk:top-20">
        <h2 class="h-card mb-4 text-white">{{ $t('orderConfirm.feeDetailTitle') }}</h2>

        <div class="flex flex-col gap-2.5 text-sm">
          <div class="flex justify-between">
            <span class="text-n56">{{ $t('orderConfirm.productTotal') }}</span>
            <span class="font-semibold tabular-nums text-white">{{ fmtBase(subtotal) }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-n56">{{ $t('orderConfirm.couponDiscount') }}</span>
            <span class="font-semibold tabular-nums text-green">-{{ fmtBase(couponDiscount) }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-n56">{{ $t('orderConfirm.payableAmount') }}</span>
            <span class="font-semibold tabular-nums text-white">{{ fmtBase(finalTotal) }}</span>
          </div>

          <div class="divider my-1" />

          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <div class="text-sm font-semibold text-white">{{ $t('orderConfirm.payAmount') }}</div>
              <div v-if="fxNote" class="mt-0.5 text-xs text-n56">{{ fxNote }}</div>
              <div class="text-xs text-n56">{{ $t('orderConfirm.fxNote') }}</div>
            </div>
            <div class="shrink-0 text-2xl font-extrabold tabular-nums tracking-tight text-white">
              {{ localPayCurrencySymbol }}{{ localPayAmountFormatted }}
            </div>
          </div>
        </div>

        <button
          type="button"
          class="btn btn--filled btn--lg mt-5 w-full"
          :disabled="submitting"
          @click="handleConfirmPay"
        >
          <UIcon v-if="submitting" name="i-lucide-loader-circle" class="size-5 animate-spin" />
          <span>{{ $t('orderConfirm.confirmPay') }}</span>
        </button>

        <p class="mt-3 flex items-center justify-center gap-1.5 text-xs font-semibold text-n56">
          <UIcon name="i-lucide-shield-check" class="size-3.5" />
          {{ $t('paymentResult.securityGuarantee') }}
        </p>
      </aside>
    </div>

    <!-- Coupon picker -->
    <UModal v-model:open="showCouponModal" :title="$t('orderConfirm.selectCouponModalTitle')" :ui="{ content: 'max-w-md' }">
      <template #body>
        <div class="flex flex-col gap-2.5">
          <!-- Option: Do not use coupon -->
          <button
            type="button"
            class="group flex w-full items-center justify-between rounded-md px-3 py-2 text-left border transition-all duration-150"
            :class="!selectedCoupon ? 'border-accent/40 bg-accent/5' : 'border-white/[0.08] bg-[#141519] hover:border-white/20 hover:bg-[#181920]'"
            @click="selectCoupon(null)"
          >
            <div class="flex items-center gap-2.5">
              <span
                class="flex size-6 shrink-0 items-center justify-center rounded-md transition-colors"
                :class="!selectedCoupon ? 'bg-accent/15 text-accent' : 'bg-white/5 text-n56 group-hover:text-white'"
              >
                <UIcon name="i-lucide-ban" class="size-3.5" />
              </span>
              <span
                class="text-xs font-semibold transition-colors"
                :class="!selectedCoupon ? 'text-white' : 'text-n72 group-hover:text-white'"
              >
                {{ $t('orderConfirm.doNotUseCoupon') }}
              </span>
            </div>
            <div
              class="flex size-4 shrink-0 items-center justify-center rounded-full border transition-all"
              :class="!selectedCoupon ? 'border-accent bg-accent text-ink' : 'border-white/20 bg-white/5'"
            >
              <UIcon v-if="!selectedCoupon" name="i-lucide-check" class="size-2.5 font-bold" />
            </div>
          </button>

          <!-- List of available coupons -->
          <div v-if="availableCoupons.length" class="flex max-h-80 flex-col gap-2 overflow-y-auto pr-0.5">
            <button
              v-for="c in availableCoupons"
              :key="c.id"
              type="button"
              class="group relative flex overflow-hidden rounded-md border text-left transition-all duration-150"
              :class="selectedCoupon?.id === c.id
                ? 'border-accent bg-[#17171d] ring-1 ring-accent/30 shadow-md shadow-accent/5'
                : 'border-white/[0.08] bg-[#121316] hover:border-white/20 hover:bg-[#15161a]'"
              @click="selectCoupon(c)"
            >
              <!-- Left stub with ticket cutouts -->
              <div
                class="relative flex w-24 shrink-0 flex-col items-center justify-center border-r border-dashed border-white/10 py-2 px-2 text-center transition-colors"
                :class="selectedCoupon?.id === c.id ? 'bg-accent/10' : 'bg-white/[0.02] group-hover:bg-white/[0.04]'"
              >
                <!-- Perforation notches -->
                <div class="absolute -top-1.5 -right-1.5 size-3 rounded-full bg-[#070708] border border-white/[0.08]" />
                <div class="absolute -bottom-1.5 -right-1.5 size-3 rounded-full bg-[#070708] border border-white/[0.08]" />

                <!-- Amount -->
                <div class="flex items-baseline justify-center text-accent tracking-tight">
                  <span class="mr-0.5 text-xs font-extrabold">{{ c.symbol || '$' }}</span>
                  <span class="text-xl font-black tabular-nums">{{ c.valueFormatted || c.value }}</span>
                </div>

                <!-- Condition -->
                <span class="mt-0.5 text-[10px] font-medium text-n56 line-clamp-1 leading-tight">
                  {{ c.condition }}
                </span>
              </div>

              <!-- Right stub: info & checkmark -->
              <div class="flex min-w-0 flex-1 items-center justify-between gap-2.5 p-2.5">
                <div class="min-w-0 flex-1">
                  <div class="truncate text-xs font-bold text-white transition-colors group-hover:text-accent">
                    {{ c.name }}
                  </div>
                  <div v-if="c.expiresAt" class="mt-1 flex items-center gap-1 text-[10px] font-medium text-n56">
                    <UIcon name="i-lucide-clock" class="size-2.5 shrink-0 text-n48" />
                    <span>{{ $t('coupons.validUntil') }} {{ formatDateTime(c.expiresAt, false) }}</span>
                  </div>
                </div>

                <!-- Radio / Checkmark -->
                <div
                  class="flex size-4 shrink-0 items-center justify-center rounded-full border transition-all"
                  :class="selectedCoupon?.id === c.id ? 'border-accent bg-accent text-ink' : 'border-white/20 bg-white/5'"
                >
                  <UIcon v-if="selectedCoupon?.id === c.id" name="i-lucide-check" class="size-2.5 font-bold" />
                </div>
              </div>
            </button>
          </div>

          <div v-else class="flex flex-col items-center justify-center py-10 text-center">
            <UIcon name="i-lucide-ticket" class="mb-2 size-8 text-n32" />
            <div class="text-sm font-semibold text-n56">{{ $t('orderConfirm.noAvailableCoupons') }}</div>
          </div>
        </div>
      </template>
    </UModal>


  </div>
</template>

<script setup lang="ts">
import type { DescriptorField, ElementOption, SkuInfo } from '~/generated/api/consumer_bff.pb'
import { formatDateTime } from '~/utils/money'
import { pickOrderElements } from '~/utils/order-elements'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const productApi = useProductApi()
const orderApi = useOrderApi()
const balanceApi = useBalanceApi()
const authStore = useAuthStore()
const regionLangStore = useRegionLangStore()
const toast = useToast()

const loading = ref(true)
const submitting = ref(false)

/** 游客判断：未登录时为 true */
const isGuest = computed(() => !authStore.token)

const items = ref<any[]>([])
const gameAccount = ref('')
const selectedServer = ref('')
const emailInput = ref('')
const remark = ref('')
/** 通知邮箱：游客必填（用于接收订单/卡密邮件），已登录用户预填账号邮箱、选填 */
const notifyEmail = ref('')
const dynamicElements = ref<Record<string, string>>({})
const descriptorFields = ref<DescriptorField[]>([])
const descriptorFailed = ref(false)
const elementOptionsMap = ref<Record<string, ElementOption[]>>({})

// Country/Region Selector
const checkoutCountries = ref<any[]>([])
const selectedCountry = ref<any>(null)

// Coupon State
const showCouponModal = ref(false)
const selectedCoupon = ref<any | null>(null)
const availableCoupons = ref<any[]>([])

// Payment & Balance State
const selectedPayment = ref('')
const userBalance = ref(0) // cents
const paymentMethods = ref<any[]>([])
/** 当前选中的方式（要判它需不需要支付密码） */
const currentMethod = computed(() => paymentMethods.value.find(m => m.key === selectedPayment.value))

/** 已创建但尚未支付的订单号（避免重复下单） */
const pendingOrderNo = ref('')

// Preview Checkout Response
const previewResult = ref<any>(null)

function getFieldLabel(atomCode: string): string {
  const map: Record<string, string> = {
    ACCOUNT: t('orderConfirm.atomAccount'),
    SERVER: t('orderConfirm.atomServer'),
    REGION: t('orderConfirm.atomRegion'),
    EMAIL: t('orderConfirm.atomEmail'),
    ROLE_ID: t('orderConfirm.atomRoleId'),
    CHARACTER_NAME: t('orderConfirm.atomCharacterName'),
    PLAYER_TAG: t('orderConfirm.atomPlayerTag'),
  }
  return map[atomCode] || atomCode
}

function getFieldPlaceholder(atomCode: string): string {
  if (atomCode === 'ACCOUNT') return t('orderConfirm.phAccount')
  if (atomCode === 'EMAIL') return t('orderConfirm.phEmail')
  if (atomCode === 'SERVER') return t('orderConfirm.phServer')
  if (atomCode === 'ROLE_ID') return t('orderConfirm.phRoleId')
  return t('orderConfirm.phDefault', { label: getFieldLabel(atomCode) })
}

interface ActiveFieldItem {
  atomCode: string;
  label: string;
  required: boolean;
  control: string;
  optionsMode: string;
}

const activeFields = computed<ActiveFieldItem[]>(() => {
  return descriptorFields.value.map(f => ({
    atomCode: f.atomCode,
    label: getFieldLabel(f.atomCode),
    required: f.required,
    control: f.control,
    optionsMode: f.optionsMode,
  }))
})

function isSelectField(field: ActiveFieldItem): boolean {
  return field.control === 'SELECT' || field.optionsMode === 'LOOKUP' || (elementOptionsMap.value[field.atomCode]?.length ?? 0) > 0
}

function getFieldValue(atomCode: string): string {
  if (atomCode === 'ACCOUNT') return gameAccount.value
  if (atomCode === 'EMAIL') return emailInput.value
  if (atomCode === 'SERVER') return selectedServer.value
  return dynamicElements.value[atomCode] || ''
}

function setFieldValue(atomCode: string, val: string) {
  if (atomCode === 'ACCOUNT') gameAccount.value = val
  else if (atomCode === 'EMAIL') emailInput.value = val
  else if (atomCode === 'SERVER') selectedServer.value = val
  dynamicElements.value[atomCode] = val
}

const currencySymbolMap: Record<string, string> = {
  PHP: '₱', MYR: 'RM', THB: '฿', VND: '₫', SGD: 'S$', CNY: '¥', HKD: 'HK$',
  TWD: 'NT$', JPY: '¥', KRW: '₩', USD: '$', IDR: 'Rp', GBP: '£', EUR: '€',
  AUD: 'A$', CAD: 'C$',
}

const methodNameMap: Record<string, string> = {
  alipay: 'Alipay', alipay_hk: 'Alipay HK', wechat: 'WeChat Pay', wechat_pay: 'WeChat Pay',
  card: 'Visa / Mastercard', paypal: 'PayPal', paynow: 'PayNow', fpx: 'FPX', gcash: 'GCash',
  maya: 'Maya', stripe: 'Card', grabpay: 'GrabPay',
}

function getMethodName(m: any): string {
  const code = m.methodCode || m.code || ''
  // 后端返的 name 是运营在后台逐语言配好的展示名（业务内容数据，i18n 铁律归后端），
  // 优先用它。此前这里先判 code === 'balance' 再看 name——后端返的是大写 BALANCE，
  // 这条永远走不到，纯属死代码；下面那张表同理只认小写码，留作最后兜底。
  if (m.name || m.title) return m.name || m.title
  if (methodNameMap[code]) return methodNameMap[code]
  return String(code).replace(/_/g, ' ').replace(/\b\w/g, (ch: string) => ch.toUpperCase())
}

function getFieldOptions(field: any) {
  const opts = elementOptionsMap.value[field.atomCode] || []
  if (opts.length > 0) {
    return opts.map((opt: any) => ({ label: opt.nativeName || opt.value, value: opt.value }))
  }
  return []
}

const baseCurrency = computed(() => previewResult.value?.currency || 'USD')

/** Major-unit number → formatted base-currency money */
function fmtBase(major: number | undefined | null): string {
  return formatMoney(Math.round(Number(major || 0) * 100), baseCurrency.value)
}

const subtotal = computed(() => {
  if (previewResult.value?.subtotalAmount) {
    return Number(previewResult.value.subtotalAmount) / 100
  }
  return items.value.reduce((sum, i) => sum + (i.price || 0) * (i.quantity || 1), 0)
})

const couponDiscount = computed(() => {
  if (previewResult.value?.discountAmount) {
    return Number(previewResult.value.discountAmount) / 100
  }
  return selectedCoupon.value ? selectedCoupon.value.value : 0
})

const finalTotal = computed(() => {
  if (previewResult.value?.payableAmount) {
    return Number(previewResult.value.payableAmount) / 100
  }
  return Math.max(0, subtotal.value - couponDiscount.value)
})

const localPayAmountFormatted = computed(() => {
  if (previewResult.value?.payAmount) {
    return (Number(previewResult.value.payAmount) / 100).toFixed(2)
  }
  return finalTotal.value.toFixed(2)
})

const localPayCurrencySymbol = computed(() => {
  const curr = previewResult.value?.payCurrency || selectedCountry.value?.payCurrency || 'USD'
  return currencySymbolMap[curr] || curr
})

const fxNote = computed(() => {
  const payCurrency = previewResult.value?.payCurrency
  const rate = Number(previewResult.value?.fxRateE8 || 0)
  if (!payCurrency || payCurrency === baseCurrency.value || !rate) return ''
  return `1 ${baseCurrency.value} ≈ ${(rate / 1e8).toFixed(4)} ${payCurrency}`
})

/** 1. 列表国家选择器 API (listCheckoutCountries) */
async function fetchCheckoutCountries() {
  try {
    const res = await orderApi.listCheckoutCountries()
    if (res.items && res.items.length > 0) {
      checkoutCountries.value = res.items.map(c => ({
        code: c.code,
        name: c.name,
        payCurrency: c.payCurrency,
      }))
      const curCode = (route.query.countryCode as string) || (route.query.region as string) || regionLangStore.region || 'US'
      selectedCountry.value = checkoutCountries.value.find(c => c.code === curCode) || checkoutCountries.value[0]
    }
  } catch {
    checkoutCountries.value = []
  }
}

/** 2. 本单可用支付方式 API (listPayMethods) */
async function fetchPayMethods(countryCode?: string) {
  try {
    const code = countryCode || selectedCountry.value?.code || regionLangStore.region
    const payRes = await orderApi.listPayMethods(code)
    if (payRes.items && payRes.items.length > 0) {
      paymentMethods.value = payRes.items.map((m: any) => ({
        key: m.methodCode || m.code,
        name: getMethodName(m),
        iconUrl: m.icon?.url || '',
        payCurrency: m.payCurrency || '',
        // 这一位决定要不要先收支付密码。丢了它就只能回去按方式码猜，而方式码是
        // 运营在路由总台自由填的，猜不准（历史上判小写 'balance'、后端返大写 BALANCE，
        // 条件永不成立，选了余额照样去调三方支付然后报错）。
        requiresPaymentPassword: !!m.requiresPaymentPassword,
      }))
      if (!selectedPayment.value || !paymentMethods.value.some(p => p.key === selectedPayment.value)) {
        selectedPayment.value = paymentMethods.value[0]?.key || ''
      }
    } else {
      paymentMethods.value = []
    }
  } catch {
    paymentMethods.value = []
  }
}

/** 3. 本单可用券列表 API (listOrderCoupons)，游客跳过 */
async function fetchOrderCoupons() {
  if (items.value.length === 0 || isGuest.value) return
  try {
    const couponRes = await orderApi.listOrderCoupons({
      items: items.value.map(i => ({
        productId: i.productId,
        skuId: i.skuId || i.productId,
        qty: i.quantity || 1,
      })),
    })
    if (couponRes.items && couponRes.items.length > 0) {
      availableCoupons.value = couponRes.items.map((c: any) => {
        const currency = (c.valueCurrency || 'USD').toUpperCase()
        const symbol = currencySymbolMap[currency] || '$'
        const majorVal = Number(c.valueAmount || 0) / 100
        const formattedVal = Number.isInteger(majorVal) ? String(majorVal) : majorVal.toFixed(2)
        const minVal = Number(c.thresholdAmount || 0) / 100
        const condition = minVal > 0
          ? t('coupons.minSpend', { amount: `${symbol}${Number.isInteger(minVal) ? String(minVal) : minVal.toFixed(2)}` })
          : t('coupons.noThreshold')

        return {
          id: c.userCouponId || c.couponId,
          userCouponId: c.userCouponId,
          couponId: c.couponId,
          name: c.title || c.name || t('orderConfirm.couponTitle'),
          value: majorVal,
          valueFormatted: formattedVal,
          symbol,
          currency,
          condition,
          expiresAt: c.expiresAt,
          couponType: c.couponType,
        }
      })
    } else {
      availableCoupons.value = []
    }
    // 数量变化后当前券可能不再可用
    if (selectedCoupon.value && !availableCoupons.value.some(c => c.id === selectedCoupon.value.id)) {
      selectedCoupon.value = null
    }
  } catch {
    availableCoupons.value = []
  }
}

/** 带 orderNo 进来 = 复用一张已建的订单（从订单详情点「立即支付」跳回来的场景） */
const isExistingOrder = computed(() => !!(route.query.orderNo || route.query.orderId))

/**
 * 已建订单：金额直接取订单自己的，不重算。
 *
 * 【为什么不能重算】previewCheckout 是拿 items + 当前选中的券现算的，而这张单下单时用的
 * 券、汇率、当时的价格都已经定死在订单上了。重算出来的数会跟实际扣款对不上——用了券的
 * 订单尤其明显：页面显示原价、实际按折后价扣，用户会以为被多扣了。
 * 钱是按 orderNo 扣的、不会扣错，但展示不能骗人。
 */
async function loadExistingOrderAmounts(orderNo: string) {
  try {
    const d: any = await orderApi.getOrderDetail(orderNo)
    previewResult.value = {
      subtotalAmount: d?.brief?.totalAmount,
      discountAmount: d?.discountAmount ?? d?.couponDiscountAmount ?? 0,
      payableAmount: d?.brief?.totalAmount,
      currency: d?.brief?.totalCurrency,
      payAmount: d?.payAmount,
      payCurrency: d?.payCurrency,
    }
  } catch {
    // 拿不到就退回重算——比整页没有金额强，差异只在用了券的单上。
    await triggerPreviewCheckout(true)
  }
}

/** 4. 结算预览 API (previewCheckout) */
async function triggerPreviewCheckout(force = false) {
  // 已建订单的金额已经定死，不能用当前选中的券去重算（见 loadExistingOrderAmounts）。
  if (isExistingOrder.value && !force) return
  if (items.value.length === 0) return
  try {
    const res = await orderApi.previewCheckout({
      items: items.value.map(i => ({
        productId: i.productId,
        skuId: i.skuId || i.productId,
        qty: i.quantity || 1,
      })),
      userCouponId: selectedCoupon.value?.userCouponId || selectedCoupon.value?.id || '',
      countryCode: selectedCountry.value?.code || 'US',
      methodCode: selectedPayment.value || '',
    })
    previewResult.value = res
  } catch {
    previewResult.value = null
  }
}

async function onSelectCountry(country: any) {
  selectedCountry.value = country
  await fetchPayMethods(country.code)
  await triggerPreviewCheckout()
}

function onCountryChange(e: Event) {
  const code = (e.target as HTMLSelectElement).value
  const country = checkoutCountries.value.find(c => c.code === code)
  if (country) onSelectCountry(country)
}

async function onSelectPaymentMethod(methodKey: string) {
  selectedPayment.value = methodKey
  await triggerPreviewCheckout()
}

async function cancelPendingOrderIfAny() {
  if (pendingOrderNo.value) {
    const oldNo = pendingOrderNo.value
    pendingOrderNo.value = ''
    try {
      await orderApi.cancelPayment(oldNo)
    } catch {}
  }
}

async function selectCoupon(coupon: any | null) {
  if (isExistingOrder.value) return
  await cancelPendingOrderIfAny()
  selectedCoupon.value = coupon
  showCouponModal.value = false
  await triggerPreviewCheckout()
}

async function setItemQty(item: any, qty: number) {
  if (isExistingOrder.value) return
  const next = normalizeQuantity(qty)
  if (next === item.quantity) return
  await cancelPendingOrderIfAny()
  item.quantity = next
  await fetchOrderCoupons()
  await triggerPreviewCheckout()
}

function normalizeQuantity(qty: number): number {
  return Math.max(1, Math.floor(Number(qty) || 1))
}

function onQtyInput(item: any, e: Event) {
  const input = e.target as HTMLInputElement
  setItemQty(item, Number(input.value))
  input.value = String(item.quantity)
}

async function loadData() {
  loading.value = true

  // Only a choice carried from the product form may prefill a business account.
  gameAccount.value = (route.query.account as string) || ''
  emailInput.value = (route.query.email as string) || authStore.user?.email || ''
  selectedServer.value = (route.query.server as string) || ''
  // 通知邮箱预填：已登录取 profile 邮箱，游客留空待用户手动填写
  notifyEmail.value = (route.query.notifyEmail as string) || authStore.user?.email || ''

  if (route.query.elements) {
    try {
      const parsed = JSON.parse(route.query.elements as string)
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('invalid checkout elements')
      }
      dynamicElements.value = Object.fromEntries(
        Object.entries(parsed).filter((entry): entry is [string, string] => typeof entry[1] === 'string'),
      )
      if (dynamicElements.value.ACCOUNT && !gameAccount.value) gameAccount.value = dynamicElements.value.ACCOUNT
      if (dynamicElements.value.EMAIL && !emailInput.value) emailInput.value = dynamicElements.value.EMAIL
      if (dynamicElements.value.SERVER && !selectedServer.value) selectedServer.value = dynamicElements.value.SERVER
    } catch {
      toast.add({ title: t('orderConfirm.elementsUnavailable'), color: 'error' })
    }
  }

  const productId = route.query.productId as string
  const skuId = route.query.skuId as string
  const qty = Number(route.query.quantity || 1)

  if (productId) {
    try {
      const [detail, elementDescRes] = await Promise.all([
        productApi.getProductDetail(productId),
        productApi.getOrderElementDescriptor(productId).catch(() => null),
      ])

      if (!elementDescRes || !Array.isArray(elementDescRes.fields)) {
        descriptorFailed.value = true
        descriptorFields.value = []
      } else {
        descriptorFailed.value = false
        descriptorFields.value = elementDescRes.fields
        for (const field of elementDescRes.fields) {
          if (field.optionsMode === 'LOOKUP') {
            try {
              const optRes = await productApi.getElementOptions(productId, field.atomCode)
              if (optRes && optRes.items && optRes.items.length > 0) {
                elementOptionsMap.value[field.atomCode] = optRes.items
              }
            } catch {
              toast.add({ title: t('orderConfirm.elementsUnavailable'), color: 'error' })
            }
          }
        }
      }

      let targetSku: SkuInfo | undefined
      if (detail.skus && detail.skus.length > 0) {
        targetSku = detail.skus.find(s => s.skuId === skuId) || detail.skus[0]
      }
      const priceVal = targetSku ? Number(targetSku.priceAmount) / 100 : Number((detail as any).minPrice || 0) / 100

      items.value = [
        {
          productId: detail.productId,
          skuId: targetSku?.skuId || skuId || detail.productId,
          name: detail.name,
          spec: targetSku?.specName || t('common.standardSpec'),
          price: priceVal,
          quantity: normalizeQuantity(qty),
          image: detail.coverImageUrl || '/logo.svg',
        }
      ]
    } catch {
      items.value = []
    }
  } else {
    items.value = []
  }

  // 并行调用结算接口：游客跳过优惠券与余额查询
  await Promise.all([
    fetchCheckoutCountries(),
    fetchPayMethods(),
    fetchOrderCoupons(), // 内部已判断游客跳过
    (async () => {
      if (isGuest.value) return // 游客无余额
      try {
        const balRes = await balanceApi.getBalance()
        if (balRes && (balRes as any).balanceAmount !== undefined) {
          userBalance.value = Number((balRes as any).balanceAmount)
        }
      } catch {}
    })()
  ])

  // 如果已存在 orderNo，检查其状态，已支付则直接跳转成功页
  const existingOrderNo = (route.query.orderNo as string) || (route.query.orderId as string) || ''
  if (existingOrderNo) {
    try {
      const detail = await orderApi.getOrderDetail(existingOrderNo)
      const st = (detail?.brief?.status || (detail as any)?.status || '').toUpperCase()
      if (st === 'PAID' || st === 'DELIVERED' || st === 'COMPLETED' || st === 'SUCCESS') {
        router.replace(paymentResultPath(existingOrderNo))
        return
      }
    } catch {}
  }

  // 已建订单读它自己的金额，新单才走结算预览
  await (existingOrderNo ? loadExistingOrderAmounts(existingOrderNo) : triggerPreviewCheckout())

  loading.value = false
}

/** 5a. 提交订单 API (createOrder)；已有订单号（query 或本页已创建）则复用 */
async function ensureOrderNo(): Promise<string> {
  const existingNo = (route.query.orderNo as string) || (route.query.orderId as string) || pendingOrderNo.value || ''
  if (existingNo) return existingNo

  const elements = pickOrderElements(activeFields.value, getFieldValue)
  const orderRes = await orderApi.createOrder({
    productId: items.value[0]?.productId || '',
    skuId: items.value[0]?.skuId || '',
    quantity: items.value[0]?.quantity || 1,
    accountInfo: elements.ACCOUNT || '',
    email: elements.EMAIL || '',
    region: regionLangStore.region,
    paymentMethod: selectedPayment.value,
    couponId: selectedCoupon.value?.userCouponId || selectedCoupon.value?.id || '',
    userCouponId: selectedCoupon.value?.userCouponId || selectedCoupon.value?.id || '',
    remark: remark.value,
    clientToken: 'ORD-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    countryCode: selectedCountry.value?.code || 'US',
    // notifyEmail：游客填写的通知邮箱；已登录用户可选填（空则后端取账号邮箱）
    notifyEmail: notifyEmail.value.trim(),
    items: items.value.map(i => ({
      productId: i.productId,
      skuId: i.skuId || i.productId,
      qty: i.quantity,
      elementValues: JSON.stringify(elements),
    })),
  })

  const orderNo = orderRes.orderNo || orderRes.orderId || ('ORD' + Date.now())
  pendingOrderNo.value = orderNo
  return orderNo
}

/** 5b. 确认支付：需要验密的方式先弹支付密码框 */
async function handleConfirmPay() {
  if (!isExistingOrder.value && !pendingOrderNo.value) {
    if (descriptorFailed.value) {
      toast.add({ title: t('orderConfirm.elementsUnavailable'), color: 'error' })
      return
    }
    for (const field of activeFields.value) {
      if (field.required && isSelectField(field) && getFieldOptions(field).length === 0) {
        toast.add({ title: t('orderConfirm.elementsUnavailable'), color: 'error' })
        return
      }
      if (field.required && !getFieldValue(field.atomCode).trim()) {
        toast.add({ title: t('orderConfirm.pleaseFillField', { label: field.label }), color: 'warning', icon: 'i-lucide-triangle-alert' })
        return
      }
    }
  }

  // 游客必须填写通知邮箱（用于接收卡密邮件）
  if (isGuest.value && !notifyEmail.value.trim()) {
    toast.add({ title: t('orderConfirm.notifyEmailRequired'), color: 'warning', icon: 'i-lucide-triangle-alert' })
    return
  }

  submitting.value = true
  try {
    const orderNo = await ensureOrderNo()

    // 需支付密码的方式：直接流转至 payment-processing 页面承接输入，提单页直接替换出栈
    if (currentMethod.value?.requiresPaymentPassword) {
      router.replace(`/payment-processing?orderNo=${orderNo}&needPassword=1&methodCode=${encodeURIComponent(selectedPayment.value)}`)
      return
    }

    try {
      await doInitiatePayment(orderNo)
    } catch (err: any) {
      toast.add({ title: t('orderDetail.payInitFailed'), description: err.message || t('common.networkError'), color: 'error', icon: 'i-lucide-circle-x' })
    }
  } catch (err: any) {
    toast.add({ title: t('orderConfirm.createOrderFailed'), description: err.message || t('common.networkError'), color: 'error', icon: 'i-lucide-circle-x' })
  } finally {
    submitting.value = false
  }
}

/**
 * 发起支付（所有方式共用）。
 *
 * 内部账户支付当场完成，没有 clientActionPayload：直接去结果页；
 * OKPay 的 USDT 方式在本页跳转，回跳处理页再核验支付状态；其余方式保留原流程。
 */
async function doInitiatePayment(orderNo: string, paymentPassword?: string) {
  const isOKPay = selectedPayment.value.toUpperCase() === 'USDT'
  const payInit = await orderApi.initiatePayment(orderNo, {
    orderNo,
    methodCode: selectedPayment.value,
    countryCode: selectedCountry.value?.code || 'US',
    returnUrl: isOKPay
      ? window.location.origin + '/payment-processing?orderNo=' + encodeURIComponent(orderNo)
      : paymentReturnUrl(window.location.origin, orderNo),
    paymentPassword: paymentPassword || '',
  })

  if (isOKPay && payInit?.clientActionType === 'redirect' && payInit.clientActionPayload) {
    const target = new URL(payInit.clientActionPayload)
    if (!['https:', 'http:'].includes(target.protocol)) {
      throw new Error('Invalid payment redirect URL')
    }
    window.location.assign(target.href)
    return
  }
  if (payInit?.clientActionPayload) {
    window.open(payInit.clientActionPayload, '_blank')
    router.replace(`/payment-processing?orderNo=${orderNo}&paymentNo=${payInit.paymentNo || ''}&methodCode=${encodeURIComponent(selectedPayment.value)}`)
    return
  }
  router.replace(paymentResultPath(orderNo))
}


onMounted(() => {
  loadData()
})
</script>
