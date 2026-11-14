<template>
  <div class="pb-6">
    <MarketPageHead :title="$t('notifications.title')" :subtitle="$t('notifications.subtitle')" />

    <!-- 概览：未读 / 今日 / 全部 / 已读 -->
    <div class="card grid grid-cols-2 tab:grid-cols-4">
      <div class="flex flex-col gap-1 border-b border-r border-n8 px-4 py-3.5 tab:border-b-0">
        <span class="flex items-center gap-1.5 text-[13px] text-n56">
          <UIcon name="i-lucide-bell" style="width: 14px; height: 14px" />
          {{ $t('notifications.statUnread') }}
        </span>
        <span class="mk-price text-2xl" style="color: var(--color-accent-pressed)">{{ unreadCount }}</span>
      </div>
      <div class="flex flex-col gap-1 border-b border-n8 px-4 py-3.5 tab:border-b-0 tab:border-r">
        <span class="flex items-center gap-1.5 text-[13px] text-n56">
          <UIcon name="i-lucide-calendar-days" style="width: 14px; height: 14px" />
          {{ $t('notifications.statToday') }}
        </span>
        <span class="mk-price text-2xl">{{ todayCount }}</span>
      </div>
      <div class="flex flex-col gap-1 border-r border-n8 px-4 py-3.5">
        <span class="flex items-center gap-1.5 text-[13px] text-n56">
          <UIcon name="i-lucide-inbox" style="width: 14px; height: 14px" />
          {{ $t('notifications.statTotal') }}
        </span>
        <span class="mk-price text-2xl">{{ totalCount }}</span>
      </div>
      <div class="flex flex-col gap-1 px-4 py-3.5">
        <span class="flex items-center gap-1.5 text-[13px] text-n56">
          <UIcon name="i-lucide-check-circle-2" style="width: 14px; height: 14px" />
          {{ $t('notifications.statRead') }}
        </span>
        <span class="mk-price text-2xl text-green">{{ readCount }}</span>
      </div>
    </div>

    <!-- 工具栏：分类（下划线标签）+ 批量操作 -->
    <div class="mt-5 flex flex-col gap-2 border-b border-n8 tab:flex-row tab:items-end tab:justify-between tab:gap-4">
      <div class="no-scrollbar -mx-4 overflow-x-auto px-4 tab:mx-0 tab:px-0">
        <div class="flex gap-5">
          <button
            v-for="cat in categories"
            :key="cat.key"
            type="button"
            class="relative flex h-10 shrink-0 items-center gap-1 whitespace-nowrap text-sm transition-colors duration-150"
            :class="activeCategory === cat.key ? 'font-semibold text-fg' : 'text-n56 hover:text-fg'"
            :aria-pressed="activeCategory === cat.key"
            @click="switchCategory(cat.key)"
          >
            {{ cat.label }}
            <span v-if="getCategoryCount(cat.key) > 0" class="text-xs tabular-nums" :class="activeCategory === cat.key ? 'text-n72' : 'text-n32'">
              {{ getCategoryCount(cat.key) }}
            </span>
            <span v-if="activeCategory === cat.key" class="absolute inset-x-0 bottom-0 h-0.5 rounded-full" style="background: var(--mk-grad)" />
          </button>
        </div>
      </div>

      <div class="no-scrollbar -mx-4 flex shrink-0 items-center gap-1 overflow-x-auto px-4 pb-2 tab:mx-0 tab:px-0">
        <button
          type="button"
          class="btn btn--sm h-10 shrink-0 rounded-lg px-2.5 desk:h-8"
          :class="unreadOnly ? 'btn--outline' : 'btn--ghost'"
          :style="unreadOnly ? 'color: var(--color-accent-pressed); box-shadow: inset 0 0 0 1px var(--color-accent-56)' : undefined"
          :aria-pressed="unreadOnly"
          @click="toggleUnreadOnly"
        >
          <UIcon :name="unreadOnly ? 'i-lucide-check' : 'i-lucide-filter'" class="size-4" />
          {{ $t('notifications.unreadOnly') }}
        </button>
        <button
          type="button"
          class="btn btn--ghost btn--sm h-10 shrink-0 rounded-lg px-2.5 desk:h-8"
          :disabled="unreadCount === 0 || isMutatingAll"
          @click="markAllAsRead"
        >
          <UIcon name="i-lucide-check-check" class="size-4" />
          {{ $t('notifications.markAllRead') }}
        </button>
        <button
          type="button"
          class="btn btn--ghost btn--sm h-10 shrink-0 rounded-lg px-2.5 text-red desk:h-8"
          :disabled="readCount === 0 || isMutatingAll"
          @click="promptClearAllRead"
        >
          <UIcon name="i-lucide-trash-2" class="size-4" />
          {{ $t('notifications.clearAllRead') }}
        </button>
      </div>
    </div>

    <!-- 加载中 -->
    <div v-if="loading" class="card mt-4 divide-y divide-n8">
      <div v-for="i in 4" :key="i" class="flex gap-3 p-4">
        <div class="skeleton h-9 w-9 shrink-0 rounded-full" />
        <div class="flex flex-1 flex-col gap-2">
          <div class="skeleton h-4 w-48 rounded" />
          <div class="skeleton h-3 w-5/6 rounded" />
          <div class="skeleton h-3 w-24 rounded" />
        </div>
      </div>
    </div>

    <!-- 列表 -->
    <template v-else-if="notifications.length > 0">
      <div class="card mk-stagger mt-4 divide-y divide-n8 overflow-hidden">
        <div
          v-for="item in notifications"
          :key="item.id"
          class="group relative flex cursor-pointer gap-3 px-3 py-4 transition-colors duration-150 hover:bg-n2 tab:px-4"
          :style="!item.isRead ? 'background: color-mix(in oklab, var(--color-accent) 4%, #ffffff)' : undefined"
          @click="handleItemClick(item)"
        >
          <!-- 图标 + 未读点 -->
          <div class="relative shrink-0">
            <span
              class="mk-status h-9 w-9"
              :class="item.urgent ? 'mk-status--error' : !item.isRead ? '' : 'mk-status--muted'"
              :style="item.isAnnouncement
                ? 'background: #eef2ff; color: #4338ca'
                : !item.urgent && !item.isRead ? 'background: var(--color-accent-16); color: var(--color-accent-pressed)' : undefined"
            >
              <UIcon :name="getCategoryIcon(item.category)" style="width: 18px; height: 18px" />
            </span>
            <span v-if="!item.isRead" class="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-red ring-2 ring-white" />
          </div>

          <div class="min-w-0 flex-1">
            <div class="flex items-start justify-between gap-3">
              <div class="flex min-w-0 flex-wrap items-center gap-1.5">
                <span class="text-[15px] leading-[22px] text-fg" :class="item.isRead ? 'font-medium' : 'font-semibold'">
                  {{ getItemTitle(item) }}
                </span>
                <span v-if="item.urgent" class="badge" style="background: #fee2e2; color: #b91c1c">{{ $t('notifications.urgent') }}</span>
                <span v-if="item.isAnnouncement" class="badge" style="background: #eef2ff; color: #4338ca">{{ $t('notifications.announcement') }}</span>
              </div>
              <span class="shrink-0 pt-0.5 text-xs tabular-nums text-n56">{{ formatItemTime(item.sendTime) }}</span>
            </div>

            <div
              class="rich-text mt-1 line-clamp-2 text-sm leading-[22px] text-n72 [&>p]:inline [&>p+p]:mt-1 [&>p+p]:block"
              v-html="sanitizeRichHtml(getItemContent(item))"
            />

            <div class="mt-2 flex items-center justify-between gap-3">
              <span class="text-xs text-n56">{{ getCategoryLabel(item.category) }}</span>

              <div class="-my-1.5 flex shrink-0 items-center gap-1" @click.stop>
                <button
                  v-if="!item.isRead"
                  type="button"
                  class="btn btn--ghost btn--sm h-10 rounded-md px-2 desk:h-7"
                  style="color: var(--color-accent-pressed)"
                  :disabled="actionLoading.has(item.id)"
                  @click.stop="markAsRead(item)"
                >
                  {{ $t('notifications.markAsRead') }}
                </button>
                <button
                  v-else-if="!item.isAnnouncement"
                  type="button"
                  class="btn btn--ghost btn--sm h-10 rounded-md px-2 desk:h-7"
                  :disabled="actionLoading.has(item.id)"
                  @click.stop="markAsUnread(item)"
                >
                  {{ $t('notifications.markAsUnread') }}
                </button>
                <button
                  v-if="!item.isAnnouncement"
                  type="button"
                  class="btn btn--ghost btn--sm h-10 w-10 rounded-md p-0 hover:text-red desk:h-7 desk:w-7"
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
        <button type="button" class="btn btn--outline btn--sm h-10 rounded-lg px-6 desk:h-9" :disabled="loadingMore" @click="loadMore">
          <UIcon v-if="loadingMore" name="i-lucide-loader-2" class="size-4 animate-spin" />
          {{ loadingMore ? $t('common.loading') : $t('notifications.loadMore') }}
        </button>
      </div>
    </template>

    <!-- 空状态 -->
    <div v-else class="card mt-4 flex flex-col items-center justify-center px-4 py-16 text-center">
      <span class="mk-status mk-status--muted mb-4 h-14 w-14"><UIcon name="i-lucide-bell-off" style="width: 26px; height: 26px" /></span>
      <div class="text-base font-semibold text-fg">{{ $t('notifications.noNotifications') }}</div>
      <div class="mt-1 max-w-sm text-sm text-n56">{{ $t('notifications.noNotificationsDesc') }}</div>
      <NuxtLink :to="storeContext.path('/products')" class="btn btn--filled btn--sm mt-5 h-9 rounded-lg px-5 no-underline">
        {{ $t('orders.goShopping') }}
      </NuxtLink>
    </div>

    <!-- 详情 / 公告 -->
    <UModal
      v-model:open="showDetailModal"
      :title="getItemTitle(activeDetailItem) || $t('notifications.detailTitle')"
    >
      <template #body>
        <div v-if="activeDetailItem" class="flex flex-col gap-4">
          <div class="flex flex-wrap items-center gap-2 text-xs text-n56">
            <span class="badge badge--neutral">{{ getCategoryLabel(activeDetailItem.category) }}</span>
            <span v-if="activeDetailItem.urgent" class="badge" style="background: #fee2e2; color: #b91c1c">{{ $t('notifications.urgent') }}</span>
            <span v-if="activeDetailItem.isAnnouncement" class="badge" style="background: #eef2ff; color: #4338ca">{{ $t('notifications.announcement') }}</span>
            <span class="tabular-nums">{{ formatItemTime(activeDetailItem.sendTime) }}</span>
          </div>

          <div
            class="rich-text break-words rounded-lg bg-n2 p-4 text-sm leading-[22px] text-fg ring-1 ring-inset ring-n8"
            v-html="sanitizeRichHtml(getItemContent(activeDetailItem))"
          />

          <!-- 关联订单 / 售后（公告与普通通知不显示） -->
          <div v-if="hasActionableTarget(activeDetailItem)" class="flex items-center justify-between gap-3 rounded-lg px-4 py-3 ring-1 ring-inset ring-n8">
            <div class="min-w-0 text-[13px] text-n56">
              {{ $t('notifications.relatedOrder') }}:
              <span class="font-medium tabular-nums text-fg">{{ activeDetailItem.relatedId }}</span>
            </div>
            <button type="button" class="btn btn--filled btn--sm h-9 shrink-0 rounded-lg px-4" @click="handleItemClick(activeDetailItem)">
              {{ getTargetActionText(activeDetailItem) }}
            </button>
          </div>
        </div>
      </template>
      <template #footer>
        <div class="flex w-full justify-end">
          <button type="button" class="btn btn--outline btn--md rounded-lg" @click="showDetailModal = false">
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
        <button type="button" class="btn btn--outline btn--md flex-1 rounded-lg" @click="showClearReadModal = false">
          {{ $t('common.cancel') }}
        </button>
        <button type="button" class="btn btn--danger btn--md flex-1 rounded-lg" :disabled="isMutatingAll" @click="confirmClearAllRead">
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
        <button type="button" class="btn btn--outline btn--md flex-1 rounded-lg" @click="showDeleteOneModal = false">
          {{ $t('common.cancel') }}
        </button>
        <button type="button" class="btn btn--danger btn--md flex-1 rounded-lg" @click="confirmDeleteOne">
          {{ $t('common.delete') }}
        </button>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import type { NotificationPageVM } from '~/composables/useNotificationPage'
import { sanitizeRichHtml } from '~/utils/rich-text'
import MarketPageHead from '../components/MarketPageHead.vue'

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
