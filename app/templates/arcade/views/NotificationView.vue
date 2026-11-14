<template>
  <div class="pb-12">
    <ArcadePageHead :title="$t('notifications.title')" :subtitle="$t('notifications.subtitle')" back="/profile" />

    <!-- 概览：未读 / 今日 / 全部 / 已读 -->
    <div class="ac-panel grid grid-cols-2 overflow-hidden tab:grid-cols-4">
      <div class="ac-line flex flex-col gap-1 border-b border-r px-4 py-3.5 tab:border-b-0">
        <span class="ac-muted flex items-center gap-1.5 text-[13px]">
          <UIcon name="i-lucide-bell" style="width: 14px; height: 14px" />
          {{ $t('notifications.statUnread') }}
        </span>
        <span class="text-2xl font-bold tabular-nums" style="color: var(--color-accent)">{{ unreadCount }}</span>
      </div>
      <div class="ac-line flex flex-col gap-1 border-b px-4 py-3.5 tab:border-b-0 tab:border-r">
        <span class="ac-muted flex items-center gap-1.5 text-[13px]">
          <UIcon name="i-lucide-calendar-days" style="width: 14px; height: 14px" />
          {{ $t('notifications.statToday') }}
        </span>
        <span class="text-2xl font-bold tabular-nums">{{ todayCount }}</span>
      </div>
      <div class="ac-line flex flex-col gap-1 border-r px-4 py-3.5">
        <span class="ac-muted flex items-center gap-1.5 text-[13px]">
          <UIcon name="i-lucide-inbox" style="width: 14px; height: 14px" />
          {{ $t('notifications.statTotal') }}
        </span>
        <span class="text-2xl font-bold tabular-nums">{{ totalCount }}</span>
      </div>
      <div class="flex flex-col gap-1 px-4 py-3.5">
        <span class="ac-muted flex items-center gap-1.5 text-[13px]">
          <UIcon name="i-lucide-check-circle-2" style="width: 14px; height: 14px" />
          {{ $t('notifications.statRead') }}
        </span>
        <span class="text-2xl font-bold tabular-nums text-[#15803d]">{{ readCount }}</span>
      </div>
    </div>

    <!-- 工具栏：分类胶囊 + 批量操作 -->
    <div class="mt-5 flex flex-col gap-3 tab:flex-row tab:items-center tab:justify-between tab:gap-4">
      <div class="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 tab:mx-0 tab:px-0">
        <button
          v-for="cat in categories"
          :key="cat.key"
          type="button"
          class="ac-btn ac-btn--sm shrink-0"
          :class="activeCategory === cat.key ? 'ac-btn--primary' : 'ac-btn--ghost'"
          :aria-pressed="activeCategory === cat.key"
          @click="switchCategory(cat.key)"
        >
          {{ cat.label }}
          <span v-if="getCategoryCount(cat.key) > 0" class="text-xs tabular-nums opacity-70">{{ getCategoryCount(cat.key) }}</span>
        </button>
      </div>

      <div class="no-scrollbar -mx-4 flex shrink-0 items-center gap-1.5 overflow-x-auto px-4 tab:mx-0 tab:px-0">
        <button
          type="button"
          class="ac-btn ac-btn--sm shrink-0"
          :class="unreadOnly ? 'ac-btn--line' : 'ac-btn--ghost'"
          :aria-pressed="unreadOnly"
          @click="toggleUnreadOnly"
        >
          <UIcon :name="unreadOnly ? 'i-lucide-check' : 'i-lucide-filter'" style="width: 14px; height: 14px" />
          {{ $t('notifications.unreadOnly') }}
        </button>
        <button
          type="button"
          class="ac-btn ac-btn--ghost ac-btn--sm shrink-0"
          :disabled="unreadCount === 0 || isMutatingAll"
          @click="markAllAsRead"
        >
          <UIcon name="i-lucide-check-check" style="width: 14px; height: 14px" />
          {{ $t('notifications.markAllRead') }}
        </button>
        <button
          type="button"
          class="ac-btn ac-btn--ghost ac-btn--sm shrink-0 text-[#fda4af]"
          :disabled="readCount === 0 || isMutatingAll"
          @click="promptClearAllRead"
        >
          <UIcon name="i-lucide-trash-2" style="width: 14px; height: 14px" />
          {{ $t('notifications.clearAllRead') }}
        </button>
      </div>
    </div>

    <!-- 加载中 -->
    <div v-if="loading" class="ac-panel mt-4 overflow-hidden">
      <div v-for="i in 4" :key="i" class="ac-line flex gap-3 border-b p-4 last:border-b-0">
        <div class="h-9 w-9 shrink-0 animate-pulse rounded-full bg-[#efe8f3]" />
        <div class="flex flex-1 flex-col gap-2">
          <div class="h-4 w-48 animate-pulse rounded bg-[#efe8f3]" />
          <div class="h-3 w-5/6 animate-pulse rounded bg-[#efe8f3]" />
          <div class="h-3 w-24 animate-pulse rounded bg-[#efe8f3]" />
        </div>
      </div>
    </div>

    <!-- 列表：白卡收件箱 -->
    <template v-else-if="notifications.length > 0">
      <div class="ac-panel mt-4 overflow-hidden">
        <div
          v-for="(item, idx) in notifications"
          :key="item.id"
          class="group relative flex cursor-pointer gap-3 px-3 py-4 transition-colors duration-150 hover:bg-[#faf7fc] tab:px-4"
          :class="idx > 0 ? 'ac-line border-t' : ''"
          :style="!item.isRead ? 'background: #f6f3ff' : undefined"
          @click="handleItemClick(item)"
        >
          <!-- 图标 + 未读点 -->
          <div class="relative shrink-0">
            <span
              class="ac-status h-9 w-9"
              :class="item.urgent ? 'ac-status--error' : !item.isRead ? 'ac-status--brand' : ''"
              :style="item.isAnnouncement
                ? 'background: #e0e7ff; color: #4338ca'
                : !item.urgent && item.isRead ? 'background: #f3eef6; color: #6f5b7b' : undefined"
            >
              <UIcon :name="getCategoryIcon(item.category)" style="width: 18px; height: 18px" />
            </span>
            <span v-if="!item.isRead" class="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#ff5f86] ring-2 ring-white" />
          </div>

          <div class="min-w-0 flex-1">
            <div class="flex items-start justify-between gap-3">
              <div class="flex min-w-0 flex-wrap items-center gap-1.5">
                <span class="text-[15px] leading-[22px]" :class="item.isRead ? 'font-medium' : 'font-bold'">
                  {{ getItemTitle(item) }}
                </span>
                <span v-if="item.urgent" class="rounded-full px-2 py-0.5 text-[11px] font-bold" style="background: #fee2e2; color: #b91c1c">{{ $t('notifications.urgent') }}</span>
                <span v-if="item.isAnnouncement" class="rounded-full px-2 py-0.5 text-[11px] font-bold" style="background: #e0e7ff; color: #4338ca">{{ $t('notifications.announcement') }}</span>
              </div>
              <span class="ac-muted shrink-0 pt-0.5 text-xs tabular-nums">{{ formatItemTime(item.sendTime) }}</span>
            </div>

            <!-- 预览不加 .rich-text：arcade 的富文本链接是浅色（为深色底设计），放在白卡里会看不见 -->
            <div
              class="ac-muted mt-1 line-clamp-2 text-sm leading-[22px] [&>p]:inline [&>p+p]:mt-1 [&>p+p]:block"
              v-html="sanitizeRichHtml(getItemContent(item))"
            />

            <div class="mt-2 flex items-center justify-between gap-3">
              <span class="ac-muted text-xs">{{ getCategoryLabel(item.category) }}</span>

              <div class="-my-1.5 flex shrink-0 items-center gap-1" @click.stop>
                <button
                  v-if="!item.isRead"
                  type="button"
                  class="h-9 rounded-full px-3 text-[13px] font-bold transition-colors duration-150 hover:bg-[#ede8ff]"
                  style="color: var(--color-accent)"
                  :disabled="actionLoading.has(item.id)"
                  @click.stop="markAsRead(item)"
                >
                  {{ $t('notifications.markAsRead') }}
                </button>
                <button
                  v-else-if="!item.isAnnouncement"
                  type="button"
                  class="ac-muted h-9 rounded-full px-3 text-[13px] font-bold transition-colors duration-150 hover:bg-[#f3eef6]"
                  :disabled="actionLoading.has(item.id)"
                  @click.stop="markAsUnread(item)"
                >
                  {{ $t('notifications.markAsUnread') }}
                </button>
                <button
                  v-if="!item.isAnnouncement"
                  type="button"
                  class="ac-muted flex h-9 w-9 items-center justify-center rounded-full transition-colors duration-150 hover:bg-[#fff1f2] hover:text-[#e11d48]"
                  :title="$t('notifications.delete')"
                  :disabled="actionLoading.has(item.id)"
                  @click.stop="promptDeleteItem(item)"
                >
                  <UIcon name="i-lucide-trash-2" style="width: 16px; height: 16px" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-if="hasMore" class="mt-5 flex justify-center">
        <button type="button" class="ac-btn ac-btn--ghost" :disabled="loadingMore" @click="loadMore">
          <UIcon v-if="loadingMore" name="i-lucide-loader-2" class="animate-spin" style="width: 16px; height: 16px" />
          {{ loadingMore ? $t('common.loading') : $t('notifications.loadMore') }}
        </button>
      </div>
    </template>

    <!-- 空状态 -->
    <div v-else class="ac-panel mt-4 flex flex-col items-center justify-center px-4 py-14 text-center">
      <span class="ac-status mb-4 h-14 w-14" style="background: #f3eef6; color: #6f5b7b"><UIcon name="i-lucide-bell-off" style="width: 26px; height: 26px" /></span>
      <div class="text-lg font-bold">{{ $t('notifications.noNotifications') }}</div>
      <div class="ac-muted mt-1 max-w-sm text-sm">{{ $t('notifications.noNotificationsDesc') }}</div>
      <NuxtLink :to="storeContext.path('/products')" class="ac-btn ac-btn--primary mt-5 no-underline">
        {{ $t('orders.goShopping') }}
      </NuxtLink>
    </div>

    <!-- 详情 / 公告（弹窗是深色主题，富文本链接用浅色正好） -->
    <UModal
      v-model:open="showDetailModal"
      :title="getItemTitle(activeDetailItem) || $t('notifications.detailTitle')"
    >
      <template #body>
        <div v-if="activeDetailItem" class="flex flex-col gap-4">
          <div class="flex flex-wrap items-center gap-2 text-xs text-n56">
            <span class="badge badge--neutral">{{ getCategoryLabel(activeDetailItem.category) }}</span>
            <span v-if="activeDetailItem.urgent" class="badge" style="background: #fee2e2; color: #b91c1c">{{ $t('notifications.urgent') }}</span>
            <span v-if="activeDetailItem.isAnnouncement" class="badge" style="background: #e0e7ff; color: #4338ca">{{ $t('notifications.announcement') }}</span>
            <span class="tabular-nums">{{ formatItemTime(activeDetailItem.sendTime) }}</span>
          </div>

          <div
            class="rich-text break-words rounded-xl bg-n8 p-4 text-sm leading-[22px] text-fg"
            v-html="sanitizeRichHtml(getItemContent(activeDetailItem))"
          />

          <!-- 关联订单 / 售后（公告与普通通知不显示） -->
          <div v-if="hasActionableTarget(activeDetailItem)" class="flex items-center justify-between gap-3 rounded-xl bg-n8 px-4 py-3">
            <div class="min-w-0 text-[13px] text-n56">
              {{ $t('notifications.relatedOrder') }}:
              <span class="font-bold tabular-nums text-fg">{{ activeDetailItem.relatedId }}</span>
            </div>
            <button type="button" class="ac-btn ac-btn--primary ac-btn--sm shrink-0" @click="handleItemClick(activeDetailItem)">
              {{ getTargetActionText(activeDetailItem) }}
            </button>
          </div>
        </div>
      </template>
      <template #footer>
        <div class="flex w-full justify-end">
          <button type="button" class="ac-btn ac-btn--ghost" @click="showDetailModal = false">
            {{ $t('common.close') }}
          </button>
        </div>
      </template>
    </UModal>

    <!-- 清空已读确认 -->
    <UModal
      v-model:open="showClearReadModal"
      :title="$t('notifications.deleteConfirmTitle')"
      :description="$t('notifications.deleteConfirmDesc')"
      :ui="{ content: 'max-w-sm' }"
    >
      <template #footer>
        <button type="button" class="ac-btn ac-btn--ghost flex-1" @click="showClearReadModal = false">
          {{ $t('common.cancel') }}
        </button>
        <button type="button" class="ac-btn ac-btn--danger flex-1" :disabled="isMutatingAll" @click="confirmClearAllRead">
          {{ isMutatingAll ? $t('common.submitting') : $t('notifications.clearAllRead') }}
        </button>
      </template>
    </UModal>

    <!-- 删除单条确认 -->
    <UModal
      v-model:open="showDeleteOneModal"
      :title="$t('notifications.deleteOneConfirmTitle')"
      :description="$t('notifications.deleteOneConfirmDesc')"
      :ui="{ content: 'max-w-sm' }"
    >
      <template #footer>
        <button type="button" class="ac-btn ac-btn--ghost flex-1" @click="showDeleteOneModal = false">
          {{ $t('common.cancel') }}
        </button>
        <button type="button" class="ac-btn ac-btn--danger flex-1" @click="confirmDeleteOne">
          {{ $t('common.delete') }}
        </button>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import type { NotificationPageVM } from '~/composables/useNotificationPage'
import { sanitizeRichHtml } from '~/utils/rich-text'
import ArcadePageHead from '../components/ArcadePageHead.vue'

const props = defineProps<{
  vm: NotificationPageVM
}>()

const {
  loading,
  loadingMore,
  actionLoading,
  notifications,
  hasMore,
  activeCategory,
  categories,
  unreadOnly,
  unreadCount,
  todayCount,
  totalCount,
  readCount,
  showDetailModal,
  activeDetailItem,
  showClearReadModal,
  showDeleteOneModal,
  isMutatingAll,
  getItemTitle,
  getItemContent,
  formatItemTime,
  getCategoryIcon,
  getCategoryLabel,
  getCategoryCount,
  hasActionableTarget,
  getTargetActionText,
  loadMore,
  switchCategory,
  toggleUnreadOnly,
  markAsRead,
  markAsUnread,
  promptDeleteItem,
  confirmDeleteOne,
  markAllAsRead,
  promptClearAllRead,
  confirmClearAllRead,
  handleItemClick,
} = props.vm

const storeContext = useStoreContext()
</script>
