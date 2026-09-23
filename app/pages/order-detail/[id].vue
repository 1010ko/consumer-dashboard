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
      class="grid gap-4 desk:grid-cols-[1fr_360px] desk:items-start"
    >
      <!-- ── Left column ─────────────────────────────────────────────── -->
      <div class="flex flex-col gap-4">
        <!-- Status + progress -->
        <div class="card p-5">
          <div class="flex items-start gap-3">
            <span
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-n8 text-white"
            >
              <UIcon :name="statusIcon" class="size-5" />
            </span>
            <div class="min-w-0 flex-1">
              <div class="h-card text-white">{{ statusText }}</div>
              <p class="mt-0.5 text-sm font-medium text-n56">
                {{ statusDesc }}
              </p>
              <div
                v-if="orderDetail.usageValidUntil"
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
              class="relative flex flex-1 flex-col items-center text-center"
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
                class="mt-2 px-1 text-xs font-bold tracking-tight"
                :class="step.state ? 'text-white' : 'text-n56'"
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
                <div class="h-card text-white">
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
                <div class="text-sm font-bold text-white">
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
            <div class="h-card text-white">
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
                  class="truncate text-sm font-bold tracking-tight text-white"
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
                  class="text-sm font-extrabold tabular-nums tracking-tight text-white"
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
          <div class="h-card mb-3 text-white">
            {{ $t("orderDetail.orderInfoTitle") }}
          </div>
          <div class="flex flex-col gap-2.5 text-sm">
            <div class="flex items-center justify-between gap-4">
              <span class="text-n56">{{ $t("orderDetail.orderNo") }}</span>
              <span class="flex items-center gap-1">
                <span class="font-semibold tabular-nums text-white">{{
                  orderDetail.brief.orderNo
                }}</span>
                <button
                  class="btn btn--ghost btn--icon h-8 w-8"
                  :aria-label="$t('common.copy')"
                  @click="copyText(orderDetail.brief.orderNo)"
                >
                  <UIcon name="i-lucide-copy" class="size-4" />
                </button>
              </span>
            </div>
            <div class="flex justify-between gap-4">
              <span class="text-n56">{{ $t("orderDetail.orderTime") }}</span>
              <span class="font-semibold tabular-nums text-white">{{
                formatDateTime(orderDetail.brief.createdAt)
              }}</span>
            </div>
            <div class="flex justify-between gap-4">
              <span class="text-n56">{{ $t("orderDetail.payMethod") }}</span>
              <span class="font-semibold text-white">{{
                orderDetail.paymentMethod || $t("orderDetail.unpaid")
              }}</span>
            </div>
            <div v-if="orderDetail.region" class="flex justify-between gap-4">
              <span class="text-n56">{{ $t("orderDetail.region") }}</span>
              <span class="font-semibold text-white">{{
                orderDetail.region
              }}</span>
            </div>
            <div class="flex justify-between gap-4">
              <span class="shrink-0 text-n56">{{
                $t("orderDetail.receiverAccount")
              }}</span>
              <span class="truncate font-semibold text-white">{{
                orderDetail.accountInfo || "—"
              }}</span>
            </div>
            <div v-if="orderDetail.remark" class="flex justify-between gap-4">
              <span class="shrink-0 text-n56">{{
                $t("orderDetail.remark")
              }}</span>
              <span class="text-right font-semibold text-white">{{
                orderDetail.remark
              }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- ── Right column: summary ───────────────────────────────────── -->
      <aside class="desk:sticky desk:top-20">
        <div class="card flex flex-col gap-4 p-5">
          <div class="h-card text-white">
            {{ $t("orderDetail.priceDetailTitle") }}
          </div>

          <div class="flex flex-col gap-2 text-sm">
            <div class="flex justify-between">
              <span class="text-n56">{{ $t("orderDetail.productTotal") }}</span>
              <span class="font-semibold tabular-nums text-white">{{
                formatMoney(
                  orderDetail.brief.totalAmount,
                  orderDetail.brief.totalCurrency,
                )
              }}</span>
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
            <div v-if="showPaidRow" class="flex justify-between">
              <span class="text-n56">{{ $t("orderDetail.paidAmount") }}</span>
              <span class="font-semibold tabular-nums text-white">{{
                formatMoney(orderDetail.payAmount, orderDetail.payCurrency)
              }}</span>
            </div>
          </div>

          <div class="divider" />

          <div class="flex items-end justify-between gap-3">
            <span class="text-sm font-bold text-n72">{{
              $t("orderDetail.payableAmount")
            }}</span>
            <span
              class="text-2xl font-extrabold tabular-nums tracking-tight text-white"
            >
              {{ formatMoney(payableMinor, orderDetail.brief.totalCurrency) }}
            </span>
          </div>
          <div
            v-if="orderDetail.usageValidUntil"
            class="flex justify-between gap-4"
          >
            <span class="text-n56">{{
              $t("orderDetail.usageDeadline")
            }}</span>
            <span
              class="text-right font-semibold tabular-nums"
              :class="isValidityUrgent ? 'text-yellow' : 'text-white'"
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

          <div v-if="isWaitPay" class="flex flex-col gap-2">
            <div class="text-sm font-bold text-white">
              {{ $t("orderConfirm.payMethodTitle") }}
            </div>
            <button
              v-for="method in paymentMethods"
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
                  :alt="method.name"
                  class="size-full object-cover"
                />
                <UIcon
                  v-else
                  :name="
                    method.methodCode === 'BALANCE'
                      ? 'i-lucide-wallet'
                      : 'i-lucide-credit-card'
                  "
                  class="size-4 text-white"
                />
              </span>
              <span
                class="min-w-0 flex-1 truncate text-sm font-bold text-white"
                >{{ method.name || method.methodCode }}</span
              >
              <span v-if="method.payCurrency" class="badge badge--neutral">{{
                method.payCurrency
              }}</span>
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
            <div
              v-if="!paymentMethods.length"
              class="surface py-5 text-center text-sm font-semibold text-n56"
            >
              {{ $t("orderConfirm.noPayMethods") }}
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
              v-if="
                isCompleted &&
                !hasActiveAfterSale &&
                !orderDetail.afterSaleUnavailable
              "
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
      <div class="text-sm font-bold text-white">
        {{ $t("orderDetail.fetchDetailFailed") }}
      </div>
      <NuxtLink to="/orders" class="btn btn--tonal btn--sm mt-5 no-underline">{{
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
            ? (currentSecretData?.masked ? $t('orderDetail.cardSecretMaskedTip') : $t('orderDetail.cardSecretViewTip'))
            : $t('orderDetail.cardSecretClickToView')
      "
      :ui="{ content: 'max-w-lg' }"
    >
      <template #body>
        <div v-if="activeSecretItem" class="flex flex-col gap-3">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-semibold text-n56">
              {{ isCurrentTopup ? $t("orderDetail.deliveryDetailTitle") : $t("orderDetail.cardSecretLabel") }}
              <span class="text-white">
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
                  <div class="text-sm font-bold text-white">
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
              <div class="font-bold text-white mb-1">
                {{ $t("orderDetail.topupElementsTitle") }}
              </div>
              
              <!-- 接收账号 -->
              <div class="flex items-center justify-between gap-3 py-1.5 border-b border-n8/40">
                <span class="text-n56 shrink-0">{{ $t("orderDetail.receiverAccount") }}</span>
                <span class="font-semibold text-white truncate select-all">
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
                  <span class="font-semibold text-white truncate select-all">{{ elementDisplayValue(val) }}</span>
                </div>
              </template>

              <!-- 交付完成时间 -->
              <div class="flex items-center justify-between gap-3 py-1.5">
                <span class="text-n56 shrink-0">{{ $t("orderDetail.orderTime") }}</span>
                <span class="font-semibold text-white tabular-nums">
                  {{ formatDateTime(orderDetail?.brief?.createdAt) }}
                </span>
              </div>
            </div>
          </div>

          <!-- 2. 兑换链接形态展示卡片 -->
          <div v-else-if="isCurrentRedeemUrl && secretRevealed" class="flex flex-col gap-2.5">
            <div
              v-for="(card, cIdx) in currentCards"
              :key="cIdx"
              class="surface relative flex flex-col gap-2 rounded-xl border border-n8/60 p-3.5"
            >
              <div class="text-xs font-bold text-n56">
                {{ $t("orderDetail.redeemUrlDesc") }}
              </div>
              <div class="flex items-center justify-between gap-2 rounded-lg bg-n4 px-2.5 py-2 font-mono text-sm">
                <a
                  :href="card.cardSecret"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="break-all font-bold text-accent underline select-all hover:text-accent/80"
                >
                  {{ card.cardSecret }}
                </a>
              </div>
              <div class="flex gap-2 mt-1">
                <button
                  type="button"
                  class="btn btn--filled btn--sm flex-1 gap-1.5"
                  @click="openUrlInNewTab(card.cardSecret)"
                >
                  <UIcon name="i-lucide-external-link" class="size-3.5" />
                  {{ $t("orderDetail.openRedeemUrl") }}
                </button>
                <button
                  type="button"
                  class="btn btn--tonal btn--sm flex-1 gap-1.5"
                  @click="copyText(card.cardSecret)"
                >
                  <UIcon name="i-lucide-copy" class="size-3.5" />
                  {{ $t("orderDetail.copyRedeemUrl") }}
                </button>
              </div>
            </div>
          </div>

          <!-- 3. 卡密已揭晓形态 -->
          <div
            v-else-if="secretRevealed"
            class="flex max-h-[60vh] flex-col gap-2.5 overflow-y-auto"
          >
            <div
              v-for="(card, cIdx) in currentCards"
              :key="cIdx"
              class="surface relative flex flex-col gap-2 rounded-xl border border-n8/60 p-3.5"
            >
              <!-- Card Header (if multiple) -->
              <div
                v-if="currentCards.length > 1"
                class="flex items-center justify-between text-xs font-bold text-n56"
              >
                <span>{{ secretItemTitle(cIdx + 1) }}</span>
                <span v-if="card.expiresAt" class="text-[11px] font-normal tabular-nums text-n40">
                  {{ formatDateTime(card.expiresAt, false) }}
                </span>
              </div>

              <!-- Card No (if deliveryForm has cardNo) -->
              <div
                v-if="card.cardNo"
                class="flex items-center justify-between gap-2 rounded-lg bg-n4 px-2.5 py-1.5 font-mono text-xs"
              >
                <span class="shrink-0 text-n56">{{ $t("orderDetail.cardNoLabel") }}:</span>
                <span class="truncate font-semibold text-white select-all">{{ card.cardNo }}</span>
                <button
                  type="button"
                  class="btn btn--ghost btn--icon size-6 shrink-0 text-n56 hover:text-white"
                  :aria-label="$t('common.copy')"
                  @click="copyText(card.cardNo)"
                >
                  <UIcon name="i-lucide-copy" class="size-3.5" />
                </button>
              </div>

              <!-- HTTP(S) credentials remain clickable without a dedicated delivery form. -->
              <div
                v-if="safeRedeemHref(card.cardSecret)"
                class="flex items-center justify-between gap-2 rounded-lg bg-n4 px-2.5 py-2 font-mono text-sm"
              >
                <a
                  v-if="safeRedeemHref(card.cardSecret)"
                  :href="safeRedeemHref(card.cardSecret)"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="break-all font-bold text-yellow underline"
                >
                  {{ card.cardSecret }}
                </a>
                <span v-else class="break-all font-bold text-white select-all">{{ card.cardSecret }}</span>
                <button
                  type="button"
                  class="btn btn--ghost btn--icon size-7 shrink-0 text-n56 hover:text-white"
                  :aria-label="$t('common.copy')"
                  @click="copyText(card.cardSecret)"
                >
                  <UIcon name="i-lucide-copy" class="size-4" />
                </button>
              </div>

              <!-- Card Secret Key -->
              <div
                v-else
                class="flex items-center justify-between gap-2 rounded-lg bg-n4 px-2.5 py-2 font-mono text-sm"
              >
                <span v-if="card.cardNo" class="shrink-0 text-xs text-n56">{{ $t("orderDetail.cardSecretKeyLabel") }}:</span>
                <span class="break-all font-bold text-white select-all">{{ card.cardSecret }}</span>
                <button
                  type="button"
                  class="btn btn--ghost btn--icon size-7 shrink-0 text-n56 hover:text-white"
                  :aria-label="$t('common.copy')"
                  @click="copyText(card.cardSecret)"
                >
                  <UIcon name="i-lucide-copy" class="size-4" />
                </button>
              </div>
            </div>
          </div>

          <!-- 4. 未揭晓的卡密形态占位（Masked placeholder if NOT revealed） -->
          <div v-else class="flex flex-col gap-2">
            <div
              class="surface p-5 text-center font-mono text-lg tracking-widest text-n48 select-none"
            >
              ••••• - ••••• - •••••
            </div>
            <p
              v-if="activeSecretItem.cardSecretViewStatus !== 'unviewed'"
              class="text-xs font-semibold text-amber-400/90"
            >
              {{ secretMaskedTip }}
            </p>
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

          <!-- 复制按钮：多张卡密展示复制全部，单张复制单个 -->
          <button
            v-else-if="activeSecretItem && secretRevealed"
            type="button"
            class="btn btn--filled btn--md flex-1 gap-1.5"
            @click="currentCards.length > 1 ? copyAllCards() : copyText(currentCards[0]?.cardSecret || '')"
          >
            <UIcon name="i-lucide-copy" class="size-4" />
            {{ currentCards.length > 1 ? $t("orderDetail.copyAllCards") : $t("common.copy") }}
          </button>
        </template>
      </template>
    </UModal>

    <UModal
      v-model:open="showPayPasswordModal"
      :title="$t('orderConfirm.payPasswordTitle')"
      :description="$t('orderConfirm.payPasswordDesc')"
      :ui="{ content: 'max-w-sm' }"
    >
      <template #body>
        <input
          v-model="payPassword"
          type="password"
          inputmode="numeric"
          maxlength="6"
          autocomplete="off"
          class="field text-center font-mono text-2xl tracking-[0.5em]"
          @keyup.enter="confirmPasswordPay"
        />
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
          :disabled="payPassword.length !== 6 || paying"
          @click="confirmPasswordPay"
        >
          <UIcon
            v-if="paying"
            name="i-lucide-loader-circle"
            class="size-4 animate-spin"
          />
          {{ $t("common.confirm") }}
        </button>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import type {
  CardSecretItem,
  ConsumerOrderItem,
  ConsumerPayMethodItem,
  InitiatePaymentReply,
  OrderDetailReply,
} from "~/generated/api/consumer_bff.pb";
import { elementDisplayValue } from "~/utils/order-elements";

definePageMeta({ middleware: "auth" });

const { t } = useI18n();
const route = useRoute();
const orderApi = useOrderApi();
const toast = useToast();

const orderId = computed(() => route.params.id as string);

const orderDetail = ref<OrderDetailReply | null>(null);
const loading = ref(true);
const paymentMethods = ref<ConsumerPayMethodItem[]>([]);
const selectedPayment = ref("");
const showPayPasswordModal = ref(false);
const payPassword = ref("");
const paying = ref(false);
const currentMethod = computed(() =>
  paymentMethods.value.find(
    (method) => method.methodCode === selectedPayment.value,
  ),
);

watch(payPassword, (value) => {
  const digits = value.replace(/\D/g, "").slice(0, 6);
  if (digits !== value) payPassword.value = digits;
});

interface ItemCardSecretData {
  cards: CardSecretItem[];
  deliveryForm?: string;
  kind?: string;
  elementValues?: string;
  viewStatus?: string;
  masked?: boolean;
}

// 卡密与交付详情逻辑
const itemCardSecrets = ref<Record<string, ItemCardSecretData>>({});
const cardLoading = ref<Record<string, boolean>>({});
const secretDialogOpen = ref(false);
const activeSecretItem = ref<ConsumerOrderItem | null>(null);

function getCachedSecretKey(oId: string, itemId: string) {
  return `card_secrets_${oId}_${itemId || "single"}`;
}

const currentSecretData = computed<ItemCardSecretData | null>(() => {
  if (!activeSecretItem.value) return null;
  return itemCardSecrets.value[activeSecretItem.value.itemId] || null;
});

const currentCards = computed<CardSecretItem[]>(() => {
  return currentSecretData.value?.cards || [];
});

const secretRevealed = computed(
  () => !!currentSecretData.value && currentCards.value.length > 0,
);
const secretDialogTitle = computed(() =>
  t("orderDetail.viewCardSecret"),
);
const secretDialogLabel = computed(() =>
  t("orderDetail.cardSecretLabel"),
);
const secretClickToView = computed(() =>
  t("orderDetail.cardSecretClickToView"),
);
const secretViewTip = computed(() =>
  t("orderDetail.cardSecretViewTip"),
);
const secretMaskedTip = computed(() =>
  t("orderDetail.cardSecretMaskedTip"),
);

function deliveryActionLabel(_item: ConsumerOrderItem) {
  return t("orderDetail.viewCardSecret");
}

function secretItemTitle(index: number) {
  return t("orderDetail.cardSecretItemTitle", { index });
}

function safeRedeemHref(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

// 解析要素快照 JSON
function parseElementValues(rawJson?: string): Record<string, any> {
  if (!rawJson) return {};
  try {
    const parsed = JSON.parse(rawJson);
    if (typeof parsed === "object" && parsed !== null) return parsed;
  } catch {}
  return {};
}

// 判断特定 item 是否为直充（非卡密，无凭证）
function isTopupDeliverable(item?: ConsumerOrderItem | null): boolean {
  if (!item) return false;
  const cached = itemCardSecrets.value[item.itemId];
  if (cached) {
    if (cached.deliveryForm === "TOPUP" || cached.kind === "topup" || cached.kind === "DIRECT") return true;
    if (cached.deliveryForm && ["KEY_SINGLE", "KEY_PAIR", "REDEEM_URL"].includes(cached.deliveryForm)) return false;
  }
  const anyItem = item as any;
  if (anyItem.deliveryForm === "TOPUP" || anyItem.kind === "topup" || anyItem.kind === "DIRECT") return true;
  if (anyItem.deliveryForm && ["KEY_SINGLE", "KEY_PAIR", "REDEEM_URL"].includes(anyItem.deliveryForm)) return false;
  // cardSecretViewStatus 为空串 = 非发码型商品（直充等），详见 ConsumerOrderItem 注释
  // 只在没有任何缓存数据时才以此为 fallback，避免误判
  if (!cached && item.cardSecretViewStatus === "") return true;
  return false;
}

// 判断特定 item 是否为兑换链接
function isRedeemUrlDeliverable(item?: ConsumerOrderItem | null): boolean {
  if (!item) return false;
  const cached = itemCardSecrets.value[item.itemId];
  if (cached?.deliveryForm === "REDEEM_URL") return true;
  const anyItem = item as any;
  return anyItem.deliveryForm === "REDEEM_URL";
}

// 当前激活 item 是否为直充
const isCurrentTopup = computed(() => {
  if (!activeSecretItem.value) return false;
  if (currentSecretData.value) {
    if (currentSecretData.value.deliveryForm === "TOPUP" || currentSecretData.value.kind === "topup" || currentSecretData.value.kind === "DIRECT") {
      return true;
    }
    if (
      currentCards.value.length === 0 &&
      !currentSecretData.value.cards?.length &&
      !["KEY_SINGLE", "KEY_PAIR", "REDEEM_URL"].includes(currentSecretData.value.deliveryForm || "")
    ) {
      return true;
    }
  }
  return isTopupDeliverable(activeSecretItem.value);
});

// 当前激活 item 是否为兑换链接
const isCurrentRedeemUrl = computed(() => {
  if (!activeSecretItem.value) return false;
  return currentSecretData.value?.deliveryForm === "REDEEM_URL" || isRedeemUrlDeliverable(activeSecretItem.value);
});

// 获取当前直充要素对象
const currentTopupElements = computed(() => {
  const raw = currentSecretData.value?.elementValues || activeSecretItem.value?.elementValues || "";
  return parseElementValues(raw);
});

// 是否展示交付按钮
function shouldShowDeliverableButton(item: ConsumerOrderItem): boolean {
  if (item.cardSecretViewStatus) return true;
  const status = (orderDetail.value?.brief?.status || "").toLowerCase();
  if (["paid", "completed", "completed_abnormal", "pending_complete"].includes(status)) {
    return true;
  }
  return false;
}

// 交付按钮文案
function getDeliverableButtonText(item: ConsumerOrderItem): string {
  if (isTopupDeliverable(item)) {
    return t("orderDetail.viewDeliveryDetail");
  }
  return t("orderDetail.viewCardSecret");
}

// 交付按钮图标
function getDeliverableIcon(item: ConsumerOrderItem): string {
  if (isTopupDeliverable(item)) {
    return "i-lucide-package-check";
  }
  return "i-lucide-key-round";
}

function openUrlInNewTab(url: string) {
  if (!url) return;
  if (import.meta.client) {
    window.open(url, "_blank");
  }
}

// Items to render: API items, or a single synthetic row built from the brief
const displayItems = computed<ConsumerOrderItem[]>(() => {
  const d = orderDetail.value;
  if (!d?.brief) return [];
  if (d.items && d.items.length > 0) return d.items;
  return [
    {
      itemId: "",
      cardSecretViewStatus: "",
      productId: "",
      productName: d.brief.productName,
      skuId: "",
      skuName: d.brief.skuSpec,
      qty: d.brief.quantity,
      unitPrice: d.brief.totalAmount,
      currency: d.brief.totalCurrency,
      elementValues: "",
      deliveryForm: "",
    },
  ];
});

const discountMinor = computed(() =>
  Number(
    orderDetail.value?.couponDiscountAmount ||
      orderDetail.value?.discountAmount ||
      0,
  ),
);
const payableMinor = computed(() =>
  Math.max(
    0,
    Number(orderDetail.value?.brief?.totalAmount || 0) - discountMinor.value,
  ),
);
const showPaidRow = computed(() => {
  const d = orderDetail.value;
  return (
    !!d?.payAmount &&
    !!d.payCurrency &&
    d.payCurrency !== d.brief?.totalCurrency
  );
});

const statusDesc = computed(() => {
  if (!orderDetail.value?.brief) return "";
  if (orderDetail.value.fulfillmentStatus === "pending_complete")
    return t("orderDetail.awaitingExpiryDesc");
  const s = orderDetail.value.brief.status;
  const map: Record<string, string> = {
    wait_pay: t("orderDetail.waitPayDesc"),
    paid: t("orderDetail.paidDesc"),
    completed: t("orderDetail.completedDesc"),
    cancelled: t("orderDetail.cancelledDesc"),
    refunding: t("orderDetail.refundingDesc"),
    refunded: t("orderDetail.refundedDesc"),
  };
  return map[s] || t("orderDetail.processingDesc");
});

const statusTextMap = computed<Record<string, string>>(() => ({
  wait_pay: t("orders.statusPendingPayment"),
  paid: t("orders.statusPaid"),
  completed: t("orders.statusCompleted"),
  cancelled: t("orders.statusCancelled"),
  refunding: t("afterSale.statusRefunding"),
  refunded: t("afterSale.statusRefunded"),
}));

const statusText = computed(() => {
  const s = orderDetail.value?.brief?.status || "";
  return statusTextMap.value[s] || s;
});

const statusBadgeClass = computed(() => {
  const s = orderDetail.value?.brief?.status || "";
  const map: Record<string, string> = {
    wait_pay: "badge--yellow",
    paid: "badge--violet",
    processing: "badge--violet",
    completed: "badge--green",
    refunding: "badge--yellow",
    refunded: "badge--neutral",
    cancelled: "badge--neutral",
    failed: "badge--red",
  };
  return map[s] || "badge--neutral";
});

const statusIcon = computed(() => {
  const s = orderDetail.value?.brief?.status || "";
  const map: Record<string, string> = {
    wait_pay: "i-lucide-timer",
    paid: "i-lucide-package",
    completed: "i-lucide-circle-check",
    cancelled: "i-lucide-circle-x",
    refunding: "i-lucide-rotate-ccw",
    refunded: "i-lucide-undo-2",
    failed: "i-lucide-circle-alert",
  };
  return map[s] || "i-lucide-receipt-text";
});

/**
 * 履约是否已经发出货。
 *
 * 订单状态与履约状态是**两条独立状态机**：发货只推进 fulfillment_status
 * （pending_confirmation → assigned → shipped），而 order_status 一路停在 paid，
 * 要等商品使用有效期结束才变 completed。
 */
const isFulfilled = computed(() => {
  const f = orderDetail.value?.fulfillmentStatus || "";
  return [
    "shipped",
    "delivered",
    "pending_complete",
    "fulfilled",
    "completed",
  ].includes(f);
});

const isValidityUrgent = computed(() => {
  const value = orderDetail.value?.usageValidUntil;
  if (!value) return false;
  const deadline = new Date(value).getTime();
  return Number.isFinite(deadline) && deadline - now.value <= 24 * 60 * 60 * 1000;
});

const hasActiveAfterSale = computed(() =>
  ["pending", "approved", "refunding"].includes(
    orderDetail.value?.afterSale?.status || "",
  ),
);

function afterSaleStatusText(status: string) {
  const map: Record<string, string> = {
    pending: t("afterSale.asPending"),
    approved: t("afterSale.asApproved"),
    rejected: t("afterSale.asRejected"),
    refunding: t("afterSale.asRefunding"),
    refunded: t("afterSale.asRefunded"),
  };
  return map[status] || status;
}

function afterSaleBadgeClass(status: string) {
  const map: Record<string, string> = {
    pending: "badge--yellow",
    approved: "badge--green",
    rejected: "badge--red",
    refunding: "badge--violet",
    refunded: "badge--green",
  };
  return map[status] || "badge--neutral";
}

const timelineSteps = computed(() => {
  if (!orderDetail.value?.brief) return [];
  const brief = orderDetail.value.brief;
  const s = brief.status;
  const paid = ["paid", "completed"].includes(s);
  return [
    {
      label: t("orderDetail.stepSubmit"),
      time: formatDateTime(brief.createdAt),
      state: "completed",
    },
    {
      label: t("orderDetail.stepPayConfirm"),
      time: orderDetail.value.payExpireAt
        ? formatDateTime(orderDetail.value.payExpireAt)
        : "",
      state: s === "wait_pay" ? "active" : "completed",
    },
    // 已发货 = 这一步完成；已付款但还没发货 = 进行中；没付款 = 还没轮到
    {
      label: t("orderDetail.stepFulfillment"),
      time: "",
      state: isFulfilled.value ? "completed" : paid ? "active" : "",
    },
    // 「已完成」仍以订单状态为准：卡密发出之后还有使用有效期，不能一发货就当整单结束
    {
      label: t("orderDetail.stepCompleted"),
      time: "",
      state:
        s === "completed" ? "completed" : isFulfilled.value ? "active" : "",
    },
  ];
});

// Wait-pay countdown (based on payExpireAt)
const now = ref(Date.now());
let countdownTimer: ReturnType<typeof setInterval> | undefined;
const countdown = computed(() => {
  const exp = orderDetail.value?.payExpireAt;
  if (!exp) return "";
  const end = new Date(exp).getTime();
  if (Number.isNaN(end)) return "";
  const total = Math.max(0, Math.floor((end - now.value) / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = total % 60;
  const p = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${p(h)}:${p(m)}:${p(sec)}` : `${p(m)}:${p(sec)}`;
});

async function fetchOrderDetail() {
  loading.value = true;
  try {
    const res = await orderApi.getOrderDetail(orderId.value);
    orderDetail.value = res;
    await fetchPaymentMethods();
  } catch (err: any) {
    toast.add({
      title: err.message || t("orderDetail.fetchDetailFailed"),
      color: "error",
    });
  } finally {
    loading.value = false;
  }
}

async function openSecretDialog(item: ConsumerOrderItem) {
  activeSecretItem.value = item;
  const oId = orderDetail.value?.brief?.orderId || orderId.value;
  const key = getCachedSecretKey(oId, item.itemId);

  // 如果内存中没有，尝试从 localStorage 恢复缓存（已查看过的交付物不会因刷新而丢失）
  if (!itemCardSecrets.value[item.itemId] && import.meta.client) {
    try {
      const cached = localStorage.getItem(key);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed) {
          itemCardSecrets.value[item.itemId] = parsed;
        }
      }
    } catch {
      // ignore
    }
  }

  secretDialogOpen.value = true;

  // 如果尚未拉取过，或为直充形态，自动静默触发拉取交付详情，免去脱敏占位符困扰
  if (!itemCardSecrets.value[item.itemId] || isTopupDeliverable(item)) {
    await viewCardSecret(item.itemId);
  }
}

async function viewCardSecret(itemId: string) {
  if (cardLoading.value[itemId]) return;
  cardLoading.value[itemId] = true;
  try {
    const oId = orderDetail.value?.brief?.orderId || orderId.value;
    const res = await orderApi.getCardSecret(oId, itemId);

    let cards: CardSecretItem[] = [];
    if (res.cards && res.cards.length > 0) {
      cards = res.cards;
    } else if (res.cardSecret) {
      cards = [{ cardNo: "", cardSecret: res.cardSecret, expiresAt: "" }];
    }

    const secretData: ItemCardSecretData = {
      cards,
      deliveryForm: res.deliveryForm,
      kind: res.kind,
      elementValues: res.elementValues,
      viewStatus: res.viewStatus,
      masked: res.masked,
    };

    itemCardSecrets.value[itemId] = secretData;

    // 持久化存储到 localStorage，避免刷新后无法查看
    if (import.meta.client) {
      try {
        const key = getCachedSecretKey(oId, itemId);
        localStorage.setItem(key, JSON.stringify(secretData));
      } catch {
        // ignore
      }
    }

    if (activeSecretItem.value && activeSecretItem.value.itemId === itemId) {
      activeSecretItem.value.cardSecretViewStatus = res.viewStatus || "viewed";
    }
    const targetItem = orderDetail.value?.items?.find((i) => i.itemId === itemId);
    if (targetItem) {
      targetItem.cardSecretViewStatus = res.viewStatus || "viewed";
    }
  } catch (err: any) {
    toast.add({
      title: err.message || t("orderDetail.getCardFailed"),
      color: "error",
    });
  } finally {
    cardLoading.value[itemId] = false;
  }
}

function copyAllCards() {
  if (!currentCards.value.length) return;
  const lines = currentCards.value.map((c, idx) => {
    const prefix = currentCards.value.length > 1 ? `[${idx + 1}] ` : "";
    if (c.cardNo) {
      return `${prefix}${t("orderDetail.cardNoLabel")}: ${c.cardNo}  ${t("orderDetail.cardSecretKeyLabel")}: ${c.cardSecret}`;
    }
    return `${prefix}${c.cardSecret}`;
  });
  copyText(lines.join("\n"), t("orderDetail.allCardsCopied"));
}

/**
 * 复制到剪贴板。
 *
 * 【为什么不能只用 navigator.clipboard】它只在**安全上下文**（HTTPS 或 localhost）里存在。
 * 站点跑在 http 域名下时 navigator.clipboard 是 undefined，调用直接抛异常——
 * 而这里原先把异常一律报成「网络请求失败」，把用户指向一个根本不存在的网络问题
 * （实测：测试机 http 下点复制订单号，提示网络错误，实际是没有 HTTPS）。
 *
 * 所以 http 下退回 execCommand('copy')：老 API、已废弃，但正是它在非安全上下文里还能用。
 */
async function copyText(text: string, customToastTitle?: string) {
  if (!text) return;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement("textarea");
      ta.value = text;
      // 放在视口外并只读，避免页面跳动与手机端弹出键盘
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      if (!ok) throw new Error("execCommand copy failed");
    }
    toast.add({
      title: customToastTitle || t("common.copied"),
      color: "success",
      icon: "i-lucide-circle-check",
    });
  } catch {
    // 两条路都不通时才提示失败，且别再谎称是网络问题
    toast.add({ title: t("common.copyFailed"), color: "error" });
  }
}

async function handleCancelOrder() {
  if (!orderDetail.value?.brief) return;
  try {
    await orderApi.cancelOrder(orderDetail.value.brief.orderId);
    toast.add({ title: t("orders.orderCancelledToast"), color: "neutral" });
    await fetchOrderDetail();
  } catch (err: any) {
    toast.add({
      title: err.message || t("orderDetail.cancelOrderFailed"),
      color: "error",
    });
  }
}

const isWaitPay = computed(() => {
  const s = (orderDetail.value?.brief?.status || "").toLowerCase();
  return ["wait_pay", "unpaid", "created", "pending"].includes(s);
});

const isCompleted = computed(() => {
  const s = (orderDetail.value?.brief?.status || "").toLowerCase();
  return ["completed", "completed_abnormal"].includes(s);
});

async function fetchPaymentMethods() {
  if (!isWaitPay.value || !orderDetail.value) return;
  try {
    const result = await orderApi.listPayMethods(
      orderDetail.value.region || "US",
    );
    paymentMethods.value = result.items || [];
    const previous = orderDetail.value.paymentMethod;
    selectedPayment.value =
      paymentMethods.value.find(
        (method) => method.methodCode.toLowerCase() === previous.toLowerCase(),
      )?.methodCode ||
      paymentMethods.value[0]?.methodCode ||
      "";
  } catch (err: any) {
    paymentMethods.value = [];
    selectedPayment.value = "";
    toast.add({
      title: err.message || t("orderDetail.noPayMethod"),
      color: "error",
    });
  }
}

async function handlePayNow() {
  if (!orderDetail.value?.brief) return;
  if (!currentMethod.value) {
    toast.add({ title: t("orderDetail.noPayMethod"), color: "error" });
    return;
  }
  if (currentMethod.value.requiresPaymentPassword) {
    payPassword.value = "";
    showPayPasswordModal.value = true;
    return;
  }
  await doInitiatePayment();
}

async function doInitiatePayment(paymentPassword = "") {
  if (!orderDetail.value?.brief || !currentMethod.value) return;
  paying.value = true;
  try {
    const orderNo = orderDetail.value.brief.orderNo;
    const isOKPay = currentMethod.value.methodCode.toUpperCase() === "OKPAY";
    const returnPath = isOKPay
      ? `/payment-processing?orderNo=${encodeURIComponent(orderNo)}`
      : paymentResultPath(orderNo);
    const request = {
      orderNo,
      methodCode: currentMethod.value.methodCode,
      countryCode: orderDetail.value.region || "US",
      returnUrl: window.location.origin + returnPath,
      paymentPassword,
    };
    let payInit: InitiatePaymentReply;
    try {
      payInit = await orderApi.switchPayMethod(orderNo, request);
    } catch (err: any) {
      if (
        !["PAYMENT_ORDER_NOT_FOUND", "PAY_STATUS_INVALID"].includes(err.reason)
      )
        throw err;
      payInit = await orderApi.initiatePayment(orderNo, request);
    }
    if (
      isOKPay &&
      payInit.clientActionType === "redirect" &&
      payInit.clientActionPayload
    ) {
      window.location.assign(payInit.clientActionPayload);
      return;
    }
    if (payInit.clientActionPayload) {
      window.open(payInit.clientActionPayload, "_blank");
      await navigateTo({
        path: "/payment-processing",
        query: { orderNo, paymentNo: payInit.paymentNo || "" },
      });
    } else {
      await navigateTo(paymentResultPath(orderNo));
    }
  } catch (err: any) {
    toast.add({
      title: err.message || t("orderDetail.payInitFailed"),
      color: "error",
    });
  } finally {
    paying.value = false;
  }
}

async function confirmPasswordPay() {
  if (payPassword.value.length !== 6) return;
  await doInitiatePayment(payPassword.value);
}

function handleBuyAgain() {
  const prodId = orderDetail.value?.items?.[0]?.productId || "";
  navigateTo(`/product-detail/${prodId}`);
}

function handleContactCS() {
  navigateTo("/customer-service");
}

function handleApplyAfterSale() {
  const oId =
    orderDetail.value?.brief?.orderId ||
    orderDetail.value?.brief?.orderNo ||
    "";
  navigateTo({ path: "/after-sale", query: { afterSaleOrderId: oId } });
}

function openAfterSaleDetail() {
  const id = orderDetail.value?.afterSale?.id;
  if (id) {
    navigateTo(`/after-sale/${id}`);
  }
}

onMounted(() => {
  fetchOrderDetail();
  countdownTimer = setInterval(() => {
    now.value = Date.now();
  }, 1000);
});

onUnmounted(() => {
  if (countdownTimer) clearInterval(countdownTimer);
});
</script>
