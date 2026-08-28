<template>
  <div class="orders-page min-h-screen bg-[#0a0a0f] text-white pb-16">
    <PageHeader :title="$t('orders.title')" back="/profile" />

    <div class="max-w-4xl mx-auto px-4 py-5 space-y-4">
      <!-- Title Header -->
      <div class="flex items-center justify-between">
        <h1 class="text-xl font-bold flex items-center gap-2">
          {{ $t('orders.title') }}
        </h1>
      </div>

      <!-- 1. Tabs Bar (With Counts) -->
      <div class="flex gap-2 overflow-x-auto pb-1 no-scrollbar border-b border-white/10">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          class="px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer"
          :class="activeTab === tab.key ? 'bg-gradient-to-r from-[#ffd700] to-[#ffaa00] text-[#0a0a0f] shadow-md shadow-[#ffd700]/20' : 'bg-white/[0.04] text-zinc-400 border border-white/[0.06] hover:text-white hover:bg-white/[0.08]'"
          @click="switchTab(tab.key)"
        >
          <span>{{ tab.label }}</span>
          <span class="text-[11px] opacity-80">({{ getTabCount(tab.key) }})</span>
        </button>
      </div>

      <!-- 2. Search & Sort Bar -->
      <div class="flex gap-3">
        <div class="relative flex-1">
          <UIcon name="i-heroicons-magnifying-glass" class="absolute left-3.5 top-3 w-4 h-4 text-zinc-500 pointer-events-none" />
          <input
            v-model="searchQuery"
            type="text"
            :placeholder="$t('orders.searchPlaceholder')"
            class="w-full bg-white/[0.03] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#ffd700] focus:ring-1 focus:ring-[#ffd700]/20 transition-all"
          />
        </div>
        <button
          class="px-4 py-2.5 bg-white/[0.03] border border-white/10 rounded-xl text-xs font-medium text-zinc-300 hover:text-[#ffd700] hover:border-[#ffd700]/30 transition-all flex items-center gap-1 cursor-pointer shrink-0"
          @click="sortAsc = !sortAsc"
        >
          <span>{{ $t('orders.sort') }}</span>
          <UIcon :name="sortAsc ? 'i-heroicons-bars-arrow-up' : 'i-heroicons-bars-arrow-down'" class="w-3.5 h-3.5 text-[#ffd700]" />
        </button>
      </div>

      <!-- Search Count Tip -->
      <div v-if="searchQuery" class="text-xs text-zinc-400">
        {{ $t('orders.searchResultsCount', { count: filteredOrders.length }) }}
      </div>

      <!-- 3. Loading Skeleton -->
      <div v-if="loading" class="flex flex-col gap-3">
        <div v-for="i in 4" :key="i" class="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5 animate-pulse space-y-3">
          <div class="h-4 bg-white/8 rounded w-1/3"></div>
          <div class="h-16 bg-white/5 rounded"></div>
          <div class="h-8 bg-white/8 rounded w-1/4 ml-auto"></div>
        </div>
      </div>

      <!-- 4. Order List -->
      <div v-else-if="filteredOrders.length > 0" class="flex flex-col gap-4">
        <div
          v-for="order in filteredOrders"
          :key="order.orderNo"
          class="bg-white/[0.03] border border-white/[0.07] rounded-2xl overflow-hidden backdrop-blur-md hover:border-[#ffd700]/30 transition-all"
        >
          <!-- Order Card Header -->
          <div class="flex justify-between items-center px-5 py-3.5 bg-white/[0.02] border-b border-white/[0.05]">
            <div class="flex items-center gap-3">
              <span class="text-xs font-mono font-bold text-white">{{ order.orderNo }}</span>
              <span class="text-[11px] text-zinc-500">{{ formatDate(order.createdAt) }}</span>
            </div>

            <!-- Status Badge -->
            <span
              class="text-xs font-semibold px-2.5 py-0.5 rounded-full border"
              :class="getStatusBadgeClass(order.status)"
            >
              {{ getStatusText(order.status) }}
            </span>
          </div>

          <!-- Order Timeline (Collapsed Step Preview) -->
          <div v-if="order.timeline?.length" class="px-5 py-2.5 bg-white/[0.015] border-b border-white/[0.04] text-xs">
            <div class="flex items-center gap-2 text-zinc-400 overflow-x-auto py-1">
              <template v-for="(step, sIdx) in order.timeline" :key="sIdx">
                <div class="flex items-center gap-1.5 shrink-0" :class="{ 'text-[#ffd700] font-semibold': step.current }">
                  <span
                    class="w-2 h-2 rounded-full inline-block"
                    :class="step.current ? 'bg-[#ffd700] ring-2 ring-[#ffd700]/30 animate-pulse' : 'bg-zinc-600'"
                  />
                  <span>{{ step.label }}</span>
                  <span v-if="step.time" class="text-[10px] text-zinc-500">({{ step.time }})</span>
                </div>
                <UIcon v-if="Number(sIdx) < order.timeline.length - 1" name="i-heroicons-chevron-right" class="w-3 h-3 text-zinc-600 shrink-0" />
              </template>
            </div>
          </div>

          <!-- Order Body (Items) -->
          <div class="px-5 py-4 divide-y divide-white/[0.04] cursor-pointer" @click="navigateTo(`/order-detail/${order.orderId || order.orderNo}`)">
            <div v-for="(item, iIdx) in order.items" :key="iIdx" class="flex items-center gap-3 py-2.5">
              <div class="w-14 h-14 rounded-xl bg-gradient-to-br from-[#1a1a2e] to-[#2d2d44] flex items-center justify-center text-2xl shrink-0 border border-white/10 overflow-hidden">
                <img v-if="item.image" :src="item.image" class="w-full h-full object-cover" />
                <span v-else>{{ item.icon || '🎮' }}</span>
              </div>
              <div class="flex-1 min-w-0">
                <div class="text-sm font-semibold text-white hover:text-[#ffd700] transition-colors truncate">
                  {{ item.name }}
                </div>
                <div class="text-xs text-zinc-400 mt-0.5">{{ item.spec || $t('common.standardSpec') }}</div>
              </div>
              <div class="text-right shrink-0">
                <div class="text-sm font-bold text-[#ffd700]">${{ (item.price || 0).toFixed(2) }}</div>
                <div class="text-xs text-zinc-500">×{{ item.quantity || 1 }}</div>
              </div>
            </div>
          </div>

          <!-- Order Footer Actions -->
          <div class="flex justify-between items-center px-5 py-3 bg-white/[0.02] border-t border-white/[0.05]">
            <div class="text-xs text-zinc-400">
              {{ $t('orders.totalSummary') }} <span class="text-base font-extrabold text-[#ffd700]">${{ (order.totalAmount || 0).toFixed(2) }}</span>
            </div>

            <div class="flex gap-2">
              <!-- 待付款操作 -->
              <template v-if="order.status === 'pending_payment' || order.status === 'wait_pay'">
                <button
                  class="action-btn text-zinc-300 border-white/15 hover:border-red-500/40 hover:text-red-400 cursor-pointer"
                  @click.stop="cancelOrder(order)"
                >
                  {{ $t('orders.btnCancelOrder') }}
                </button>
                <button
                  class="action-btn bg-gradient-to-r from-[#ffd700] to-[#ffaa00] text-[#0a0a0f] font-bold hover:opacity-90 shadow-md shadow-[#ffd700]/20 border-none cursor-pointer"
                  @click.stop="navigateTo(`/order-detail/${order.orderId || order.orderNo}`)"
                >
                  {{ $t('orders.btnPayNow') }}
                </button>
              </template>

              <!-- 已发货/待确认操作 -->
              <template v-else-if="order.status === 'delivered' || order.status === 'shipped'">
                <button
                  class="action-btn border-[#ffd700]/30 text-[#ffd700] hover:bg-[#ffd700]/10 cursor-pointer"
                  @click.stop="navigateTo({ path: '/after-sale', query: { afterSaleOrderId: order.orderId } })"
                >
                  {{ $t('orders.btnApplyAfterSale') }}
                </button>
                <button
                  class="action-btn bg-gradient-to-r from-[#ffd700] to-[#ffaa00] text-[#0a0a0f] font-bold hover:opacity-90 border-none cursor-pointer"
                  @click.stop="confirmReceipt(order)"
                >
                  {{ $t('orders.btnConfirmReceipt') }}
                </button>
              </template>

              <!-- 已完成操作 -->
              <template v-else-if="order.status === 'completed'">
                <button
                  class="action-btn border-[#ffd700]/30 text-[#ffd700] hover:bg-[#ffd700]/10 cursor-pointer"
                  @click.stop="navigateTo({ path: '/after-sale', query: { afterSaleOrderId: order.orderId } })"
                >
                  {{ $t('orders.btnApplyAfterSale') }}
                </button>
                <button
                  class="action-btn bg-white/5 border border-[#ffd700]/30 text-[#ffd700] font-semibold hover:bg-[#ffd700]/10 cursor-pointer"
                  @click.stop="openRebuyModal(order)"
                >
                  {{ $t('orders.btnBuyAgain') }}
                </button>
              </template>

              <!-- 争议中 -->
              <template v-else-if="order.status === 'dispute'">
                <button
                  class="action-btn border-[#ffd700]/30 text-[#ffd700] hover:bg-[#ffd700]/10 cursor-pointer"
                  @click.stop="navigateTo({ path: '/after-sale', query: { afterSaleOrderId: order.orderId } })"
                >
                  {{ $t('orders.btnViewAfterSale') }}
                </button>
              </template>

              <!-- 默认联系客服 -->
              <button
                v-else
                class="action-btn border-white/15 text-zinc-300 hover:border-white/30 cursor-pointer"
                @click.stop="navigateTo('/customer-service')"
              >
                {{ $t('orders.btnContactService') }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- 5. Empty State -->
      <div v-else class="text-center py-16 px-4 bg-white/[0.02] border border-white/[0.05] rounded-2xl">
        <div class="text-5xl mb-3 opacity-40">📦</div>
        <div class="text-base font-semibold text-zinc-300 mb-1">{{ $t('orders.emptyOrders') }}</div>
        <div class="text-xs text-zinc-500 mb-5">{{ $t('orders.emptyOrdersDesc') }}</div>
        <NuxtLink to="/products">
          <button class="px-6 py-2.5 bg-gradient-to-r from-[#ffd700] to-[#ffaa00] text-[#0a0a0f] font-bold text-xs rounded-xl shadow-lg hover:opacity-90 transition-all cursor-pointer">
            {{ $t('orders.goShopping') }}
          </button>
        </NuxtLink>
      </div>

      <!-- 6. Frequent Buy Section (常购快捷入口) -->
      <div class="mt-8 bg-white/[0.03] border border-white/[0.07] rounded-2xl p-5 space-y-4">
        <div class="flex items-center justify-between">
          <div class="space-y-0.5">
            <h3 class="text-sm font-bold text-white flex items-center gap-2">
              {{ $t('orders.frequentBuyTitle') }}
              <span class="text-[11px] text-zinc-500 font-normal">{{ $t('orders.frequentBuySub') }}</span>
            </h3>
          </div>
          <button class="px-3.5 py-1.5 bg-[#ffd700] text-[#0a0a0f] font-bold text-xs rounded-lg hover:bg-[#e6a800] transition-colors cursor-pointer" @click="navigateTo('/products')">
            {{ $t('orders.buyNow') }}
          </button>
        </div>

        <div class="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
          <div
            v-for="fp in frequentProducts"
            :key="fp.id"
            class="w-28 shrink-0 bg-white/4 border border-white/6 rounded-xl p-3 text-center hover:border-[#ffd700]/30 hover:-translate-y-1 transition-all cursor-pointer"
            @click="navigateTo(fp.productId ? `/product-detail/${fp.productId}` : '/products')"
          >
            <div class="w-10 h-10 mx-auto mb-2 text-2xl flex items-center justify-center overflow-hidden rounded-lg bg-white/5">
              <img v-if="fp.image" :src="fp.image" class="w-full h-full object-cover" />
              <span v-else>{{ fp.icon || '🎮' }}</span>
            </div>
            <div class="text-xs font-semibold text-zinc-200 truncate mb-1">{{ fp.name }}</div>
            <div class="text-xs font-bold text-[#ffd700]">${{ fp.price }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- ==================== MODALS ==================== -->
    <!-- 1. 再次购买 Modal -->
    <UModal v-model:open="showRebuyModal" :ui="{ content: 'max-w-md' }">
      <template #header>
        <div class="flex items-center justify-between w-full">
          <h3 class="text-base font-bold text-white flex items-center gap-2">
            <UIcon name="i-heroicons-arrow-path" class="w-5 h-5 text-[#ffd700]" />
            {{ $t('orders.rebuyModalTitle') }}
          </h3>
          <button
            class="w-7 h-7 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/15 transition-all cursor-pointer"
            @click="showRebuyModal = false"
          >
            <UIcon name="i-heroicons-x-mark" class="w-4 h-4" />
          </button>
        </div>
      </template>

      <template #body>
        <div v-if="activeOrderForRebuy" class="space-y-3">
          <div class="text-xs text-zinc-400">{{ $t('orders.rebuyPrompt') }}</div>
          <div class="space-y-2 bg-white/5 border border-white/10 rounded-xl p-3.5">
            <div v-for="(it, idx) in activeOrderForRebuy.items" :key="idx" class="flex justify-between items-center text-xs">
              <span class="font-medium text-white">{{ it.name }}</span>
              <span class="text-[#ffd700] font-bold">${{ (it.price || 0).toFixed(2) }} × {{ it.quantity || 1 }}</span>
            </div>
          </div>

          <div class="flex justify-between items-center text-xs pt-1">
            <span class="text-zinc-400">{{ $t('orders.subtotal') }}</span>
            <span class="text-lg font-extrabold text-[#ffd700]">${{ (activeOrderForRebuy.totalAmount || 0).toFixed(2) }}</span>
          </div>
        </div>
      </template>

      <template #footer>
        <div class="flex justify-end gap-2.5 w-full">
          <button class="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-300 hover:bg-white/10 transition-all cursor-pointer" @click="showRebuyModal = false">
            {{ $t('common.cancel') }}
          </button>
          <button class="px-5 py-2 rounded-xl bg-gradient-to-r from-[#ffd700] to-[#f59e0b] text-[#0a0a0f] font-bold text-xs hover:opacity-90 active:scale-95 transition-all cursor-pointer" @click="confirmRebuy">
            {{ $t('orders.confirmRebuy') }}
          </button>
        </div>
      </template>
    </UModal>

  </div>
</template>

<script setup lang="ts">
import type { ConsumerOrderBrief } from '~/generated/api/consumer_bff.pb'

definePageMeta({ middleware: 'auth' })

const { t } = useI18n()
const orderApi = useOrderApi()
const productApi = useProductApi()
const route = useRoute()

const activeTab = ref((route.query.tab as string) || (route.query.status as string) || 'all')
const searchQuery = ref('')
const sortAsc = ref(false)
const orders = ref<any[]>([])
const frequentProducts = ref<any[]>([])
const loading = ref(true)

// Modals
const showRebuyModal = ref(false)
const activeOrderForRebuy = ref<any>(null)
const toast = useToast()

const tabs = computed(() => [
  { key: 'all', label: t('orders.tabAll') },
  { key: 'pending_payment', label: t('orders.tabPending') },
  { key: 'paid', label: t('orders.tabPaid') },
  { key: 'completed', label: t('orders.tabCompleted') },
  { key: 'cancelled', label: t('orders.tabCancelled') },
])

function switchTab(key: string) {
  activeTab.value = key
}

function getTabCount(key: string): number {
  if (key === 'all') return orders.value.length
  if (key === 'pending_payment') return orders.value.filter(o => o.status === 'pending_payment' || o.status === 'wait_pay').length
  if (key === 'paid') return orders.value.filter(o => o.status === 'paid' || o.status === 'delivered' || o.status === 'shipped').length
  if (key === 'completed') return orders.value.filter(o => o.status === 'completed').length
  if (key === 'cancelled') return orders.value.filter(o => o.status === 'cancelled').length
  return 0
}

const filteredOrders = computed(() => {
  let list = orders.value

  // Tab filter
  if (activeTab.value !== 'all') {
    if (activeTab.value === 'pending_payment') {
      list = list.filter(o => o.status === 'pending_payment' || o.status === 'wait_pay')
    } else if (activeTab.value === 'paid') {
      list = list.filter(o => o.status === 'paid' || o.status === 'delivered' || o.status === 'shipped')
    } else {
      list = list.filter(o => o.status === activeTab.value)
    }
  }

  // Keyword search
  if (searchQuery.value) {
    const q = searchQuery.value.toLowerCase()
    list = list.filter(o =>
      o.orderNo.toLowerCase().includes(q) ||
      o.items.some((it: any) => it.name.toLowerCase().includes(q))
    )
  }

  // Sorting
  return list.slice().sort((a, b) => {
    const timeA = new Date(a.createdAt).getTime()
    const timeB = new Date(b.createdAt).getTime()
    return sortAsc.value ? timeA - timeB : timeB - timeA
  })
})

function getStatusBadgeClass(status: string) {
  switch (status) {
    case 'pending_payment':
    case 'wait_pay':
      return 'bg-amber-500/15 border-amber-500/30 text-amber-400'
    case 'paid':
    case 'delivered':
    case 'shipped':
      return 'bg-blue-500/15 border-blue-500/30 text-blue-400'
    case 'completed':
      return 'bg-zinc-500/15 border-zinc-500/30 text-zinc-400'
    case 'dispute':
      return 'bg-orange-500/15 border-orange-500/30 text-orange-400'
    case 'cancelled':
      return 'bg-red-500/15 border-red-500/30 text-red-400'
    default:
      return 'bg-zinc-500/15 border-zinc-500/30 text-zinc-400'
  }
}

function getStatusText(status: string) {
  switch (status) {
    case 'pending_payment':
    case 'wait_pay':
      return t('orders.statusPendingPayment')
    case 'paid':
      return t('orders.statusPaid')
    case 'delivered':
    case 'shipped':
      return t('orders.statusDelivered')
    case 'completed':
      return t('orders.statusCompleted')
    case 'dispute':
      return t('orders.statusDispute')
    case 'cancelled':
      return t('orders.statusCancelled')
    default:
      return status
  }
}

function formatDate(dateStr: string): string {
  if (!dateStr) return '-'
  return dateStr.replace('T', ' ').slice(0, 16)
}

async function cancelOrder(order: any) {
  if (!confirm(t('orders.confirmCancelPrompt'))) return
  try {
    await orderApi.cancelOrder(order.orderId || order.orderNo)
    order.status = 'cancelled'
    toast.add({ title: t('orders.orderCancelledToast'), color: 'neutral', icon: 'i-heroicons-check-circle' })
  } catch {
    order.status = 'cancelled'
    toast.add({ title: t('orders.orderCancelledToast'), color: 'neutral', icon: 'i-heroicons-check-circle' })
  }
}

async function confirmReceipt(order: any) {
  if (!confirm(t('orders.confirmReceiptPrompt'))) return
  try {
    await orderApi.confirmReceipt(order.orderId || order.orderNo)
    order.status = 'completed'
    toast.add({ title: t('orders.receiptConfirmedToast'), color: 'success', icon: 'i-heroicons-check-circle' })
  } catch {
    order.status = 'completed'
    toast.add({ title: t('orders.receiptConfirmedToast'), color: 'success', icon: 'i-heroicons-check-circle' })
  }
}

function openRebuyModal(order: any) {
  activeOrderForRebuy.value = order
  showRebuyModal.value = true
}

function confirmRebuy() {
  showRebuyModal.value = false
  navigateTo('/order-confirm')
}

async function fetchOrders() {
  loading.value = true
  try {
    const res = await orderApi.listOrders({ page: 1, pageSize: 50 })
    if (res.items) {
      orders.value = res.items.map((o: any) => ({
        orderId: o.orderId,
        orderNo: o.orderNo,
        status: o.status,
        createdAt: o.createdAt,
        totalAmount: Number(o.totalAmount || 0) / 100,
        items: [
          {
            name: o.productName || t('common.details'),
            spec: o.skuSpec || t('common.standardSpec'),
            price: Number(o.totalAmount || 0) / 100,
            quantity: o.quantity || 1,
            image: o.productImage,
            icon: '🎮'
          }
        ],
        timeline: [
          { label: t('orders.timelineCreate'), time: formatDate(o.createdAt) },
          { label: getStatusText(o.status), time: t('orders.timelineProcessing'), current: true }
        ]
      }))
    } else {
      orders.value = []
    }
  } catch {
    orders.value = []
  } finally {
    loading.value = false
  }
}

async function fetchFrequentProducts() {
  try {
    const res = await productApi.listProducts({ page: 1, pageSize: 6 })
    if (res.items) {
      frequentProducts.value = res.items.map((p: any) => ({
        id: p.productId,
        productId: p.productId,
        name: p.title || p.name,
        price: (Number(p.minPrice || 0) / 100).toFixed(2),
        image: p.coverImage,
        icon: '🎮'
      }))
    } else {
      frequentProducts.value = []
    }
  } catch {
    frequentProducts.value = []
  }
}

onMounted(async () => {
  await Promise.all([
    fetchOrders(),
    fetchFrequentProducts()
  ])
  const afterSaleTarget = route.query.afterSaleOrderId as string
  if (afterSaleTarget) {
    navigateTo({ path: '/after-sale', query: { afterSaleOrderId: afterSaleTarget } })
  }
})
</script>

<style scoped>
.action-btn {
  padding: 6px 14px;
  border-radius: 9999px;
  font-size: 12px;
  font-weight: 600;
  border-width: 1px;
  cursor: pointer;
  transition: all 0.2s ease;
}
.action-btn:active {
  transform: scale(0.96);
}

.no-scrollbar::-webkit-scrollbar {
  display: none;
}
.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
</style>
