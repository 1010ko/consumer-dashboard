<template>
  <div>
    <!-- 与商品详情页同一套规格（参考 LootBar）：主栏 + 296px 侧栏、输入框 38、按钮 40、小圆角 -->
    <nav class="mb-4 flex min-w-0 items-center gap-1 text-sm" :aria-label="$t('market.breadcrumb')">
      <NuxtLink :to="storeContext.path('/')" class="shrink-0 no-underline"><span class="mk-link">{{ $t('nav.home') }}</span></NuxtLink>
      <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-n32" />
      <span class="truncate font-medium text-fg">{{ $t('orderConfirm.title') }}</span>
    </nav>

    <h1 class="mb-4 text-2xl font-semibold leading-8 text-fg desk:text-[28px] desk:leading-9">{{ $t('orderConfirm.title') }}</h1>

    <!-- Guest checkout notice -->
    <div v-if="!isLoggedIn" class="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-amber-50 px-4 py-3 ring-1 ring-inset ring-amber-200">
      <div class="flex min-w-0 items-center gap-2.5">
        <UIcon name="i-lucide-user" class="shrink-0 text-amber-600" />
        <span class="text-[13px] font-medium leading-5 text-amber-900">{{ $t('orderConfirm.guestEmailNotice') }}</span>
      </div>
      <button type="button" class="btn btn--outline btn--sm h-10 desk:h-8 shrink-0 rounded-md bg-white" @click="openLogin">
        {{ $t('header.loginShort') }}
      </button>
    </div>

    <!-- Loading skeleton -->
    <div v-if="loading" class="grid gap-4 desk:grid-cols-[minmax(0,1fr)_296px]">
      <div class="flex flex-col gap-4">
        <div class="skeleton h-28 rounded-lg" />
        <div class="skeleton h-64 rounded-lg" />
        <div class="skeleton h-56 rounded-lg" />
      </div>
      <div class="skeleton h-72 rounded-lg" />
    </div>

    <!-- No product -->
    <div v-else-if="!items.length" class="card flex flex-col items-center justify-center px-4 py-16 text-center">
      <UIcon name="i-lucide-shopping-cart" class="mb-3 size-8 text-n32" />
      <div class="text-sm font-semibold text-fg">{{ $t('common.noData') }}</div>
      <NuxtLink :to="storeContext.path('/products')" class="btn btn--tonal btn--sm mt-5 no-underline">
        {{ $t('orders.goShopping') }}
      </NuxtLink>
    </div>

    <div v-else class="grid items-start gap-4 desk:grid-cols-[minmax(0,1fr)_296px]">
      <!-- ── 主栏 ─────────────────────────────────────────────────────────── -->
      <div class="flex min-w-0 flex-col gap-4">
        <!-- 1. 商品 -->
        <section v-for="item in items" :key="item.storeSkuId" class="card flex gap-4 p-4">
          <MarketThumb :src="item.image" :name="item.name" class="h-[72px] w-[72px] rounded-lg" />

          <div class="flex min-w-0 flex-1 flex-col justify-between gap-2 tab:flex-row tab:items-center">
            <div class="min-w-0">
              <div class="truncate text-base font-semibold leading-6 text-fg">{{ item.name }}</div>
              <div class="mt-0.5 text-[13px] text-n56">{{ item.spec }}</div>
              <div class="mt-1 text-[13px] text-n56">
                {{ $t('common.unitPrice') }}
                <span class="ml-1 font-semibold tabular-nums text-fg">{{ formatMoney(item.priceAmount, item.priceCurrency) }}</span>
              </div>
            </div>

            <div class="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                class="btn btn--outline btn--icon h-10 w-10 rounded-md desk:h-8 desk:w-8"
                :disabled="item.quantity <= 1"
                :aria-label="$t('common.qty')"
                @click="setItemQty(item, item.quantity - 1)"
              >
                <UIcon name="i-lucide-minus" />
              </button>
              <input
                type="number"
                min="1"
                :value="item.quantity"
                class="field field--sm h-10 w-14 rounded-md desk:h-8 px-0 text-center font-semibold tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none disabled:opacity-60"
                @change="onQtyInput(item, $event)"
              />
              <button
                type="button"
                class="btn btn--outline btn--icon h-10 w-10 rounded-md desk:h-8 desk:w-8"
                :aria-label="$t('common.qty')"
                @click="setItemQty(item, item.quantity + 1)"
              >
                <UIcon name="i-lucide-plus" />
              </button>
            </div>
          </div>
        </section>

        <!-- 2. 下单信息（动态要素 + 通知邮箱） -->
        <section class="card p-4 tab:p-5">
          <h2 class="mb-4 text-base font-semibold text-fg">{{ $t('orderConfirm.rechargeInfoTitle') }}</h2>

          <p v-if="descriptorFailed" class="mb-4 flex items-center gap-2 text-sm text-red">
            {{ $t('orderConfirm.elementsUnavailable') }}
            <button type="button" class="btn btn--tonal btn--sm" @click="loadData">{{ $t('common.retry') }}</button>
          </p>

          <div class="grid gap-4 tab:grid-cols-2">
            <div v-for="field in activeFields" :key="field.atomCode" :class="field.control === 'TEXTAREA' ? 'tab:col-span-2' : ''">
              <label class="label" :for="isSelectField(field) || field.control === 'TEXTAREA' ? undefined : `element-input-${field.atomCode}`">
                {{ field.label }}
                <span v-if="field.required" class="text-red">*</span>
              </label>

              <!-- SELECT / LOOKUP -->
              <div v-if="isSelectField(field)" class="relative">
                <select
                  class="field field--sm h-11 desk:h-[38px] appearance-none rounded-lg pr-10"
                  :value="getFieldValue(field.atomCode)"
                  @change="setFieldValue(field.atomCode, ($event.target as HTMLSelectElement).value)"
                >
                  <option value="" disabled>
                    {{ field.required ? $t('orderConfirm.pleaseSelect') : $t('orderConfirm.pleaseSelectOptional') }}
                  </option>
                  <option v-for="opt in getFieldOptions(field)" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
                </select>
                <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-n56" />
              </div>

              <!-- TEXTAREA -->
              <textarea
                v-else-if="field.control === 'TEXTAREA'"
                :value="getFieldValue(field.atomCode)"
                :placeholder="getFieldPlaceholder(field.atomCode)"
                class="field field--textarea min-h-20 rounded-lg"
                @input="setFieldValue(field.atomCode, ($event.target as HTMLTextAreaElement).value)"
              />

              <!-- TEXT -->
              <input
                v-else
                :id="`element-input-${field.atomCode}`"
                type="text"
                :value="getFieldValue(field.atomCode)"
                :placeholder="getFieldPlaceholder(field.atomCode)"
                class="field field--sm h-11 desk:h-[38px] rounded-lg"
                @input="setFieldValue(field.atomCode, ($event.target as HTMLInputElement).value)"
              />
            </div>

            <!-- Notify email（商品自带接收邮箱时就用它，不再另填） -->
            <div v-if="!emailFromElement">
              <label class="label flex items-center gap-1.5" for="notify-email-input">
                {{ $t('orderConfirm.notifyEmailTitle') }}
                <span v-if="!isLoggedIn" class="text-red">*</span>
                <span v-else class="font-normal text-n56">（{{ $t('common.optional') }}）</span>
              </label>
              <input
                id="notify-email-input"
                v-model="notifyEmail"
                type="email"
                autocomplete="email"
                :required="!isLoggedIn"
                :placeholder="!isLoggedIn ? $t('orderConfirm.phEmail') : $t('orderConfirm.notifyEmailPlaceholder')"
                class="field field--sm h-11 desk:h-[38px] rounded-lg"
              />
              <p v-if="isLoggedIn" class="mt-1.5 text-xs leading-[18px] text-n56">{{ $t('orderConfirm.notifyEmailDesc') }}</p>
            </div>
            <div v-if="!isLoggedIn">
              <label class="label" for="notify-email-confirm-input">{{ emailFromElement ? $t('orderConfirm.deliveryEmailConfirmTitle') : $t('orderConfirm.notifyEmailConfirmTitle') }}</label>
              <input
                id="notify-email-confirm-input"
                v-model="notifyEmailConfirm"
                type="email"
                autocomplete="off"
                required
                :placeholder="$t('orderConfirm.phEmailConfirm')"
                class="field field--sm h-11 desk:h-[38px] rounded-lg"
                @paste.prevent
              />
            </div>
          </div>

          <p class="mt-4 flex items-start gap-2 text-xs leading-[18px] text-n56">
            <UIcon name="i-lucide-info" class="mt-px shrink-0" style="width: 14px; height: 14px" />
            <span>{{ $t('orderConfirm.confirmNotice') }}</span>
          </p>
        </section>

        <!-- 3. 支付方式 -->
        <section class="card p-4 tab:p-5">
          <h2 class="mb-4 text-base font-semibold text-fg">{{ $t('orderConfirm.payMethodTitle') }}</h2>

          <!-- 钱包支付（固定为当前商城地区与币种，会员专属） -->
          <div v-if="showBalance" class="mb-4">
            <button
              type="button"
              class="mk-pay"
              :aria-pressed="selectedPayment === 'BALANCE'"
              @click="onSelectPaymentMethod('BALANCE')"
            >
              <span class="mk-pay__icon"><UIcon name="i-lucide-wallet" /></span>
              <span class="min-w-0 flex-1">
                <span class="block truncate text-sm font-medium text-fg">{{ $t('orderConfirm.balancePay') }}</span>
                <span class="mt-0.5 block text-xs text-n56">
                  {{ $t('orderConfirm.balanceAvailable', { balance: formatMoney(userBalance, userBalanceCurrency || 'USD') }) }}
                </span>
                <span v-if="isBalanceInsufficient" class="mt-1 block text-xs font-medium text-amber-700">
                  {{ $t('orderConfirm.balanceInsufficient') }}
                  <NuxtLink :to="storeContext.path('/balance')" target="_blank" class="ml-1.5 underline">
                    {{ $t('orderConfirm.rechargeNow') }}
                  </NuxtLink>
                </span>
              </span>
              <span v-if="userBalanceCurrency" class="badge badge--neutral">{{ userBalanceCurrency }}</span>
              <span class="mk-pay__radio" />
            </button>
          </div>

          <!-- 其他支付方式（随选中的支付国家变化） -->
          <div :class="showBalance ? 'border-t border-n8 pt-4' : ''">
            <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span class="text-[13px] font-medium text-n72">{{ $t('orderConfirm.otherPayMethods') }}</span>
              <div class="relative w-48 tab:w-56">
                <select
                  class="field field--sm h-10 appearance-none rounded-md pr-8 text-xs desk:h-8"
                  :value="selectedCountry?.code || ''"
                  :disabled="!checkoutCountries.length"
                  :aria-label="$t('orderConfirm.selectSettlementCountry')"
                  @change="onCountryChange"
                >
                  <option v-if="!checkoutCountries.length" value="" disabled>{{ $t('orderConfirm.selectSettlementCountry') }}</option>
                  <option v-for="c in checkoutCountries" :key="c.code" :value="c.code">{{ c.name }} · {{ c.payCurrency }}</option>
                </select>
                <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-n56" style="width: 14px; height: 14px" />
              </div>
            </div>

            <div v-if="thirdPartyMethods.length" class="grid gap-2 tab:grid-cols-2">
              <button
                v-for="{ method, pricing } in methodRows"
                :key="method.key"
                type="button"
                class="mk-pay"
                :aria-pressed="selectedPayment === method.key"
                @click="onSelectPaymentMethod(method.key)"
              >
                <span class="mk-pay__icon">
                  <img v-if="method.iconUrl" :src="method.iconUrl" :alt="method.name" class="h-full w-full object-contain" />
                  <UIcon v-else name="i-lucide-credit-card" />
                </span>
                <span class="flex min-w-0 flex-1 flex-col gap-1">
                  <span class="truncate text-sm font-medium text-fg">{{ method.name }}</span>
                  <span class="flex flex-wrap items-center gap-1">
                    <template v-if="pricing">
                      <span
                        v-if="pricing.campaignEligible && Number(pricing.campaignDiscountAmount || 0) > 0"
                        class="mk-pay__promo"
                      >
                        <UIcon name="i-lucide-sparkles" style="width: 12px; height: 12px" />
                        {{ $t('payCampaign.orderDiscount', { amount: formatMoney(pricing.campaignDiscountAmount, pricing.currency || method.payCurrency || 'USD') }) }}
                      </span>
                      <span
                        v-else-if="!pricing.campaignEligible && pricing.campaignIneligibleReason"
                        class="text-xs text-n56"
                      >
                        {{ formatIneligibleReason(pricing.campaignIneligibleReason, $t) }}
                      </span>
                    </template>
                    <span v-else-if="method.campaign" class="mk-pay__promo">
                      <UIcon name="i-lucide-sparkles" style="width: 12px; height: 12px" />
                      {{ formatCampaignRule(method.campaign, $t, $i18n.locale) }}
                    </span>
                    <span v-if="method.payCurrency" class="badge badge--neutral">{{ method.payCurrency }}</span>
                    <span v-if="Number(method.feeRateBps || 0) > 0" class="badge badge--neutral">
                      +{{ Number(method.feeRateBps) / 100 }}% {{ $t('orderConfirm.fee') }}
                    </span>
                  </span>
                </span>
                <span class="mk-pay__radio" />
              </button>
            </div>
            <div v-else class="rounded-lg bg-n4 py-6 text-center text-xs text-n56">
              {{ $t('orderConfirm.noPayMethods') }}
            </div>
          </div>
        </section>

        <!-- 4. 优惠券（会员专属） -->
        <button
          v-if="isLoggedIn"
          type="button"
          class="card card--hover flex w-full items-center gap-3 p-4 text-left"
          @click="showCouponModal = true"
        >
          <span class="mk-pay__icon"><UIcon name="i-lucide-ticket" /></span>
          <span class="min-w-0 flex-1">
            <span class="block text-sm font-medium text-fg">{{ $t('orderConfirm.couponTitle') }}</span>
            <span class="block truncate text-xs text-n56">
              <template v-if="selectedCoupon">{{ selectedCoupon.name }}</template>
              <template v-else-if="availableCoupons.length">{{ $t('orderConfirm.couponAvailableCount', { count: availableCoupons.length }) }}</template>
              <template v-else>{{ $t('orderConfirm.noCouponAvailable') }}</template>
            </span>
          </span>
          <span v-if="selectedCoupon && couponDiscount > 0" class="badge badge--green tabular-nums">-{{ fmtBase(couponDiscount) }}</span>
          <UIcon name="i-lucide-chevron-right" class="shrink-0 text-n56" />
        </button>
      </div>

      <!-- ── 侧栏：费用明细（桌面吸顶） ──────────────────────────────────── -->
      <aside class="card p-4 desk:sticky" style="top: calc(var(--header-h) + 16px)">
        <h2 class="mb-3 text-base font-semibold text-fg">{{ $t('orderConfirm.feeDetailTitle') }}</h2>

        <dl class="flex flex-col gap-2.5 text-[13px]">
          <div class="flex justify-between gap-3">
            <dt class="shrink-0 whitespace-nowrap text-n56">{{ $t('orderConfirm.productTotal') }}</dt>
            <dd class="font-medium tabular-nums text-fg">{{ fmtBase(subtotal) }}</dd>
          </div>
          <div v-if="memberDiscount > 0" class="flex justify-between gap-3">
            <dt class="shrink-0 whitespace-nowrap text-n56">{{ $t('orderConfirm.memberDiscount') }}</dt>
            <dd class="font-medium tabular-nums text-green">-{{ fmtBase(memberDiscount) }}</dd>
          </div>
          <div v-if="couponDiscount > 0" class="flex justify-between gap-3">
            <dt class="shrink-0 whitespace-nowrap text-n56">{{ $t('orderConfirm.couponDiscount') }}</dt>
            <dd class="font-medium tabular-nums text-green">-{{ fmtBase(couponDiscount) }}</dd>
          </div>
          <!-- default 视图这里写的是 VM 里不存在的 baseCurrency（运行时 undefined → formatMoney 默认 USD），这里显式写出同样的兜底 -->
          <div v-if="campaignDiscount > 0" class="flex justify-between gap-3">
            <dt class="shrink-0 whitespace-nowrap text-n56">{{ $t('orderConfirm.payCampaignDiscount') }}</dt>
            <dd class="font-medium tabular-nums text-green">-{{ formatMoney(campaignDiscount, currentMethodPricing?.currency || 'USD') }}</dd>
          </div>
          <div class="flex justify-between gap-3">
            <dt class="shrink-0 whitespace-nowrap text-n56">
              {{ $t('orderConfirm.paymentFee') }}
              <template v-if="Number(currentMethod?.feeRateBps || 0) > 0">({{ feeRatePercent }})</template>
            </dt>
            <dd class="font-medium tabular-nums text-fg">{{ estimatedFeeAmountMinor > 0 ? `+${feeAmountDisplay}` : feeAmountDisplay }}</dd>
          </div>
        </dl>
        <!-- 规格（payment-provider-account）：退款只退应付，手续费不退——下单前说清 -->
        <p v-if="estimatedFeeAmountMinor > 0" class="mt-2 text-xs leading-[18px] text-n56">{{ $t('orderConfirm.feeNonRefundable') }}</p>

        <div class="mt-3 flex items-start justify-between gap-3 border-t border-n8 pt-3">
          <div class="min-w-0">
            <div class="text-sm font-medium text-fg">{{ $t('orderConfirm.payAmount') }}</div>
            <div v-if="fxNote" class="mt-0.5 text-xs text-n56">{{ fxNote }}</div>
            <div v-if="fxNote" class="text-xs text-n56">{{ $t('orderConfirm.fxNote') }}</div>
          </div>
          <div class="mk-price mk-grad-text shrink-0 text-2xl">{{ payAmountDisplay }}</div>
        </div>

        <div v-if="campaignDiscount > 0" class="mt-2 flex items-center gap-1 text-xs font-medium text-amber-700">
          <UIcon name="i-lucide-sparkles" class="shrink-0" style="width: 12px; height: 12px" />
          <span>{{ $t('payCampaign.appliedNotice') }}</span>
        </div>
        <div v-else-if="currentMethod?.campaign && isLoggedIn" class="mt-2 flex items-center gap-1 text-xs font-medium text-amber-700">
          <UIcon name="i-lucide-sparkles" class="shrink-0" style="width: 12px; height: 12px" />
          <span>{{ $t('payCampaign.appliedAtPayNotice') }}</span>
        </div>
        <div v-else-if="currentMethod?.campaign && !isLoggedIn" class="mt-2 flex items-center gap-1 text-xs font-medium text-amber-700">
          <UIcon name="i-lucide-sparkles" class="shrink-0" style="width: 12px; height: 12px" />
          <button type="button" class="text-left underline" @click="openLogin">{{ $t('payCampaign.loginToEnjoyNotice') }}</button>
        </div>

        <p v-if="previewError" class="mt-3 flex items-start gap-2 rounded-md bg-red-50 px-3 py-2 text-xs font-medium leading-[18px] text-red">
          <UIcon name="i-lucide-circle-alert" class="mt-px shrink-0" style="width: 14px; height: 14px" />
          <span>{{ previewError }}</span>
        </p>

        <!-- 手机/平板用吸底栏支付，这里只在桌面显示（hidden 放外层：首屏内联 CSS 的 .flex 会压过同元素上的 hidden） -->
        <div class="hidden desk:block">
          <button type="button" class="btn btn--filled mt-4 h-10 w-full rounded-lg text-[15px]" :disabled="submitting" @click="handleConfirmPay">
            <UIcon v-if="submitting" name="i-lucide-loader-circle" class="animate-spin" />
            <span>{{ $t('orderConfirm.confirmPay') }}</span>
          </button>
        </div>

        <p class="mt-3 flex items-center justify-center gap-1.5 text-xs text-n56">
          <UIcon name="i-lucide-shield-check" style="width: 14px; height: 14px" />
          {{ $t('paymentResult.securityGuarantee') }}
        </p>
      </aside>
    </div>

    <!-- 手机/平板：吸底支付栏 -->
    <div v-if="!loading && items.length" class="mk-buybar fixed inset-x-0 bottom-0 z-40 border-t border-n8 bg-white pb-[env(safe-area-inset-bottom)] desk:hidden">
      <div class="mk-container flex h-16 items-center gap-3">
        <div class="min-w-0 flex-1">
          <div class="text-xs text-n56">{{ $t('orderConfirm.payAmount') }}</div>
          <div class="mk-price mk-grad-text truncate text-xl">{{ payAmountDisplay }}</div>
        </div>
        <button type="button" class="btn btn--filled h-11 shrink-0 rounded-full px-7 text-sm" :disabled="submitting" @click="handleConfirmPay">
          <UIcon v-if="submitting" name="i-lucide-loader-circle" class="animate-spin" />
          <span>{{ $t('orderConfirm.confirmPay') }}</span>
        </button>
      </div>
    </div>

    <!-- Coupon picker -->
    <UModal v-model:open="showCouponModal" :title="$t('orderConfirm.selectCouponModalTitle')" :ui="{ content: 'max-w-md' }">
      <template #body>
        <div class="flex flex-col gap-2">
          <button
            type="button"
            class="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left ring-1 ring-inset transition-colors duration-150"
            :class="!selectedCoupon ? 'bg-accent-16 ring-accent' : 'ring-n16 hover:ring-n32'"
            @click="selectCoupon(null)"
          >
            <span class="flex items-center gap-2.5 text-[13px] font-medium text-fg">
              <UIcon name="i-lucide-ban" class="text-n56" />
              {{ $t('orderConfirm.doNotUseCoupon') }}
            </span>
            <span class="mk-pay__radio" :data-on="!selectedCoupon" />
          </button>

          <div v-if="availableCoupons.length" class="flex max-h-80 flex-col gap-2 overflow-y-auto pr-0.5">
            <button
              v-for="c in availableCoupons"
              :key="c.userCouponId"
              type="button"
              class="flex overflow-hidden rounded-lg text-left ring-1 ring-inset transition-colors duration-150"
              :class="selectedCoupon?.userCouponId === c.userCouponId ? 'ring-2 ring-accent' : 'ring-n16 hover:ring-n32'"
              @click="selectCoupon(c)"
            >
              <span class="flex w-24 shrink-0 flex-col items-center justify-center border-r border-dashed border-n16 bg-accent-16 px-2 py-2.5 text-center">
                <span class="flex items-baseline" style="color: var(--color-accent-pressed)">
                  <span class="text-xl font-bold tabular-nums">{{ c.valueText }}</span>
                  <span v-if="c.isPercent" class="ml-0.5 text-xs font-bold">{{ $t('coupons.discountOff') }}</span>
                </span>
                <span class="mt-0.5 line-clamp-1 text-[11px] text-n56">{{ c.condition }}</span>
              </span>
              <span class="flex min-w-0 flex-1 items-center justify-between gap-2.5 p-3">
                <span class="min-w-0 flex-1">
                  <span class="block truncate text-[13px] font-medium text-fg">{{ c.name }}</span>
                  <span v-if="c.expiresAt" class="mt-1 block text-[11px] text-n56">
                    {{ $t('coupons.validUntil') }} {{ formatDateTime(c.expiresAt, false) }}
                  </span>
                </span>
                <span class="mk-pay__radio" :data-on="selectedCoupon?.userCouponId === c.userCouponId" />
              </span>
            </button>
          </div>

          <div v-else class="flex flex-col items-center justify-center py-10 text-center">
            <UIcon name="i-lucide-ticket" class="mb-2 size-8 text-n32" />
            <div class="text-sm text-n56">{{ $t('orderConfirm.noAvailableCoupons') }}</div>
          </div>
        </div>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import type { OrderConfirmPageVM } from '~/composables/useOrderConfirmPage'
import { formatCampaignRule, formatIneligibleReason } from '~/utils/campaign'
import { formatDateTime, formatMoney } from '~/utils/money'
import MarketThumb from '../components/MarketThumb.vue'

const props = defineProps<{ vm: OrderConfirmPageVM }>()
const {
  loading, submitting, items, notifyEmail, notifyEmailConfirm, emailFromElement, descriptorFailed, activeFields,
  checkoutCountries, selectedCountry, showCouponModal, selectedCoupon, availableCoupons,
  selectedPayment, userBalance, userBalanceCurrency, thirdPartyMethods, showBalance,
  currentMethod, isBalanceInsufficient, previewError,
  methodPricingsMap, currentMethodPricing, campaignDiscount,
  subtotal, memberDiscount, couponDiscount, payAmountDisplay, feeAmountDisplay, estimatedFeeAmountMinor, feeRatePercent, fxNote,
  fmtBase, isSelectField, getFieldValue, setFieldValue, getFieldOptions, getFieldPlaceholder,
  onCountryChange, onSelectPaymentMethod, selectCoupon, setItemQty, onQtyInput,
  loadData, handleConfirmPay,
  isLoggedIn, openLogin,
} = toRefs(props.vm)

const storeContext = useStoreContext()

/** 支付方式配上各自的定价（活动优惠），模板里取局部变量 pricing，v-if 才能收窄类型 */
const methodRows = computed(() => thirdPartyMethods.value.map(method => ({ method, pricing: methodPricingsMap.value[method.key] })))
</script>
