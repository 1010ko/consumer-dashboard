<template>
  <div>
    <PageHeader
      :title="$t('orderDetail.title')"
      :subtitle="orderDetail?.brief?.orderNo"
      back="/orders"
    >
      <template #right>
        <span
          v-if="orderDetail?.brief"
          class="badge"
          :class="statusBadgeClass"
          >{{ statusText }}</span
        >
      </template>
    </PageHeader>

    <!-- Loading -->
    <div v-if="loading" class="grid gap-4 desk:grid-cols-[1fr_360px]">
      <div class="flex flex-col gap-4">
        <div class="skeleton h-28 rounded-xl" />
        <div class="skeleton h-40 rounded-xl" />
        <div class="skeleton h-56 rounded-xl" />
      </div>
      <div class="skeleton h-72 rounded-xl" />
    </div>

    <div
      v-else-if="orderDetail && orderDetail.brief"
      class="grid grid-cols-[minmax(0,1fr)] gap-4 desk:grid-cols-[minmax(0,1fr)_360px] desk:items-start"
    >
      <!-- ── Left column ─────────────────────────────────────────────── -->
      <div class="flex flex-col gap-4">
        <!-- Status + progress -->
        <div class="card p-5">
          <div class="flex items-start gap-3">
            <span
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-n8 text-fg"
            >
              <UIcon :name="statusIcon" class="size-5" />
            </span>
            <div class="min-w-0 flex-1">
              <div class="h-card text-fg">{{ statusText }}</div>
              <p class="mt-0.5 text-sm font-medium text-n56">
                {{ statusDesc }}
              </p>
              <div
                v-if="orderDetail.usageValidUntil && !['refunding', 'refunded', 'cancelled'].includes(orderDetail.brief?.status || '')"
                class="mt-3 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold"
                :class="
                  isValidityUrgent
                    ? 'bg-yellow/10 text-yellow'
                    : 'bg-n8 text-n72'
                "
              >
                <UIcon name="i-lucide-clock-3" class="size-4 shrink-0" />
                {{
                  $t("orderDetail.usageValidUntil", {
                    time: formatDateTime(orderDetail.usageValidUntil),
                  })
                }}
              </div>
            </div>
          </div>

          <div class="mt-5 flex">
            <div
              v-for="(step, idx) in timelineSteps"
              :key="idx"
              class="relative flex min-w-0 flex-1 flex-col items-center text-center"
            >
              <span
                v-if="idx < timelineSteps.length - 1"
                class="absolute left-1/2 top-1.5 h-px w-full"
                :class="step.state === 'completed' ? 'bg-accent' : 'bg-n12'"
              />
              <span
                class="relative z-10 block size-3 rounded-full"
                :class="
                  step.state === 'completed' || step.state === 'active'
                    ? 'bg-accent'
                    : 'bg-n16'
                "
              />
              <span
                class="mt-2 break-words px-1 text-xs font-bold tracking-tight"
                :class="step.state ? 'text-fg' : 'text-n56'"
              >
                {{ step.label }}
              </span>
              <span
                v-if="step.time"
                class="mt-0.5 text-[11px] font-semibold tabular-nums text-n56"
                >{{ step.time }}</span
              >
            </div>
          </div>

          <div v-if="orderDetail.afterSale" class="card p-5">
            <div class="flex items-start justify-between gap-3">
              <div>
                <div class="h-card text-fg">
                  {{ $t("orderDetail.afterSaleTitle") }}
                </div>
                <p class="mt-1 text-xs font-semibold tabular-nums text-n56">
                  {{ orderDetail.afterSale.afterSaleNo }}
                </p>
              </div>
              <span
                class="badge"
                :class="afterSaleBadgeClass(orderDetail.afterSale.status)"
              >
                {{ afterSaleStatusText(orderDetail.afterSale.status) }}
              </span>
            </div>
            <p class="mt-3 text-sm font-medium text-n72">
              {{
                orderDetail.afterSale.desc ||
                $t("orderDetail.afterSaleDefaultDesc")
              }}
            </p>
            <button
              class="btn btn--tonal btn--md mt-4"
              @click="openAfterSaleDetail"
            >
              {{ $t("orderDetail.viewAfterSale") }}
              <UIcon name="i-lucide-arrow-right" class="size-4" />
            </button>
          </div>

          <div
            v-else-if="orderDetail.afterSaleUnavailable"
            class="card border border-yellow-500/20 p-5"
          >
            <div class="flex items-start gap-3">
              <UIcon
                name="i-lucide-triangle-alert"
                class="mt-0.5 size-5 shrink-0 text-yellow-400"
              />
              <div>
                <div class="text-sm font-bold text-fg">
                  {{ $t("orderDetail.afterSaleUnavailableTitle") }}
                </div>
                <p class="mt-1 text-sm font-medium text-n56">
                  {{ $t("orderDetail.afterSaleUnavailableDesc") }}
                </p>
              </div>
            </div>
          </div>
        </div>

        <!-- Items -->
        <div class="card">
          <div class="px-5 pb-1 pt-5">
            <div class="h-card text-fg">
              {{ $t("orderDetail.productInfoTitle") }}
            </div>
          </div>
          <div class="divide-y divide-n8 px-5">
            <div
              v-for="(item, idx) in displayItems"
              :key="item.itemId || idx"
              class="flex items-center gap-3 py-4"
            >
              <img
                v-if="orderDetail.brief.productImage"
                :src="orderDetail.brief.productImage"
                :alt="item.productName || orderDetail.brief.productName"
                class="h-16 w-16 shrink-0 rounded-md object-cover"
              />
              <div
                v-else
                class="flex h-16 w-16 shrink-0 items-center justify-center rounded-md bg-n8 text-n32"
              >
                <UIcon name="i-lucide-image" class="size-6" />
              </div>
              <div class="min-w-0 flex-1">
                <div
                  class="truncate text-sm font-bold tracking-tight text-fg"
                >
                  {{ item.productName || orderDetail.brief.productName }}
                </div>
                <div class="mt-0.5 text-xs font-semibold text-n56">
                  {{
                    item.skuName ||
                    orderDetail.brief.skuSpec ||
                    $t("common.standardSpec")
                  }}
                </div>
                <span
                  v-if="item.deliveryForm === 'TOPUP'"
                  class="badge badge--neutral mt-2"
                >
                  {{ $t("orderDetail.topupToAccount") }}
                </span>
                <button
                  v-if="shouldShowDeliverableButton(item)"
                  class="btn btn--tonal btn--sm mt-2 gap-1.5"
                  @click="openSecretDialog(item)"
                >
                  <UIcon :name="getDeliverableIcon(item)" class="size-3.5" />
                  {{ getDeliverableButtonText(item) }}
                </button>
              </div>
              <div class="shrink-0 text-right">
                <div
                  class="text-sm font-extrabold tabular-nums tracking-tight text-fg"
                >
                  {{
                    formatMoney(
                      item.unitPrice || orderDetail.brief.totalAmount,
                      item.currency || orderDetail.brief.totalCurrency,
                    )
                  }}
                </div>
                <div class="text-xs font-semibold tabular-nums text-n56">
                  ×{{ item.qty || orderDetail.brief.quantity }}
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Order info -->
        <div class="card p-5">
          <div class="h-card mb-3 text-fg">
            {{ $t("orderDetail.orderInfoTitle") }}
          </div>
          <div class="flex flex-col gap-2.5 text-sm">
            <div class="flex items-center justify-between gap-4">
              <span class="text-n56">{{ $t("orderDetail.orderNo") }}</span>
              <span class="flex min-w-0 items-center gap-1">
                <span class="min-w-0 break-all text-right font-semibold tabular-nums text-fg">{{
                  orderDetail.brief.orderNo
                }}</span>
                <button
                  class="btn btn--ghost btn--icon h-8 w-8 shrink-0"
                  :aria-label="$t('common.copy')"
                  @click="copyText(orderDetail.brief.orderNo)"
                >
                  <UIcon name="i-lucide-copy" class="size-4" />
                </button>
              </span>
            </div>
            <div class="flex justify-between gap-4">
              <span class="text-n56">{{ $t("orderDetail.orderTime") }}</span>
              <span class="font-semibold tabular-nums text-fg">{{
                formatDateTime(orderDetail.brief.createdAt)
              }}</span>
            </div>
            <div class="flex justify-between gap-4">
              <span class="text-n56">{{ $t("orderDetail.payMethod") }}</span>
              <span class="font-semibold text-fg">{{
                paidMethodText || $t("orderDetail.unpaid")
              }}</span>
            </div>
            <div v-if="orderDetail.region" class="flex justify-between gap-4">
              <span class="text-n56">{{ $t("orderDetail.region") }}</span>
              <span class="font-semibold text-fg">{{
                orderDetail.region
              }}</span>
            </div>
            <div class="flex justify-between gap-4">
              <span class="shrink-0 text-n56">{{
                $t("orderDetail.receiverAccount")
              }}</span>
              <span class="truncate font-semibold text-fg">{{
                receiverAccountText || "—"
              }}</span>
            </div>
            <div v-if="orderDetail.remark" class="flex justify-between gap-4">
              <span class="shrink-0 text-n56">{{
                $t("orderDetail.remark")
              }}</span>
              <span class="text-right font-semibold text-fg">{{
                orderDetail.remark
              }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- ── Right column: summary ───────────────────────────────────── -->
      <aside class="desk:sticky desk:top-20">
        <div class="card flex flex-col gap-4 p-5">
          <div class="h-card text-fg">
            {{ $t("orderDetail.priceDetailTitle") }}
          </div>

          <div class="flex flex-col gap-2 text-sm">
            <div class="flex justify-between">
              <span class="text-n56">{{ $t("orderDetail.productTotal") }}</span>
              <span class="font-semibold tabular-nums text-fg">{{
                formatMoney(
                  productTotalMinor,
                  orderDetail.brief.totalCurrency,
                )
              }}</span>
            </div>
            <div v-if="memberDiscountMinor > 0" class="flex justify-between">
              <span class="text-n56">{{
                $t("orderDetail.memberDiscount")
              }}</span>
              <span class="font-semibold tabular-nums text-green"
                >-{{
                  formatMoney(memberDiscountMinor, orderDetail.brief.totalCurrency)
                }}</span
              >
            </div>
            <div v-if="discountMinor > 0" class="flex justify-between">
              <span class="text-n56">{{
                $t("orderDetail.couponDiscount")
              }}</span>
              <span class="font-semibold tabular-nums text-green"
                >-{{
                  formatMoney(discountMinor, orderDetail.brief.totalCurrency)
                }}</span
              >
            </div>
            <div v-if="campaignDiscountMinor > 0" class="flex justify-between">
              <span class="text-n56">{{
                $t("orderDetail.payCampaignDiscount")
              }}</span>
              <span class="font-semibold tabular-nums text-green"
                >-{{
                  formatMoney(campaignDiscountMinor, campaignDiscountCurrency)
                }}</span
              >
            </div>
            <div v-if="showFeeRow" class="flex justify-between">
              <span class="text-n56">
                {{ $t('orderConfirm.paymentFee') }}
                <template v-if="isWaitPay && Number(currentMethod?.feeRateBps || 0) > 0">({{ feeRatePercent }})</template>
              </span>
              <span class="font-semibold tabular-nums text-fg">
                {{ estimatedFeeMinor > 0 ? `+${feeAmountDisplay}` : feeAmountDisplay }}
              </span>
            </div>
            <div v-if="showPaidRow" class="flex justify-between">
              <span class="text-n56">{{ $t("orderDetail.paidAmount") }}</span>
              <span class="font-semibold tabular-nums text-fg">{{
                hasPaidFeeInfo && orderDetail.chargedAmount
                  ? formatMoney(orderDetail.chargedAmount, orderDetail.chargedCurrency)
                  : formatMoney(orderDetail.payAmount, orderDetail.payCurrency)
              }}</span>
            </div>
          </div>

          <div class="divider" />

          <div class="flex items-end justify-between gap-3">
            <span class="text-sm font-bold text-n72">{{
              $t("orderDetail.payableAmount")
            }}</span>
            <span
              class="text-2xl font-extrabold tabular-nums tracking-tight text-fg"
            >
              {{ totalPayAmountDisplay }}
            </span>
          </div>
          <div
            v-if="orderDetail.usageValidUntil && !['refunding', 'refunded', 'cancelled'].includes(orderDetail.brief?.status || '')"
            class="flex justify-between gap-4"
          >
            <span class="text-n56">{{
              $t("orderDetail.usageDeadline")
            }}</span>
            <span
              class="text-right font-semibold tabular-nums"
              :class="isValidityUrgent ? 'text-yellow' : 'text-fg'"
            >
              {{ formatDateTime(orderDetail.usageValidUntil) }}
            </span>
          </div>

          <div v-if="isWaitPay && countdown" class="flex justify-end">
            <span class="badge badge--yellow h-6 gap-1 px-2">
              <UIcon name="i-lucide-timer" class="size-3.5" />
              {{ $t("orderDetail.payCountdown", { time: countdown }) }}
            </span>
          </div>

          <div v-if="isWaitPay" class="flex flex-col gap-3">
            <div class="text-sm font-bold text-fg">
              {{ $t("orderConfirm.payMethodTitle") }}
            </div>

            <!-- 1. 钱包支付（固定当前商城的本位币可用余额，会员专属） -->
            <button
              v-if="isLoggedIn"
              type="button"
              class="flex w-full items-center gap-3 rounded-xl p-3 text-left ring-1 ring-inset transition-colors"
              :class="
                selectedPayment === 'BALANCE'
                  ? 'bg-accent-16 ring-accent-56'
                  : 'ring-n8 hover:bg-n8'
              "
              @click="selectedPayment = 'BALANCE'"
            >
              <span
                class="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-n8"
              >
                <UIcon name="i-lucide-wallet" class="size-4 text-fg" />
              </span>
              <span class="min-w-0 flex-1">
                <span class="block truncate text-sm font-bold text-fg">
                  {{ $t('orderConfirm.balancePay') }}
                </span>
                <span class="block text-xs font-semibold text-n56 mt-0.5">
                  {{ $t('orderConfirm.balanceAvailable', { balance: formatMoney(userBalance, userBalanceCurrency || 'USD') }) }}
                </span>
                <span
                  v-if="isBalanceInsufficient"
                  class="block text-xs font-medium text-amber-500 mt-0.5"
                >
                  {{ $t('orderConfirm.balanceInsufficient') }}
                  <NuxtLink :to="storeContext.path('/balance')" target="_blank" class="ml-1.5 underline hover:text-amber-400">
                    {{ $t('orderConfirm.rechargeNow') }}
                  </NuxtLink>
                </span>
              </span>
              <span v-if="userBalanceCurrency" class="badge badge--neutral">{{
                userBalanceCurrency
              }}</span>
              <span
                class="flex size-4 shrink-0 items-center justify-center rounded-full ring-1 ring-inset"
                :class="
                  selectedPayment === 'BALANCE'
                    ? 'bg-accent ring-accent'
                    : 'ring-n20'
                "
              >
                <span
                  v-if="selectedPayment === 'BALANCE'"
                  class="size-1.5 rounded-full bg-ink"
                />
              </span>
            </button>

            <!-- 2. 其他支付方式（支持随意切换国家/地区） -->
            <div :class="isLoggedIn ? 'border-t border-n8 pt-3' : ''">
              <div class="mb-2.5 flex items-center justify-between gap-2">
                <label class="text-xs font-bold uppercase tracking-wider text-n56">{{ $t('orderConfirm.otherPayMethods') }}</label>
                <div class="relative w-40 sm:w-48">
                  <select
                    class="field !py-1 !text-xs appearance-none pr-7"
                    :value="selectedCountry?.code || ''"
                    :disabled="!checkoutCountries.length"
                    @change="onCountryChange"
                  >
                    <option v-if="!checkoutCountries.length" value="" disabled>{{ $t('orderConfirm.selectSettlementCountry') }}</option>
                    <option v-for="c in checkoutCountries" :key="c.code" :value="c.code">{{ c.name }} · {{ c.payCurrency }}</option>
                  </select>
                  <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 text-n56" />
                </div>
              </div>

              <div v-if="thirdPartyMethods.length" class="flex flex-col gap-2">
                <button
                  v-for="method in thirdPartyMethods"
                  :key="method.methodCode"
                  type="button"
                  class="flex w-full items-center gap-3 rounded-xl p-3 text-left ring-1 ring-inset transition-colors"
                  :class="
                    selectedPayment === method.methodCode
                      ? 'bg-accent-16 ring-accent-56'
                      : 'ring-n8 hover:bg-n8'
                  "
                  @click="selectedPayment = method.methodCode"
                >
                  <span
                    class="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-n8"
                  >
                    <img
                      v-if="method.icon?.url"
                      :src="method.icon.url"
                      :alt="getMethodName(method)"
                      class="size-full object-cover"
                    />
                    <UIcon v-else name="i-lucide-credit-card" class="size-4 text-fg" />
                  </span>
                  <span class="min-w-0 flex-1 flex flex-wrap items-center gap-1.5">
                    <span class="truncate text-sm font-bold text-fg">{{ getMethodName(method) }}</span>
                    <!-- 支付活动徽标 / 优惠试算 -->
                    <template v-if="orderCampaignsMap[method.methodCode]">
                      <span
                        v-if="orderCampaignsMap[method.methodCode].eligible && Number(orderCampaignsMap[method.methodCode].discountAmount || 0) > 0"
                        class="inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-500/10 px-1.5 py-0.5 text-xs font-semibold text-amber-500 ring-1 ring-inset ring-amber-500/20"
                      >
                        <UIcon name="i-lucide-sparkles" class="size-3" />
                        {{ $t('payCampaign.orderDiscount', { amount: formatMoney(orderCampaignsMap[method.methodCode].discountAmount, orderCampaignsMap[method.methodCode].currency || method.payCurrency || 'USD') }) }}
                      </span>
                      <span
                        v-else-if="!orderCampaignsMap[method.methodCode].eligible && orderCampaignsMap[method.methodCode].ineligibleReason"
                        class="shrink-0 text-xs text-n40"
                      >
                        {{ formatIneligibleReason(orderCampaignsMap[method.methodCode].ineligibleReason, $t) }}
                      </span>
                    </template>
                    <template v-else-if="method.campaign">
                      <span class="inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-500/10 px-1.5 py-0.5 text-xs font-semibold text-amber-500 ring-1 ring-inset ring-amber-500/20">
                        <UIcon name="i-lucide-sparkles" class="size-3" />
                        {{ formatCampaignRule(method.campaign, $t, $i18n.locale) }}
                      </span>
                    </template>
                  </span>
                  <span v-if="method.payCurrency" class="badge badge--neutral">{{
                    method.payCurrency
                  }}</span>
                  <span v-if="Number(method.feeRateBps || 0) > 0" class="badge badge--neutral">
                    +{{ Number(method.feeRateBps) / 100 }}% {{ $t('orderConfirm.fee') }}
                  </span>
                  <span
                    class="flex size-4 shrink-0 items-center justify-center rounded-full ring-1 ring-inset"
                    :class="
                      selectedPayment === method.methodCode
                        ? 'bg-accent ring-accent'
                        : 'ring-n20'
                    "
                  >
                    <span
                      v-if="selectedPayment === method.methodCode"
                      class="size-1.5 rounded-full bg-ink"
                    />
                  </span>
                </button>
              </div>
              <div
                v-else
                class="surface py-4 text-center text-xs font-semibold text-n56 rounded-xl"
              >
                {{ $t("orderConfirm.noPayMethods") }}
              </div>
            </div>
          </div>

          <div class="flex flex-col gap-2">
            <button
              v-if="isWaitPay"
              class="btn btn--filled btn--lg w-full"
              :disabled="paying || !selectedPayment"
              @click="handlePayNow"
            >
              <UIcon
                v-if="paying"
                name="i-lucide-loader-circle"
                class="size-4 animate-spin"
              />
              {{ $t("orders.btnPayNow") }}
            </button>
            <button
              v-if="isCompleted"
              class="btn btn--tonal btn--md w-full"
              @click="handleBuyAgain"
            >
              {{ $t("orders.btnBuyAgain") }}
            </button>
            <button
              v-if="canApplyAfterSale"
              class="btn btn--tonal btn--md w-full"
              @click="handleApplyAfterSale"
            >
              {{ $t("orders.btnApplyAfterSale") }}
            </button>
            <button
              class="btn btn--ghost btn--md w-full"
              @click="handleContactCS"
            >
              {{ $t("orders.btnContactService") }}
            </button>
            <p v-if="showGuestAfterSaleHint" class="text-xs leading-5 text-n56">
              {{ $t("orderDetail.guestAfterSaleHint") }}
            </p>
            <button
              v-if="isWaitPay"
              class="btn btn--danger btn--md w-full"
              @click="handleCancelOrder"
            >
              {{ $t("orders.btnCancelOrder") }}
            </button>
          </div>
        </div>
      </aside>
    </div>

    <!-- Not found -->
    <div
      v-else
      class="card flex flex-col items-center justify-center px-4 py-16 text-center"
    >
      <UIcon name="i-lucide-receipt-text" class="mb-3 size-8 text-n32" />
      <div class="text-sm font-bold text-fg">
        {{ $t("orderDetail.fetchDetailFailed") }}
      </div>
      <NuxtLink :to="storeContext.path('/orders')" class="btn btn--tonal btn--sm mt-5 no-underline">{{
        $t("common.back")
      }}</NuxtLink>
    </div>

    <!-- Card / Deliverable secret dialog -->
    <UModal
      v-model:open="secretDialogOpen"
      :title="
        isCurrentTopup
          ? $t('orderDetail.deliveryDetailTitle')
          : $t('orderDetail.viewCardSecret')
      "
      :description="
        isCurrentTopup
          ? $t('orderDetail.topupDeliveredDesc')
          : secretRevealed
            ? (currentSecretData?.masked
              ? (isLoggedIn ? $t('cardSecret.dialogDesc') : $t('cardSecret.dialogDescGuest'))
              : $t('orderDetail.cardSecretViewTip'))
            : $t('orderDetail.cardSecretClickToView')
      "
      :ui="{ content: 'max-w-lg' }"
    >
      <template #body>
        <div v-if="activeSecretItem" class="flex flex-col gap-3">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-semibold text-n56">
              {{ isCurrentTopup ? $t("orderDetail.deliveryDetailTitle") : $t("orderDetail.cardSecretLabel") }}
              <span class="text-fg">
                {{
                  activeSecretItem.productName || orderDetail?.brief?.productName
                }}
              </span>
            </span>
            <span
              v-if="isCurrentTopup"
              class="badge badge--success shrink-0"
            >
              {{ $t("orderDetail.deliveryFormDirect") }}
            </span>
            <span
              v-else-if="isCurrentRedeemUrl"
              class="badge badge--neutral shrink-0"
            >
              {{ $t("orderDetail.deliveryFormRedeemUrl") }}
            </span>
            <span
              v-else-if="secretRevealed && currentCards.length > 1"
              class="badge badge--neutral shrink-0"
            >
              {{ $t("orderDetail.cardCountBadge", { count: currentCards.length }) }}
            </span>
          </div>

          <!-- Loading state -->
          <div
            v-if="cardLoading[activeSecretItem.itemId]"
            class="flex items-center justify-center py-10"
          >
            <UIcon name="i-lucide-loader-circle" class="size-8 animate-spin text-accent" />
          </div>

          <!-- 1. 直充形态（无凭证）展示卡片 -->
          <div v-else-if="isCurrentTopup" class="flex flex-col gap-3">
            <div class="surface flex flex-col gap-2 rounded-xl border border-emerald-500/20 bg-emerald-950/10 p-4">
              <div class="flex items-start gap-3">
                <UIcon name="i-lucide-check-circle-2" class="mt-0.5 size-5 shrink-0 text-emerald-400" />
                <div class="flex flex-col gap-1">
                  <div class="text-sm font-bold text-fg">
                    {{ $t("orderDetail.topupDeliveredTitle") }}
                  </div>
                  <p class="text-xs text-n56 leading-relaxed">
                    {{ $t("orderDetail.topupNotice") }}
                  </p>
                </div>
              </div>
            </div>

            <!-- 充值账号及要素详情卡片 -->
            <div class="surface flex flex-col gap-2.5 rounded-xl border border-n8/60 p-4 text-xs">
              <div class="font-bold text-fg mb-1">
                {{ $t("orderDetail.topupElementsTitle") }}
              </div>

              <!-- 接收账号 -->
              <div class="flex items-center justify-between gap-3 py-1.5 border-b border-n8/40">
                <span class="text-n56 shrink-0">{{ $t("orderDetail.receiverAccount") }}</span>
                <span class="font-semibold text-fg truncate select-all">
                  {{ currentTopupElements['account'] || currentTopupElements['ACCOUNT'] || orderDetail?.accountInfo || '—' }}
                </span>
              </div>

              <!-- 其它动态下单要素（区服、角色名等） -->
              <template v-for="(val, key) in currentTopupElements" :key="key">
                <div
                  v-if="!['account', 'ACCOUNT', 'email', 'EMAIL'].includes(String(key)) && val"
                  class="flex items-center justify-between gap-3 py-1.5 border-b border-n8/40"
                >
                  <span class="text-n56 shrink-0">{{ String(key).toUpperCase() }}</span>
                  <span class="font-semibold text-fg truncate select-all">{{ elementDisplayValue(val) }}</span>
                </div>
              </template>

              <!-- 交付完成时间 -->
              <div class="flex items-center justify-between gap-3 py-1.5">
                <span class="text-n56 shrink-0">{{ $t("orderDetail.orderTime") }}</span>
                <span class="font-semibold text-fg tabular-nums">
                  {{ formatDateTime(orderDetail?.brief?.createdAt) }}
                </span>
              </div>
            </div>
          </div>

          <!-- 2. 卡密 / 兑换链接：默认脱敏，「显示」需登录密码二次验证，60 秒后回落（X6） -->
          <CardSecretPanel
            v-else-if="secretRevealed"
            :cards="currentCards"
            :masked="!!currentSecretData?.masked"
            :reveal="revealCurrentCards"
          />

          <!-- 3. 尚未拉到交付物 -->
          <div v-else class="surface p-5 text-center font-mono text-lg tracking-widest text-n48 select-none">
            ••••• - ••••• - •••••
          </div>
        </div>
      </template>

      <template #footer>
        <button
          type="button"
          class="btn btn--tonal btn--md flex-1"
          @click="secretDialogOpen = false"
        >
          {{ $t("common.close") }}
        </button>

        <!-- 直充形态下不展示查看卡密/复制卡密按钮 -->
        <template v-if="!isCurrentTopup && !isCurrentRedeemUrl">
          <!-- 查看卡密按钮：未揭晓时始终允许尝试拉取，不再受限于 unviewed -->
          <button
            v-if="activeSecretItem && !secretRevealed"
            type="button"
            class="btn btn--filled btn--md flex-1 gap-1.5"
            :disabled="cardLoading[activeSecretItem.itemId]"
            @click="viewCardSecret(activeSecretItem.itemId)"
          >
            <UIcon
              v-if="cardLoading[activeSecretItem.itemId]"
              name="i-lucide-loader-circle"
              class="size-4 animate-spin"
            />
            {{ $t("orderDetail.viewCardSecret") }}
          </button>
        </template>
      </template>
    </UModal>

    <UModal
      v-model:open="showPayPasswordModal"
      :title="isPasswordSet ? $t('orderConfirm.payPasswordTitle') : $t('profile.setPayPwdModalTitle')"
      :description="isPasswordSet ? $t('orderConfirm.payPasswordDesc') : $t('orderConfirm.setPayPasswordDesc')"
      :ui="{ content: 'max-w-sm' }"
    >
      <template #body>
        <div v-if="!isPasswordSet" class="flex flex-col gap-3">
          <div>
            <label class="block mb-1 text-xs font-semibold text-n56">{{ $t('profile.payPinLabel') }}</label>
            <input
              v-model="payPassword"
              type="password"
              inputmode="numeric"
              maxlength="6"
              autocomplete="off"
              :placeholder="$t('profile.enter6DigitPin')"
              class="field text-center font-mono text-xl tracking-[0.3em] w-full"
            />
          </div>
          <div>
            <label class="block mb-1 text-xs font-semibold text-n56">{{ $t('profile.confirmPayPinLabel') }}</label>
            <input
              v-model="confirmPayPassword"
              type="password"
              inputmode="numeric"
              maxlength="6"
              autocomplete="off"
              :placeholder="$t('profile.confirm6DigitPin')"
              class="field text-center font-mono text-xl tracking-[0.3em] w-full"
              @keyup.enter="confirmPasswordPay"
            />
          </div>
        </div>
        <div v-else>
          <label for="pay-pin-input" class="block mb-1 text-xs font-semibold text-n56">{{ $t('profile.payPinLabel') }}</label>
          <input
            id="pay-pin-input"
            v-model="payPassword"
            type="password"
            inputmode="numeric"
            maxlength="6"
            autocomplete="off"
            class="field text-center font-mono text-2xl tracking-[0.5em] w-full"
            @keyup.enter="confirmPasswordPay"
          />
        </div>
      </template>
      <template #footer>
        <button
          type="button"
          class="btn btn--tonal btn--md flex-1"
          @click="showPayPasswordModal = false"
        >
          {{ $t("common.cancel") }}
        </button>
        <button
          type="button"
          class="btn btn--filled btn--md flex-1"
          :disabled="isPasswordSet ? (payPassword.length !== 6 || paying) : (payPassword.length !== 6 || confirmPayPassword.length !== 6 || paying)"
          @click="confirmPasswordPay"
        >
          <UIcon
            v-if="paying"
            name="i-lucide-loader-circle"
            class="size-4 animate-spin"
          />
          {{ isPasswordSet ? $t("common.confirm") : $t("orderConfirm.setAndPay") }}
        </button>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import type { OrderDetailPageVM } from '~/composables/useOrderDetailPage'
import { formatCampaignRule, formatIneligibleReason } from '~/utils/campaign'
import { formatDateTime, formatMoney } from '~/utils/money'
import { elementDisplayValue } from '~/utils/order-elements'

const props = defineProps<{ vm: OrderDetailPageVM }>()
const {
  orderDetail, loading, paymentMethods, selectedPayment, showPayPasswordModal, payPassword, confirmPayPassword,
  isPasswordSet, paying,
  userBalance, userBalanceCurrency, getMethodName, paidMethodText, receiverAccountText, isBalanceSelected, isBalanceInsufficient,
  checkoutCountries, selectedCountry, walletMethod, thirdPartyMethods, onCountryChange,
  cardLoading, secretDialogOpen, activeSecretItem, currentSecretData, currentCards, secretRevealed,
  isCurrentTopup, isCurrentRedeemUrl, currentTopupElements, displayItems, discountMinor, memberDiscountMinor, payableMinor, productTotalMinor, showPaidRow,
  currentMethod, feeRatePercent, estimatedFeeMinor, feeAmountDisplay, totalPayAmountDisplay,
  hasPaidFeeInfo, showFeeRow,
  orderCampaignsMap, currentOrderCampaign, campaignDiscountMinor, campaignDiscountCurrency,
  statusDesc, statusText, statusBadgeClass, statusIcon, isValidityUrgent, canApplyAfterSale, showGuestAfterSaleHint, timelineSteps,
  countdown, isWaitPay, isCompleted,
  shouldShowDeliverableButton, getDeliverableButtonText, getDeliverableIcon,
  afterSaleStatusText, afterSaleBadgeClass, openSecretDialog, viewCardSecret, revealCurrentCards,
  copyText, handleCancelOrder, handlePayNow, confirmPasswordPay, handleBuyAgain, handleContactCS,
  handleApplyAfterSale, openAfterSaleDetail,
  isLoggedIn,
} = toRefs(props.vm)

const storeContext = useStoreContext()
</script>
