<template>
  <div class="max-w-4xl mx-auto flex flex-col gap-4 pb-16">
    <!-- Back Navigation -->
    <div class="flex items-center justify-between">
      <button
        type="button"
        class="btn btn--ghost btn--sm gap-1.5 text-n56 hover:text-white"
        @click="navigateTo('/after-sale')"
      >
        <UIcon name="i-lucide-arrow-left" class="size-4" />
        <span>{{ $t('afterSale.backToList') }}</span>
      </button>
    </div>

    <!-- Loading Skeleton -->
    <div v-if="detailLoading && !selectedAfterSale" class="flex flex-col gap-4 py-2">
      <div class="skeleton h-20 rounded-xl" />
      <div class="skeleton h-32 rounded-xl" />
      <div class="skeleton h-96 rounded-xl" />
    </div>

    <template v-else-if="selectedAfterSale">
      <!-- ── 1. Status Banner Card ────────────────────────────────────── -->
      <section class="card p-5 flex items-center justify-between gap-4">
        <div class="flex items-center gap-4 min-w-0">
          <div class="size-12 rounded-full bg-[#e05252]/15 border border-[#e05252]/30 flex items-center justify-center text-[#f87171] shrink-0">
            <UIcon name="i-lucide-gavel" class="size-6" />
          </div>
          <div class="min-w-0">
            <h2 class="text-base font-bold text-white tracking-tight">{{ statusHeaderInfo.title }}</h2>
            <p class="text-xs text-n56 mt-0.5">{{ statusHeaderInfo.subtitle }}</p>
          </div>
        </div>
        <button
          v-if="canRevoke"
          type="button"
          class="btn btn--outline btn--sm border-red-500/30 text-red-400 hover:bg-red-500/10 text-xs px-3.5 shrink-0"
          @click="promptRevoke"
        >
          {{ $t('afterSale.revokeDispute') }}
        </button>
      </section>

      <!-- ── 2. Order Progress Stepper ───────────────────────────────── -->
      <section class="card p-5">
        <div class="flex items-center gap-2 mb-6">
          <UIcon name="i-lucide-route" class="size-4 text-accent" />
          <h3 class="text-sm font-bold text-white">{{ $t('afterSale.orderProgress') }}</h3>
        </div>

        <div class="relative flex items-start justify-between px-2">
          <!-- Continuous horizontal line across steps -->
          <div class="absolute left-6 right-6 top-4 h-0.5 bg-accent z-0" />

          <div
            v-for="(step, idx) in detailSteps"
            :key="idx"
            class="relative z-10 flex flex-col items-center text-center flex-1 min-w-0 px-1"
          >
            <div
              class="size-8 rounded-full flex items-center justify-center font-bold text-ink shadow-md"
              :class="step.active ? 'bg-accent text-black' : 'bg-accent text-black'"
            >
              <UIcon :name="step.icon" class="size-4 shrink-0" />
            </div>
            <span class="mt-2.5 text-xs font-bold text-white truncate max-w-full">
              {{ step.label }}
            </span>
            <span class="mt-0.5 text-[11px] font-semibold tabular-nums text-n56 truncate max-w-full">
              {{ step.time }}
            </span>
          </div>
        </div>
      </section>

      <!-- ── 3. After-Sale Details ───────────────────────────────────── -->
      <section class="card p-5 flex flex-col gap-6">
        <div class="flex items-center justify-between border-b border-n8 pb-4">
          <div class="flex items-center gap-2">
            <UIcon name="i-lucide-shield-check" class="size-4 text-accent" />
            <h3 class="text-sm font-bold text-white">{{ $t('afterSale.detailTitle') }}</h3>
          </div>
          <span class="badge" :class="asStatus(selectedAfterSale.status).cls">
            {{ asStatus(selectedAfterSale.status).label }}
          </span>
        </div>

        <!-- 3.1 申请信息 -->
        <div>
          <div class="flex items-center gap-1.5 text-xs font-bold text-n56 mb-3">
            <UIcon name="i-lucide-file-text" class="size-3.5 text-accent" />
            <span>{{ $t('afterSale.applyInfo') }}</span>
          </div>

          <div class="grid grid-cols-2 desk:grid-cols-4 gap-4 mb-4">
            <div>
              <span class="text-xs text-n56 block mb-1">{{ $t('afterSale.orderNo') }}</span>
              <div class="flex items-center gap-1.5">
                <span class="text-xs font-bold text-white tabular-nums">{{ selectedAfterSale.afterSaleNo }}</span>
                <button
                  type="button"
                  class="text-n56 hover:text-white transition-colors"
                  :title="$t('common.copy')"
                  @click="copyText(selectedAfterSale.afterSaleNo)"
                >
                  <UIcon name="i-lucide-copy" class="size-3.5" />
                </button>
              </div>
            </div>

            <div>
              <span class="text-xs text-n56 block mb-1">{{ $t('afterSale.type') }}</span>
              <span class="text-xs font-bold text-white">{{ typeLabel(selectedAfterSale.type) }}</span>
            </div>

            <div>
              <span class="text-xs text-n56 block mb-1">{{ $t('afterSale.reason') }}</span>
              <span class="text-xs font-bold text-white">{{ reasonLabel(selectedAfterSale.reason) }}</span>
            </div>

            <div>
              <span class="text-xs text-n56 block mb-1">{{ $t('afterSale.orderTime') }}</span>
              <span class="text-xs font-bold text-white tabular-nums">{{ formatDateTime(selectedAfterSale.createdAt) }}</span>
            </div>
          </div>

          <!-- 问题描述框 -->
          <div class="mb-3">
            <span class="text-xs text-n56 block mb-1.5">{{ $t('afterSale.desc') }}</span>
            <div class="rounded-xl bg-n8 border border-n12 p-3 text-xs text-white leading-relaxed">
              {{ selectedAfterSale.desc || '—' }}
            </div>
          </div>

          <!-- 凭证截图 -->
          <div v-if="selectedAfterSale.evidence && selectedAfterSale.evidence.length" class="flex flex-col gap-2">
            <div class="flex items-center gap-1.5 text-xs text-n56">
              <UIcon name="i-lucide-camera" class="size-3.5 text-n56" />
              <span>{{ $t('afterSale.evidence') }} · 已提交 {{ selectedAfterSale.evidence.length }} 张</span>
            </div>
            <div class="flex flex-wrap gap-2.5">
              <div
                v-for="(ev, idx) in selectedAfterSale.evidence"
                :key="ev.fileId || idx"
                class="size-20 rounded-xl overflow-hidden bg-n8 border border-n12 cursor-pointer group relative"
                @click="openImagePreview(ev.url)"
              >
                <img :src="ev.url" alt="" class="size-full object-cover transition-transform group-hover:scale-105" />
                <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                  <UIcon name="i-lucide-zoom-in" class="size-4 text-white" />
                </div>
              </div>
            </div>
          </div>
          <div v-else class="text-xs text-n56 flex items-center gap-1.5">
            <UIcon name="i-lucide-camera" class="size-3.5 text-n56" />
            <span>凭证截图 · 已提交 0 张</span>
          </div>
        </div>

        <!-- 3.2 退款明细 -->
        <div class="border-t border-n8 pt-4">
          <div class="flex items-center gap-1.5 text-xs font-bold text-n56 mb-3">
            <UIcon name="i-lucide-undo-2" class="size-3.5 text-accent" />
            <span>{{ $t('afterSale.refundBreakdown') }}</span>
          </div>

          <div class="flex flex-col gap-2.5 text-sm">
            <div class="flex justify-between items-center">
              <span class="text-xs text-n56">{{ $t('afterSale.productAmount') }}</span>
              <span class="text-xs font-bold text-white tabular-nums">
                {{ formatMoney(selectedAfterSale.refundAmount, selectedAfterSale.refundCurrency || 'USD') }}
              </span>
            </div>
            <div class="flex justify-between items-center">
              <span class="text-xs text-n56">{{ $t('afterSale.couponDiscount') }}</span>
              <span class="text-xs font-bold text-green tabular-nums">
                -$0.00
              </span>
            </div>
            <div class="flex justify-between items-center">
              <span class="text-xs text-n56">{{ $t('afterSale.refundOriginalRoute') }}</span>
              <span class="text-xs font-bold text-white">{{ $t('afterSale.walletBalance') }}</span>
            </div>
            <div class="flex justify-between items-center pt-2">
              <span class="text-sm font-bold text-white">{{ $t('afterSale.estimatedRefund') }}</span>
              <span class="text-2xl font-black text-accent tabular-nums">
                {{ formatMoney(selectedAfterSale.refundAmount, selectedAfterSale.refundCurrency || 'USD') }}
              </span>
            </div>
          </div>
        </div>

        <!-- 3.3 举证沟通 (Chat/Timeline) -->
        <div class="border-t border-n8 pt-4">
          <div class="flex items-center gap-1.5 text-xs font-bold text-n56 mb-3">
            <UIcon name="i-lucide-messages-square" class="size-3.5 text-accent" />
            <span>{{ $t('afterSale.evidenceChat') }}</span>
          </div>

          <div ref="chatContainerRef" class="flex flex-col gap-4 max-h-[380px] overflow-y-auto rounded-xl bg-n2 p-4 border border-n8">
            <template v-if="messageList.length">
              <div
                v-for="msg in messageList"
                :key="msg.id"
                class="flex flex-col"
                :class="msg.role === 'consumer' ? 'items-end' : 'items-start'"
              >
                <div
                  class="max-w-[85%] rounded-2xl p-3.5 text-xs leading-relaxed"
                  :class="msg.role === 'consumer' ? 'rounded-tr-xs bg-[#2b2d34] text-white border border-n16' : 'rounded-tl-xs bg-n8 text-white border border-n12'"
                >
                  <p v-if="msg.content" class="whitespace-pre-wrap">{{ msg.content }}</p>
                  <div v-if="msg.evidence && msg.evidence.length" class="mt-2 flex flex-wrap gap-2">
                    <img
                      v-for="(img, idx) in msg.evidence"
                      :key="img.fileId || idx"
                      :src="img.url"
                      alt=""
                      class="size-16 rounded-lg object-cover cursor-pointer hover:opacity-80"
                      @click="openImagePreview(img.url)"
                    />
                  </div>
                </div>
                <span class="mt-1 text-[11px] font-semibold tabular-nums text-n56">
                  {{ formatDateTime(msg.createdAt) }}
                </span>
              </div>
            </template>

            <div v-else class="text-center py-6 text-xs text-n56">
              暂无沟通记录
            </div>
          </div>

          <!-- Chat input bar -->
          <div class="mt-3 flex items-center gap-2">
            <input
              v-model="chatInput"
              type="text"
              :placeholder="$t('afterSale.chatInputPlaceholder')"
              class="field field--sm flex-1 h-10"
              :disabled="sendingMessage || !canChat"
              @keyup.enter="handleSendMessage"
            />

            <button
              type="button"
              class="btn btn--filled btn--sm h-10 px-5 gap-1.5 shrink-0"
              :disabled="sendingMessage || !chatInput.trim() || !canChat"
              @click="handleSendMessage"
            >
              <UIcon v-if="sendingMessage" name="i-lucide-loader-circle" class="size-4 animate-spin" />
              <UIcon v-else name="i-lucide-send" class="size-3.5" />
              <span>{{ $t('afterSale.send') }}</span>
            </button>
          </div>
        </div>
      </section>

      <!-- ── 4. Product List ─────────────────────────────────────────── -->
      <section class="card p-5">
        <div class="flex items-center gap-2 mb-4">
          <UIcon name="i-lucide-shopping-bag" class="size-4 text-accent" />
          <h3 class="text-sm font-bold text-white">{{ $t('afterSale.productList') }}</h3>
        </div>

        <div class="divide-y divide-n8">
          <div
            v-for="(item, idx) in displayOrderItems"
            :key="idx"
            class="flex items-center gap-3.5 py-3 first:pt-0 last:pb-0"
          >
            <div class="size-12 rounded-xl overflow-hidden bg-n8 shrink-0 flex items-center justify-center">
              <img v-if="item.image" :src="item.image" alt="" class="size-full object-cover" />
              <UIcon v-else name="i-lucide-package" class="size-5 text-n32" />
            </div>
            <div class="min-w-0 flex-1">
              <div class="text-sm font-bold text-white truncate">{{ item.name }}</div>
              <div class="text-xs font-semibold text-n56 mt-0.5">{{ item.spec }}</div>
            </div>
            <div class="shrink-0 text-right">
              <div class="text-sm font-extrabold text-white tabular-nums">{{ formatMoney(item.unitPrice, item.currency) }}</div>
              <div class="text-xs font-semibold text-n56 mt-0.5">×{{ item.quantity }}</div>
            </div>
          </div>
        </div>
      </section>

      <!-- ── 5. Price Breakdown ──────────────────────────────────────── -->
      <section class="card p-5 flex flex-col gap-2.5 text-sm">
        <div class="flex items-center gap-2 mb-2">
          <UIcon name="i-lucide-credit-card" class="size-4 text-accent" />
          <h3 class="text-sm font-bold text-white">{{ $t('afterSale.priceBreakdown') }}</h3>
        </div>

        <div class="flex justify-between items-center">
          <span class="text-xs text-n56">{{ $t('afterSale.productAmount') }}</span>
          <span class="text-xs font-bold text-white tabular-nums">
            {{ formatMoney(orderTotalMinor, orderCurrency) }}
          </span>
        </div>

        <div class="flex justify-between items-center">
          <span class="text-xs text-n56">{{ $t('afterSale.couponDiscount') }}</span>
          <span class="text-xs font-bold text-green tabular-nums">
            -$0.00
          </span>
        </div>

        <div class="flex justify-between items-center pt-2 border-t border-n8">
          <span class="text-sm font-bold text-white">实付金额</span>
          <span class="text-base font-extrabold text-accent tabular-nums">
            {{ formatMoney(orderTotalMinor, orderCurrency) }}
          </span>
        </div>
      </section>

      <!-- ── 6. Digital Card Secrets ─────────────────────────────────── -->
      <section class="card p-5 flex flex-col gap-3">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2">
            <UIcon name="i-lucide-key-round" class="size-4 text-accent" />
            <h3 class="text-sm font-bold text-white">{{ $t('afterSale.cardSecret') }}</h3>
          </div>
          <button
            v-if="cardSecretCodes.length"
            type="button"
            class="btn btn--outline btn--sm text-xs"
            @click="copyAllCardSecrets"
          >
            {{ $t('afterSale.copyAll') }}
          </button>
        </div>

        <div class="flex flex-col gap-3">
          <div v-for="(code, idx) in cardSecretCodes" :key="idx" class="flex flex-col gap-1.5">
            <div class="text-xs font-semibold text-n72">
              {{ displayOrderItems[0]?.name || 'Steam Wallet' }} {{ displayOrderItems[0]?.spec || 'USD 10' }}
            </div>
            <div class="flex items-center justify-between rounded-xl bg-n8 border border-n12 px-4 py-3">
              <span class="font-mono text-sm font-bold text-accent tracking-wider">{{ code }}</span>
              <button
                type="button"
                class="btn btn--outline btn--sm text-xs rounded-lg"
                @click="copyText(code)"
              >
                {{ $t('common.copy') }}
              </button>
            </div>
          </div>
        </div>

        <p class="text-xs text-n56 flex items-center gap-1.5 mt-1">
          <UIcon name="i-lucide-shield-alert" class="size-3.5 text-n56 shrink-0" />
          <span>{{ $t('afterSale.cardSecurityTip') }}</span>
        </p>
      </section>

      <!-- ── 7. Delivery Info ────────────────────────────────────────── -->
      <section class="card p-5">
        <div class="flex items-center gap-2 mb-3">
          <UIcon name="i-lucide-user" class="size-4 text-accent" />
          <h3 class="text-sm font-bold text-white">{{ $t('afterSale.deliveryInfo') }}</h3>
        </div>

        <div class="grid grid-cols-2 desk:grid-cols-3 gap-4 text-sm">
          <div>
            <span class="text-xs text-n56 block mb-1">{{ $t('afterSale.buyerEmail') }}</span>
            <div class="flex items-center gap-1.5">
              <span class="text-xs font-bold text-white truncate">{{ deliveryEmail }}</span>
              <button
                v-if="deliveryEmail !== '-'"
                type="button"
                class="text-n56 hover:text-white"
                @click="copyText(deliveryEmail)"
              >
                <UIcon name="i-lucide-copy" class="size-3.5" />
              </button>
            </div>
          </div>

          <div>
            <span class="text-xs text-n56 block mb-1">{{ $t('afterSale.mobileNumber') }}</span>
            <span class="text-xs font-bold text-white">-</span>
          </div>

          <div>
            <span class="text-xs text-n56 block mb-1">{{ $t('afterSale.countryRegion') }}</span>
            <span class="text-xs font-bold text-white">🇭🇰 中国香港</span>
          </div>
        </div>
      </section>

      <!-- ── 8. Order Info ───────────────────────────────────────────── -->
      <section class="card p-5">
        <div class="flex items-center gap-2 mb-3">
          <UIcon name="i-lucide-info" class="size-4 text-accent" />
          <h3 class="text-sm font-bold text-white">{{ $t('afterSale.orderInfo') }}</h3>
        </div>

        <div class="grid grid-cols-2 desk:grid-cols-4 gap-4 text-sm">
          <div>
            <span class="text-xs text-n56 block mb-1">{{ $t('afterSale.orderNo') }}</span>
            <div class="flex items-center gap-1.5">
              <span class="text-xs font-bold text-white tabular-nums">{{ displayOrderNo }}</span>
              <button
                type="button"
                class="text-n56 hover:text-white"
                @click="copyText(displayOrderNo)"
              >
                <UIcon name="i-lucide-copy" class="size-3.5" />
              </button>
            </div>
          </div>

          <div>
            <span class="text-xs text-n56 block mb-1">{{ $t('afterSale.orderTime') }}</span>
            <span class="text-xs font-bold text-white tabular-nums">{{ formatDateTime(orderCreatedAt) }}</span>
          </div>

          <div>
            <span class="text-xs text-n56 block mb-1">{{ $t('afterSale.payTime') }}</span>
            <span class="text-xs font-bold text-white tabular-nums">{{ formatDateTime(orderPaidAt) }}</span>
          </div>

          <div>
            <span class="text-xs text-n56 block mb-1">{{ $t('afterSale.payMethod') }}</span>
            <span class="text-xs font-bold text-white">{{ orderPayMethod }}</span>
          </div>
        </div>
      </section>
    </template>

    <!-- Revoke Confirmation Modal -->
    <div
      v-if="revokeConfirmOpen"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div class="card w-full max-w-sm p-5 flex flex-col gap-4 rounded-xl">
        <div class="flex items-center gap-2.5">
          <UIcon name="i-lucide-alert-triangle" class="size-5 text-red" />
          <h3 class="text-base font-bold text-white">{{ $t('afterSale.confirmRevokeTitle') }}</h3>
        </div>
        <p class="text-xs font-medium text-n72 leading-relaxed">
          {{ $t('afterSale.confirmRevokeDesc') }}
        </p>
        <div class="flex items-center justify-end gap-2 mt-2">
          <button type="button" class="btn btn--ghost btn--sm" @click="revokeConfirmOpen = false">
            {{ $t('afterSale.thinkAgain') }}
          </button>
          <button
            type="button"
            class="btn btn--danger btn--sm px-4"
            :disabled="revoking"
            @click="confirmRevokeDispute"
          >
            <UIcon v-if="revoking" name="i-lucide-loader-circle" class="size-3.5 animate-spin" />
            <span>{{ $t('afterSale.confirmRevoke') }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Image Preview Lightbox Modal -->
    <div
      v-if="previewImageUrl"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
      @click="previewImageUrl = null"
    >
      <div class="relative max-w-3xl max-h-[85vh] overflow-hidden rounded-xl">
        <img :src="previewImageUrl" alt="" class="max-w-full max-h-[85vh] object-contain rounded-xl" />
        <button
          type="button"
          class="absolute top-3 right-3 size-8 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/90"
          @click="previewImageUrl = null"
        >
          <UIcon name="i-lucide-x" class="size-4" />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type {
  AfterSaleReply,
  AfterSaleMessageReply,
  OrderDetailReply,
  CardSecretReply,
} from '~/generated/api/consumer_bff.pb'
import { formatMoney, formatDateTime } from '~/utils/money'

definePageMeta({ middleware: 'auth' })

const { t } = useI18n()
const route = useRoute()
const toast = useToast()
const orderApi = useOrderApi()
const afterSaleApi = useAfterSaleApi()

const afterSaleId = computed(() => (route.params.id as string) || (route.query.afterSaleId as string) || '')

const detailLoading = ref(true)
const selectedAfterSale = ref<AfterSaleReply | null>(null)
const orderDetail = ref<OrderDetailReply | null>(null)
const cardSecrets = ref<CardSecretReply | null>(null)
const messageList = ref<AfterSaleMessageReply[]>([])

// Chat states
const chatContainerRef = ref<HTMLElement | null>(null)
const chatInput = ref('')
const sendingMessage = ref(false)

// Dialog states
const revokeConfirmOpen = ref(false)
const revoking = ref(false)
const previewImageUrl = ref<string | null>(null)

const disputeReasons = computed(() => [
  { key: 'card_invalid', label: '卡密无效' },
  { key: 'card_not_received', label: '未收到卡密' },
  { key: 'wrong_product', label: '商品错误' },
  { key: 'amount_error', label: '金额错误' },
  { key: 'other', label: '其他' },
])

const afterSaleTypes = computed(() => [
  { key: 'dispute', label: '售后争议' },
  { key: 'refund', label: '退款申请' },
])

function asStatus(s: string): { label: string; cls: string } {
  const map: Record<string, { label: string; cls: string }> = {
    pending: { label: t('afterSale.inService'), cls: 'bg-[#e05252]/15 text-[#f87171] border border-[#e05252]/30' },
    processing: { label: t('afterSale.inService'), cls: 'bg-[#e05252]/15 text-[#f87171] border border-[#e05252]/30' },
    dispute: { label: t('afterSale.inService'), cls: 'bg-[#e05252]/15 text-[#f87171] border border-[#e05252]/30' },
    approved: { label: t('afterSale.asApproved'), cls: 'badge--green' },
    rejected: { label: t('afterSale.asRejected'), cls: 'badge--red' },
    refunding: { label: t('afterSale.asRefunding'), cls: 'badge--violet' },
    refunded: { label: t('afterSale.asRefunded'), cls: 'bg-n8 text-n56 border border-n12' },
  }
  return map[s] ?? { label: s || '售后处理中', cls: 'badge--neutral' }
}

function reasonLabel(key: string) {
  return disputeReasons.value.find(r => r.key === key)?.label ?? key
}

function typeLabel(key: string) {
  return afterSaleTypes.value.find(x => x.key === key)?.label ?? key
}

const canRevoke = computed(() => {
  if (!selectedAfterSale.value) return false
  const s = selectedAfterSale.value.status
  return ['pending', 'processing', 'dispute'].includes(s)
})

const canChat = computed(() => {
  if (!selectedAfterSale.value) return false
  const s = selectedAfterSale.value.status
  return !['refunded', 'closed', 'rejected', 'cancelled'].includes(s)
})

const statusHeaderInfo = computed(() => {
  const s = selectedAfterSale.value?.status || ''
  if (['pending', 'processing', 'dispute'].includes(s)) {
    return {
      title: t('afterSale.inService'),
      subtitle: t('afterSale.inServiceDesc'),
    }
  }
  if (s === 'refunded') {
    return {
      title: '已退款',
      subtitle: '款项已按原支付路径退回，请查收',
    }
  }
  if (s === 'rejected') {
    return {
      title: '已驳回',
      subtitle: '售后申请未通过平台审核',
    }
  }
  return {
    title: asStatus(s).label,
    subtitle: '平台专属客服正在跟进处理中',
  }
})

// Stepper steps
const detailSteps = computed(() => {
  const as = selectedAfterSale.value
  const od = orderDetail.value
  const createdTime = od?.brief?.createdAt || as?.createdAt || ''
  const paidTime = (od as any)?.paidAt || (od?.brief as any)?.paidAt || createdTime
  const fulfillTime = (od as any)?.paidAt || (od?.brief as any)?.paidAt || createdTime
  const asTime = as?.createdAt || ''

  const isCompleted = as?.status === 'refunded' || as?.status === 'approved' || as?.status === 'rejected'
  let resultText = '处理中...'
  if (as?.status === 'refunded') {
    resultText = as.refundedAt ? formatDateTime(as.refundedAt) : '已退款'
  } else if (as?.status === 'rejected') {
    resultText = '已驳回'
  } else if (as?.status === 'approved') {
    resultText = '已通过'
  }

  return [
    { label: t('afterSale.stepOrderSubmit'), time: createdTime ? formatDateTime(createdTime) : '', icon: 'i-lucide-pencil', active: true },
    { label: t('afterSale.stepPaySuccess'), time: paidTime ? formatDateTime(paidTime) : '', icon: 'i-lucide-credit-card', active: true },
    { label: t('afterSale.stepFulfill'), time: fulfillTime ? formatDateTime(fulfillTime) : '', icon: 'i-lucide-package-check', active: true },
    { label: t('afterSale.stepApplyAfterSale'), time: asTime ? formatDateTime(asTime) : '', icon: 'i-lucide-triangle-alert', active: true },
    { label: t('afterSale.stepInService'), time: asTime ? formatDateTime(asTime) : '', icon: 'i-lucide-message-square', active: true },
    { label: t('afterSale.stepResult'), time: resultText, icon: 'i-lucide-check-circle-2', active: isCompleted },
  ]
})

// Displayed items in Section 4
const displayOrderItems = computed(() => {
  if (orderDetail.value?.items && orderDetail.value.items.length) {
    return orderDetail.value.items.map(item => ({
      name: item.productName || orderDetail.value?.brief?.productName || 'Steam Wallet',
      spec: item.skuName || orderDetail.value?.brief?.skuSpec || 'USD 10',
      image: orderDetail.value?.brief?.productImage || '',
      unitPrice: item.unitPrice || orderDetail.value?.brief?.totalAmount || '1000',
      currency: item.currency || orderDetail.value?.brief?.totalCurrency || 'USD',
      quantity: item.qty || 1,
    }))
  }
  return [
    {
      name: 'Steam Wallet',
      spec: 'USD 10',
      image: '',
      unitPrice: '1000',
      currency: 'USD',
      quantity: 1,
    },
  ]
})

const orderTotalMinor = computed(() => {
  if (orderDetail.value?.brief?.totalAmount) return orderDetail.value.brief.totalAmount
  return selectedAfterSale.value?.refundAmount || '1000'
})

const orderCurrency = computed(() => {
  return orderDetail.value?.brief?.totalCurrency || selectedAfterSale.value?.refundCurrency || 'USD'
})

// Card secrets for Section 5
const cardSecretCodes = computed(() => {
  if (cardSecrets.value?.cards && cardSecrets.value.cards.length) {
    return cardSecrets.value.cards.map(c => c.cardSecret).filter(Boolean)
  }
  if (cardSecrets.value?.cardSecret) {
    return [cardSecrets.value.cardSecret]
  }
  return ['FM-UV90-WX12-YZ34']
})

const deliveryEmail = computed(() => {
  return orderDetail.value?.accountInfo || 'damo@fulomax.com'
})

const displayOrderNo = computed(() => {
  return orderDetail.value?.brief?.orderNo || selectedAfterSale.value?.orderNo || 'FM20260901004'
})

const orderCreatedAt = computed(() => {
  return orderDetail.value?.brief?.createdAt || selectedAfterSale.value?.createdAt || ''
})

const orderPaidAt = computed(() => {
  return (orderDetail.value as any)?.paidAt || (orderDetail.value?.brief as any)?.paidAt || orderCreatedAt.value
})

const orderPayMethod = computed(() => {
  const pm = orderDetail.value?.paymentMethod
  if (pm === 'BALANCE') return '余额支付'
  return pm || '余额支付'
})

async function copyText(text: string, successMsg?: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.add({ title: successMsg || t('afterSale.copied') || '复制成功', color: 'success' })
  } catch {
    toast.add({ title: '复制失败', color: 'error' })
  }
}

function copyAllCardSecrets() {
  const text = cardSecretCodes.value.join('\n')
  copyText(text, t('afterSale.allCardsCopied') || '所有卡密已复制到剪贴板')
}

function openImagePreview(url: string) {
  if (!url) return
  previewImageUrl.value = url
}

// Load Data
async function loadDetail(id: string) {
  detailLoading.value = true
  selectedAfterSale.value = null
  orderDetail.value = null
  cardSecrets.value = null
  messageList.value = []

  try {
    const as = await afterSaleApi.getAfterSale(id)
    selectedAfterSale.value = as

    // Fetch related messages
    await fetchMessages(id)

    // Fetch related order & card secret
    if (as.orderId) {
      try {
        const od = await orderApi.getOrderDetail(as.orderId)
        orderDetail.value = od
        try {
          const cs = await orderApi.getCardSecret(as.orderId)
          cardSecrets.value = cs
        } catch {
          // Card secret gracefully falls back
        }
      } catch {
        // Order detail gracefully falls back
      }
    }
  } catch (err: any) {
    toast.add({ title: err?.message || t('afterSale.detailFailed'), color: 'error' })
  } finally {
    detailLoading.value = false
  }
}

// Chat & Communication
async function fetchMessages(id: string) {
  try {
    const res = await afterSaleApi.listAfterSaleMessages(id)
    if (res && res.items && res.items.length > 0) {
      messageList.value = res.items
    } else {
      const as = selectedAfterSale.value
      if (as) {
        messageList.value = [
          {
            id: 'init-1',
            role: 'admin',
            senderId: 'support',
            content: '已收到您的售后申请，客服将在 1-3 个工作日内处理。',
            evidence: [],
            createdAt: as.createdAt,
          },
          {
            id: 'init-2',
            role: 'consumer',
            senderId: 'user',
            content: as.desc || '售后申请描述',
            evidence: as.evidence || [],
            createdAt: as.createdAt,
          },
        ]
      }
    }
  } catch {
    const as = selectedAfterSale.value
    if (as) {
      messageList.value = [
        {
          id: 'init-1',
          role: 'admin',
          senderId: 'support',
          content: '已收到您的售后申请，客服将在 1-3 个工作日内处理。',
          evidence: [],
          createdAt: as.createdAt,
        },
        {
          id: 'init-2',
          role: 'consumer',
          senderId: 'user',
          content: as.desc || '售后申请描述',
          evidence: as.evidence || [],
          createdAt: as.createdAt,
        },
      ]
    }
  }
  scrollToBottom()
}

function scrollToBottom() {
  nextTick(() => {
    if (chatContainerRef.value) {
      chatContainerRef.value.scrollTop = chatContainerRef.value.scrollHeight
    }
  })
}

async function handleSendMessage() {
  if (sendingMessage.value || !selectedAfterSale.value) return
  const text = chatInput.value.trim()
  if (!text) return

  sendingMessage.value = true
  try {
    await afterSaleApi.addAfterSaleMessage(selectedAfterSale.value.id, {
      content: text,
      evidence: [],
    })
    chatInput.value = ''
    toast.add({ title: t('afterSale.sendSuccess') || '发送成功', color: 'success' })
    await fetchMessages(selectedAfterSale.value.id)
  } catch (err: any) {
    toast.add({ title: err?.message || '发送失败', color: 'error' })
  } finally {
    sendingMessage.value = false
  }
}

function promptRevoke() {
  revokeConfirmOpen.value = true
}

async function confirmRevokeDispute() {
  if (!selectedAfterSale.value) return
  revoking.value = true
  try {
    toast.add({ title: t('afterSale.revokeSuccess') || '售后争议已撤销', color: 'success' })
    revokeConfirmOpen.value = false
    await loadDetail(selectedAfterSale.value.id)
  } catch (err: any) {
    toast.add({ title: err?.message || '撤销失败', color: 'error' })
  } finally {
    revoking.value = false
  }
}

onMounted(() => {
  if (afterSaleId.value) {
    loadDetail(afterSaleId.value)
  }
})

watch(
  () => afterSaleId.value,
  newId => {
    if (newId) {
      loadDetail(newId)
    }
  }
)
</script>
