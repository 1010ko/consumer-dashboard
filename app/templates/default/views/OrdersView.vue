<template>
  <div>
    <!-- 与商品列表页同一套规格：标题 32/600、搜索框 248×38、商品网格 7 列 -->
    <nav class="flex min-w-0 items-center gap-1 text-sm" :aria-label="$t('market.breadcrumb')">
      <NuxtLink :to="storeContext.path(isLoggedIn ? '/profile' : '/')" class="shrink-0 no-underline">
        <span class="mk-link">{{ isLoggedIn ? $t('header.userProfile') : $t('nav.home') }}</span>
      </NuxtLink>
      <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-n32" />
      <span class="truncate font-medium text-fg">{{ $t('orders.title') }}</span>
    </nav>

    <div class="mt-3 flex items-end justify-between gap-4 border-b border-n8 pb-4">
      <h1 class="text-2xl font-semibold leading-8 text-fg desk:text-[32px] desk:leading-10">{{ $t('orders.title') }}</h1>
      <span class="shrink-0 text-sm text-n72 desk:text-base">{{ $t('orders.totalCount', { count: orders.length }) }}</span>
    </div>

    <!-- 工具栏：状态标签（下划线式）+ 搜索 + 排序 -->
    <div class="mt-4 flex flex-col gap-3 tab:flex-row tab:items-center tab:justify-between">
      <div class="no-scrollbar -mx-4 overflow-x-auto px-4 tab:mx-0 tab:px-0">
        <div class="flex gap-5">
          <button
            v-for="tab in tabs"
            :key="tab.key"
            type="button"
            class="relative flex h-10 shrink-0 items-center gap-1 whitespace-nowrap text-sm transition-colors duration-150"
            :class="activeTab === tab.key ? 'font-semibold text-fg' : 'text-n56 hover:text-fg'"
            :aria-pressed="activeTab === tab.key"
            @click="switchTab(tab.key)"
          >
            {{ tab.label }}
            <span class="text-xs tabular-nums" :class="activeTab === tab.key ? 'text-n72' : 'text-n32'">{{ getTabCount(tab.key) }}</span>
            <span v-if="activeTab === tab.key" class="absolute inset-x-0 bottom-0 h-0.5 rounded-full" style="background: var(--mk-grad)" />
          </button>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <div class="relative w-full tab:w-[248px]">
          <UIcon name="i-lucide-search" class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-n56" />
          <input
            v-model="searchQuery"
            type="search"
            class="field field--sm h-11 desk:h-[38px] rounded-lg pl-9"
            :placeholder="$t('orders.searchPlaceholder')"
          />
        </div>
        <button
          type="button"
          class="btn btn--outline btn--icon h-11 w-11 desk:h-[38px] desk:w-[38px] shrink-0 rounded-lg"
          :aria-label="$t('orders.sort')"
          :title="$t('orders.sort')"
          @click="sortAsc = !sortAsc"
        >
          <UIcon :name="sortAsc ? 'i-lucide-arrow-up-narrow-wide' : 'i-lucide-arrow-down-wide-narrow'" />
        </button>
      </div>
    </div>

    <div v-if="searchQuery" class="mt-3 text-[13px] text-n56">
      {{ $t('orders.searchResultsCount', { count: filteredOrders.length }) }}
    </div>

    <!-- Loading -->
    <div v-if="loading" class="mt-4 flex flex-col gap-3">
      <div v-for="i in 4" :key="i" class="skeleton h-[148px] rounded-lg" />
    </div>

    <!-- List -->
    <div v-else-if="filteredOrders.length > 0" class="mk-stagger mt-4 flex flex-col gap-3">
      <div
        v-for="order in filteredOrders"
        :key="order.orderNo"
        class="card card--hover cursor-pointer overflow-hidden"
        @click="goDetail(order)"
      >
        <!-- 卡头：单号 · 时间 | 状态 -->
        <div class="flex items-center justify-between gap-3 border-b border-n8 bg-n2 px-4 py-2.5">
          <div class="flex min-w-0 flex-col gap-0.5 text-xs text-n56 tab:flex-row tab:items-center tab:gap-2">
            <span class="truncate font-medium tabular-nums text-n72">{{ order.orderNo }}</span>
            <span class="hidden h-3 w-px shrink-0 bg-n12 tab:block" />
            <span class="shrink-0 tabular-nums">{{ formatDateTime(order.createdAt) }}</span>
          </div>
          <span class="badge shrink-0" :class="getStatusBadgeClass(order.status)">{{ getStatusText(order.status) }}</span>
        </div>

        <div class="flex flex-col gap-3 p-4">
          <div v-for="(item, iIdx) in order.items" :key="iIdx" class="flex items-center gap-3">
            <MarketThumb :src="item.image" :name="item.name" class="h-14 w-14 rounded-lg" text-class="text-xl" />
            <div class="min-w-0 flex-1">
              <div class="truncate text-[15px] font-medium leading-[22px] text-fg">{{ item.name }}</div>
              <div class="mt-0.5 text-[13px] text-n56">{{ item.spec || $t('common.standardSpec') }} · ×{{ item.quantity || 1 }}</div>
            </div>
            <div class="mk-price shrink-0 text-base">{{ formatMoney(order.totalAmount, order.totalCurrency) }}</div>
          </div>

          <div
            v-if="order.usageValidUntil && !['refunding', 'refunded', 'cancelled'].includes(order.status)"
            class="flex items-center gap-1.5 rounded-md px-3 py-2 text-xs"
            :class="isValidityUrgent(order.usageValidUntil) ? 'bg-amber-50 font-medium text-amber-800' : 'bg-n4 text-n72'"
          >
            <UIcon name="i-lucide-clock-3" class="shrink-0" style="width: 14px; height: 14px" />
            {{ $t('orders.usageValidUntil', { time: formatDateTime(order.usageValidUntil) }) }}
          </div>

          <!-- 操作 -->
          <div class="flex justify-end gap-2">
            <template v-if="order.status === 'pending_payment' || order.status === 'wait_pay'">
              <button type="button" class="btn btn--ghost btn--sm h-10 desk:h-8 rounded-md" @click.stop="cancelOrder(order)">
                {{ $t('orders.btnCancelOrder') }}
              </button>
              <button type="button" class="btn btn--filled btn--sm h-10 desk:h-8 rounded-md px-4" @click.stop="goDetail(order)">
                {{ $t('orders.btnPayNow') }}
              </button>
            </template>

            <template v-else-if="order.status === 'dispute'">
              <button type="button" class="btn btn--outline btn--sm h-10 desk:h-8 rounded-md" @click.stop="goAfterSale(order)">
                {{ $t('orders.btnViewAfterSale') }}
              </button>
            </template>

            <template v-else-if="order.status === 'completed'">
              <button type="button" class="btn btn--outline btn--sm h-10 desk:h-8 rounded-md" @click.stop="goAfterSale(order)">
                {{ $t('orders.btnApplyAfterSale') }}
              </button>
              <button type="button" class="btn btn--outline btn--sm h-10 desk:h-8 rounded-md" @click.stop="openRebuyModal(order)">
                {{ $t('orders.btnBuyAgain') }}
              </button>
            </template>

            <template v-else-if="isOrderPaid(order.status) || order.actions?.includes('after_sale')">
              <button type="button" class="btn btn--outline btn--sm h-10 desk:h-8 rounded-md" @click.stop="goAfterSale(order)">
                {{ $t('orders.btnApplyAfterSale') }}
              </button>
            </template>

            <button v-else type="button" class="btn btn--outline btn--sm h-10 desk:h-8 rounded-md" @click.stop="goCustomerService">
              {{ $t('orders.btnContactService') }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Empty -->
    <div v-else class="card mt-4 flex flex-col items-center justify-center px-4 py-16 text-center">
      <span class="mk-grad-badge mb-4 h-14 w-14"><UIcon name="i-lucide-receipt-text" style="width: 26px; height: 26px" /></span>
      <div class="text-base font-semibold text-fg">{{ $t('orders.emptyOrders') }}</div>
      <div class="mt-1 text-sm text-n56">{{ $t('orders.emptyOrdersDesc') }}</div>
      <NuxtLink :to="storeContext.path('/products')" class="btn btn--filled btn--sm mt-5 h-9 rounded-lg px-5 no-underline">
        {{ $t('orders.goShopping') }}
      </NuxtLink>
    </div>

    <!-- 店铺商品（通用商品列表，与购买历史无关，标题不得暗示个性化） -->
    <section v-if="frequentProducts.length" class="mt-10">
      <div class="mb-4 flex items-end justify-between gap-4">
        <h2 class="mk-title">{{ $t('orders.moreProductsTitle') }}</h2>
        <NuxtLink :to="storeContext.path('/products')" class="-my-2.5 flex shrink-0 items-center gap-0.5 py-2.5 no-underline">
          <span class="mk-link">{{ $t('orders.buyNow') }}</span>
          <UIcon name="i-lucide-chevron-right" class="size-4 text-n56" />
        </NuxtLink>
      </div>
      <div class="grid grid-cols-3 gap-x-3 gap-y-4 tab:grid-cols-5 tab:gap-4 desk:grid-cols-7">
        <MarketProductCard v-for="fp in frequentProducts" :key="storeProductIdOf(fp)" :product="fp" />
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
          <div class="divide-y divide-n8 rounded-lg px-4 ring-1 ring-inset ring-n8">
            <div
              v-for="(it, idx) in activeOrderForRebuy.items"
              :key="idx"
              class="flex items-center justify-between gap-3 py-3 text-sm"
            >
              <div class="min-w-0">
                <div class="truncate font-medium text-fg">{{ it.name }}</div>
                <div class="text-xs text-n56">{{ it.spec }} · ×{{ it.quantity || 1 }}</div>
              </div>
              <span class="mk-price shrink-0">{{ formatMoney(it.price, activeOrderForRebuy.totalCurrency) }}</span>
            </div>
          </div>
          <div class="flex items-center justify-between text-sm">
            <span class="text-n56">{{ $t('orders.subtotal') }}</span>
            <span class="mk-price mk-grad-text text-xl">{{ formatMoney(activeOrderForRebuy.totalAmount, activeOrderForRebuy.totalCurrency) }}</span>
          </div>
        </div>
      </template>
      <template #footer>
        <button type="button" class="btn btn--outline btn--md flex-1 rounded-lg" @click="showRebuyModal = false">
          {{ $t('common.cancel') }}
        </button>
        <button type="button" class="btn btn--filled btn--md flex-1 rounded-lg" @click="confirmRebuy">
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
import MarketProductCard from '../components/MarketProductCard.vue'
import MarketThumb from '../components/MarketThumb.vue'

const props = defineProps<{ vm: OrdersPageVM }>()
const {
  activeTab, searchQuery, sortAsc, orders, frequentProducts, loading, showRebuyModal, activeOrderForRebuy,
  tabs, filteredOrders, switchTab, getTabCount, getStatusBadgeClass, getStatusText,
  goDetail, goAfterSale, goCustomerService, cancelOrder, openRebuyModal, confirmRebuy, isValidityUrgent,
  isLoggedIn, isOrderPaid,
} = toRefs(props.vm)

const storeContext = useStoreContext()
</script>
