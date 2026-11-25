<template>
  <div>
    <ArcadePageHead :title="$t('orderConfirm.title')" back="/products" />

    <!-- 访客提示：邮箱用于接收卡密，登录后可用余额与优惠券 -->
    <div v-if="!isLoggedIn" class="ac-panel mb-4 flex flex-wrap items-center gap-3 px-4 py-3">
      <span class="ac-status ac-status--warn h-8 w-8"><UIcon name="i-lucide-user" style="width: 16px; height: 16px" /></span>
      <span class="min-w-0 flex-1 text-sm">{{ $t('orderConfirm.guestEmailNotice') }}</span>
      <button type="button" class="ac-btn ac-btn--line ac-btn--sm shrink-0" @click="openLogin">{{ $t('header.loginShort') }}</button>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="grid gap-5 desk:grid-cols-[1fr_380px]">
      <div class="flex flex-col gap-5">
        <div class="skeleton h-32 rounded-xl" />
        <div class="skeleton h-56 rounded-xl" />
        <div class="skeleton h-64 rounded-xl" />
      </div>
      <div class="skeleton h-80 rounded-xl" />
    </div>

    <!-- No product -->
    <div v-else-if="!items.length" class="ac-panel mx-auto flex max-w-[480px] flex-col items-center px-6 py-14 text-center">
      <span class="ac-status ac-status--brand h-14 w-14"><UIcon name="i-lucide-shopping-cart" style="width: 26px; height: 26px" /></span>
      <div class="mt-4 text-base font-bold">{{ $t('common.noData') }}</div>
      <NuxtLink :to="storeContext.path('/products')" class="ac-btn ac-btn--primary mt-6 no-underline">{{ $t('orders.goShopping') }}</NuxtLink>
    </div>

    <div v-else class="grid gap-5 desk:grid-cols-[1fr_380px] desk:items-start">
      <!-- ── 左栏：编号步骤卡 ── -->
      <div class="flex min-w-0 flex-col gap-3">
        <!-- 1. 商品 -->
        <section class="ac-step">
          <div class="ac-step__head">
            <span class="ac-step__num">1</span>
            <h2 class="ac-step__title">{{ $t('orderConfirm.productInfoTitle') }}</h2>
          </div>
          <div class="flex flex-col divide-y" style="--tw-divide-opacity: 1; border-color: var(--ac-step-line)">
            <div v-for="item in items" :key="item.storeSkuId" class="flex gap-4 py-3 first:pt-0 last:pb-0" style="border-color: var(--ac-step-line)">
              <ArcadeThumb :src="item.image" :name="item.name" class="h-20 w-20 rounded-lg" text-class="text-3xl" />
              <div class="min-w-0 flex-1">
                <div class="truncate text-[15px] font-bold">{{ item.name }}</div>
                <div class="ac-step__hint mt-0.5 text-[13px]">{{ item.spec }}</div>
                <div class="mt-2.5 flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <div class="ac-step__hint">{{ $t('common.unitPrice') }}</div>
                    <div class="text-[15px] font-bold tabular-nums" style="color: var(--ac-price)">{{ formatMoney(item.priceAmount, item.priceCurrency) }}</div>
                  </div>
                  <div class="flex items-center gap-2">
                    <button
                      type="button"
                      class="flex h-9 w-9 items-center justify-center rounded-full bg-[#f1ecff] text-[#1f0b2b] transition-opacity disabled:opacity-40"
                      :disabled="item.quantity <= 1"
                      :aria-label="$t('common.qty')"
                      @click="setItemQty(item, item.quantity - 1)"
                    >
                      <UIcon name="i-lucide-minus" style="width: 16px; height: 16px" />
                    </button>
                    <input
                      type="number"
                      min="1"
                      :value="item.quantity"
                      class="ac-input h-9 w-16 px-0 text-center tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                      @change="onQtyInput(item, $event)"
                    />
                    <button
                      type="button"
                      class="flex h-9 w-9 items-center justify-center rounded-full bg-[#f1ecff] text-[#1f0b2b]"
                      :aria-label="$t('common.qty')"
                      @click="setItemQty(item, item.quantity + 1)"
                    >
                      <UIcon name="i-lucide-plus" style="width: 16px; height: 16px" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- 2. 下单信息 -->
        <section class="ac-step">
          <div class="ac-step__head">
            <span class="ac-step__num">2</span>
            <h2 class="ac-step__title">{{ $t('orderConfirm.rechargeInfoTitle') }}</h2>
          </div>

          <div v-if="descriptorFailed" class="ac-alert ac-alert--error mb-4 items-center">
            <UIcon name="i-lucide-circle-alert" />
            <span class="flex-1">{{ $t('orderConfirm.elementsUnavailable') }}</span>
            <button type="button" class="ac-btn ac-btn--line ac-btn--sm shrink-0" @click="loadData">{{ $t('common.retry') }}</button>
          </div>

          <div class="flex flex-col gap-4">
            <div v-for="field in activeFields" :key="field.atomCode">
              <label class="ac-label" :for="`element-input-${field.atomCode}`">
                {{ field.label }}
                <span v-if="field.required" class="text-[#e5484d]">*</span>
              </label>

              <div v-if="isSelectField(field)" class="relative">
                <select
                  :id="`element-input-${field.atomCode}`"
                  class="ac-input appearance-none pr-10"
                  :value="getFieldValue(field.atomCode)"
                  @change="setFieldValue(field.atomCode, ($event.target as HTMLSelectElement).value)"
                >
                  <option value="" disabled>
                    {{ field.required ? $t('orderConfirm.pleaseSelect') : $t('orderConfirm.pleaseSelectOptional') }}
                  </option>
                  <option v-for="opt in getFieldOptions(field)" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
                </select>
                <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#6f5b7b]" style="width: 16px; height: 16px" />
              </div>

              <textarea
                v-else-if="field.control === 'TEXTAREA'"
                :id="`element-input-${field.atomCode}`"
                :value="getFieldValue(field.atomCode)"
                :placeholder="getFieldPlaceholder(field.atomCode)"
                class="ac-input"
                @input="setFieldValue(field.atomCode, ($event.target as HTMLTextAreaElement).value)"
              />

              <input
                v-else
                :id="`element-input-${field.atomCode}`"
                type="text"
                :value="getFieldValue(field.atomCode)"
                :placeholder="getFieldPlaceholder(field.atomCode)"
                class="ac-input"
                @input="setFieldValue(field.atomCode, ($event.target as HTMLInputElement).value)"
              />
            </div>

            <!-- 通知邮箱（商品自带接收邮箱时就用它，不再另填） -->
            <div v-if="!emailFromElement">
              <label class="ac-label flex items-center gap-1.5" for="notify-email-input">
                {{ $t('orderConfirm.notifyEmailTitle') }}
                <span class="rounded-full px-2 py-0.5 text-[11px] font-semibold" :class="!isLoggedIn ? 'bg-[#efeaff] text-[#4f30e6]' : 'bg-[#f1edf3] text-[#6f5b7b]'">
                  {{ !isLoggedIn ? $t('common.required') : $t('common.optional') }}
                </span>
              </label>
              <input
                id="notify-email-input"
                v-model="notifyEmail"
                type="email"
                autocomplete="email"
                :required="!isLoggedIn"
                :placeholder="!isLoggedIn ? $t('orderConfirm.phEmail') : $t('orderConfirm.notifyEmailPlaceholder')"
                class="ac-input"
              />
              <p class="mt-1.5 text-xs" :class="!isLoggedIn ? 'text-[#b45309]' : 'ac-step__hint'">
                {{ !isLoggedIn ? $t('orderConfirm.guestEmailNotice') : $t('orderConfirm.notifyEmailDesc') }}
              </p>
            </div>
            <div v-if="!isLoggedIn">
              <label class="ac-label" for="notify-email-confirm-input">{{ emailFromElement ? $t('orderConfirm.deliveryEmailConfirmTitle') : $t('orderConfirm.notifyEmailConfirmTitle') }}</label>
              <input
                id="notify-email-confirm-input"
                v-model="notifyEmailConfirm"
                type="email"
                autocomplete="off"
                required
                :placeholder="$t('orderConfirm.phEmailConfirm')"
                class="ac-input"
                @paste.prevent
              />
            </div>
          </div>

          <div class="ac-alert ac-alert--info mt-4">
            <UIcon name="i-lucide-info" />
            <span>{{ $t('orderConfirm.confirmNotice') }}</span>
          </div>
        </section>

        <!-- 3. 支付方式 + 优惠券 -->
        <section class="ac-step">
          <div class="ac-step__head">
            <span class="ac-step__num">3</span>
            <h2 class="ac-step__title">{{ $t('orderConfirm.payMethodTitle') }}</h2>
          </div>

          <!-- 余额支付（会员专属，固定商城币种） -->
          <div v-if="showBalance" class="mb-4">
            <button
              type="button"
              class="ac-pay"
              :aria-pressed="selectedPayment === 'BALANCE'"
              @click="onSelectPaymentMethod('BALANCE')"
            >
              <span class="ac-pay__icon"><UIcon name="i-lucide-wallet" style="width: 20px; height: 20px" /></span>
              <span class="min-w-0 flex-1">
                <span class="block truncate text-sm font-bold">{{ $t('orderConfirm.balancePay') }}</span>
                <span class="ac-step__hint mt-0.5 block">
                  {{ $t('orderConfirm.balanceAvailable', { balance: formatMoney(userBalance, userBalanceCurrency || 'USD') }) }}
                </span>
                <span v-if="isBalanceInsufficient" class="mt-1 block text-xs font-medium text-[#b45309]">
                  {{ $t('orderConfirm.balanceInsufficient') }}
                  <NuxtLink :to="storeContext.path('/balance')" target="_blank" class="ml-1.5 underline">
                    <span class="text-[#4f30e6]">{{ $t('orderConfirm.rechargeNow') }}</span>
                  </NuxtLink>
                </span>
              </span>
              <span v-if="userBalanceCurrency" class="ac-chip">{{ userBalanceCurrency }}</span>
              <span class="ac-pay__radio" />
            </button>
          </div>

          <!-- 其他支付方式（随选中的支付国家变化） -->
          <div :class="showBalance ? 'border-t pt-4' : ''" style="border-color: var(--ac-step-line)">
            <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span class="text-[13px] font-bold text-[#6f5b7b]">{{ $t('orderConfirm.otherPayMethods') }}</span>
              <div class="relative w-52 tab:w-60">
                <select
                  class="ac-input h-10 appearance-none pr-9 text-[13px]"
                  :value="selectedCountry?.code || ''"
                  :disabled="!checkoutCountries.length"
                  :aria-label="$t('orderConfirm.selectCountryRegion')"
                  @change="onCountryChange"
                >
                  <option v-if="!checkoutCountries.length" value="" disabled>{{ $t('orderConfirm.selectSettlementCountry') }}</option>
                  <option v-for="c in checkoutCountries" :key="c.code" :value="c.code">{{ c.name }} · {{ c.payCurrency }}</option>
                </select>
                <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#6f5b7b]" style="width: 14px; height: 14px" />
              </div>
            </div>

            <div v-if="thirdPartyMethods.length" class="grid gap-2 tab:grid-cols-2">
              <button
                v-for="method in thirdPartyMethods"
                :key="method.key"
                type="button"
                class="ac-pay"
                :aria-pressed="selectedPayment === method.key"
                @click="onSelectPaymentMethod(method.key)"
              >
                <span class="ac-pay__icon">
                  <img v-if="method.iconUrl" :src="method.iconUrl" :alt="method.name" class="h-full w-full object-contain" />
                  <UIcon v-else name="i-lucide-credit-card" style="width: 20px; height: 20px" />
                </span>
                <span class="flex min-w-0 flex-1 flex-col items-start gap-1">
                  <span class="max-w-full truncate text-sm font-bold">{{ method.name }}</span>
                  <template v-if="methodPricingsMap[method.key]">
                    <span
                      v-if="methodPricingsMap[method.key].campaignEligible && Number(methodPricingsMap[method.key].campaignDiscountAmount || 0) > 0"
                      class="ac-promo"
                    >
                      <UIcon name="i-lucide-sparkles" style="width: 12px; height: 12px" />
                      {{ $t('payCampaign.orderDiscount', { amount: formatMoney(methodPricingsMap[method.key].campaignDiscountAmount, methodPricingsMap[method.key].currency || method.payCurrency || 'USD') }) }}
                    </span>
                    <span
                      v-else-if="!methodPricingsMap[method.key].campaignEligible && methodPricingsMap[method.key].campaignIneligibleReason"
                      class="ac-step__hint"
                    >
                      {{ formatIneligibleReason(methodPricingsMap[method.key].campaignIneligibleReason, $t) }}
                    </span>
                  </template>
                  <span v-else-if="method.campaign" class="ac-promo">
                    <UIcon name="i-lucide-sparkles" style="width: 12px; height: 12px" />
                    {{ formatCampaignRule(method.campaign, $t, $i18n.locale) }}
                  </span>
                </span>
                <span class="flex shrink-0 flex-col items-end gap-1">
                  <span v-if="method.payCurrency" class="ac-chip">{{ method.payCurrency }}</span>
                  <span v-if="Number(method.feeRateBps || 0) > 0" class="ac-chip">+{{ Number(method.feeRateBps) / 100 }}% {{ $t('orderConfirm.fee') }}</span>
                </span>
                <span class="ac-pay__radio" />
              </button>
            </div>
            <div v-else class="rounded-lg bg-[#f7f4fa] py-6 text-center text-[13px] text-[#6f5b7b]">
              {{ $t('orderConfirm.noPayMethods') }}
            </div>
          </div>

          <!-- 优惠券（会员专属） -->
          <button
            v-if="isLoggedIn"
            type="button"
            class="mt-4 flex w-full items-center gap-3 rounded-lg border px-3.5 py-3 text-left transition-colors hover:bg-[#faf8fc]"
            style="border-color: var(--ac-step-line)"
            @click="showCouponModal = true"
          >
            <span class="ac-pay__icon h-9 w-9"><UIcon name="i-lucide-ticket" style="width: 18px; height: 18px" /></span>
            <span class="min-w-0 flex-1">
              <span class="block text-sm font-bold">{{ $t('orderConfirm.couponTitle') }}</span>
              <span class="ac-step__hint block truncate">
                <template v-if="selectedCoupon">{{ selectedCoupon.name }}</template>
                <template v-else-if="availableCoupons.length">{{ $t('orderConfirm.couponAvailableCount', { count: availableCoupons.length }) }}</template>
                <template v-else>{{ $t('orderConfirm.noCouponAvailable') }}</template>
              </span>
            </span>
            <span v-if="selectedCoupon && couponDiscount > 0" class="rounded-full bg-[#dcfce7] px-2 py-0.5 text-xs font-semibold tabular-nums text-[#15803d]">-{{ fmtBase(couponDiscount) }}</span>
            <UIcon name="i-lucide-chevron-right" class="shrink-0 text-[#6f5b7b]" style="width: 16px; height: 16px" />
          </button>
        </section>
      </div>

      <!-- ── 右栏：费用明细 + 确认支付 ── -->
      <aside class="ac-panel p-5 desk:sticky desk:top-[calc(var(--header-h)+24px)] desk:mt-[18px]">
        <h2 class="mb-4 text-lg font-bold">{{ $t('orderConfirm.feeDetailTitle') }}</h2>

        <div class="flex flex-col gap-2.5 text-sm">
          <div class="flex justify-between gap-3">
            <span class="ac-muted">{{ $t('orderConfirm.productTotal') }}</span>
            <span class="font-semibold tabular-nums">{{ fmtBase(subtotal) }}</span>
          </div>
          <div v-if="memberDiscount > 0" class="flex justify-between gap-3">
            <span class="ac-muted">{{ $t('orderConfirm.memberDiscount') }}</span>
            <span class="font-semibold tabular-nums text-[#15803d]">-{{ fmtBase(memberDiscount) }}</span>
          </div>
          <div v-if="couponDiscount > 0" class="flex justify-between gap-3">
            <span class="ac-muted">{{ $t('orderConfirm.couponDiscount') }}</span>
            <span class="font-semibold tabular-nums text-[#15803d]">-{{ fmtBase(couponDiscount) }}</span>
          </div>
          <div v-if="campaignDiscount > 0" class="flex justify-between gap-3">
            <span class="ac-muted">{{ $t('orderConfirm.payCampaignDiscount') }}</span>
            <span class="font-semibold tabular-nums text-[#15803d]">-{{ formatMoney(campaignDiscount, currentMethodPricing?.currency || 'USD') }}</span>
          </div>
          <div class="flex justify-between gap-3">
            <span class="ac-muted">
              {{ $t('orderConfirm.paymentFee') }}
              <template v-if="Number(currentMethod?.feeRateBps || 0) > 0">({{ feeRatePercent }})</template>
            </span>
            <span class="font-semibold tabular-nums">{{ estimatedFeeAmountMinor > 0 ? `+${feeAmountDisplay}` : feeAmountDisplay }}</span>
          </div>
          <!-- 退款只退应付，手续费不退——下单前说清 -->
          <p v-if="estimatedFeeAmountMinor > 0" class="ac-muted text-xs">{{ $t('orderConfirm.feeNonRefundable') }}</p>

          <div class="my-1 h-px" style="background: var(--ac-step-line)" />

          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <div class="text-sm font-bold">{{ $t('orderConfirm.payAmount') }}</div>
              <div v-if="fxNote" class="ac-muted mt-0.5 text-xs">{{ fxNote }}</div>
              <div v-if="fxNote" class="ac-muted text-xs">{{ $t('orderConfirm.fxNote') }}</div>
              <div v-if="campaignDiscount > 0" class="mt-1 flex items-center gap-1 text-xs font-medium text-[#b45309]">
                <UIcon name="i-lucide-sparkles" style="width: 12px; height: 12px" />
                <span>{{ $t('payCampaign.appliedNotice') }}</span>
              </div>
              <div v-else-if="currentMethod?.campaign && isLoggedIn" class="mt-1 flex items-center gap-1 text-xs font-medium text-[#b45309]">
                <UIcon name="i-lucide-sparkles" style="width: 12px; height: 12px" />
                <span>{{ $t('payCampaign.appliedAtPayNotice') }}</span>
              </div>
              <div v-else-if="currentMethod?.campaign && !isLoggedIn" class="mt-1 flex items-center gap-1 text-xs font-medium text-[#b45309]">
                <UIcon name="i-lucide-sparkles" style="width: 12px; height: 12px" />
                <button type="button" class="text-left underline" @click="openLogin">{{ $t('payCampaign.loginToEnjoyNotice') }}</button>
              </div>
            </div>
            <div class="shrink-0 text-2xl font-bold tabular-nums" style="color: var(--ac-price)">{{ payAmountDisplay }}</div>
          </div>
        </div>

        <div v-if="previewError" class="ac-alert ac-alert--error mt-4">
          <UIcon name="i-lucide-circle-alert" />
          <span>{{ previewError }}</span>
        </div>

        <button type="button" class="ac-btn ac-btn--primary mt-5 w-full" :disabled="submitting" @click="handleConfirmPay">
          <UIcon v-if="submitting" name="i-lucide-loader-circle" class="animate-spin" style="width: 18px; height: 18px" />
          <span>{{ $t('orderConfirm.confirmPay') }}</span>
        </button>

        <p class="ac-muted mt-3 flex items-center justify-center gap-1.5 text-xs">
          <UIcon name="i-lucide-shield-check" style="width: 14px; height: 14px" />
          {{ $t('paymentResult.securityGuarantee') }}
        </p>
      </aside>
    </div>

    <!-- 选择优惠券 -->
    <UModal v-model:open="showCouponModal" :title="$t('orderConfirm.selectCouponModalTitle')" :ui="{ content: 'max-w-md' }">
      <template #body>
        <div class="flex flex-col gap-2.5">
          <button
            type="button"
            class="group flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-left transition-colors duration-150"
            :class="!selectedCoupon ? 'border-accent bg-accent-16' : 'border-n12 hover:bg-n8'"
            @click="selectCoupon(null)"
          >
            <span class="flex items-center gap-2.5">
              <span class="flex size-7 shrink-0 items-center justify-center rounded-md bg-n8 text-fg">
                <UIcon name="i-lucide-ban" style="width: 14px; height: 14px" />
              </span>
              <span class="text-sm font-semibold text-fg">{{ $t('orderConfirm.doNotUseCoupon') }}</span>
            </span>
            <span
              class="flex size-[18px] shrink-0 items-center justify-center rounded-full border"
              :class="!selectedCoupon ? 'border-accent bg-accent text-white' : 'border-n32'"
            >
              <UIcon v-if="!selectedCoupon" name="i-lucide-check" style="width: 11px; height: 11px" />
            </span>
          </button>

          <div v-if="availableCoupons.length" class="flex max-h-80 flex-col gap-2 overflow-y-auto pr-0.5">
            <button
              v-for="c in availableCoupons"
              :key="c.userCouponId"
              type="button"
              class="group relative flex overflow-hidden rounded-lg border text-left transition-colors duration-150"
              :class="selectedCoupon?.userCouponId === c.userCouponId ? 'border-accent bg-accent-16' : 'border-n12 hover:bg-n8'"
              @click="selectCoupon(c)"
            >
              <span class="relative flex w-24 shrink-0 flex-col items-center justify-center border-r border-dashed border-n16 px-2 py-2.5 text-center">
                <span class="flex items-baseline justify-center text-accent-hover">
                  <span class="text-xl font-bold tabular-nums">{{ c.valueText }}</span>
                  <span v-if="c.isPercent" class="ml-0.5 text-xs font-bold">{{ $t('coupons.discountOff') }}</span>
                </span>
                <span class="mt-0.5 line-clamp-1 text-[11px] text-n56">{{ c.condition }}</span>
              </span>
              <span class="flex min-w-0 flex-1 items-center justify-between gap-2.5 p-2.5">
                <span class="min-w-0 flex-1">
                  <span class="block truncate text-sm font-semibold text-fg">{{ c.name }}</span>
                  <span v-if="c.expiresAt" class="mt-1 flex items-center gap-1 text-[11px] text-n56">
                    <UIcon name="i-lucide-clock" style="width: 11px; height: 11px" />
                    <span>{{ $t('coupons.validUntil') }} {{ formatDateTime(c.expiresAt, false) }}</span>
                  </span>
                </span>
                <span
                  class="flex size-[18px] shrink-0 items-center justify-center rounded-full border"
                  :class="selectedCoupon?.userCouponId === c.userCouponId ? 'border-accent bg-accent text-white' : 'border-n32'"
                >
                  <UIcon v-if="selectedCoupon?.userCouponId === c.userCouponId" name="i-lucide-check" style="width: 11px; height: 11px" />
                </span>
              </span>
            </button>
          </div>

          <div v-else class="flex flex-col items-center justify-center py-10 text-center">
            <UIcon name="i-lucide-ticket" class="mb-2 text-n32" style="width: 32px; height: 32px" />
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
import ArcadePageHead from '../components/ArcadePageHead.vue'
import ArcadeThumb from '../components/ArcadeThumb.vue'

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
</script>

<style scoped>
/* 支付方式选项（白色步骤卡内）：淡紫描边，选中 = 2px 主色描边 + 极浅紫底 + 实心单选点 */
.ac-pay {
  display: flex; width: 100%; align-items: center; gap: 12px; border-radius: 10px; background: #fff;
  padding: 12px; text-align: left; color: var(--ac-step-ink);
  box-shadow: inset 0 0 0 1px var(--ac-step-line); transition: box-shadow 0.15s ease, background-color 0.15s ease;
}
.ac-pay:hover { box-shadow: inset 0 0 0 1px var(--color-accent-56); }
.ac-pay[aria-pressed="true"] { background: #f6f3ff; box-shadow: inset 0 0 0 2px var(--color-accent); }
.ac-pay__icon {
  display: flex; height: 40px; width: 40px; flex-shrink: 0; align-items: center; justify-content: center;
  overflow: hidden; border-radius: 8px; background: #f4f0f7; color: var(--ac-step-ink);
}
.ac-pay__radio { height: 18px; width: 18px; flex-shrink: 0; border-radius: 9999px; box-shadow: inset 0 0 0 1.5px #b9a8c4; transition: box-shadow 0.15s ease; }
.ac-pay[aria-pressed="true"] .ac-pay__radio { box-shadow: inset 0 0 0 5px var(--color-accent); }
.ac-chip { border-radius: 9999px; background: #f1edf3; padding: 1px 8px; font-size: 11px; font-weight: 600; color: #6f5b7b; white-space: nowrap; }
.ac-promo { display: inline-flex; align-items: center; gap: 4px; border-radius: 4px; background: #fffbeb; padding: 1px 6px; font-size: 12px; font-weight: 500; color: #b45309; box-shadow: inset 0 0 0 1px #fde68a; }
</style>
