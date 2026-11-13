<template>
  <div>
    <PageHeader
      :title="$t('orders.title')"
      :subtitle="$t('orders.totalCount', { count: orders.length })"
      :back="isLoggedIn ? '/profile' : '/'"
    />

    <!-- Toolbar -->
    <div class="mb-4 flex flex-col gap-3 tab:flex-row tab:items-center tab:justify-between">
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
            <span class="text-xs tabular-nums text-n56">{{ getTabCount(tab.key) }}</span>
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
            :name="sortAsc ? 'i-lucide-arrow-up-narrow-wide' : 'i-lucide-arrow-down-wide-narrow'"
            class="size-4"
          />
        </button>
      </div>
    </div>

    <div v-if="searchQuery" class="mb-3 text-xs font-semibold text-n56">
      {{ $t('orders.searchResultsCount', { count: filteredOrders.length }) }}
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
        @click="goDetail(order)"
      >
        <!-- Header -->
        <div class="flex items-center justify-between gap-3">
          <div class="flex min-w-0 items-center gap-2 text-xs text-n56">
            <span class="font-bold tabular-nums">{{ order.orderNo }}</span>
            <span class="hidden h-3 w-px bg-n12 tab:block" />
            <span class="truncate font-semibold tabular-nums">{{ formatDateTime(order.createdAt) }}</span>
          </div>
          <span class="badge shrink-0" :class="getStatusBadgeClass(order.status)">{{ getStatusText(order.status) }}</span>
        </div>

        <!-- Body -->
        <div v-for="(item, iIdx) in order.items" :key="iIdx" class="flex items-center gap-3">
          <img
            v-if="item.image"
            :src="item.image"
            :alt="item.name"
            class="h-16 w-16 shrink-0 rounded-md object-cover"
          />
          <div v-else class="flex h-16 w-16 shrink-0 items-center justify-center rounded-md bg-n8 text-n32">
            <UIcon name="i-lucide-image" class="size-6" />
          </div>
          <div class="min-w-0 flex-1">
            <div class="truncate text-sm font-bold tracking-tight text-fg">
              {{ item.name }}
            </div>
            <div class="mt-0.5 text-xs font-semibold text-n56">
              {{ item.spec || $t('common.standardSpec') }} · ×{{ item.quantity || 1 }}
            </div>
          </div>
          <div class="shrink-0 text-right">
            <div class="text-base font-extrabold tabular-nums tracking-tight text-fg">
              {{ formatMoney(order.totalAmount, order.totalCurrency) }}
            </div>
          </div>
        </div>

        <div
          v-if="order.usageValidUntil && !['refunding', 'refunded', 'cancelled'].includes(order.status)"
          class="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold"
          :class="isValidityUrgent(order.usageValidUntil) ? 'bg-yellow/10 text-yellow' : 'bg-n8 text-n72'"
        >
          <UIcon name="i-lucide-clock-3" class="size-3.5 shrink-0" />
          {{ $t('orders.usageValidUntil', { time: formatDateTime(order.usageValidUntil) }) }}
        </div>

        <!-- Footer actions -->
        <div class="flex justify-end gap-2">
          <template v-if="order.status === 'pending_payment' || order.status === 'wait_pay'">
            <button class="btn btn--ghost btn--sm" @click.stop="cancelOrder(order)">
              {{ $t('orders.btnCancelOrder') }}
            </button>
            <button class="btn btn--filled btn--sm" @click.stop="goDetail(order)">
              {{ $t('orders.btnPayNow') }}
            </button>
          </template>

          <template v-else-if="order.status === 'dispute'">
            <button class="btn btn--tonal btn--sm" @click.stop="goAfterSale(order)">
              {{ $t('orders.btnViewAfterSale') }}
            </button>
          </template>

          <template v-else-if="order.status === 'completed'">
            <button class="btn btn--tonal btn--sm" @click.stop="goAfterSale(order)">
              {{ $t('orders.btnApplyAfterSale') }}
            </button>
            <button class="btn btn--tonal btn--sm" @click.stop="openRebuyModal(order)">
              {{ $t('orders.btnBuyAgain') }}
            </button>
          </template>

          <template v-else-if="isOrderPaid(order.status) || order.actions?.includes('after_sale')">
            <button class="btn btn--tonal btn--sm" @click.stop="goAfterSale(order)">
              {{ $t('orders.btnApplyAfterSale') }}
            </button>
          </template>

          <button v-else class="btn btn--tonal btn--sm" @click.stop="goCustomerService">
            {{ $t('orders.btnContactService') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Empty -->
    <div v-else class="card flex flex-col items-center justify-center px-4 py-16 text-center">
      <UIcon name="i-lucide-receipt-text" class="mb-3 size-8 text-n32" />
      <div class="text-sm font-bold text-fg">
        {{ $t('orders.emptyOrders') }}
      </div>
      <div class="mt-1 text-sm font-medium text-n56">
        {{ $t('orders.emptyOrdersDesc') }}
      </div>
      <NuxtLink :to="storeContext.path('/products')" class="btn btn--tonal btn--sm mt-5 no-underline">
        {{ $t('orders.goShopping') }}
      </NuxtLink>
    </div>

    <!-- 店铺商品（通用商品列表，与购买历史无关，标题不得暗示个性化） -->
    <section v-if="frequentProducts.length" class="mt-10">
      <SectionHeading :title="$t('orders.moreProductsTitle')">
        <NuxtLink :to="storeContext.path('/products')" class="btn btn--ghost btn--sm gap-1 no-underline">
          {{ $t('orders.buyNow') }}
          <UIcon name="i-lucide-chevron-right" class="size-4" />
        </NuxtLink>
      </SectionHeading>
      <div class="grid grid-cols-2 gap-4 tab:grid-cols-3 desk:grid-cols-4">
        <ProductCard v-for="fp in frequentProducts" :key="storeProductIdOf(fp)" :product="fp" />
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
                <div class="truncate font-bold text-fg">{{ it.name }}</div>
                <div class="text-xs font-semibold text-n56">{{ it.spec }} · ×{{ it.quantity || 1 }}</div>
              </div>
              <span class="shrink-0 font-bold tabular-nums text-fg">
                {{ formatMoney(it.price, activeOrderForRebuy.totalCurrency) }}
              </span>
            </div>
          </div>
          <div class="flex items-center justify-between text-sm">
            <span class="text-n56">{{ $t('orders.subtotal') }}</span>
            <span class="text-xl font-extrabold tabular-nums tracking-tight text-fg">
              {{ formatMoney(activeOrderForRebuy.totalAmount, activeOrderForRebuy.totalCurrency) }}
            </span>
          </div>
        </div>
      </template>
      <template #footer>
        <button class="btn btn--tonal btn--md flex-1" @click="showRebuyModal = false">
          {{ $t('common.cancel') }}
        </button>
        <button class="btn btn--filled btn--md flex-1" @click="confirmRebuy">
          {{ $t('orders.confirmRebuy') }}
        </button>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import type { OrdersPageVM } from '~/composables/useOrdersPage'
import { formatDateTime, formatMoney } from '~/utils/money'
import { storeProductIdOf } from '~/utils/store-context'

const props = defineProps<{ vm: OrdersPageVM }>()
const {
  activeTab, searchQuery, sortAsc, orders, frequentProducts, loading, showRebuyModal, activeOrderForRebuy,
  tabs, filteredOrders, switchTab, getTabCount, getStatusBadgeClass, getStatusText,
  goDetail, goAfterSale, goCustomerService, cancelOrder, openRebuyModal, confirmRebuy, isValidityUrgent,
  isLoggedIn, isOrderPaid,
} = toRefs(props.vm)

const storeContext = useStoreContext()
</script>
