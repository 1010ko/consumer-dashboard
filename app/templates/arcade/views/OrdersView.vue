<template>
  <div>
    <ArcadePageHead
      :title="$t('orders.title')"
      :subtitle="$t('orders.totalCount', { count: orders.length })"
      :back="isLoggedIn ? '/profile' : '/'"
    />

    <!-- 工具栏：状态胶囊分段（Codashop 交易记录同款）+ 搜索 + 排序 -->
    <div class="mb-4 flex flex-col gap-3 desk:flex-row desk:items-center desk:justify-between">
      <div class="no-scrollbar -mx-4 overflow-x-auto px-4 desk:mx-0 desk:px-0">
        <div class="seg">
          <button
            v-for="tab in tabs"
            :key="tab.key"
            type="button"
            class="seg__btn"
            :aria-pressed="activeTab === tab.key"
            @click="switchTab(tab.key)"
          >
            {{ tab.label }}
            <span class="seg__count">{{ getTabCount(tab.key) }}</span>
          </button>
        </div>
      </div>

      <div class="flex items-center gap-2 desk:w-[340px]">
        <div class="relative min-w-0 flex-1">
          <UIcon name="i-lucide-search" class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8a7795]" style="width: 16px; height: 16px" />
          <input
            v-model="searchQuery"
            type="search"
            class="ac-search"
            :placeholder="$t('orders.searchPlaceholder')"
          />
        </div>
        <button
          type="button"
          class="ac-btn ac-btn--ghost h-10 w-10 shrink-0 p-0"
          :aria-label="$t('orders.sort')"
          :title="$t('orders.sort')"
          @click="sortAsc = !sortAsc"
        >
          <UIcon
            :name="sortAsc ? 'i-lucide-arrow-up-narrow-wide' : 'i-lucide-arrow-down-wide-narrow'"
            style="width: 18px; height: 18px"
          />
        </button>
      </div>
    </div>

    <div v-if="searchQuery" class="mb-3 text-[13px] text-secondary">
      {{ $t('orders.searchResultsCount', { count: filteredOrders.length }) }}
    </div>

    <!-- Loading -->
    <div v-if="loading" class="flex flex-col gap-3">
      <div v-for="i in 4" :key="i" class="ac-panel flex items-center gap-3 p-4">
        <div class="h-16 w-16 shrink-0 animate-pulse rounded-lg bg-[#efe9f3]" />
        <div class="flex flex-1 flex-col gap-2">
          <div class="h-4 w-2/3 animate-pulse rounded bg-[#efe9f3]" />
          <div class="h-3 w-1/3 animate-pulse rounded bg-[#efe9f3]" />
        </div>
        <div class="h-5 w-20 animate-pulse rounded bg-[#efe9f3]" />
      </div>
    </div>

    <!-- List：白卡行 = 缩略图 + 名称/规格/时间单号 + 状态与金额 + 操作 -->
    <div v-else-if="filteredOrders.length > 0" class="flex flex-col gap-3">
      <div
        v-for="order in filteredOrders"
        :key="order.orderNo"
        class="ac-panel order-row cursor-pointer p-4"
        @click="goDetail(order)"
      >
        <div v-for="(item, iIdx) in order.items" :key="iIdx" class="flex items-center gap-3" :class="Number(iIdx) > 0 && 'mt-3'">
          <ArcadeThumb :src="item.image" :name="item.name" class="h-16 w-16 rounded-lg" text-class="text-2xl" />
          <div class="min-w-0 flex-1">
            <div class="truncate text-[15px] font-bold leading-[22px]">{{ item.name }}</div>
            <div class="ac-muted mt-0.5 truncate text-[13px]">
              {{ item.spec || $t('common.standardSpec') }} · ×{{ item.quantity || 1 }}
            </div>
            <div v-if="iIdx === 0" class="ac-muted mt-1 flex min-w-0 flex-wrap items-center gap-x-2 text-xs tabular-nums">
              <span>{{ formatDateTime(order.createdAt) }}</span>
              <span class="truncate">{{ order.orderNo }}</span>
            </div>
          </div>
          <div v-if="iIdx === 0" class="flex shrink-0 flex-col items-end gap-1.5">
            <span class="badge" :class="getStatusBadgeClass(order.status)">{{ getStatusText(order.status) }}</span>
            <span class="text-base font-bold tabular-nums">{{ formatMoney(order.totalAmount, order.totalCurrency) }}</span>
          </div>
        </div>

        <div
          v-if="order.usageValidUntil && !['refunding', 'refunded', 'cancelled'].includes(order.status)"
          class="ac-alert mt-3"
          :class="isValidityUrgent(order.usageValidUntil) ? 'ac-alert--warn' : 'ac-alert--info'"
        >
          <UIcon name="i-lucide-clock-3" />
          <span>{{ $t('orders.usageValidUntil', { time: formatDateTime(order.usageValidUntil) }) }}</span>
        </div>

        <!-- 操作 -->
        <div class="ac-line mt-3 flex flex-wrap justify-end gap-2 border-t pt-3">
          <template v-if="order.status === 'pending_payment' || order.status === 'wait_pay'">
            <button type="button" class="ac-btn ac-btn--line ac-btn--sm" @click.stop="cancelOrder(order)">
              {{ $t('orders.btnCancelOrder') }}
            </button>
            <button type="button" class="ac-btn ac-btn--primary ac-btn--sm" @click.stop="goDetail(order)">
              {{ $t('orders.btnPayNow') }}
            </button>
          </template>

          <template v-else-if="order.status === 'dispute'">
            <button type="button" class="ac-btn ac-btn--line ac-btn--sm" @click.stop="goAfterSale(order)">
              {{ $t('orders.btnViewAfterSale') }}
            </button>
          </template>

          <template v-else-if="order.status === 'completed'">
            <button type="button" class="ac-btn ac-btn--line ac-btn--sm" @click.stop="goAfterSale(order)">
              {{ $t('orders.btnApplyAfterSale') }}
            </button>
            <button type="button" class="ac-btn ac-btn--primary ac-btn--sm" @click.stop="openRebuyModal(order)">
              {{ $t('orders.btnBuyAgain') }}
            </button>
          </template>

          <template v-else-if="isOrderPaid(order.status) || order.actions?.includes('after_sale')">
            <button type="button" class="ac-btn ac-btn--line ac-btn--sm" @click.stop="goAfterSale(order)">
              {{ $t('orders.btnApplyAfterSale') }}
            </button>
          </template>

          <button v-else type="button" class="ac-btn ac-btn--line ac-btn--sm" @click.stop="goCustomerService">
            {{ $t('orders.btnContactService') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Empty -->
    <div v-else class="ac-panel flex flex-col items-center justify-center px-4 py-14 text-center">
      <span class="ac-status ac-status--brand mb-4 h-14 w-14"><UIcon name="i-lucide-receipt-text" style="width: 26px; height: 26px" /></span>
      <div class="text-base font-bold">{{ $t('orders.emptyOrders') }}</div>
      <div class="ac-muted mt-1 text-sm">{{ $t('orders.emptyOrdersDesc') }}</div>
      <NuxtLink :to="storeContext.path('/products')" class="ac-btn ac-btn--primary mt-5 no-underline">
        {{ $t('orders.goShopping') }}
      </NuxtLink>
    </div>

    <!-- 店铺商品（通用商品列表，与购买历史无关，标题不得暗示个性化） -->
    <section v-if="frequentProducts.length" class="mt-10">
      <div class="mb-4 flex items-end justify-between gap-4">
        <h2 class="ac-title">{{ $t('orders.moreProductsTitle') }}</h2>
        <NuxtLink :to="storeContext.path('/products')" class="flex shrink-0 items-center gap-0.5 text-sm font-bold no-underline">
          <span class="text-fg">{{ $t('orders.buyNow') }}</span>
          <UIcon name="i-lucide-chevron-right" class="text-fg" style="width: 16px; height: 16px" />
        </NuxtLink>
      </div>
      <div class="grid grid-cols-3 gap-3 tab:grid-cols-4 desk:grid-cols-6 desk:gap-4">
        <ArcadeTile v-for="fp in frequentProducts" :key="storeProductIdOf(fp)" :product="fp" />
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
                <div class="truncate font-semibold text-fg">{{ it.name }}</div>
                <div class="text-xs text-n56">{{ it.spec }} · ×{{ it.quantity || 1 }}</div>
              </div>
              <span class="shrink-0 font-semibold tabular-nums text-fg">
                {{ formatMoney(it.price, activeOrderForRebuy.totalCurrency) }}
              </span>
            </div>
          </div>
          <div class="flex items-center justify-between text-sm">
            <span class="text-n56">{{ $t('orders.subtotal') }}</span>
            <span class="text-xl font-bold tabular-nums text-fg">
              {{ formatMoney(activeOrderForRebuy.totalAmount, activeOrderForRebuy.totalCurrency) }}
            </span>
          </div>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ac-btn ac-btn--ghost flex-1" @click="showRebuyModal = false">
          {{ $t('common.cancel') }}
        </button>
        <button type="button" class="ac-btn ac-btn--primary flex-1" @click="confirmRebuy">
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
import ArcadePageHead from '../components/ArcadePageHead.vue'
import ArcadeThumb from '../components/ArcadeThumb.vue'
import ArcadeTile from '../components/ArcadeTile.vue'

const props = defineProps<{ vm: OrdersPageVM }>()
const {
  activeTab, searchQuery, sortAsc, orders, frequentProducts, loading, showRebuyModal, activeOrderForRebuy,
  tabs, filteredOrders, switchTab, getTabCount, getStatusBadgeClass, getStatusText,
  goDetail, goAfterSale, goCustomerService, cancelOrder, openRebuyModal, confirmRebuy, isValidityUrgent,
  isLoggedIn, isOrderPaid,
} = toRefs(props.vm)

const storeContext = useStoreContext()
</script>

<style scoped>
/* 状态胶囊分段：深色底上的半透明槽，选中项紫色实心（Codashop 筛选同款） */
.seg { display: inline-flex; gap: 4px; padding: 4px; border-radius: 9999px; background: rgb(255 255 255 / 0.08); }
.seg__btn {
  display: inline-flex; height: 36px; align-items: center; gap: 6px; padding: 0 16px; border-radius: 9999px;
  font-size: 14px; font-weight: 600; white-space: nowrap; color: var(--color-secondary);
  transition: background-color 0.15s ease, color 0.15s ease;
}
.seg__btn:hover { color: var(--color-fg); }
.seg__btn[aria-pressed="true"] { background: var(--color-accent); color: #fff; }
.seg__count { font-size: 12px; font-variant-numeric: tabular-nums; opacity: 0.7; }

/* 深色底上的白色胶囊搜索框 */
.ac-search {
  width: 100%; height: 40px; border-radius: 9999px; border: 0; background: #fff; padding: 0 14px 0 38px;
  font-size: 14px; color: var(--ac-step-ink); outline: none;
}
.ac-search::placeholder { color: #8a7795; }
.ac-search:focus { box-shadow: 0 0 0 3px var(--color-accent-32); }

.order-row { transition: transform 0.15s ease, box-shadow 0.15s ease; }
@media (hover: hover) and (pointer: fine) {
  .order-row:hover { transform: translateY(-1px); box-shadow: 0 10px 24px rgb(0 0 0 / 0.3); }
}

</style>
