<template>
  <div>
    <!-- 与商品详情/下单页同一套规格：主栏 + 296px 侧栏、按钮 40、小圆角 -->
    <nav class="flex min-w-0 items-center gap-1 text-sm" :aria-label="$t('market.breadcrumb')">
      <NuxtLink :to="storeContext.path('/orders')" class="shrink-0 no-underline"><span class="mk-link">{{ $t('orders.title') }}</span></NuxtLink>
      <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-n32" />
      <span class="truncate font-medium text-fg">{{ $t('orderDetail.title') }}</span>
    </nav>

    <div class="mb-4 mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
      <h1 class="text-2xl font-semibold leading-8 text-fg desk:text-[28px] desk:leading-9">{{ $t('orderDetail.title') }}</h1>
      <span v-if="orderDetail?.brief" class="badge" :class="statusBadgeClass">{{ statusText }}</span>
      <span v-if="orderDetail?.brief?.orderNo" class="w-full text-[13px] tabular-nums text-n56 tab:ml-auto tab:w-auto">{{ orderDetail.brief.orderNo }}</span>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="grid gap-4 desk:grid-cols-[minmax(0,1fr)_296px]">
      <div class="flex flex-col gap-4">
        <div class="skeleton h-40 rounded-lg" />
        <div class="skeleton h-32 rounded-lg" />
        <div class="skeleton h-48 rounded-lg" />
      </div>
      <div class="skeleton h-72 rounded-lg" />
    </div>

    <div v-else-if="orderDetail && orderDetail.brief" class="grid grid-cols-[minmax(0,1fr)] items-start gap-4 desk:grid-cols-[minmax(0,1fr)_296px]">
      <!-- ── 主栏 ─────────────────────────────────────────────────────────── -->
      <div class="flex min-w-0 flex-col gap-4">
        <!-- 状态 + 进度 -->
        <section class="card p-4 tab:p-5">
          <div class="flex items-start gap-3">
            <span class="mk-grad-badge h-10 w-10"><UIcon :name="statusIcon" /></span>
            <div class="min-w-0 flex-1">
              <div class="text-lg font-semibold leading-7 text-fg">{{ statusText }}</div>
              <p class="mt-0.5 text-sm leading-[22px] text-n56">{{ statusDesc }}</p>
              <div
                v-if="orderDetail.usageValidUntil && !['refunding', 'refunded', 'cancelled'].includes(orderDetail.brief?.status || '')"
                class="mt-3 flex items-center gap-2 rounded-md px-3 py-2 text-[13px]"
                :class="isValidityUrgent ? 'bg-amber-50 font-medium text-amber-800' : 'bg-n4 text-n72'"
              >
                <UIcon name="i-lucide-clock-3" class="shrink-0" style="width: 16px; height: 16px" />
                {{ $t('orderDetail.usageValidUntil', { time: formatDateTime(orderDetail.usageValidUntil) }) }}
              </div>
            </div>
          </div>

          <!-- 外边距放外层：首屏内联 CSS 有不分层的 ul, ol { margin: 0 }，会吃掉 ol 上的 mt-* -->
          <div class="mt-5">
          <ol class="flex">
            <li v-for="(step, idx) in timelineSteps" :key="idx" class="relative flex min-w-0 flex-1 flex-col items-center text-center">
              <span
                v-if="idx < timelineSteps.length - 1"
                class="absolute left-1/2 top-[5px] h-0.5 w-full rounded-full"
                :class="step.state === 'completed' ? '' : 'bg-n12'"
                :style="step.state === 'completed' ? 'background: var(--mk-grad)' : undefined"
              />
              <span
                class="relative z-10 block size-3 rounded-full ring-4 ring-white"
                :class="step.state === 'completed' || step.state === 'active' ? '' : 'bg-n16'"
                :style="step.state === 'completed' || step.state === 'active' ? 'background: var(--mk-brand)' : undefined"
              />
              <span class="mt-2 break-words px-1 text-xs font-medium" :class="step.state ? 'text-fg' : 'text-n56'">{{ step.label }}</span>
              <span v-if="step.time" class="mt-0.5 text-[11px] tabular-nums text-n56">{{ step.time }}</span>
            </li>
          </ol>
          </div>
        </section>

        <!-- 售后（default 视图里嵌在状态卡内，这里拆成并列的卡片） -->
        <section v-if="orderDetail.afterSale" class="card p-4 tab:p-5">
          <div class="flex items-start justify-between gap-3">
            <div>
              <div class="text-base font-semibold text-fg">{{ $t('orderDetail.afterSaleTitle') }}</div>
              <p class="mt-1 text-xs tabular-nums text-n56">{{ orderDetail.afterSale.afterSaleNo }}</p>
            </div>
            <span class="badge" :class="afterSaleBadgeClass(orderDetail.afterSale.status)">{{ afterSaleStatusText(orderDetail.afterSale.status) }}</span>
          </div>
          <p class="mt-3 text-sm leading-[22px] text-n72">{{ orderDetail.afterSale.desc || $t('orderDetail.afterSaleDefaultDesc') }}</p>
          <button type="button" class="btn btn--outline btn--sm mt-4 h-10 desk:h-8 gap-1 rounded-md" @click="openAfterSaleDetail">
            {{ $t('orderDetail.viewAfterSale') }}
            <UIcon name="i-lucide-arrow-right" />
          </button>
        </section>
        <section v-else-if="orderDetail.afterSaleUnavailable" class="flex items-start gap-3 rounded-lg bg-amber-50 p-4 ring-1 ring-inset ring-amber-200">
          <UIcon name="i-lucide-triangle-alert" class="mt-0.5 shrink-0 text-amber-600" />
          <div>
            <div class="text-sm font-semibold text-amber-900">{{ $t('orderDetail.afterSaleUnavailableTitle') }}</div>
            <p class="mt-1 text-[13px] leading-5 text-amber-800">{{ $t('orderDetail.afterSaleUnavailableDesc') }}</p>
          </div>
        </section>

        <!-- 商品 -->
        <section class="card">
          <h2 class="px-4 pt-4 text-base font-semibold text-fg tab:px-5">{{ $t('orderDetail.productInfoTitle') }}</h2>
          <div class="divide-y divide-n8 px-4 tab:px-5">
            <div v-for="(item, idx) in displayItems" :key="item.itemId || idx" class="flex items-center gap-3 py-4">
              <MarketThumb
                :src="orderDetail.brief.productImage"
                :name="item.productName || orderDetail.brief.productName"
                class="h-14 w-14 rounded-lg"
                text-class="text-xl"
              />
              <div class="min-w-0 flex-1">
                <div class="truncate text-[15px] font-medium leading-[22px] text-fg">{{ item.productName || orderDetail.brief.productName }}</div>
                <div class="mt-0.5 text-[13px] text-n56">{{ item.skuName || orderDetail.brief.skuSpec || $t('common.standardSpec') }}</div>
                <div class="mt-2 flex flex-wrap items-center gap-2">
                  <span v-if="item.deliveryForm === 'TOPUP'" class="badge badge--neutral">{{ $t('orderDetail.topupToAccount') }}</span>
                  <!-- 查看卡密是买家来这页的主要目的，用实心主按钮 -->
                  <button
                    v-if="shouldShowDeliverableButton(item)"
                    type="button"
                    class="btn btn--filled btn--sm h-10 desk:h-8 gap-1.5 rounded-md px-3"
                    @click="openSecretDialog(item)"
                  >
                    <UIcon :name="getDeliverableIcon(item)" style="width: 14px; height: 14px" />
                    {{ getDeliverableButtonText(item) }}
                  </button>
                </div>
              </div>
              <div class="shrink-0 text-right">
                <div class="mk-price text-[15px]">{{ formatMoney(item.unitPrice || orderDetail.brief.totalAmount, item.currency || orderDetail.brief.totalCurrency) }}</div>
                <div class="text-xs tabular-nums text-n56">×{{ item.qty || orderDetail.brief.quantity }}</div>
              </div>
            </div>
          </div>
        </section>

        <!-- 订单信息 -->
        <section class="card p-4 tab:p-5">
          <h2 class="mb-3 text-base font-semibold text-fg">{{ $t('orderDetail.orderInfoTitle') }}</h2>
          <dl class="flex flex-col gap-2.5 text-[13px]">
            <div class="flex items-center justify-between gap-4">
              <dt class="shrink-0 whitespace-nowrap text-n56">{{ $t('orderDetail.orderNo') }}</dt>
              <dd class="flex min-w-0 items-center gap-1">
                <span class="min-w-0 break-all text-right font-medium tabular-nums text-fg">{{ orderDetail.brief.orderNo }}</span>
                <button type="button" class="btn btn--ghost btn--icon h-9 w-9 shrink-0 rounded-md desk:h-7 desk:w-7" :aria-label="$t('common.copy')" @click="copyText(orderDetail.brief.orderNo)">
                  <UIcon name="i-lucide-copy" style="width: 14px; height: 14px" />
                </button>
              </dd>
            </div>
            <div class="flex justify-between gap-4">
              <dt class="shrink-0 whitespace-nowrap text-n56">{{ $t('orderDetail.orderTime') }}</dt>
              <dd class="font-medium tabular-nums text-fg">{{ formatDateTime(orderDetail.brief.createdAt) }}</dd>
            </div>
            <div class="flex justify-between gap-4">
              <dt class="shrink-0 whitespace-nowrap text-n56">{{ $t('orderDetail.payMethod') }}</dt>
              <dd class="font-medium text-fg">{{ paidMethodText || $t('orderDetail.unpaid') }}</dd>
            </div>
            <div v-if="orderDetail.region" class="flex justify-between gap-4">
              <dt class="shrink-0 whitespace-nowrap text-n56">{{ $t('orderDetail.region') }}</dt>
              <dd class="font-medium text-fg">{{ orderDetail.region }}</dd>
            </div>
            <div class="flex justify-between gap-4">
              <dt class="shrink-0 whitespace-nowrap text-n56">{{ $t('orderDetail.receiverAccount') }}</dt>
              <dd class="truncate font-medium text-fg">{{ receiverAccountText || '—' }}</dd>
            </div>
            <div v-if="orderDetail.remark" class="flex justify-between gap-4">
              <dt class="shrink-0 whitespace-nowrap text-n56">{{ $t('orderDetail.remark') }}</dt>
              <dd class="text-right font-medium text-fg">{{ orderDetail.remark }}</dd>
            </div>
          </dl>
        </section>
      </div>

      <!-- ── 侧栏：价格明细 + 操作（桌面吸顶） ─────────────────────────────── -->
      <aside class="card flex flex-col gap-3 p-4 desk:sticky" style="top: calc(var(--header-h) + 16px)">
        <h2 class="text-base font-semibold text-fg">{{ $t('orderDetail.priceDetailTitle') }}</h2>

        <dl class="flex flex-col gap-2.5 text-[13px]">
          <div class="flex justify-between gap-3">
            <dt class="shrink-0 whitespace-nowrap text-n56">{{ $t('orderDetail.productTotal') }}</dt>
            <dd class="font-medium tabular-nums text-fg">{{ formatMoney(productTotalMinor, orderDetail.brief.totalCurrency) }}</dd>
          </div>
          <div v-if="memberDiscountMinor > 0" class="flex justify-between gap-3">
            <dt class="shrink-0 whitespace-nowrap text-n56">{{ $t('orderDetail.memberDiscount') }}</dt>
            <dd class="font-medium tabular-nums text-green">-{{ formatMoney(memberDiscountMinor, orderDetail.brief.totalCurrency) }}</dd>
          </div>
          <div v-if="discountMinor > 0" class="flex justify-between gap-3">
            <dt class="shrink-0 whitespace-nowrap text-n56">{{ $t('orderDetail.couponDiscount') }}</dt>
            <dd class="font-medium tabular-nums text-green">-{{ formatMoney(discountMinor, orderDetail.brief.totalCurrency) }}</dd>
          </div>
          <div v-if="campaignDiscountMinor > 0" class="flex justify-between gap-3">
            <dt class="shrink-0 whitespace-nowrap text-n56">{{ $t('orderDetail.payCampaignDiscount') }}</dt>
            <dd class="font-medium tabular-nums text-green">-{{ formatMoney(campaignDiscountMinor, campaignDiscountCurrency) }}</dd>
          </div>
          <div v-if="showFeeRow" class="flex justify-between gap-3">
            <dt class="shrink-0 whitespace-nowrap text-n56">
              {{ $t('orderConfirm.paymentFee') }}
              <template v-if="isWaitPay && Number(currentMethod?.feeRateBps || 0) > 0">({{ feeRatePercent }})</template>
            </dt>
            <dd class="font-medium tabular-nums text-fg">{{ estimatedFeeMinor > 0 ? `+${feeAmountDisplay}` : feeAmountDisplay }}</dd>
          </div>
          <div v-if="showPaidRow" class="flex justify-between gap-3">
            <dt class="shrink-0 whitespace-nowrap text-n56">{{ $t('orderDetail.paidAmount') }}</dt>
            <dd class="font-medium tabular-nums text-fg">
              {{ hasPaidFeeInfo && orderDetail.chargedAmount ? formatMoney(orderDetail.chargedAmount, orderDetail.chargedCurrency) : formatMoney(orderDetail.payAmount, orderDetail.payCurrency) }}
            </dd>
          </div>
        </dl>

        <div class="flex items-end justify-between gap-3 border-t border-n8 pt-3">
          <span class="text-sm font-medium text-fg">{{ $t('orderDetail.payableAmount') }}</span>
          <span class="mk-price mk-grad-text text-2xl">{{ totalPayAmountDisplay }}</span>
        </div>
        <div
          v-if="orderDetail.usageValidUntil && !['refunding', 'refunded', 'cancelled'].includes(orderDetail.brief?.status || '')"
          class="flex justify-between gap-4 text-[13px]"
        >
          <span class="text-n56">{{ $t('orderDetail.usageDeadline') }}</span>
          <span class="text-right font-medium tabular-nums" :class="isValidityUrgent ? 'text-amber-700' : 'text-fg'">{{ formatDateTime(orderDetail.usageValidUntil) }}</span>
        </div>

        <div v-if="isWaitPay && countdown" class="flex justify-end">
          <span class="inline-flex h-6 items-center gap-1 rounded-md bg-amber-50 px-2 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-200">
            <UIcon name="i-lucide-timer" style="width: 14px; height: 14px" />
            {{ $t('orderDetail.payCountdown', { time: countdown }) }}
          </span>
        </div>

        <!-- 待支付：选择支付方式 -->
        <div v-if="isWaitPay" class="flex flex-col gap-2 border-t border-n8 pt-3">
          <div class="text-sm font-semibold text-fg">{{ $t('orderConfirm.payMethodTitle') }}</div>

          <!-- 钱包支付（固定当前商城的本位币可用余额，会员专属） -->
          <button v-if="isLoggedIn" type="button" class="mk-pay p-2.5" :aria-pressed="selectedPayment === 'BALANCE'" @click="selectedPayment = 'BALANCE'">
            <span class="mk-pay__icon h-9 w-9"><UIcon name="i-lucide-wallet" /></span>
            <span class="min-w-0 flex-1">
              <span class="block truncate text-[13px] font-medium text-fg">{{ $t('orderConfirm.balancePay') }}</span>
              <span class="mt-0.5 block text-xs text-n56">{{ $t('orderConfirm.balanceAvailable', { balance: formatMoney(userBalance, userBalanceCurrency || 'USD') }) }}</span>
              <span v-if="isBalanceInsufficient" class="mt-0.5 block text-xs font-medium text-amber-700">
                {{ $t('orderConfirm.balanceInsufficient') }}
                <NuxtLink :to="storeContext.path('/balance')" target="_blank" class="ml-1 underline">{{ $t('orderConfirm.rechargeNow') }}</NuxtLink>
              </span>
            </span>
            <span class="mk-pay__radio" />
          </button>

          <!-- 其他支付方式（支持随意切换国家/地区） -->
          <div :class="isLoggedIn ? 'mt-1' : ''">
            <div class="mb-2 flex items-center justify-between gap-2">
              <span class="text-xs font-medium text-n72">{{ $t('orderConfirm.otherPayMethods') }}</span>
              <div class="relative w-36">
                <select
                  class="field field--sm h-10 appearance-none rounded-md pr-7 text-xs desk:h-7"
                  :value="selectedCountry?.code || ''"
                  :disabled="!checkoutCountries.length"
                  :aria-label="$t('orderConfirm.selectSettlementCountry')"
                  @change="onCountryChange"
                >
                  <option v-if="!checkoutCountries.length" value="" disabled>{{ $t('orderConfirm.selectSettlementCountry') }}</option>
                  <option v-for="c in checkoutCountries" :key="c.code" :value="c.code">{{ c.name }} · {{ c.payCurrency }}</option>
                </select>
                <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-n56" style="width: 14px; height: 14px" />
              </div>
            </div>

            <div v-if="thirdPartyMethods.length" class="flex flex-col gap-2">
              <button
                v-for="{ method, campaign } in methodRows"
                :key="method.methodCode"
                type="button"
                class="mk-pay p-2.5"
                :aria-pressed="selectedPayment === method.methodCode"
                @click="selectedPayment = method.methodCode"
              >
                <span class="mk-pay__icon h-9 w-9">
                  <img v-if="method.icon?.url" :src="method.icon.url" :alt="getMethodName(method)" class="size-full object-contain" />
                  <UIcon v-else name="i-lucide-credit-card" />
                </span>
                <span class="flex min-w-0 flex-1 flex-col gap-1">
                  <span class="truncate text-[13px] font-medium text-fg">{{ getMethodName(method) }}</span>
                  <span class="flex flex-wrap items-center gap-1">
                    <!-- 支付活动徽标 / 优惠试算 -->
                    <template v-if="campaign">
                      <span v-if="campaign.eligible && Number(campaign.discountAmount || 0) > 0" class="mk-pay__promo">
                        <UIcon name="i-lucide-sparkles" style="width: 12px; height: 12px" />
                        {{ $t('payCampaign.orderDiscount', { amount: formatMoney(campaign.discountAmount, campaign.currency || method.payCurrency || 'USD') }) }}
                      </span>
                      <span v-else-if="!campaign.eligible && campaign.ineligibleReason" class="text-xs text-n56">
                        {{ formatIneligibleReason(campaign.ineligibleReason, $t) }}
                      </span>
                    </template>
                    <span v-else-if="method.campaign" class="mk-pay__promo">
                      <UIcon name="i-lucide-sparkles" style="width: 12px; height: 12px" />
                      {{ formatCampaignRule(method.campaign, $t, $i18n.locale) }}
                    </span>
                    <span v-if="method.payCurrency" class="badge badge--neutral">{{ method.payCurrency }}</span>
                    <span v-if="Number(method.feeRateBps || 0) > 0" class="badge badge--neutral">+{{ Number(method.feeRateBps) / 100 }}% {{ $t('orderConfirm.fee') }}</span>
                  </span>
                </span>
                <span class="mk-pay__radio" />
              </button>
            </div>
            <div v-else class="rounded-lg bg-n4 py-4 text-center text-xs text-n56">{{ $t('orderConfirm.noPayMethods') }}</div>
          </div>
        </div>

        <div class="flex flex-col gap-2 border-t border-n8 pt-3">
          <!-- 立即支付：手机/平板走吸底栏，这里只在桌面显示（hidden 放外层：首屏内联 CSS 的 .flex 会压过同元素上的 hidden） -->
          <div v-if="isWaitPay" class="hidden desk:block">
            <button type="button" class="btn btn--filled h-10 w-full rounded-lg text-[15px]" :disabled="paying || !selectedPayment" @click="handlePayNow">
              <UIcon v-if="paying" name="i-lucide-loader-circle" class="animate-spin" />
              {{ $t('orders.btnPayNow') }}
            </button>
          </div>
          <button v-if="isCompleted" type="button" class="btn btn--filled h-10 w-full rounded-lg text-[15px]" @click="handleBuyAgain">
            {{ $t('orders.btnBuyAgain') }}
          </button>
          <button v-if="canApplyAfterSale" type="button" class="btn btn--outline h-10 w-full rounded-lg text-sm" @click="handleApplyAfterSale">
            {{ $t('orders.btnApplyAfterSale') }}
          </button>
          <button type="button" class="btn btn--ghost h-10 w-full rounded-lg text-sm" @click="handleContactCS">
            {{ $t('orders.btnContactService') }}
          </button>
          <p v-if="showGuestAfterSaleHint" class="text-xs leading-5 text-n56">{{ $t('orderDetail.guestAfterSaleHint') }}</p>
          <button v-if="isWaitPay" type="button" class="btn btn--danger h-10 w-full rounded-lg text-sm" @click="handleCancelOrder">
            {{ $t('orders.btnCancelOrder') }}
          </button>
        </div>
      </aside>
    </div>

    <!-- Not found -->
    <div v-else class="card flex flex-col items-center justify-center px-4 py-16 text-center">
      <UIcon name="i-lucide-receipt-text" class="mb-3 size-8 text-n32" />
      <div class="text-sm font-semibold text-fg">{{ $t('orderDetail.fetchDetailFailed') }}</div>
      <NuxtLink :to="storeContext.path('/orders')" class="btn btn--tonal btn--sm mt-5 no-underline">{{ $t('common.back') }}</NuxtLink>
    </div>

    <!-- 手机/平板：待支付时吸底支付栏 -->
    <div v-if="!loading && isWaitPay" class="mk-buybar fixed inset-x-0 bottom-0 z-40 border-t border-n8 bg-white pb-[env(safe-area-inset-bottom)] desk:hidden">
      <div class="mk-container flex h-16 items-center gap-3">
        <div class="min-w-0 flex-1">
          <div class="text-xs text-n56">{{ $t('orderDetail.payableAmount') }}</div>
          <div class="mk-price mk-grad-text truncate text-xl">{{ totalPayAmountDisplay }}</div>
        </div>
        <button type="button" class="btn btn--filled h-11 shrink-0 rounded-full px-7 text-sm" :disabled="paying || !selectedPayment" @click="handlePayNow">
          <UIcon v-if="paying" name="i-lucide-loader-circle" class="animate-spin" />
          {{ $t('orders.btnPayNow') }}
        </button>
      </div>
    </div>

    <!-- Card / Deliverable secret dialog -->
    <UModal
      v-model:open="secretDialogOpen"
      :title="isCurrentTopup ? $t('orderDetail.deliveryDetailTitle') : $t('orderDetail.viewCardSecret')"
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
            <span class="text-xs text-n56">
              {{ isCurrentTopup ? $t('orderDetail.deliveryDetailTitle') : $t('orderDetail.cardSecretLabel') }}
              <span class="font-medium text-fg">{{ activeSecretItem.productName || orderDetail?.brief?.productName }}</span>
            </span>
            <span v-if="isCurrentTopup" class="badge badge--green shrink-0">{{ $t('orderDetail.deliveryFormDirect') }}</span>
            <span v-else-if="isCurrentRedeemUrl" class="badge badge--neutral shrink-0">{{ $t('orderDetail.deliveryFormRedeemUrl') }}</span>
            <span v-else-if="secretRevealed && currentCards.length > 1" class="badge badge--neutral shrink-0">{{ $t('orderDetail.cardCountBadge', { count: currentCards.length }) }}</span>
          </div>

          <!-- Loading state -->
          <div v-if="cardLoading[activeSecretItem.itemId]" class="flex items-center justify-center py-10">
            <UIcon name="i-lucide-loader-circle" class="size-8 animate-spin text-accent" />
          </div>

          <!-- 1. 直充形态（无凭证）展示卡片 -->
          <div v-else-if="isCurrentTopup" class="flex flex-col gap-3">
            <div class="flex items-start gap-3 rounded-lg bg-emerald-50 p-4 ring-1 ring-inset ring-emerald-200">
              <UIcon name="i-lucide-check-circle-2" class="mt-0.5 shrink-0 text-emerald-600" />
              <div class="flex flex-col gap-1">
                <div class="text-sm font-semibold text-emerald-900">{{ $t('orderDetail.topupDeliveredTitle') }}</div>
                <p class="text-xs leading-5 text-emerald-800">{{ $t('orderDetail.topupNotice') }}</p>
              </div>
            </div>

            <!-- 充值账号及要素详情卡片 -->
            <div class="flex flex-col rounded-lg p-4 text-xs ring-1 ring-inset ring-n8">
              <div class="mb-1 font-semibold text-fg">{{ $t('orderDetail.topupElementsTitle') }}</div>
              <div class="flex items-center justify-between gap-3 border-b border-n8 py-2">
                <span class="shrink-0 text-n56">{{ $t('orderDetail.receiverAccount') }}</span>
                <span class="select-all truncate font-medium text-fg">
                  {{ currentTopupElements['account'] || currentTopupElements['ACCOUNT'] || orderDetail?.accountInfo || '—' }}
                </span>
              </div>
              <!-- 其它动态下单要素（区服、角色名等） -->
              <template v-for="(val, key) in currentTopupElements" :key="key">
                <div
                  v-if="!['account', 'ACCOUNT', 'email', 'EMAIL'].includes(String(key)) && val"
                  class="flex items-center justify-between gap-3 border-b border-n8 py-2"
                >
                  <span class="shrink-0 text-n56">{{ String(key).toUpperCase() }}</span>
                  <span class="select-all truncate font-medium text-fg">{{ elementDisplayValue(val) }}</span>
                </div>
              </template>
              <div class="flex items-center justify-between gap-3 py-2">
                <span class="shrink-0 text-n56">{{ $t('orderDetail.orderTime') }}</span>
                <span class="font-medium tabular-nums text-fg">{{ formatDateTime(orderDetail?.brief?.createdAt) }}</span>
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
          <div v-else class="select-none rounded-lg bg-n4 p-5 text-center font-mono text-lg tracking-widest text-n32">
            ••••• - ••••• - •••••
          </div>
        </div>
      </template>

      <template #footer>
        <button type="button" class="btn btn--outline btn--md flex-1 rounded-lg" @click="secretDialogOpen = false">
          {{ $t('common.close') }}
        </button>
        <!-- 直充形态下不展示查看卡密/复制卡密按钮 -->
        <template v-if="!isCurrentTopup && !isCurrentRedeemUrl">
          <!-- 查看卡密按钮：未揭晓时始终允许尝试拉取，不再受限于 unviewed -->
          <button
            v-if="activeSecretItem && !secretRevealed"
            type="button"
            class="btn btn--filled btn--md flex-1 gap-1.5 rounded-lg"
            :disabled="cardLoading[activeSecretItem.itemId]"
            @click="viewCardSecret(activeSecretItem.itemId)"
          >
            <UIcon v-if="cardLoading[activeSecretItem.itemId]" name="i-lucide-loader-circle" class="animate-spin" />
            {{ $t('orderDetail.viewCardSecret') }}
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
            <label class="label">{{ $t('profile.payPinLabel') }}</label>
            <input
              v-model="payPassword"
              type="password"
              inputmode="numeric"
              maxlength="6"
              autocomplete="off"
              :placeholder="$t('profile.enter6DigitPin')"
              class="field w-full rounded-lg text-center font-mono text-xl tracking-[0.3em]"
            />
          </div>
          <div>
            <label class="label">{{ $t('profile.confirmPayPinLabel') }}</label>
            <input
              v-model="confirmPayPassword"
              type="password"
              inputmode="numeric"
              maxlength="6"
              autocomplete="off"
              :placeholder="$t('profile.confirm6DigitPin')"
              class="field w-full rounded-lg text-center font-mono text-xl tracking-[0.3em]"
              @keyup.enter="confirmPasswordPay"
            />
          </div>
        </div>
        <div v-else>
          <label for="pay-pin-input" class="label">{{ $t('profile.payPinLabel') }}</label>
          <input
            id="pay-pin-input"
            v-model="payPassword"
            type="password"
            inputmode="numeric"
            maxlength="6"
            autocomplete="off"
            class="field w-full rounded-lg text-center font-mono text-2xl tracking-[0.5em]"
            @keyup.enter="confirmPasswordPay"
          />
        </div>
      </template>
      <template #footer>
        <button type="button" class="btn btn--outline btn--md flex-1 rounded-lg" @click="showPayPasswordModal = false">
          {{ $t('common.cancel') }}
        </button>
        <button
          type="button"
          class="btn btn--filled btn--md flex-1 rounded-lg"
          :disabled="isPasswordSet ? (payPassword.length !== 6 || paying) : (payPassword.length !== 6 || confirmPayPassword.length !== 6 || paying)"
          @click="confirmPasswordPay"
        >
          <UIcon v-if="paying" name="i-lucide-loader-circle" class="animate-spin" />
          {{ isPasswordSet ? $t('common.confirm') : $t('orderConfirm.setAndPay') }}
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
import MarketThumb from '../components/MarketThumb.vue'

const props = defineProps<{ vm: OrderDetailPageVM }>()
const {
  orderDetail, loading, selectedPayment, showPayPasswordModal, payPassword, confirmPayPassword,
  isPasswordSet, paying,
  userBalance, userBalanceCurrency, getMethodName, paidMethodText, receiverAccountText, isBalanceInsufficient,
  checkoutCountries, selectedCountry, thirdPartyMethods, onCountryChange,
  cardLoading, secretDialogOpen, activeSecretItem, currentSecretData, currentCards, secretRevealed,
  isCurrentTopup, isCurrentRedeemUrl, currentTopupElements, displayItems, discountMinor, memberDiscountMinor, productTotalMinor, showPaidRow,
  currentMethod, feeRatePercent, estimatedFeeMinor, feeAmountDisplay, totalPayAmountDisplay,
  hasPaidFeeInfo, showFeeRow,
  orderCampaignsMap, campaignDiscountMinor, campaignDiscountCurrency,
  statusDesc, statusText, statusBadgeClass, statusIcon, isValidityUrgent, canApplyAfterSale, showGuestAfterSaleHint, timelineSteps,
  countdown, isWaitPay, isCompleted,
  shouldShowDeliverableButton, getDeliverableButtonText, getDeliverableIcon,
  afterSaleStatusText, afterSaleBadgeClass, openSecretDialog, viewCardSecret, revealCurrentCards,
  copyText, handleCancelOrder, handlePayNow, confirmPasswordPay, handleBuyAgain, handleContactCS,
  handleApplyAfterSale, openAfterSaleDetail,
  isLoggedIn,
} = toRefs(props.vm)

const storeContext = useStoreContext()

/** 支付方式配上各自的活动试算，模板里取局部变量 campaign，v-if 才能收窄类型 */
const methodRows = computed(() => thirdPartyMethods.value.map(method => ({ method, campaign: orderCampaignsMap.value[method.methodCode] })))
</script>
