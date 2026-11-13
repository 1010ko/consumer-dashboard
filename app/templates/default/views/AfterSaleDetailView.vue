<template>
  <div>
    <PageHeader :title="$t('afterSale.detailTitle')" :subtitle="afterSale?.afterSaleNo" back="/after-sale">
      <template #right>
        <span v-if="afterSale" class="badge" :class="statusBadgeClass">{{ statusText }}</span>
      </template>
    </PageHeader>

    <div v-if="loading" class="grid gap-4 desk:grid-cols-[1fr_360px]">
      <div class="flex flex-col gap-4">
        <div class="skeleton h-24 rounded-xl" />
        <div class="skeleton h-96 rounded-xl" />
      </div>
      <div class="skeleton h-72 rounded-xl" />
    </div>

    <div v-else-if="afterSale" class="grid grid-cols-[minmax(0,1fr)] gap-4 desk:grid-cols-[minmax(0,1fr)_360px] desk:items-start">
      <div class="flex flex-col gap-4">
        <!-- 状态 -->
        <section class="card p-5">
          <div class="flex items-start gap-3">
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-n8 text-fg">
              <UIcon name="i-lucide-shield-check" class="size-5" />
            </span>
            <div class="min-w-0 flex-1">
              <div class="h-card text-fg">{{ statusText }}</div>
              <p class="mt-0.5 text-sm font-medium text-n56">{{ statusDesc }}</p>
              <div v-if="rejectReason" class="mt-3 rounded-lg bg-red-16 px-3 py-2 text-sm font-semibold text-red">
                {{ $t('afterSale.rejectReason', { reason: rejectReason }) }}
              </div>
              <div v-if="approveRemark" class="mt-3 rounded-lg bg-n8 px-3 py-2 text-sm font-semibold text-fg">
                {{ $t('afterSale.storeRemark', { remark: approveRemark }) }}
              </div>
            </div>
          </div>
        </section>

        <!-- 举证沟通 -->
        <section class="card p-5">
          <div class="mb-3 flex items-center gap-2">
            <UIcon name="i-lucide-messages-square" class="size-4 text-accent" />
            <h3 class="h-card text-fg">{{ $t('afterSale.evidenceChat') }}</h3>
          </div>
          <!-- 举证截止即商家审核截止：只在待审核时提示；审核后仍可沟通，但不再提示补充证据 -->
          <p v-if="afterSale.evidenceDueAt && afterSale.status === 'pending'" class="mb-3 text-sm text-n56">
            {{ $t('afterSale.evidenceDeadlineHint', { time: formatDateTime(afterSale.evidenceDueAt) }) }}
          </p>

          <div class="flex max-h-[420px] flex-col gap-4 overflow-y-auto rounded-xl border border-n8 bg-n2 p-4">
            <template v-if="messages.length">
              <div
                v-for="msg in messages"
                :key="msg.id"
                class="flex flex-col"
                :class="msg.role === 'consumer' ? 'items-end' : 'items-start'"
              >
                <span class="mb-1 text-xs font-bold" :class="msg.role === 'consumer' ? 'text-n56' : 'text-accent'">
                  {{ senderLabel(msg.role) }}
                </span>
                <div
                  class="max-w-[85%] rounded-2xl border p-3 text-sm leading-relaxed text-fg"
                  :class="msg.role === 'consumer' ? 'rounded-tr-xs border-n16 bg-n12' : 'rounded-tl-xs border-n12 bg-n8'"
                >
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
                <span class="mt-1 text-[11px] font-semibold tabular-nums text-n56">{{ formatDateTime(msg.createdAt) }}</span>
              </div>
            </template>
            <div v-else class="py-6 text-center text-xs font-semibold text-n56">{{ $t('afterSale.noMessages') }}</div>
          </div>

          <div v-if="canChat" class="mt-3 flex items-center gap-2">
            <input
              v-model="chatInput"
              type="text"
              maxlength="500"
              :placeholder="$t('afterSale.chatInputPlaceholder')"
              class="field field--sm flex-1"
              :disabled="sendingMessage"
              @keyup.enter="handleSendMessage"
            />
            <button
              type="button"
              class="btn btn--filled btn--md shrink-0"
              :disabled="sendingMessage || !chatInput.trim()"
              @click="handleSendMessage"
            >
              <UIcon v-if="sendingMessage" name="i-lucide-loader-circle" class="size-4 animate-spin" />
              <UIcon v-else name="i-lucide-send" class="size-4" />
              {{ $t('afterSale.send') }}
            </button>
          </div>
          <p v-else class="mt-3 text-xs font-semibold text-n56">{{ $t('afterSale.chatClosed') }}</p>
        </section>
      </div>

      <div class="flex flex-col gap-4">
        <!-- 申请信息 -->
        <section class="card flex flex-col gap-3 p-5 text-sm">
          <h3 class="h-card text-fg">{{ $t('afterSale.applyInfo') }}</h3>
          <div class="flex items-center justify-between gap-3">
            <span class="shrink-0 text-n56">{{ $t('afterSale.afterSaleNo') }}</span>
            <button type="button" class="flex min-w-0 items-center gap-1.5 font-bold tabular-nums text-fg" @click="copyText(afterSale.afterSaleNo)">
              <span class="truncate">{{ afterSale.afterSaleNo }}</span>
              <UIcon name="i-lucide-copy" class="size-3.5 shrink-0 text-n56" />
            </button>
          </div>
          <div class="flex items-center justify-between gap-3">
            <span class="shrink-0 text-n56">{{ $t('afterSale.orderNo') }}</span>
            <button type="button" class="flex min-w-0 items-center gap-1 font-bold tabular-nums text-fg hover:text-accent" @click="openOrder">
              <span class="truncate">{{ afterSale.orderNo }}</span>
              <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0" />
            </button>
          </div>
          <div class="flex justify-between gap-3">
            <span class="shrink-0 text-n56">{{ $t('afterSale.type') }}</span>
            <span class="font-bold text-fg">{{ typeText }}</span>
          </div>
          <div class="flex justify-between gap-3">
            <span class="shrink-0 text-n56">{{ $t('afterSale.reason') }}</span>
            <span class="font-bold text-fg">{{ reasonText }}</span>
          </div>
          <div class="flex justify-between gap-3">
            <span class="shrink-0 text-n56">{{ $t('afterSale.appliedAt') }}</span>
            <span class="font-bold tabular-nums text-fg">{{ formatDateTime(afterSale.createdAt) }}</span>
          </div>
          <div v-if="afterSale.reviewDueAt" class="flex justify-between gap-3">
            <span class="shrink-0 text-n56">{{ $t('afterSale.reviewDueAt') }}</span>
            <span class="font-bold tabular-nums text-fg">{{ formatDateTime(afterSale.reviewDueAt) }}</span>
          </div>
          <div class="flex justify-between gap-3">
            <span class="shrink-0 text-n56">{{ $t('afterSale.refundAmount') }}</span>
            <span class="text-base font-extrabold tabular-nums text-accent">
              {{ formatMoney(afterSale.refundAmount, afterSale.refundCurrency || 'USD') }}
            </span>
          </div>
          <div v-if="afterSale.refundNo" class="flex justify-between gap-3">
            <span class="shrink-0 text-n56">{{ $t('afterSale.refundNo') }}</span>
            <span class="font-bold tabular-nums text-fg">{{ afterSale.refundNo }}</span>
          </div>
          <div v-if="afterSale.refundedAt" class="flex justify-between gap-3">
            <span class="shrink-0 text-n56">{{ $t('afterSale.refundedAt') }}</span>
            <span class="font-bold tabular-nums text-fg">{{ formatDateTime(afterSale.refundedAt) }}</span>
          </div>
          <div>
            <span class="mb-1.5 block text-n56">{{ $t('afterSale.desc') }}</span>
            <div class="whitespace-pre-wrap break-words rounded-xl border border-n12 bg-n8 p-3 text-fg">{{ afterSale.desc || '—' }}</div>
          </div>
          <div v-if="afterSale.evidence?.length">
            <span class="mb-1.5 block text-n56">{{ $t('afterSale.evidence') }}</span>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="(ev, idx) in afterSale.evidence"
                :key="ev.fileId || idx"
                type="button"
                class="size-16 overflow-hidden rounded-lg border border-n12"
                @click="openImagePreview(ev.url)"
              >
                <img :src="ev.url" alt="" class="size-full object-cover hover:opacity-80" />
              </button>
            </div>
          </div>
        </section>

        <!-- 处理时间线 -->
        <section class="card p-5">
          <h3 class="h-card mb-4 text-fg">{{ $t('afterSale.timeline') }}</h3>
          <ol v-if="afterSale.timeline?.length" class="flex flex-col gap-4">
            <li v-for="(e, idx) in afterSale.timeline" :key="idx" class="flex gap-3">
              <span class="mt-1.5 size-2 shrink-0 rounded-full" :class="idx === afterSale.timeline.length - 1 ? 'bg-accent' : 'bg-n32'" />
              <div class="min-w-0 flex-1">
                <div class="text-sm font-bold text-fg">{{ eventLabel(e) }}</div>
                <div class="mt-0.5 text-xs font-semibold text-n56">
                  {{ operatorLabel(e.operator) }} · <span class="tabular-nums">{{ formatDateTime(e.occurredAt) }}</span>
                </div>
                <div v-if="e.event === 'AFTER_SALE_REJECTED' && e.description" class="mt-1 text-xs font-semibold text-red">
                  {{ $t('afterSale.rejectReason', { reason: e.description }) }}
                </div>
                <div v-if="e.event === 'AFTER_SALE_APPROVED' && e.description" class="mt-1 text-xs font-semibold text-n72">
                  {{ $t('afterSale.storeRemark', { remark: e.description }) }}
                </div>
              </div>
            </li>
          </ol>
          <p v-else class="text-xs font-semibold text-n56">{{ $t('afterSale.noTimeline') }}</p>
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

const props = defineProps<{ vm: AfterSaleDetailPageVM }>()
const {
  afterSale, loading, messages, chatInput, sendingMessage, previewImageUrl,
  statusText, statusBadgeClass, statusDesc, canChat, rejectReason, approveRemark, typeText, reasonText,
  eventLabel, operatorLabel, senderLabel, openImagePreview, openOrder, copyText, handleSendMessage,
} = toRefs(props.vm)
</script>
