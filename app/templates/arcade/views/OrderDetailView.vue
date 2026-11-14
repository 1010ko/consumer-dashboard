<template>
  <div>
    <ArcadePageHead :title="$t('orderDetail.title')" :subtitle="orderDetail?.brief?.orderNo" back="/orders">
      <template #right>
        <span v-if="orderDetail?.brief" class="badge" :class="statusBadgeClass">{{ statusText }}</span>
      </template>
    </ArcadePageHead>

    <!-- Loading -->
    <div v-if="loading" class="grid gap-4 desk:grid-cols-[1fr_380px]">
      <div class="flex flex-col gap-4">
        <div class="ac-panel h-36 animate-pulse" />
        <div class="ac-panel h-32 animate-pulse" />
        <div class="ac-panel h-56 animate-pulse" />
      </div>
      <div class="ac-panel h-72 animate-pulse" />
    </div>

    <div
      v-else-if="orderDetail && orderDetail.brief"
      class="grid grid-cols-[minmax(0,1fr)] gap-4 desk:grid-cols-[minmax(0,1fr)_380px] desk:items-start"
    >
      <!-- ── 左栏：状态 / 商品 / 订单信息 ───────────────────────────── -->
      <div class="flex flex-col gap-4">
        <!-- 状态 + 进度 -->
        <section class="ac-panel p-5">
          <div class="flex items-start gap-3">
            <span class="ac-status ac-status--brand h-11 w-11">
              <UIcon :name="statusIcon" style="width: 22px; height: 22px" />
            </span>
            <div class="min-w-0 flex-1">
              <div class="text-lg font-bold leading-7">{{ statusText }}</div>
              <p class="ac-muted mt-0.5 text-sm">{{ statusDesc }}</p>
            </div>
          </div>

          <div
            v-if="orderDetail.usageValidUntil && !['refunding', 'refunded', 'cancelled'].includes(orderDetail.brief?.status || '')"
            class="ac-alert mt-4"
            :class="isValidityUrgent ? 'ac-alert--warn' : 'ac-alert--info'"
          >
            <UIcon name="i-lucide-clock-3" />
            <span>{{ $t("orderDetail.usageValidUntil", { time: formatDateTime(orderDetail.usageValidUntil) }) }}</span>
          </div>

          <div class="mt-5 flex">
            <div
              v-for="(step, idx) in timelineSteps"
              :key="idx"
              class="relative flex min-w-0 flex-1 flex-col items-center text-center"
            >
              <span
                v-if="idx < timelineSteps.length - 1"
                class="absolute left-1/2 top-[7px] h-0.5 w-full"
                :style="{ background: step.state === 'completed' ? 'var(--color-accent)' : 'var(--ac-step-line)' }"
              />
              <span
                class="relative z-10 block size-4 rounded-full"
                :style="{
                  background: step.state === 'completed' || step.state === 'active' ? 'var(--color-accent)' : '#fff',
                  boxShadow: step.state === 'completed' || step.state === 'active' ? 'none' : 'inset 0 0 0 2px var(--ac-step-line)',
                }"
              />
              <span class="mt-2 break-words px-1 text-xs font-semibold" :class="!step.state && 'ac-muted'">{{ step.label }}</span>
              <span v-if="step.time" class="ac-muted mt-0.5 text-[11px] tabular-nums">{{ step.time }}</span>
            </div>
          </div>

          <div v-if="orderDetail.afterSale" class="ac-line mt-5 border-t pt-4">
            <div class="flex items-start justify-between gap-3">
              <div>
                <div class="text-[15px] font-bold">{{ $t("orderDetail.afterSaleTitle") }}</div>
                <p class="ac-muted mt-0.5 text-xs tabular-nums">{{ orderDetail.afterSale.afterSaleNo }}</p>
              </div>
              <span class="badge" :class="afterSaleBadgeClass(orderDetail.afterSale.status)">
                {{ afterSaleStatusText(orderDetail.afterSale.status) }}
              </span>
            </div>
            <p class="ac-muted mt-2 text-sm">{{ orderDetail.afterSale.desc || $t("orderDetail.afterSaleDefaultDesc") }}</p>
            <button type="button" class="ac-btn ac-btn--line ac-btn--sm mt-3" @click="openAfterSaleDetail">
              {{ $t("orderDetail.viewAfterSale") }}
              <UIcon name="i-lucide-arrow-right" style="width: 16px; height: 16px" />
            </button>
          </div>

          <div v-else-if="orderDetail.afterSaleUnavailable" class="ac-alert ac-alert--warn mt-4">
            <UIcon name="i-lucide-triangle-alert" />
            <div>
              <div class="font-semibold">{{ $t("orderDetail.afterSaleUnavailableTitle") }}</div>
              <p class="mt-0.5">{{ $t("orderDetail.afterSaleUnavailableDesc") }}</p>
            </div>
          </div>
        </section>

        <!-- 商品 -->
        <section class="ac-panel">
          <h2 class="px-5 pt-5 text-[17px] font-bold">{{ $t("orderDetail.productInfoTitle") }}</h2>
          <div class="px-5">
            <div
              v-for="(item, idx) in displayItems"
              :key="item.itemId || idx"
              class="ac-line flex items-center gap-3 py-4"
              :class="idx > 0 && 'border-t'"
            >
              <ArcadeThumb
                :src="orderDetail.brief.productImage"
                :name="item.productName || orderDetail.brief.productName"
                class="h-16 w-16 rounded-lg"
                text-class="text-2xl"
              />
              <div class="min-w-0 flex-1">
                <div class="truncate text-[15px] font-bold">{{ item.productName || orderDetail.brief.productName }}</div>
                <div class="ac-muted mt-0.5 text-[13px]">
                  {{ item.skuName || orderDetail.brief.skuSpec || $t("common.standardSpec") }}
                </div>
                <span v-if="item.deliveryForm === 'TOPUP'" class="badge badge--neutral mt-2">
                  {{ $t("orderDetail.topupToAccount") }}
                </span>
                <button
                  v-if="shouldShowDeliverableButton(item)"
                  type="button"
                  class="ac-btn ac-btn--primary ac-btn--sm mt-2"
                  @click="openSecretDialog(item)"
                >
                  <UIcon :name="getDeliverableIcon(item)" style="width: 14px; height: 14px" />
                  {{ getDeliverableButtonText(item) }}
                </button>
              </div>
              <div class="shrink-0 text-right">
                <div class="text-[15px] font-bold tabular-nums">
                  {{ formatMoney(item.unitPrice || orderDetail.brief.totalAmount, item.currency || orderDetail.brief.totalCurrency) }}
                </div>
                <div class="ac-muted text-xs tabular-nums">×{{ item.qty || orderDetail.brief.quantity }}</div>
              </div>
            </div>
          </div>
        </section>

        <!-- 订单信息 -->
        <section class="ac-panel p-5">
          <h2 class="mb-3 text-[17px] font-bold">{{ $t("orderDetail.orderInfoTitle") }}</h2>
          <dl class="flex flex-col gap-2.5 text-sm">
            <div class="flex items-center justify-between gap-4">
              <dt class="ac-muted shrink-0">{{ $t("orderDetail.orderNo") }}</dt>
              <dd class="flex min-w-0 items-center gap-1">
                <span class="min-w-0 break-all text-right font-semibold tabular-nums">{{ orderDetail.brief.orderNo }}</span>
                <button
                  type="button"
                  class="copy-btn"
                  :aria-label="$t('common.copy')"
                  @click="copyText(orderDetail.brief.orderNo)"
                >
                  <UIcon name="i-lucide-copy" style="width: 16px; height: 16px" />
                </button>
              </dd>
            </div>
            <div class="flex justify-between gap-4">
              <dt class="ac-muted shrink-0">{{ $t("orderDetail.orderTime") }}</dt>
              <dd class="font-semibold tabular-nums">{{ formatDateTime(orderDetail.brief.createdAt) }}</dd>
            </div>
            <div class="flex justify-between gap-4">
              <dt class="ac-muted shrink-0">{{ $t("orderDetail.payMethod") }}</dt>
              <dd class="font-semibold">{{ paidMethodText || $t("orderDetail.unpaid") }}</dd>
            </div>
            <div v-if="orderDetail.region" class="flex justify-between gap-4">
              <dt class="ac-muted shrink-0">{{ $t("orderDetail.region") }}</dt>
              <dd class="font-semibold">{{ orderDetail.region }}</dd>
            </div>
            <div class="flex justify-between gap-4">
              <dt class="ac-muted shrink-0">{{ $t("orderDetail.receiverAccount") }}</dt>
              <dd class="truncate font-semibold">{{ receiverAccountText || "—" }}</dd>
            </div>
            <div v-if="orderDetail.remark" class="flex justify-between gap-4">
              <dt class="ac-muted shrink-0">{{ $t("orderDetail.remark") }}</dt>
              <dd class="text-right font-semibold">{{ orderDetail.remark }}</dd>
            </div>
          </dl>
        </section>
      </div>

      <!-- ── 右栏：费用明细 + 支付 / 操作 ──────────────────────────── -->
      <aside class="desk:sticky desk:top-[calc(var(--header-h)+16px)]">
        <section class="ac-panel flex flex-col gap-4 p-5">
          <h2 class="text-[17px] font-bold">{{ $t("orderDetail.priceDetailTitle") }}</h2>

          <dl class="flex flex-col gap-2 text-sm">
            <div class="flex justify-between">
              <dt class="ac-muted">{{ $t("orderDetail.productTotal") }}</dt>
              <dd class="font-semibold tabular-nums">{{ formatMoney(productTotalMinor, orderDetail.brief.totalCurrency) }}</dd>
            </div>
            <div v-if="memberDiscountMinor > 0" class="flex justify-between">
              <dt class="ac-muted">{{ $t("orderDetail.memberDiscount") }}</dt>
              <dd class="font-semibold tabular-nums text-[#15803d]">-{{ formatMoney(memberDiscountMinor, orderDetail.brief.totalCurrency) }}</dd>
            </div>
            <div v-if="discountMinor > 0" class="flex justify-between">
              <dt class="ac-muted">{{ $t("orderDetail.couponDiscount") }}</dt>
              <dd class="font-semibold tabular-nums text-[#15803d]">-{{ formatMoney(discountMinor, orderDetail.brief.totalCurrency) }}</dd>
            </div>
            <div v-if="campaignDiscountMinor > 0" class="flex justify-between">
              <dt class="ac-muted">{{ $t("orderDetail.payCampaignDiscount") }}</dt>
              <dd class="font-semibold tabular-nums text-[#15803d]">-{{ formatMoney(campaignDiscountMinor, campaignDiscountCurrency) }}</dd>
            </div>
            <div v-if="showFeeRow" class="flex justify-between">
              <dt class="ac-muted">
                {{ $t('orderConfirm.paymentFee') }}
                <template v-if="isWaitPay && Number(currentMethod?.feeRateBps || 0) > 0">({{ feeRatePercent }})</template>
              </dt>
              <dd class="font-semibold tabular-nums">{{ estimatedFeeMinor > 0 ? `+${feeAmountDisplay}` : feeAmountDisplay }}</dd>
            </div>
            <div v-if="showPaidRow" class="flex justify-between">
              <dt class="ac-muted">{{ $t("orderDetail.paidAmount") }}</dt>
              <dd class="font-semibold tabular-nums">
                {{
                  hasPaidFeeInfo && orderDetail.chargedAmount
                    ? formatMoney(orderDetail.chargedAmount, orderDetail.chargedCurrency)
                    : formatMoney(orderDetail.payAmount, orderDetail.payCurrency)
                }}
              </dd>
            </div>
          </dl>

          <div class="ac-line flex items-end justify-between gap-3 border-t pt-4">
            <span class="text-sm font-semibold">{{ $t("orderDetail.payableAmount") }}</span>
            <span class="text-2xl font-bold tabular-nums" style="color: var(--ac-price)">{{ totalPayAmountDisplay }}</span>
          </div>
          <div
            v-if="orderDetail.usageValidUntil && !['refunding', 'refunded', 'cancelled'].includes(orderDetail.brief?.status || '')"
            class="flex justify-between gap-4 text-sm"
          >
            <span class="ac-muted">{{ $t("orderDetail.usageDeadline") }}</span>
            <span class="text-right font-semibold tabular-nums" :class="isValidityUrgent && 'text-[#b45309]'">
              {{ formatDateTime(orderDetail.usageValidUntil) }}
            </span>
          </div>

          <div v-if="isWaitPay && countdown" class="ac-alert ac-alert--warn">
            <UIcon name="i-lucide-timer" />
            <span>{{ $t("orderDetail.payCountdown", { time: countdown }) }}</span>
          </div>

          <!-- 待支付：选择支付方式 -->
          <div v-if="isWaitPay" class="flex flex-col gap-3">
            <div class="text-sm font-bold">{{ $t("orderConfirm.payMethodTitle") }}</div>

            <!-- 1. 钱包支付（固定当前商城的本位币可用余额，会员专属） -->
            <button
              v-if="isLoggedIn"
              type="button"
              class="pay-opt"
              :aria-pressed="selectedPayment === 'BALANCE'"
              @click="selectedPayment = 'BALANCE'"
            >
              <span class="pay-opt__icon"><UIcon name="i-lucide-wallet" style="width: 18px; height: 18px" /></span>
              <span class="min-w-0 flex-1">
                <span class="block truncate text-sm font-semibold">{{ $t('orderConfirm.balancePay') }}</span>
                <span class="ac-muted mt-0.5 block text-xs">
                  {{ $t('orderConfirm.balanceAvailable', { balance: formatMoney(userBalance, userBalanceCurrency || 'USD') }) }}
                </span>
                <span v-if="isBalanceInsufficient" class="mt-0.5 block text-xs font-medium text-[#b45309]">
                  {{ $t('orderConfirm.balanceInsufficient') }}
                  <NuxtLink :to="storeContext.path('/balance')" target="_blank" class="ml-1.5 underline">
                    {{ $t('orderConfirm.rechargeNow') }}
                  </NuxtLink>
                </span>
              </span>
              <span v-if="userBalanceCurrency" class="badge badge--neutral">{{ userBalanceCurrency }}</span>
              <span class="pay-opt__radio" />
            </button>

            <!-- 2. 其他支付方式（支持随意切换国家/地区） -->
            <div :class="isLoggedIn ? 'ac-line border-t pt-3' : ''">
              <div class="mb-2.5 flex items-center justify-between gap-2">
                <span class="ac-muted text-xs font-semibold">{{ $t('orderConfirm.otherPayMethods') }}</span>
                <div class="relative w-44">
                  <select
                    class="ac-input appearance-none pr-8 text-xs"
                    style="height: 36px"
                    :value="selectedCountry?.code || ''"
                    :disabled="!checkoutCountries.length"
                    @change="onCountryChange"
                  >
                    <option v-if="!checkoutCountries.length" value="" disabled>{{ $t('orderConfirm.selectSettlementCountry') }}</option>
                    <option v-for="c in checkoutCountries" :key="c.code" :value="c.code">{{ c.name }} · {{ c.payCurrency }}</option>
                  </select>
                  <UIcon name="i-lucide-chevron-down" class="ac-muted pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" style="width: 14px; height: 14px" />
                </div>
              </div>

              <div v-if="thirdPartyMethods.length" class="flex flex-col gap-2">
                <button
                  v-for="method in thirdPartyMethods"
                  :key="method.methodCode"
                  type="button"
                  class="pay-opt"
                  :aria-pressed="selectedPayment === method.methodCode"
                  @click="selectedPayment = method.methodCode"
                >
                  <span class="pay-opt__icon">
                    <img v-if="method.icon?.url" :src="method.icon.url" :alt="getMethodName(method)" class="size-full object-cover" />
                    <UIcon v-else name="i-lucide-credit-card" style="width: 18px; height: 18px" />
                  </span>
                  <span class="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                    <span class="truncate text-sm font-semibold">{{ getMethodName(method) }}</span>
                    <!-- 支付活动徽标 / 优惠试算 -->
                    <template v-if="orderCampaignsMap[method.methodCode]">
                      <span
                        v-if="orderCampaignsMap[method.methodCode].eligible && Number(orderCampaignsMap[method.methodCode].discountAmount || 0) > 0"
                        class="promo"
                      >
                        <UIcon name="i-lucide-sparkles" style="width: 12px; height: 12px" />
                        {{ $t('payCampaign.orderDiscount', { amount: formatMoney(orderCampaignsMap[method.methodCode].discountAmount, orderCampaignsMap[method.methodCode].currency || method.payCurrency || 'USD') }) }}
                      </span>
                      <span
                        v-else-if="!orderCampaignsMap[method.methodCode].eligible && orderCampaignsMap[method.methodCode].ineligibleReason"
                        class="ac-muted shrink-0 text-xs"
                      >
                        {{ formatIneligibleReason(orderCampaignsMap[method.methodCode].ineligibleReason, $t) }}
                      </span>
                    </template>
                    <template v-else-if="method.campaign">
                      <span class="promo">
                        <UIcon name="i-lucide-sparkles" style="width: 12px; height: 12px" />
                        {{ formatCampaignRule(method.campaign, $t, $i18n.locale) }}
                      </span>
                    </template>
                  </span>
                  <span v-if="method.payCurrency" class="badge badge--neutral">{{ method.payCurrency }}</span>
                  <span v-if="Number(method.feeRateBps || 0) > 0" class="badge badge--neutral">
                    +{{ Number(method.feeRateBps) / 100 }}% {{ $t('orderConfirm.fee') }}
                  </span>
                  <span class="pay-opt__radio" />
                </button>
              </div>
              <div v-else class="ac-alert ac-alert--info">
                <UIcon name="i-lucide-info" />
                <span>{{ $t("orderConfirm.noPayMethods") }}</span>
              </div>
            </div>
          </div>

          <div class="flex flex-col gap-2">
            <button
              v-if="isWaitPay"
              type="button"
              class="ac-btn ac-btn--primary w-full"
              :disabled="paying || !selectedPayment"
              @click="handlePayNow"
            >
              <UIcon v-if="paying" name="i-lucide-loader-circle" class="animate-spin" style="width: 16px; height: 16px" />
              {{ $t("orders.btnPayNow") }}
            </button>
            <button v-if="isCompleted" type="button" class="ac-btn ac-btn--primary w-full" @click="handleBuyAgain">
              {{ $t("orders.btnBuyAgain") }}
            </button>
            <button v-if="canApplyAfterSale" type="button" class="ac-btn ac-btn--line w-full" @click="handleApplyAfterSale">
              {{ $t("orders.btnApplyAfterSale") }}
            </button>
            <button type="button" class="ac-btn ac-btn--line w-full" @click="handleContactCS">
              {{ $t("orders.btnContactService") }}
            </button>
            <p v-if="showGuestAfterSaleHint" class="ac-muted text-xs leading-5">{{ $t("orderDetail.guestAfterSaleHint") }}</p>
            <button v-if="isWaitPay" type="button" class="ac-btn ac-btn--danger w-full" @click="handleCancelOrder">
              {{ $t("orders.btnCancelOrder") }}
            </button>
          </div>
        </section>
      </aside>
    </div>

    <!-- Not found -->
    <div v-else class="ac-panel flex flex-col items-center justify-center px-4 py-16 text-center">
      <span class="ac-status ac-status--error mb-4 h-14 w-14"><UIcon name="i-lucide-receipt-text" style="width: 26px; height: 26px" /></span>
      <div class="text-base font-bold">{{ $t("orderDetail.fetchDetailFailed") }}</div>
      <NuxtLink :to="storeContext.path('/orders')" class="ac-btn ac-btn--primary mt-5 no-underline">{{ $t("common.back") }}</NuxtLink>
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
          class="ac-btn ac-btn--ghost flex-1"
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
            class="ac-btn ac-btn--primary flex-1"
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
          class="ac-btn ac-btn--ghost flex-1"
          @click="showPayPasswordModal = false"
        >
          {{ $t("common.cancel") }}
        </button>
        <button
          type="button"
          class="ac-btn ac-btn--primary flex-1"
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
import ArcadePageHead from '../components/ArcadePageHead.vue'
import ArcadeThumb from '../components/ArcadeThumb.vue'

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

<style scoped>
/* 支付方式选项：白底淡紫描边，选中 = 紫色 2px 描边 + 极浅紫底 + 实心单选点 */
.pay-opt {
  display: flex; width: 100%; align-items: center; gap: 12px; border-radius: 10px; background: #fff; padding: 12px;
  text-align: left; box-shadow: inset 0 0 0 1px var(--ac-step-line); transition: box-shadow 0.15s ease, background-color 0.15s ease;
}
.pay-opt:hover { box-shadow: inset 0 0 0 1px var(--color-accent-56); }
.pay-opt[aria-pressed="true"] { background: #f6f3ff; box-shadow: inset 0 0 0 2px var(--color-accent); }
.pay-opt__icon {
  display: flex; height: 36px; width: 36px; flex-shrink: 0; align-items: center; justify-content: center; overflow: hidden;
  border-radius: 8px; background: #f3eff6; color: var(--ac-step-ink);
}
.pay-opt__radio { height: 18px; width: 18px; flex-shrink: 0; border-radius: 9999px; box-shadow: inset 0 0 0 1.5px #c9bcd2; transition: box-shadow 0.15s ease; }
.pay-opt[aria-pressed="true"] .pay-opt__radio { box-shadow: inset 0 0 0 5px var(--color-accent); }
.promo { display: inline-flex; flex-shrink: 0; align-items: center; gap: 4px; border-radius: 6px; background: #fffbeb; padding: 1px 6px; font-size: 12px; font-weight: 600; color: #b45309; box-shadow: inset 0 0 0 1px #fde68a; }

.copy-btn { display: flex; height: 32px; width: 32px; flex-shrink: 0; align-items: center; justify-content: center; border-radius: 8px; color: var(--ac-step-muted); }
.copy-btn:hover { background: #f3eff6; color: var(--ac-step-ink); }

</style>
