<template>
  <div>
    <MarketPageHead
      :title="$t('afterSale.detailTitle')"
      :subtitle="afterSale?.afterSaleNo"
      parent="/after-sale"
      :parent-label="$t('afterSale.serviceTitle')"
    >
      <template #right>
        <span v-if="afterSale" class="badge" :class="statusBadgeClass">{{ statusText }}</span>
      </template>
    </MarketPageHead>

    <div v-if="loading" class="grid gap-4 desk:grid-cols-[minmax(0,1fr)_360px]">
      <div class="flex flex-col gap-4">
        <div class="skeleton h-24 rounded-lg" />
        <div class="skeleton h-96 rounded-lg" />
      </div>
      <div class="skeleton h-72 rounded-lg" />
    </div>

    <div v-else-if="afterSale" class="grid grid-cols-[minmax(0,1fr)] gap-4 desk:grid-cols-[minmax(0,1fr)_360px] desk:items-start">
      <div class="flex flex-col gap-4">
        <!-- 状态 -->
        <section class="card overflow-hidden">
          <div class="flex items-start gap-3 p-5" style="background: var(--mk-grad-soft)">
            <span class="mk-grad-badge h-10 w-10">
              <UIcon name="i-lucide-shield-check" style="width: 20px; height: 20px" />
            </span>
            <div class="min-w-0 flex-1">
              <div class="text-lg font-semibold leading-7 text-fg">{{ statusText }}</div>
              <p class="mt-0.5 text-sm leading-[22px] text-n72">{{ statusDesc }}</p>
            </div>
          </div>
          <div v-if="rejectReason || approveRemark" class="flex flex-col gap-2 border-t border-n8 p-4">
            <div v-if="rejectReason" class="mk-alert mk-alert--error">
              <UIcon name="i-lucide-circle-x" />
              <span>{{ $t('afterSale.rejectReason', { reason: rejectReason }) }}</span>
            </div>
            <div v-if="approveRemark" class="mk-alert mk-alert--info">
              <UIcon name="i-lucide-store" />
              <span>{{ $t('afterSale.storeRemark', { remark: approveRemark }) }}</span>
            </div>
          </div>
        </section>

        <!-- 举证沟通 -->
        <section class="card p-5">
          <div class="mb-3 flex items-center gap-2">
            <UIcon name="i-lucide-messages-square" class="text-accent" style="width: 18px; height: 18px" />
            <h3 class="text-base font-semibold text-fg">{{ $t('afterSale.evidenceChat') }}</h3>
          </div>
          <!-- 举证截止即商家审核截止：只在待审核时提示；审核后仍可沟通，但不再提示补充证据 -->
          <div v-if="afterSale.evidenceDueAt && afterSale.status === 'pending'" class="mk-alert mk-alert--warn mb-3">
            <UIcon name="i-lucide-clock-3" />
            <span>{{ $t('afterSale.evidenceDeadlineHint', { time: formatDateTime(afterSale.evidenceDueAt) }) }}</span>
          </div>

          <div class="flex max-h-[420px] flex-col gap-4 overflow-y-auto rounded-lg bg-n4 p-4 ring-1 ring-inset ring-n8">
            <template v-if="messages.length">
              <div
                v-for="msg in messages"
                :key="msg.id"
                class="flex flex-col"
                :class="msg.role === 'consumer' ? 'items-end' : 'items-start'"
              >
                <span class="mb-1 text-xs" :class="msg.role === 'consumer' ? 'text-n56' : 'font-medium text-accent-pressed'">
                  {{ senderLabel(msg.role) }}
                </span>
                <div
                  class="max-w-[85%] rounded-xl p-3 text-sm leading-[22px]"
                  :class="msg.role === 'consumer' ? 'rounded-tr-sm text-white' : 'rounded-tl-sm bg-white text-fg ring-1 ring-inset ring-n8'"
                  :style="msg.role === 'consumer' ? 'background: var(--mk-grad); color: var(--mk-on-brand)' : ''"
                >
                  <p v-if="msg.content" class="whitespace-pre-wrap break-words">{{ msg.content }}</p>
                  <div v-if="msg.evidence?.length" class="mt-2 flex flex-wrap gap-2">
                    <button
                      v-for="(img, idx) in msg.evidence"
                      :key="img.fileId || idx"
                      type="button"
                      class="size-16 overflow-hidden rounded-md bg-white"
                      @click="openImagePreview(img.url)"
                    >
                      <img :src="img.url" alt="" class="size-full object-cover hover:opacity-80" />
                    </button>
                  </div>
                </div>
                <span class="mt-1 text-[11px] tabular-nums text-n56">{{ formatDateTime(msg.createdAt) }}</span>
              </div>
            </template>
            <div v-else class="py-6 text-center text-[13px] text-n56">{{ $t('afterSale.noMessages') }}</div>
          </div>

          <div v-if="canChat" class="mt-3 flex items-center gap-2">
            <input
              v-model="chatInput"
              type="text"
              maxlength="500"
              :placeholder="$t('afterSale.chatInputPlaceholder')"
              class="field h-11 min-w-0 flex-1 rounded-lg desk:h-10"
              :disabled="sendingMessage"
              @keyup.enter="handleSendMessage"
            />
            <button
              type="button"
              class="btn btn--filled btn--md h-11 shrink-0 rounded-lg desk:h-10"
              :disabled="sendingMessage || !chatInput.trim()"
              @click="handleSendMessage"
            >
              <UIcon v-if="sendingMessage" name="i-lucide-loader-circle" class="size-4 animate-spin" />
              <UIcon v-else name="i-lucide-send" class="size-4" />
              {{ $t('afterSale.send') }}
            </button>
          </div>
          <p v-else class="mt-3 text-[13px] text-n56">{{ $t('afterSale.chatClosed') }}</p>
        </section>
      </div>

      <div class="flex flex-col gap-4">
        <!-- 申请信息 -->
        <section class="card p-5 text-sm">
          <h3 class="mb-3 text-base font-semibold text-fg">{{ $t('afterSale.applyInfo') }}</h3>
          <dl class="flex flex-col gap-2.5">
            <div class="flex items-center justify-between gap-3">
              <dt class="shrink-0 text-n56">{{ $t('afterSale.afterSaleNo') }}</dt>
              <dd class="min-w-0">
                <button type="button" class="flex min-w-0 items-center gap-1.5 font-medium tabular-nums text-fg" @click="copyText(afterSale.afterSaleNo)">
                  <span class="truncate">{{ afterSale.afterSaleNo }}</span>
                  <UIcon name="i-lucide-copy" class="shrink-0 text-n56" style="width: 14px; height: 14px" />
                </button>
              </dd>
            </div>
            <div class="flex items-center justify-between gap-3">
              <dt class="shrink-0 text-n56">{{ $t('afterSale.orderNo') }}</dt>
              <dd class="min-w-0">
                <button type="button" class="flex min-w-0 items-center gap-0.5 font-medium tabular-nums text-fg hover:text-accent" @click="openOrder">
                  <span class="truncate">{{ afterSale.orderNo }}</span>
                  <UIcon name="i-lucide-chevron-right" class="shrink-0" style="width: 16px; height: 16px" />
                </button>
              </dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="shrink-0 text-n56">{{ $t('afterSale.type') }}</dt>
              <dd class="text-right font-medium text-fg">{{ typeText }}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="shrink-0 text-n56">{{ $t('afterSale.reason') }}</dt>
              <dd class="text-right font-medium text-fg">{{ reasonText }}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="shrink-0 text-n56">{{ $t('afterSale.appliedAt') }}</dt>
              <dd class="font-medium tabular-nums text-fg">{{ formatDateTime(afterSale.createdAt) }}</dd>
            </div>
            <div v-if="afterSale.reviewDueAt" class="flex justify-between gap-3">
              <dt class="shrink-0 text-n56">{{ $t('afterSale.reviewDueAt') }}</dt>
              <dd class="font-medium tabular-nums text-fg">{{ formatDateTime(afterSale.reviewDueAt) }}</dd>
            </div>
            <div v-if="afterSale.refundNo" class="flex justify-between gap-3">
              <dt class="shrink-0 text-n56">{{ $t('afterSale.refundNo') }}</dt>
              <dd class="truncate font-medium tabular-nums text-fg">{{ afterSale.refundNo }}</dd>
            </div>
            <div v-if="afterSale.refundedAt" class="flex justify-between gap-3">
              <dt class="shrink-0 text-n56">{{ $t('afterSale.refundedAt') }}</dt>
              <dd class="font-medium tabular-nums text-fg">{{ formatDateTime(afterSale.refundedAt) }}</dd>
            </div>
          </dl>

          <div class="mt-3 flex items-center justify-between gap-3 border-t border-n8 pt-3">
            <span class="shrink-0 text-n56">{{ $t('afterSale.refundAmount') }}</span>
            <span class="mk-price mk-grad-text text-xl">
              {{ formatMoney(afterSale.refundAmount, afterSale.refundCurrency || 'USD') }}
            </span>
          </div>

          <div class="mt-4">
            <span class="mb-1.5 block text-n56">{{ $t('afterSale.desc') }}</span>
            <div class="whitespace-pre-wrap break-words rounded-lg bg-n4 p-3 leading-[22px] text-fg">{{ afterSale.desc || '—' }}</div>
          </div>
          <div v-if="afterSale.evidence?.length" class="mt-4">
            <span class="mb-1.5 block text-n56">{{ $t('afterSale.evidence') }}</span>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="(ev, idx) in afterSale.evidence"
                :key="ev.fileId || idx"
                type="button"
                class="size-16 overflow-hidden rounded-md ring-1 ring-inset ring-n8"
                @click="openImagePreview(ev.url)"
              >
                <img :src="ev.url" alt="" class="size-full object-cover hover:opacity-80" />
              </button>
            </div>
          </div>
        </section>

        <!-- 处理时间线 -->
        <section class="card p-5">
          <h3 class="mb-4 text-base font-semibold text-fg">{{ $t('afterSale.timeline') }}</h3>
          <ol v-if="afterSale.timeline?.length" class="flex flex-col gap-4">
            <li v-for="(e, idx) in afterSale.timeline" :key="idx" class="flex gap-3">
              <span class="mt-2 size-2 shrink-0 rounded-full" :class="idx === afterSale.timeline.length - 1 ? 'bg-accent' : 'bg-n20'" />
              <div class="min-w-0 flex-1">
                <div class="text-sm font-medium leading-[22px] text-fg">{{ eventLabel(e) }}</div>
                <div class="mt-0.5 text-xs text-n56">
                  {{ operatorLabel(e.operator) }} · <span class="tabular-nums">{{ formatDateTime(e.occurredAt) }}</span>
                </div>
                <div v-if="e.event === 'AFTER_SALE_REJECTED' && e.description" class="mt-1 text-xs text-red">
                  {{ $t('afterSale.rejectReason', { reason: e.description }) }}
                </div>
                <div v-if="e.event === 'AFTER_SALE_APPROVED' && e.description" class="mt-1 text-xs text-n72">
                  {{ $t('afterSale.storeRemark', { remark: e.description }) }}
                </div>
              </div>
            </li>
          </ol>
          <p v-else class="text-[13px] text-n56">{{ $t('afterSale.noTimeline') }}</p>
        </section>
      </div>
    </div>

    <div
      v-if="previewImageUrl"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
      @click="previewImageUrl = null"
    >
      <img :src="previewImageUrl" alt="" class="max-h-[85vh] max-w-full rounded-lg object-contain" />
    </div>
  </div>
</template>

<script setup lang="ts">
import type { AfterSaleDetailPageVM } from '~/composables/useAfterSaleDetailPage'
import { formatDateTime, formatMoney } from '~/utils/money'
import MarketPageHead from '../components/MarketPageHead.vue'

const props = defineProps<{ vm: AfterSaleDetailPageVM }>()
const {
  afterSale, loading, messages, chatInput, sendingMessage, previewImageUrl,
  statusText, statusBadgeClass, statusDesc, canChat, rejectReason, approveRemark, typeText, reasonText,
  eventLabel, operatorLabel, senderLabel, openImagePreview, openOrder, copyText, handleSendMessage,
} = toRefs(props.vm)
</script>
