<template>
  <div>
    <PageHeader :title="$t('orderConfirm.title')" back="/products" />

    <!-- Guest checkout notice -->
    <div v-if="!isLoggedIn" class="card mb-4 flex flex-wrap items-center justify-between gap-3 border border-amber-500/20 bg-amber-500/5 p-4 text-xs text-n72">
      <div class="flex items-center gap-2.5">
        <UIcon name="i-lucide-user" class="size-4 shrink-0 text-amber-500" />
        <span class="font-bold text-fg">{{ $t('orderConfirm.guestEmailNotice') }}</span>
      </div>
      <button type="button" class="btn btn--tonal btn--sm shrink-0" @click="openLogin">
        {{ $t('header.loginShort') }}
      </button>
    </div>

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
      <div class="text-sm font-bold text-fg">{{ $t('common.noData') }}</div>
      <NuxtLink :to="storeContext.path('/products')" class="btn btn--tonal btn--sm mt-5 no-underline">
        {{ $t('orders.goShopping') }}
      </NuxtLink>
    </div>

    <div v-else class="grid gap-4 desk:grid-cols-[1fr_380px] desk:items-start">
      <!-- ── Left column ─────────────────────────────────────────────── -->
      <div class="flex min-w-0 flex-col gap-4">
        <!-- 1. Product -->
        <div v-for="item in items" :key="item.storeSkuId" class="card flex gap-4 p-4">
          <img
            v-if="item.image"
            :src="item.image"
            :alt="item.name"
            class="h-20 w-20 shrink-0 rounded-md object-cover"
          />
          <div v-else class="surface flex h-20 w-20 shrink-0 items-center justify-center rounded-md text-n32">
            <UIcon name="i-lucide-package" class="size-7" />
          </div>

          <div class="min-w-0 flex-1">
            <div class="truncate text-sm font-bold tracking-tight text-fg">{{ item.name }}</div>
            <div class="mt-0.5 text-xs font-semibold text-n56">{{ item.spec }}</div>

            <div class="mt-3 flex flex-wrap items-end justify-between gap-3">
              <div>
                <div class="text-xs font-semibold text-n56">{{ $t('common.unitPrice') }}</div>
                <div class="text-sm font-extrabold tabular-nums tracking-tight text-fg">
                  {{ formatMoney(item.priceAmount, item.priceCurrency) }}
                </div>
              </div>

              <div class="flex items-center gap-2">
                <button
                  type="button"
                  class="btn btn--tonal btn--icon h-9 w-9"
                  :disabled="item.quantity <= 1"
                  :aria-label="$t('common.qty')"
                  @click="setItemQty(item, item.quantity - 1)"
                >
                  <UIcon name="i-lucide-minus" class="size-4" />
                </button>
                <input
                  type="number"
                  min="1"
                  :value="item.quantity"
                  class="field field--sm w-16 px-0 text-center font-bold tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none disabled:opacity-60"
                  @change="onQtyInput(item, $event)"
                />
                <button
                  type="button"
                  class="btn btn--tonal btn--icon h-9 w-9"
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
          <h2 class="h-card mb-4 text-fg">{{ $t('orderConfirm.rechargeInfoTitle') }}</h2>

          <p v-if="descriptorFailed" class="mb-4 text-sm text-red-hover">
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
                :id="`element-input-${field.atomCode}`"
                type="text"
                :value="getFieldValue(field.atomCode)"
                :placeholder="getFieldPlaceholder(field.atomCode)"
                class="field"
                @input="setFieldValue(field.atomCode, ($event.target as HTMLInputElement).value)"
              />
            </div>

            <!-- Notify email（商品自带接收邮箱时就用它，不再另填） -->
            <div v-if="!emailFromElement">
              <label class="label flex items-center gap-1.5" for="notify-email-input">
                {{ $t('orderConfirm.notifyEmailTitle') }}
                <span v-if="!isLoggedIn" class="badge badge--primary">{{ $t('common.required') }}</span>
                <span v-else class="badge badge--neutral">{{ $t('common.optional') }}</span>
              </label>
              <input
                id="notify-email-input"
                v-model="notifyEmail"
                type="email"
                autocomplete="email"
                :required="!isLoggedIn"
                :placeholder="!isLoggedIn ? $t('orderConfirm.phEmail') : $t('orderConfirm.notifyEmailPlaceholder')"
                class="field"
              />
              <p class="mt-1.5 text-xs font-semibold" :class="!isLoggedIn ? 'text-amber-500/90' : 'text-n56'">
                {{ !isLoggedIn ? $t('orderConfirm.guestEmailNotice') : $t('orderConfirm.notifyEmailDesc') }}
              </p>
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
                class="field"
                @paste.prevent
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
          <h2 class="h-card mb-4 text-fg">{{ $t('orderConfirm.payMethodTitle') }}</h2>

          <!-- 1. 钱包支付（固定为当前商城地区与币种，会员专属） -->
          <div v-if="isLoggedIn" class="mb-5">
            <button
              type="button"
              class="flex w-full items-center gap-3 rounded-xl p-3.5 text-left ring-1 ring-inset transition-colors duration-150"
              :class="selectedPayment === 'BALANCE' ? 'bg-accent-16 ring-accent-56' : 'ring-n8 hover:bg-n8'"
              @click="onSelectPaymentMethod('BALANCE')"
            >
              <span class="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-n8 text-fg">
                <UIcon name="i-lucide-wallet" class="size-5" />
              </span>
              <span class="min-w-0 flex-1">
                <span class="block truncate text-sm font-bold tracking-tight text-fg">{{ $t('orderConfirm.balancePay') }}</span>
                <span class="block text-xs font-semibold text-n56 mt-0.5">
                  {{ $t('orderConfirm.balanceAvailable', { balance: formatMoney(userBalance, userBalanceCurrency || 'USD') }) }}
                </span>
                <span v-if="isBalanceInsufficient" class="block text-xs font-medium text-amber-500 mt-1">
                  {{ $t('orderConfirm.balanceInsufficient') }}
                  <NuxtLink :to="storeContext.path('/balance')" target="_blank" class="ml-1.5 underline hover:text-amber-400">
                    {{ $t('orderConfirm.rechargeNow') }}
                  </NuxtLink>
                </span>
              </span>
              <span v-if="userBalanceCurrency" class="badge badge--neutral">{{ userBalanceCurrency }}</span>
              <span
                class="flex size-4 shrink-0 items-center justify-center rounded-full ring-1 ring-inset"
                :class="selectedPayment === 'BALANCE' ? 'bg-accent ring-accent' : 'ring-n20'"
              >
                <span v-if="selectedPayment === 'BALANCE'" class="size-1.5 rounded-full bg-ink" />
              </span>
            </button>
          </div>

          <!-- 2. 其他支付方式（支持随意切换国家/地区） -->
          <div :class="isLoggedIn ? 'border-t border-n8 pt-4' : ''">
            <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
              <label class="text-xs font-bold uppercase tracking-wider text-n56">{{ $t('orderConfirm.otherPayMethods') }}</label>
              <div class="relative w-48 sm:w-56">
                <select
                  class="field !py-1.5 !text-xs appearance-none pr-8"
                  :value="selectedCountry?.code || ''"
                  :disabled="!checkoutCountries.length"
                  @change="onCountryChange"
                >
                  <option v-if="!checkoutCountries.length" value="" disabled>{{ $t('orderConfirm.selectSettlementCountry') }}</option>
                  <option v-for="c in checkoutCountries" :key="c.code" :value="c.code">{{ c.name }} · {{ c.payCurrency }}</option>
                </select>
                <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-n56" />
              </div>
            </div>

            <div v-if="thirdPartyMethods.length" class="flex flex-col gap-2">
              <button
                v-for="method in thirdPartyMethods"
                :key="method.key"
                type="button"
                class="flex w-full items-center gap-3 rounded-xl p-3 text-left ring-1 ring-inset transition-colors duration-150"
                :class="selectedPayment === method.key ? 'bg-accent-16 ring-accent-56' : 'ring-n8 hover:bg-n8'"
                @click="onSelectPaymentMethod(method.key)"
              >
                <span class="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-n8 text-fg">
                  <img v-if="method.iconUrl" :src="method.iconUrl" :alt="method.name" class="h-full w-full object-cover" />
                  <UIcon v-else name="i-lucide-credit-card" class="size-5" />
                </span>
                <span class="min-w-0 flex-1 flex flex-wrap items-center gap-1.5">
                  <span class="truncate text-sm font-bold tracking-tight text-fg">{{ method.name }}</span>
                  <template v-if="methodPricingsMap[method.key]">
                    <span
                      v-if="methodPricingsMap[method.key].campaignEligible && Number(methodPricingsMap[method.key].campaignDiscountAmount || 0) > 0"
                      class="inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-500/10 px-1.5 py-0.5 text-xs font-semibold text-amber-500 ring-1 ring-inset ring-amber-500/20"
                    >
                      <UIcon name="i-lucide-sparkles" class="size-3" />
                      {{ $t('payCampaign.orderDiscount', { amount: formatMoney(methodPricingsMap[method.key].campaignDiscountAmount, methodPricingsMap[method.key].currency || method.payCurrency || 'USD') }) }}
                    </span>
                    <span
                      v-else-if="!methodPricingsMap[method.key].campaignEligible && methodPricingsMap[method.key].campaignIneligibleReason"
                      class="shrink-0 text-xs text-n40"
                    >
                      {{ formatIneligibleReason(methodPricingsMap[method.key].campaignIneligibleReason, $t) }}
                    </span>
                  </template>
                  <template v-else-if="method.campaign">
                    <span
                      class="inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-500/10 px-1.5 py-0.5 text-xs font-semibold text-amber-500 ring-1 ring-inset ring-amber-500/20"
                    >
                      <UIcon name="i-lucide-sparkles" class="size-3" />
                      {{ formatCampaignRule(method.campaign, $t, $i18n.locale) }}
                    </span>
                  </template>
                </span>
                <span v-if="method.payCurrency" class="badge badge--neutral">{{ method.payCurrency }}</span>
                <span v-if="Number(method.feeRateBps || 0) > 0" class="badge badge--neutral">
                  +{{ Number(method.feeRateBps) / 100 }}% {{ $t('orderConfirm.fee') }}
                </span>
                <span
                  class="flex size-4 shrink-0 items-center justify-center rounded-full ring-1 ring-inset"
                  :class="selectedPayment === method.key ? 'bg-accent ring-accent' : 'ring-n20'"
                >
                  <span v-if="selectedPayment === method.key" class="size-1.5 rounded-full bg-ink" />
                </span>
              </button>
            </div>
            <div v-else class="surface py-6 text-center text-xs font-semibold text-n56 rounded-xl">
              {{ $t('orderConfirm.noPayMethods') }}
            </div>
          </div>
        </div>

        <!-- 4. Coupon（会员专属） -->
        <button
          v-if="isLoggedIn"
          type="button"
          class="card card--hover flex w-full items-center gap-3 p-4 text-left transition-colors"
          @click="showCouponModal = true"
        >
          <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-n8 text-fg">
            <UIcon name="i-lucide-ticket" class="size-5" />
          </span>
          <span class="min-w-0 flex-1">
            <span class="block text-sm font-bold tracking-tight text-fg">{{ $t('orderConfirm.couponTitle') }}</span>
            <span class="block truncate text-xs font-semibold text-n56">
              <template v-if="selectedCoupon">{{ selectedCoupon.name }}</template>
              <template v-else-if="availableCoupons.length">{{ $t('orderConfirm.couponAvailableCount', { count: availableCoupons.length }) }}</template>
              <template v-else>{{ $t('orderConfirm.noCouponAvailable') }}</template>
            </span>
          </span>
          <span v-if="selectedCoupon && couponDiscount > 0" class="badge badge--green tabular-nums">-{{ fmtBase(couponDiscount) }}</span>
          <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-n56" />
        </button>
      </div>

      <!-- ── Right column: summary ───────────────────────────────────── -->
      <aside class="card p-5 desk:sticky desk:top-20">
        <h2 class="h-card mb-4 text-fg">{{ $t('orderConfirm.feeDetailTitle') }}</h2>

        <div class="flex flex-col gap-2.5 text-sm">
          <div class="flex justify-between">
            <span class="text-n56">{{ $t('orderConfirm.productTotal') }}</span>
            <span class="font-semibold tabular-nums text-fg">{{ fmtBase(subtotal) }}</span>
          </div>
          <div v-if="memberDiscount > 0" class="flex justify-between">
            <span class="text-n56">{{ $t('orderConfirm.memberDiscount') }}</span>
            <span class="font-semibold tabular-nums text-green">-{{ fmtBase(memberDiscount) }}</span>
          </div>
          <div v-if="couponDiscount > 0" class="flex justify-between">
            <span class="text-n56">{{ $t('orderConfirm.couponDiscount') }}</span>
            <span class="font-semibold tabular-nums text-green">-{{ fmtBase(couponDiscount) }}</span>
          </div>
          <div v-if="campaignDiscount > 0" class="flex justify-between">
            <span class="text-n56">{{ $t('orderConfirm.payCampaignDiscount') }}</span>
            <span class="font-semibold tabular-nums text-green">-{{ formatMoney(campaignDiscount, currentMethodPricing?.currency || baseCurrency) }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-n56">
              {{ $t('orderConfirm.paymentFee') }}
              <template v-if="Number(currentMethod?.feeRateBps || 0) > 0">({{ feeRatePercent }})</template>
            </span>
            <span class="font-semibold tabular-nums text-fg">
              {{ estimatedFeeAmountMinor > 0 ? `+${feeAmountDisplay}` : feeAmountDisplay }}
            </span>
          </div>
          <!-- 规格（payment-provider-account）：退款只退应付，手续费不退——下单前说清 -->
          <p v-if="estimatedFeeAmountMinor > 0" class="text-xs text-n56">{{ $t('orderConfirm.feeNonRefundable') }}</p>

          <div class="divider my-1" />

          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <div class="text-sm font-semibold text-fg">{{ $t('orderConfirm.payAmount') }}</div>
              <div v-if="fxNote" class="mt-0.5 text-xs text-n56">{{ fxNote }}</div>
              <div v-if="fxNote" class="text-xs text-n56">{{ $t('orderConfirm.fxNote') }}</div>
              <div v-if="campaignDiscount > 0" class="mt-1 flex items-center gap-1 text-xs text-amber-500 font-medium">
                <UIcon name="i-lucide-sparkles" class="size-3 shrink-0" />
                <span>{{ $t('payCampaign.appliedNotice') }}</span>
              </div>
              <div v-else-if="currentMethod?.campaign && isLoggedIn" class="mt-1 flex items-center gap-1 text-xs text-amber-500 font-medium">
                <UIcon name="i-lucide-sparkles" class="size-3 shrink-0" />
                <span>{{ $t('payCampaign.appliedAtPayNotice') }}</span>
              </div>
              <div v-else-if="currentMethod?.campaign && !isLoggedIn" class="mt-1 flex items-center gap-1 text-xs text-amber-500 font-medium">
                <UIcon name="i-lucide-sparkles" class="size-3 shrink-0" />
                <button type="button" class="underline hover:text-amber-400 text-left" @click="openLogin">
                  {{ $t('payCampaign.loginToEnjoyNotice') }}
                </button>
              </div>
            </div>
            <div class="shrink-0 text-2xl font-extrabold tabular-nums tracking-tight text-fg">
              {{ payAmountDisplay }}
            </div>
          </div>
        </div>

        <p v-if="previewError" class="mt-4 flex items-start gap-2 text-xs font-semibold leading-4 text-red-hover">
          <UIcon name="i-lucide-circle-alert" class="mt-0.5 size-3.5 shrink-0" />
          <span>{{ previewError }}</span>
        </p>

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
            :class="!selectedCoupon ? 'border-accent/40 bg-accent/5' : 'border-fg/[0.08] bg-surface-coupon hover:border-fg/20 hover:bg-surface-card-hover'"
            @click="selectCoupon(null)"
          >
            <div class="flex items-center gap-2.5">
              <span
                class="flex size-6 shrink-0 items-center justify-center rounded-md transition-colors"
                :class="!selectedCoupon ? 'bg-accent/15 text-accent' : 'bg-fg/5 text-n56 group-hover:text-fg'"
              >
                <UIcon name="i-lucide-ban" class="size-3.5" />
              </span>
              <span
                class="text-xs font-semibold transition-colors"
                :class="!selectedCoupon ? 'text-fg' : 'text-n72 group-hover:text-fg'"
              >
                {{ $t('orderConfirm.doNotUseCoupon') }}
              </span>
            </div>
            <div
              class="flex size-4 shrink-0 items-center justify-center rounded-full border transition-all"
              :class="!selectedCoupon ? 'border-accent bg-accent text-ink' : 'border-fg/20 bg-fg/5'"
            >
              <UIcon v-if="!selectedCoupon" name="i-lucide-check" class="size-2.5 font-bold" />
            </div>
          </button>

          <!-- List of available coupons -->
          <div v-if="availableCoupons.length" class="flex max-h-80 flex-col gap-2 overflow-y-auto pr-0.5">
            <button
              v-for="c in availableCoupons"
              :key="c.userCouponId"
              type="button"
              class="group relative flex overflow-hidden rounded-md border text-left transition-all duration-150"
              :class="selectedCoupon?.userCouponId === c.userCouponId
                ? 'border-accent bg-surface-card-hover ring-1 ring-accent/30 shadow-md shadow-accent/5'
                : 'border-fg/[0.08] bg-surface-coupon hover:border-fg/20 hover:bg-surface-card-hover'"
              @click="selectCoupon(c)"
            >
              <!-- Left stub with ticket cutouts -->
              <div
                class="relative flex w-24 shrink-0 flex-col items-center justify-center border-r border-dashed border-fg/10 py-2 px-2 text-center transition-colors"
                :class="selectedCoupon?.userCouponId === c.userCouponId ? 'bg-accent/10' : 'bg-fg/[0.02] group-hover:bg-fg/[0.04]'"
              >
                <!-- Perforation notches -->
                <div class="absolute -top-1.5 -right-1.5 size-3 rounded-full bg-bg border border-fg/[0.08]" />
                <div class="absolute -bottom-1.5 -right-1.5 size-3 rounded-full bg-bg border border-fg/[0.08]" />

                <!-- Amount / Rate -->
                <div class="flex items-baseline justify-center text-accent tracking-tight">
                  <span class="text-xl font-black tabular-nums">{{ c.valueText }}</span>
                  <span v-if="c.isPercent" class="ml-0.5 text-xs font-extrabold">{{ $t('coupons.discountOff') }}</span>
                </div>

                <!-- Condition -->
                <span class="mt-0.5 text-[10px] font-medium text-n56 line-clamp-1 leading-tight">
                  {{ c.condition }}
                </span>
              </div>

              <!-- Right stub: info & checkmark -->
              <div class="flex min-w-0 flex-1 items-center justify-between gap-2.5 p-2.5">
                <div class="min-w-0 flex-1">
                  <div class="truncate text-xs font-bold text-fg transition-colors group-hover:text-accent">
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
                  :class="selectedCoupon?.userCouponId === c.userCouponId ? 'border-accent bg-accent text-ink' : 'border-fg/20 bg-fg/5'"
                >
                  <UIcon v-if="selectedCoupon?.userCouponId === c.userCouponId" name="i-lucide-check" class="size-2.5 font-bold" />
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
import type { OrderConfirmPageVM } from '~/composables/useOrderConfirmPage'
import { formatCampaignRule, formatIneligibleReason } from '~/utils/campaign'
import { formatDateTime, formatMoney } from '~/utils/money'

const props = defineProps<{ vm: OrderConfirmPageVM }>()
const {
  loading, submitting, items, notifyEmail, notifyEmailConfirm, emailFromElement, descriptorFailed, activeFields,
  checkoutCountries, selectedCountry, showCouponModal, selectedCoupon, availableCoupons,
  selectedPayment, userBalance, userBalanceCurrency, walletMethod, thirdPartyMethods,
  paymentMethods, currentMethod, isBalanceSelected, isBalanceInsufficient, previewError,
  methodPricingsMap, currentMethodPricing, campaignDiscount,
  subtotal, memberDiscount, couponDiscount, finalTotal, payAmountDisplay, feeAmountDisplay, estimatedFeeAmountMinor, feeRatePercent, fxNote,
  fmtBase, isSelectField, getFieldValue, setFieldValue, getFieldOptions, getFieldPlaceholder,
  onCountryChange, onSelectPaymentMethod, selectCoupon, setItemQty, onQtyInput,
  loadData, handleConfirmPay,
  isLoggedIn, isGuest, openLogin,
} = toRefs(props.vm)

const storeContext = useStoreContext()
</script>
