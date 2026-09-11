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
                class="h-16 w-16 shrink-0 rounded-xl object-cover"
              />
              <div
                v-else
                class="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-n8 text-n32"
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
                <button
                  v-if="item.cardSecretViewStatus"
                  class="btn btn--tonal btn--sm mt-2 gap-1.5"
                  @click="openSecretDialog(item)"
                >
                  <UIcon name="i-lucide-key-round" class="size-3.5" />
                  {{ $t("orderDetail.viewCardSecret") }}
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
              v-if="isConfirmable"
              class="btn btn--filled btn--lg w-full"
              :disabled="confirmingReceipt"
              @click="confirmReceiptModalOpen = true"
            >
              <UIcon
                v-if="confirmingReceipt"
                name="i-lucide-loader-circle"
                class="size-4 animate-spin"
              />
              {{ $t("orders.btnConfirmReceipt") }}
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

    <!-- Card secret dialog -->
    <UModal
      v-model:open="secretDialogOpen"
      :title="$t('orderDetail.viewCardSecret')"
      :description="
        secretRevealed
          ? $t('orderDetail.cardSecretViewed')
          : $t('orderDetail.cardSecretClickToView')
      "
      :ui="{ content: 'max-w-md' }"
    >
      <template #body>
        <div v-if="activeSecretItem" class="flex flex-col gap-3">
          <div class="text-xs font-semibold text-n56">
            {{ $t("orderDetail.cardSecretLabel") }}
            {{
              activeSecretItem.productName || orderDetail?.brief?.productName
            }}
          </div>
          <div
            class="surface select-all p-4 text-center font-mono text-lg tracking-wider break-all"
            :class="secretRevealed ? 'text-white' : 'text-n56'"
          >
            {{
              secretRevealed
                ? cardSecrets[activeSecretItem.itemId]
                : "••••• - ••••• - •••••"
            }}
          </div>
          <p
            v-if="
              !secretRevealed &&
              activeSecretItem.cardSecretViewStatus !== 'unviewed'
            "
            class="text-xs font-semibold text-n56"
          >
            {{ $t("orderDetail.cardSecretViewed") }}
          </p>
        </div>
      </template>
      <template #footer>
        <button
          class="btn btn--tonal btn--md flex-1"
          @click="secretDialogOpen = false"
        >
          {{ $t("common.close") }}
        </button>
        <button
          v-if="
            activeSecretItem &&
            !secretRevealed &&
            activeSecretItem.cardSecretViewStatus === 'unviewed'
          "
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
        <button
          v-else-if="activeSecretItem && secretRevealed"
          class="btn btn--filled btn--md flex-1 gap-1.5"
          @click="copyText(cardSecrets[activeSecretItem.itemId] || '')"
        >
          <UIcon name="i-lucide-copy" class="size-4" />
          {{ $t("common.copy") }}
        </button>
      </template>
    </UModal>

    <UModal
      v-model:open="confirmReceiptModalOpen"
      :title="$t('orders.btnConfirmReceipt')"
      :description="$t('orders.confirmReceiptPrompt')"
      :ui="{ content: 'max-w-sm' }"
    >
      <template #footer>
        <button
          type="button"
          class="btn btn--tonal btn--md flex-1"
          :disabled="confirmingReceipt"
          @click="confirmReceiptModalOpen = false"
        >
          {{ $t("common.cancel") }}
        </button>
        <button
          type="button"
          class="btn btn--filled btn--md flex-1"
          :disabled="confirmingReceipt"
          @click="handleConfirmReceipt"
        >
          <UIcon
            v-if="confirmingReceipt"
            name="i-lucide-loader-circle"
            class="size-4 animate-spin"
          />
          {{ $t("common.confirm") }}
        </button>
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
  ConsumerOrderItem,
  ConsumerPayMethodItem,
  InitiatePaymentReply,
  OrderDetailReply,
} from "~/generated/api/consumer_bff.pb";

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
const confirmingReceipt = ref(false);
const confirmReceiptModalOpen = ref(false);
const currentMethod = computed(() =>
  paymentMethods.value.find(
    (method) => method.methodCode === selectedPayment.value,
  ),
);

watch(payPassword, (value) => {
  const digits = value.replace(/\D/g, "").slice(0, 6);
  if (digits !== value) payPassword.value = digits;
});

// 卡密逻辑
const cardSecrets = ref<Record<string, string>>({});
const cardLoading = ref<Record<string, boolean>>({});
const secretDialogOpen = ref(false);
const activeSecretItem = ref<ConsumerOrderItem | null>(null);
const secretRevealed = computed(
  () =>
    !!activeSecretItem.value &&
    !!cardSecrets.value[activeSecretItem.value.itemId],
);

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
    return t("orderDetail.awaitingReceiptDesc");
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
 * 要等买家确认收货才变 completed。时间轴此前只看 order_status，于是卡密都发到手了、
 * 买家也看过了，「履约处理」那一步还亮着「进行中」。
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

const isConfirmable = computed(
  () =>
    orderDetail.value?.brief?.status === "paid" &&
    orderDetail.value?.fulfillmentStatus === "pending_complete",
);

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
    // 「已完成」仍以订单状态为准：卡密发出之后还有确认收货/售后期，不能一发货就当整单结束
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

function openSecretDialog(item: ConsumerOrderItem) {
  activeSecretItem.value = item;
  secretDialogOpen.value = true;
}

async function viewCardSecret(itemId: string) {
  if (cardLoading.value[itemId]) return;
  cardLoading.value[itemId] = true;
  try {
    const res = await orderApi.getCardSecret(
      orderDetail.value?.brief?.orderId || orderId.value,
      itemId,
    );
    cardSecrets.value[itemId] = res.cardSecret || "******";
  } catch (err: any) {
    toast.add({
      title: err.message || t("orderDetail.getCardFailed"),
      color: "error",
    });
  } finally {
    cardLoading.value[itemId] = false;
  }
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
async function copyText(text: string) {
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
      title: t("common.copied"),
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
    const request = {
      orderNo,
      methodCode: currentMethod.value.methodCode,
      countryCode: orderDetail.value.region || "US",
      returnUrl: `${window.location.origin}/payment-result?orderNo=${orderNo}&status=success`,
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
    if (payInit.clientActionPayload) {
      window.open(payInit.clientActionPayload, "_blank");
      await navigateTo({
        path: "/payment-processing",
        query: { orderNo, paymentNo: payInit.paymentNo || "" },
      });
    } else {
      await navigateTo({
        path: "/payment-result",
        query: { orderNo, status: "success" },
      });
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

async function handleConfirmReceipt() {
  if (!orderDetail.value?.brief) return;
  confirmingReceipt.value = true;
  try {
    await orderApi.confirmReceipt(orderDetail.value.brief.orderId);
    toast.add({
      title: t("orders.receiptConfirmedToast"),
      color: "success",
      icon: "i-lucide-circle-check",
    });
    confirmReceiptModalOpen.value = false;
    await fetchOrderDetail();
  } catch (err: any) {
    toast.add({
      title: err.message || t("common.networkError"),
      color: "error",
    });
  } finally {
    confirmingReceipt.value = false;
  }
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
    navigateTo({ path: "/after-sale", query: { afterSaleId: id } });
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
