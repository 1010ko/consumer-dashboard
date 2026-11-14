<template>
  <div>
    <ArcadePageHead :title="$t('afterSale.detailTitle')" :subtitle="afterSale?.afterSaleNo" back="/after-sale">
      <template #right>
        <span v-if="afterSale" class="badge" :class="statusBadgeClass">{{ statusText }}</span>
      </template>
    </ArcadePageHead>

    <div v-if="loading" class="grid gap-4 desk:grid-cols-[1fr_380px]">
      <div class="flex flex-col gap-4">
        <div class="ac-panel h-24 animate-pulse" />
        <div class="ac-panel h-96 animate-pulse" />
      </div>
      <div class="ac-panel h-72 animate-pulse" />
    </div>

    <div v-else-if="afterSale" class="grid grid-cols-[minmax(0,1fr)] gap-4 desk:grid-cols-[minmax(0,1fr)_380px] desk:items-start">
      <div class="flex flex-col gap-4">
        <!-- 状态 -->
        <section class="ac-panel p-5">
          <div class="flex items-start gap-3">
            <span class="ac-status ac-status--brand h-11 w-11">
              <UIcon name="i-lucide-shield-check" style="width: 22px; height: 22px" />
            </span>
            <div class="min-w-0 flex-1">
              <div class="text-lg font-bold leading-7">{{ statusText }}</div>
              <p class="ac-muted mt-0.5 text-sm">{{ statusDesc }}</p>
            </div>
          </div>
          <div v-if="rejectReason" class="ac-alert ac-alert--error mt-4">
            <UIcon name="i-lucide-circle-x" />
            <span>{{ $t('afterSale.rejectReason', { reason: rejectReason }) }}</span>
          </div>
          <div v-if="approveRemark" class="ac-alert ac-alert--info mt-4">
            <UIcon name="i-lucide-message-square-text" />
            <span>{{ $t('afterSale.storeRemark', { remark: approveRemark }) }}</span>
          </div>
        </section>

        <!-- 举证沟通 -->
        <section class="ac-panel p-5">
          <div class="mb-3 flex items-center gap-2">
            <UIcon name="i-lucide-messages-square" class="text-accent" style="width: 18px; height: 18px" />
            <h3 class="text-[17px] font-bold">{{ $t('afterSale.evidenceChat') }}</h3>
          </div>
          <!-- 举证截止即商家审核截止：只在待审核时提示；审核后仍可沟通，但不再提示补充证据 -->
          <p v-if="afterSale.evidenceDueAt && afterSale.status === 'pending'" class="ac-alert ac-alert--warn mb-3">
            <UIcon name="i-lucide-clock-3" />
            <span>{{ $t('afterSale.evidenceDeadlineHint', { time: formatDateTime(afterSale.evidenceDueAt) }) }}</span>
          </p>

          <div class="chat flex max-h-[420px] flex-col gap-4 overflow-y-auto p-4">
            <template v-if="messages.length">
              <div
                v-for="msg in messages"
                :key="msg.id"
                class="flex flex-col"
                :class="msg.role === 'consumer' ? 'items-end' : 'items-start'"
              >
                <span class="mb-1 text-xs font-semibold" :class="msg.role === 'consumer' ? 'ac-muted' : 'text-accent'">
                  {{ senderLabel(msg.role) }}
                </span>
                <div class="bubble max-w-[85%] p-3 text-sm leading-relaxed" :data-mine="msg.role === 'consumer'">
                  <p v-if="msg.content" class="whitespace-pre-wrap break-words">{{ msg.content }}</p>
                  <div v-if="msg.evidence?.length" class="mt-2 flex flex-wrap gap-2">
                    <button
                      v-for="(img, idx) in msg.evidence"
                      :key="img.fileId || idx"
                      type="button"
                      class="size-16 overflow-hidden rounded-lg"
                      @click="openImagePreview(img.url)"
                    >
                      <img :src="img.url" alt="" class="size-full object-cover hover:opacity-80" />
                    </button>
                  </div>
                </div>
                <span class="ac-muted mt-1 text-[11px] tabular-nums">{{ formatDateTime(msg.createdAt) }}</span>
              </div>
            </template>
            <div v-else class="ac-muted py-6 text-center text-xs">{{ $t('afterSale.noMessages') }}</div>
          </div>

          <div v-if="canChat" class="mt-3 flex items-center gap-2">
            <input
              v-model="chatInput"
              type="text"
              maxlength="500"
              :placeholder="$t('afterSale.chatInputPlaceholder')"
              class="ac-input min-w-0 flex-1"
              :disabled="sendingMessage"
              @keyup.enter="handleSendMessage"
            />
            <button
              type="button"
              class="ac-btn ac-btn--primary h-12 shrink-0"
              :disabled="sendingMessage || !chatInput.trim()"
              @click="handleSendMessage"
            >
              <UIcon v-if="sendingMessage" name="i-lucide-loader-circle" class="animate-spin" style="width: 16px; height: 16px" />
              <UIcon v-else name="i-lucide-send" style="width: 16px; height: 16px" />
              {{ $t('afterSale.send') }}
            </button>
          </div>
          <p v-else class="ac-muted mt-3 text-xs">{{ $t('afterSale.chatClosed') }}</p>
        </section>
      </div>

      <div class="flex flex-col gap-4">
        <!-- 申请信息 -->
        <section class="ac-panel flex flex-col gap-3 p-5 text-sm">
          <h3 class="text-[17px] font-bold">{{ $t('afterSale.applyInfo') }}</h3>
          <div class="flex items-center justify-between gap-3">
            <span class="ac-muted shrink-0">{{ $t('afterSale.afterSaleNo') }}</span>
            <button type="button" class="flex min-w-0 items-center gap-1.5 font-semibold tabular-nums" @click="copyText(afterSale.afterSaleNo)">
              <span class="truncate">{{ afterSale.afterSaleNo }}</span>
              <UIcon name="i-lucide-copy" class="ac-muted shrink-0" style="width: 14px; height: 14px" />
            </button>
          </div>
          <div class="flex items-center justify-between gap-3">
            <span class="ac-muted shrink-0">{{ $t('afterSale.orderNo') }}</span>
            <button type="button" class="flex min-w-0 items-center gap-1 font-semibold tabular-nums text-accent" @click="openOrder">
              <span class="truncate">{{ afterSale.orderNo }}</span>
              <UIcon name="i-lucide-chevron-right" class="shrink-0" style="width: 16px; height: 16px" />
            </button>
          </div>
          <div class="flex justify-between gap-3">
            <span class="ac-muted shrink-0">{{ $t('afterSale.type') }}</span>
            <span class="font-semibold">{{ typeText }}</span>
          </div>
          <div class="flex justify-between gap-3">
            <span class="ac-muted shrink-0">{{ $t('afterSale.reason') }}</span>
            <span class="font-semibold">{{ reasonText }}</span>
          </div>
          <div class="flex justify-between gap-3">
            <span class="ac-muted shrink-0">{{ $t('afterSale.appliedAt') }}</span>
            <span class="font-semibold tabular-nums">{{ formatDateTime(afterSale.createdAt) }}</span>
          </div>
          <div v-if="afterSale.reviewDueAt" class="flex justify-between gap-3">
            <span class="ac-muted shrink-0">{{ $t('afterSale.reviewDueAt') }}</span>
            <span class="font-semibold tabular-nums">{{ formatDateTime(afterSale.reviewDueAt) }}</span>
          </div>
          <div class="ac-line flex items-end justify-between gap-3 border-t pt-3">
            <span class="ac-muted shrink-0">{{ $t('afterSale.refundAmount') }}</span>
            <span class="text-xl font-bold tabular-nums" style="color: var(--ac-price)">
              {{ formatMoney(afterSale.refundAmount, afterSale.refundCurrency || 'USD') }}
            </span>
          </div>
          <div v-if="afterSale.refundNo" class="flex justify-between gap-3">
            <span class="ac-muted shrink-0">{{ $t('afterSale.refundNo') }}</span>
            <span class="font-semibold tabular-nums">{{ afterSale.refundNo }}</span>
          </div>
          <div v-if="afterSale.refundedAt" class="flex justify-between gap-3">
            <span class="ac-muted shrink-0">{{ $t('afterSale.refundedAt') }}</span>
            <span class="font-semibold tabular-nums">{{ formatDateTime(afterSale.refundedAt) }}</span>
          </div>
          <div>
            <span class="ac-muted mb-1.5 block">{{ $t('afterSale.desc') }}</span>
            <div class="whitespace-pre-wrap break-words rounded-lg bg-[#faf8fc] p-3 shadow-[inset_0_0_0_1px_var(--ac-step-line)]">{{ afterSale.desc || '—' }}</div>
          </div>
          <div v-if="afterSale.evidence?.length">
            <span class="ac-muted mb-1.5 block">{{ $t('afterSale.evidence') }}</span>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="(ev, idx) in afterSale.evidence"
                :key="ev.fileId || idx"
                type="button"
                class="size-16 overflow-hidden rounded-lg shadow-[inset_0_0_0_1px_var(--ac-step-line)]"
                @click="openImagePreview(ev.url)"
              >
                <img :src="ev.url" alt="" class="size-full object-cover hover:opacity-80" />
              </button>
            </div>
          </div>
        </section>

        <!-- 处理时间线 -->
        <section class="ac-panel p-5">
          <h3 class="mb-4 text-[17px] font-bold">{{ $t('afterSale.timeline') }}</h3>
          <ol v-if="afterSale.timeline?.length" class="flex flex-col gap-4">
            <li v-for="(e, idx) in afterSale.timeline" :key="idx" class="flex gap-3">
              <span
                class="mt-1.5 size-2.5 shrink-0 rounded-full"
                :style="{ background: idx === afterSale.timeline.length - 1 ? 'var(--color-accent)' : '#d6c9de' }"
              />
              <div class="min-w-0 flex-1">
                <div class="text-sm font-semibold">{{ eventLabel(e) }}</div>
                <div class="ac-muted mt-0.5 text-xs">
                  {{ operatorLabel(e.operator) }} · <span class="tabular-nums">{{ formatDateTime(e.occurredAt) }}</span>
                </div>
                <div v-if="e.event === 'AFTER_SALE_REJECTED' && e.description" class="mt-1 text-xs text-[#b91c1c]">
                  {{ $t('afterSale.rejectReason', { reason: e.description }) }}
                </div>
                <div v-if="e.event === 'AFTER_SALE_APPROVED' && e.description" class="ac-muted mt-1 text-xs">
                  {{ $t('afterSale.storeRemark', { remark: e.description }) }}
                </div>
              </div>
            </li>
          </ol>
          <p v-else class="ac-muted text-xs">{{ $t('afterSale.noTimeline') }}</p>
        </section>
      </div>
    </div>

    <div
      v-if="previewImageUrl"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
      @click="previewImageUrl = null"
    >
      <img :src="previewImageUrl" alt="" class="max-h-[85vh] max-w-full rounded-xl object-contain" />
    </div>
  </div>
</template>

<script setup lang="ts">
import type { AfterSaleDetailPageVM } from '~/composables/useAfterSaleDetailPage'
import { formatDateTime, formatMoney } from '~/utils/money'
import ArcadePageHead from '../components/ArcadePageHead.vue'

const props = defineProps<{ vm: AfterSaleDetailPageVM }>()
const {
  afterSale, loading, messages, chatInput, sendingMessage, previewImageUrl,
  statusText, statusBadgeClass, statusDesc, canChat, rejectReason, approveRemark, typeText, reasonText,
  eventLabel, operatorLabel, senderLabel, openImagePreview, openOrder, copyText, handleSendMessage,
} = toRefs(props.vm)
</script>

<style scoped>
/* 聊天区：浅紫底；自己发的 = 紫色气泡白字，商家 = 白底描边 */
.chat { border-radius: 10px; background: #faf8fc; box-shadow: inset 0 0 0 1px var(--ac-step-line); }
.bubble { border-radius: 16px; border-top-left-radius: 4px; background: #fff; color: var(--ac-step-ink); box-shadow: inset 0 0 0 1px var(--ac-step-line); }
.bubble[data-mine="true"] { border-top-left-radius: 16px; border-top-right-radius: 4px; background: var(--color-accent); color: #fff; box-shadow: none; }

</style>
