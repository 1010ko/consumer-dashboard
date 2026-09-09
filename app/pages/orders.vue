<template>
  <div>
    <PageHeader
      :title="$t('orders.title')"
      :subtitle="$t('orders.totalCount', { count: orders.length })"
      back="/profile"
    />

    <!-- Toolbar -->
    <div
      class="mb-4 flex flex-col gap-3 tab:flex-row tab:items-center tab:justify-between"
    >
      <div class="no-scrollbar -mx-4 overflow-x-auto px-4 tab:mx-0 tab:px-0">
        <div class="tabs">
          <button
            v-for="tab in tabs"
            :key="tab.key"
            class="tab flex items-center gap-1.5"
            :class="{ 'tab--active': activeTab === tab.key }"
            @click="switchTab(tab.key)"
          >
            {{ tab.label }}
            <span class="text-xs tabular-nums text-n56">{{
              getTabCount(tab.key)
            }}</span>
          </button>
        </div>
      </div>

      <div class="flex items-center gap-2 tab:w-80">
        <div class="relative flex-1">
          <UIcon
            name="i-lucide-search"
            class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-n56"
          />
          <input
            v-model="searchQuery"
            type="search"
            class="field field--sm pl-9"
            :placeholder="$t('orders.searchPlaceholder')"
          />
        </div>
        <button
          class="btn btn--tonal btn--icon h-10 w-10 shrink-0"
          :aria-label="$t('orders.sort')"
          :title="$t('orders.sort')"
          @click="sortAsc = !sortAsc"
        >
          <UIcon
            :name="
              sortAsc
                ? 'i-lucide-arrow-up-narrow-wide'
                : 'i-lucide-arrow-down-wide-narrow'
            "
            class="size-4"
          />
        </button>
      </div>
    </div>

    <div v-if="searchQuery" class="mb-3 text-xs font-semibold text-n56">
      {{ $t("orders.searchResultsCount", { count: filteredOrders.length }) }}
    </div>

    <!-- Loading -->
    <div v-if="loading" class="flex flex-col gap-3">
      <div v-for="i in 4" :key="i" class="card flex flex-col gap-3 p-4">
        <div class="flex items-center justify-between">
          <div class="skeleton h-4 w-40" />
          <div class="skeleton h-5 w-16" />
        </div>
        <div class="flex items-center gap-3">
          <div class="skeleton h-16 w-16" />
          <div class="flex flex-1 flex-col gap-2">
            <div class="skeleton h-4 w-2/3" />
            <div class="skeleton h-3 w-1/3" />
          </div>
          <div class="skeleton h-5 w-20" />
        </div>
        <div class="flex justify-end gap-2">
          <div class="skeleton h-8 w-20 rounded-lg" />
          <div class="skeleton h-8 w-20 rounded-lg" />
        </div>
      </div>
    </div>

    <!-- List -->
    <div v-else-if="filteredOrders.length > 0" class="flex flex-col gap-3">
      <div
        v-for="order in filteredOrders"
        :key="order.orderNo"
        class="card card--hover flex cursor-pointer flex-col gap-3 p-4"
        @click="navigateTo(`/order-detail/${order.orderId || order.orderNo}`)"
      >
        <!-- Header -->
        <div class="flex items-center justify-between gap-3">
          <div class="flex min-w-0 items-center gap-2 text-xs text-n56">
            <span class="font-bold tabular-nums">{{ order.orderNo }}</span>
            <span class="hidden h-3 w-px bg-n12 tab:block" />
            <span class="truncate font-semibold tabular-nums">{{
              formatDateTime(order.createdAt)
            }}</span>
          </div>
          <span
            class="badge shrink-0"
            :class="getStatusBadgeClass(order.status)"
            >{{ getStatusText(order.status) }}</span
          >
        </div>

        <!-- Body -->
        <div
          v-for="(item, iIdx) in order.items"
          :key="iIdx"
          class="flex items-center gap-3"
        >
          <img
            v-if="item.image"
            :src="item.image"
            :alt="item.name"
            class="h-16 w-16 shrink-0 rounded-xl object-cover"
          />
          <div
            v-else
            class="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-n8 text-n32"
          >
            <UIcon name="i-lucide-image" class="size-6" />
          </div>
          <div class="min-w-0 flex-1">
            <div class="truncate text-sm font-bold tracking-tight text-white">
              {{ item.name }}
            </div>
            <div class="mt-0.5 text-xs font-semibold text-n56">
              {{ item.spec || $t("common.standardSpec") }} · ×{{
                item.quantity || 1
              }}
            </div>
          </div>
          <div class="shrink-0 text-right">
            <div
              class="text-base font-extrabold tabular-nums tracking-tight text-white"
            >
              {{ formatMoney(order.totalAmount, order.totalCurrency) }}
            </div>
          </div>
        </div>

        <!-- Footer actions -->
        <div class="flex justify-end gap-2">
          <template
            v-if="
              order.status === 'pending_payment' || order.status === 'wait_pay'
            "
          >
            <button
              class="btn btn--ghost btn--sm"
              @click.stop="cancelOrder(order)"
            >
              {{ $t("orders.btnCancelOrder") }}
            </button>
            <button
              class="btn btn--filled btn--sm"
              @click.stop="
                navigateTo(`/order-detail/${order.orderId || order.orderNo}`)
              "
            >
              {{ $t("orders.btnPayNow") }}
            </button>
          </template>

          <template v-else-if="order.actions?.includes('confirm')">
            <button
              class="btn btn--tonal btn--sm"
              @click.stop="
                navigateTo({
                  path: '/after-sale',
                  query: { afterSaleOrderId: order.orderId },
                })
              "
            >
              {{ $t("orders.btnApplyAfterSale") }}
            </button>
            <button
              class="btn btn--tonal btn--sm"
              @click.stop="openReceiptModal(order)"
            >
              {{ $t("orders.btnConfirmReceipt") }}
            </button>
          </template>

          <template v-else-if="order.status === 'completed'">
            <button
              class="btn btn--tonal btn--sm"
              @click.stop="
                navigateTo({
                  path: '/after-sale',
                  query: { afterSaleOrderId: order.orderId },
                })
              "
            >
              {{ $t("orders.btnApplyAfterSale") }}
            </button>
            <button
              class="btn btn--tonal btn--sm"
              @click.stop="openRebuyModal(order)"
            >
              {{ $t("orders.btnBuyAgain") }}
            </button>
          </template>

          <template v-else-if="order.status === 'dispute'">
            <button
              class="btn btn--tonal btn--sm"
              @click.stop="
                navigateTo({
                  path: '/after-sale',
                  query: { afterSaleOrderId: order.orderId },
                })
              "
            >
              {{ $t("orders.btnViewAfterSale") }}
            </button>
          </template>

          <button
            v-else
            class="btn btn--tonal btn--sm"
            @click.stop="navigateTo('/customer-service')"
          >
            {{ $t("orders.btnContactService") }}
          </button>
        </div>
      </div>
    </div>

    <!-- Empty -->
    <div
      v-else
      class="card flex flex-col items-center justify-center px-4 py-16 text-center"
    >
      <UIcon name="i-lucide-receipt-text" class="mb-3 size-8 text-n32" />
      <div class="text-sm font-bold text-white">
        {{ $t("orders.emptyOrders") }}
      </div>
      <div class="mt-1 text-sm font-medium text-n56">
        {{ $t("orders.emptyOrdersDesc") }}
      </div>
      <NuxtLink
        to="/products"
        class="btn btn--tonal btn--sm mt-5 no-underline"
        >{{ $t("orders.goShopping") }}</NuxtLink
      >
    </div>

    <!-- Frequently purchased -->
    <section v-if="frequentProducts.length" class="mt-10">
      <SectionHeading
        :title="$t('orders.frequentBuyTitle')"
        :subtitle="$t('orders.frequentBuySub')"
      >
        <NuxtLink
          to="/products"
          class="btn btn--ghost btn--sm gap-1 no-underline"
        >
          {{ $t("orders.buyNow") }}
          <UIcon name="i-lucide-chevron-right" class="size-4" />
        </NuxtLink>
      </SectionHeading>
      <div class="grid grid-cols-2 gap-4 tab:grid-cols-3 desk:grid-cols-4">
        <ProductCard
          v-for="fp in frequentProducts"
          :key="fp.productId"
          :product="fp"
        />
      </div>
    </section>

    <!-- Rebuy modal -->
    <UModal
      v-model:open="showRebuyModal"
      :title="$t('orders.rebuyModalTitle')"
      :description="$t('orders.rebuyPrompt')"
    >
      <template #body>
        <div v-if="activeOrderForRebuy" class="flex flex-col gap-3">
          <div class="surface divide-y divide-n8 px-4">
            <div
              v-for="(it, idx) in activeOrderForRebuy.items"
              :key="idx"
              class="flex items-center justify-between gap-3 py-3 text-sm"
            >
              <div class="min-w-0">
                <div class="truncate font-bold text-white">{{ it.name }}</div>
                <div class="text-xs font-semibold text-n56">
                  {{ it.spec }} · ×{{ it.quantity || 1 }}
                </div>
              </div>
              <span class="shrink-0 font-bold tabular-nums text-white">{{
                formatMoney(it.price, activeOrderForRebuy.totalCurrency)
              }}</span>
            </div>
          </div>
          <div class="flex items-center justify-between text-sm">
            <span class="text-n56">{{ $t("orders.subtotal") }}</span>
            <span
              class="text-xl font-extrabold tabular-nums tracking-tight text-white"
            >
              {{
                formatMoney(
                  activeOrderForRebuy.totalAmount,
                  activeOrderForRebuy.totalCurrency,
                )
              }}
            </span>
          </div>
        </div>
      </template>
      <template #footer>
        <button
          class="btn btn--tonal btn--md flex-1"
          @click="showRebuyModal = false"
        >
          {{ $t("common.cancel") }}
        </button>
        <button class="btn btn--filled btn--md flex-1" @click="confirmRebuy">
          {{ $t("orders.confirmRebuy") }}
        </button>
      </template>
    </UModal>

    <UModal
      v-model:open="showReceiptModal"
      :title="$t('orders.btnConfirmReceipt')"
      :description="$t('orders.confirmReceiptPrompt')"
      :ui="{ content: 'max-w-sm' }"
    >
      <template #footer>
        <button
          class="btn btn--tonal btn--md flex-1"
          :disabled="confirmingReceipt"
          @click="showReceiptModal = false"
        >
          {{ $t("common.cancel") }}
        </button>
        <button
          class="btn btn--filled btn--md flex-1"
          :disabled="confirmingReceipt"
          @click="confirmReceipt"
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
  </div>
</template>

<script setup lang="ts">
import type { ProductCard as ProductCardModel } from "~/generated/api/consumer_bff.pb";

definePageMeta({ middleware: "auth" });

const { t } = useI18n();
const orderApi = useOrderApi();
const productApi = useProductApi();
const route = useRoute();

const activeTab = ref(
  (route.query.tab as string) || (route.query.status as string) || "all",
);
const searchQuery = ref("");
const sortAsc = ref(false);
const orders = ref<any[]>([]);
const frequentProducts = ref<ProductCardModel[]>([]);
const loading = ref(true);

// Modals
const showRebuyModal = ref(false);
const activeOrderForRebuy = ref<any>(null);
const showReceiptModal = ref(false);
const receiptTarget = ref<any>(null);
const confirmingReceipt = ref(false);
const toast = useToast();

const tabs = computed(() => [
  { key: "all", label: t("orders.tabAll") },
  { key: "pending_payment", label: t("orders.tabPending") },
  { key: "paid", label: t("orders.tabPaid") },
  { key: "completed", label: t("orders.tabCompleted") },
  { key: "cancelled", label: t("orders.tabCancelled") },
]);

function switchTab(key: string) {
  activeTab.value = key;
}

function getTabCount(key: string): number {
  if (key === "all") return orders.value.length;
  if (key === "pending_payment")
    return orders.value.filter(
      (o) => o.status === "pending_payment" || o.status === "wait_pay",
    ).length;
  if (key === "paid")
    return orders.value.filter(
      (o) =>
        o.status === "paid" ||
        o.status === "delivered" ||
        o.status === "shipped",
    ).length;
  if (key === "completed")
    return orders.value.filter((o) => o.status === "completed").length;
  if (key === "cancelled")
    return orders.value.filter((o) => o.status === "cancelled").length;
  return 0;
}

const filteredOrders = computed(() => {
  let list = orders.value;

  // Tab filter
  if (activeTab.value !== "all") {
    if (activeTab.value === "pending_payment") {
      list = list.filter(
        (o) => o.status === "pending_payment" || o.status === "wait_pay",
      );
    } else if (activeTab.value === "paid") {
      list = list.filter(
        (o) =>
          o.status === "paid" ||
          o.status === "delivered" ||
          o.status === "shipped",
      );
    } else {
      list = list.filter((o) => o.status === activeTab.value);
    }
  }

  // Keyword search
  if (searchQuery.value) {
    const q = searchQuery.value.toLowerCase();
    list = list.filter(
      (o) =>
        o.orderNo.toLowerCase().includes(q) ||
        o.items.some((it: any) => it.name.toLowerCase().includes(q)),
    );
  }

  // Sorting
  return list.slice().sort((a, b) => {
    const timeA = new Date(a.createdAt).getTime();
    const timeB = new Date(b.createdAt).getTime();
    return sortAsc.value ? timeA - timeB : timeB - timeA;
  });
});

function getStatusBadgeClass(status: string) {
  switch (status) {
    case "pending_payment":
    case "wait_pay":
    case "refunding":
    case "dispute":
      return "badge--yellow";
    case "paid":
    case "delivered":
    case "shipped":
    case "processing":
      return "badge--violet";
    case "completed":
      return "badge--green";
    case "failed":
      return "badge--red";
    default:
      return "badge--neutral";
  }
}

function getStatusText(status: string) {
  switch (status) {
    case "pending_payment":
    case "wait_pay":
      return t("orders.statusPendingPayment");
    case "paid":
      return t("orders.statusPaid");
    case "delivered":
    case "shipped":
      return t("orders.statusDelivered");
    case "completed":
      return t("orders.statusCompleted");
    case "dispute":
      return t("orders.statusDispute");
    case "cancelled":
      return t("orders.statusCancelled");
    case "refunding":
      return t("afterSale.statusRefunding");
    case "refunded":
      return t("afterSale.statusRefunded");
    default:
      return status;
  }
}

async function cancelOrder(order: any) {
  if (!confirm(t("orders.confirmCancelPrompt"))) return;
  try {
    await orderApi.cancelOrder(order.orderId || order.orderNo);
    order.status = "cancelled";
    toast.add({
      title: t("orders.orderCancelledToast"),
      color: "neutral",
      icon: "i-lucide-circle-check",
    });
  } catch (err: any) {
    toast.add({
      title: err.message || t("common.networkError"),
      color: "error",
    });
  }
}

function openReceiptModal(order: any) {
  receiptTarget.value = order;
  showReceiptModal.value = true;
}

async function confirmReceipt() {
  if (!receiptTarget.value) return;
  confirmingReceipt.value = true;
  try {
    await orderApi.confirmReceipt(
      receiptTarget.value.orderId || receiptTarget.value.orderNo,
    );
    receiptTarget.value.status = "completed";
    receiptTarget.value.actions = ["after_sale"];
    showReceiptModal.value = false;
    toast.add({
      title: t("orders.receiptConfirmedToast"),
      color: "success",
      icon: "i-lucide-circle-check",
    });
  } catch (err: any) {
    toast.add({
      title: err.message || t("common.networkError"),
      color: "error",
    });
  } finally {
    confirmingReceipt.value = false;
  }
}

function openRebuyModal(order: any) {
  activeOrderForRebuy.value = order;
  showRebuyModal.value = true;
}

function confirmRebuy() {
  showRebuyModal.value = false;
  navigateTo("/order-confirm");
}

async function fetchOrders() {
  loading.value = true;
  try {
    const res = await orderApi.listOrders({ page: 1, pageSize: 50 });
    if (res.items) {
      // Amounts are kept in minor units (cents) and formatted via formatMoney.
      orders.value = res.items.map((o: any) => ({
        orderId: o.orderId,
        orderNo: o.orderNo,
        status: o.status,
        actions: o.actions || [],
        createdAt: o.createdAt,
        totalAmount: Number(o.totalAmount || 0),
        totalCurrency: o.totalCurrency || "USD",
        items: [
          {
            name: o.productName || t("common.details"),
            spec: o.skuSpec || t("common.standardSpec"),
            price: Number(o.totalAmount || 0),
            quantity: o.quantity || 1,
            image: o.productImage,
          },
        ],
        timeline: [
          {
            label: t("orders.timelineCreate"),
            time: formatDateTime(o.createdAt),
          },
          {
            label: getStatusText(o.status),
            time: t("orders.timelineProcessing"),
            current: true,
          },
        ],
      }));
    } else {
      orders.value = [];
    }
  } catch {
    orders.value = [];
  } finally {
    loading.value = false;
  }
}

async function fetchFrequentProducts() {
  try {
    const res = await productApi.listProducts({ page: 1, pageSize: 6 });
    frequentProducts.value = res.items ?? [];
  } catch {
    frequentProducts.value = [];
  }
}

onMounted(async () => {
  await Promise.all([fetchOrders(), fetchFrequentProducts()]);
  const afterSaleTarget = route.query.afterSaleOrderId as string;
  if (afterSaleTarget) {
    navigateTo({
      path: "/after-sale",
      query: { afterSaleOrderId: afterSaleTarget },
    });
  }
});
</script>
