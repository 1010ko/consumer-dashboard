<template>
  <div>
    <PageHeader
      :title="$t('notifications.title')"
      :subtitle="$t('notifications.subtitle')"
      back="/profile"
    />

    <!-- 4 Stats Cards -->
    <div class="mb-5 grid grid-cols-2 gap-3 tab:grid-cols-4 tab:gap-4">
      <!-- Unread -->
      <div class="card flex flex-col justify-between p-3.5 tab:p-4">
        <div class="flex items-center justify-between text-xs font-semibold text-n56">
          <span>{{ $t('notifications.statUnread') }}</span>
          <UIcon name="i-lucide-bell" class="size-4 text-accent" />
        </div>
        <div class="mt-2 text-2xl font-extrabold tabular-nums tracking-tight text-accent tab:text-3xl">
          {{ unreadCount }}
        </div>
      </div>

      <!-- Today -->
      <div class="card flex flex-col justify-between p-3.5 tab:p-4">
        <div class="flex items-center justify-between text-xs font-semibold text-n56">
          <span>{{ $t('notifications.statToday') }}</span>
          <UIcon name="i-lucide-calendar-days" class="size-4 text-n56" />
        </div>
        <div class="mt-2 text-2xl font-extrabold tabular-nums tracking-tight text-fg tab:text-3xl">
          {{ todayCount }}
        </div>
      </div>

      <!-- Total -->
      <div class="card flex flex-col justify-between p-3.5 tab:p-4">
        <div class="flex items-center justify-between text-xs font-semibold text-n56">
          <span>{{ $t('notifications.statTotal') }}</span>
          <UIcon name="i-lucide-inbox" class="size-4 text-n56" />
        </div>
        <div class="mt-2 text-2xl font-extrabold tabular-nums tracking-tight text-fg tab:text-3xl">
          {{ totalCount }}
        </div>
      </div>

      <!-- Read -->
      <div class="card flex flex-col justify-between p-3.5 tab:p-4">
        <div class="flex items-center justify-between text-xs font-semibold text-n56">
          <span>{{ $t('notifications.statRead') }}</span>
          <UIcon name="i-lucide-check-circle-2" class="size-4 text-green" />
        </div>
        <div class="mt-2 text-2xl font-extrabold tabular-nums tracking-tight text-green tab:text-3xl">
          {{ readCount }}
        </div>
      </div>
    </div>

    <!-- Filter Tabs & Actions Toolbar -->
    <div class="mb-4 flex flex-col gap-3 tab:flex-row tab:items-center tab:justify-between">
      <!-- Tabs -->
      <div class="no-scrollbar -mx-4 overflow-x-auto px-4 tab:mx-0 tab:px-0">
        <div class="tabs">
          <button
            v-for="cat in categories"
            :key="cat.key"
            type="button"
            class="tab flex items-center gap-1.5"
            :class="{ 'tab--active': activeCategory === cat.key }"
            @click="switchCategory(cat.key)"
          >
            <span>{{ cat.label }}</span>
            <span v-if="getCategoryCount(cat.key) > 0" class="text-xs tabular-nums text-n56">
              ({{ getCategoryCount(cat.key) }})
            </span>
          </button>
        </div>
      </div>

      <!-- Quick Actions -->
      <div class="flex items-center gap-2 self-end tab:self-auto shrink-0">
        <!-- Unread only toggle -->
        <button
          type="button"
          class="btn btn--sm gap-1.5"
          :class="unreadOnly ? 'btn--filled' : 'btn--tonal'"
          @click="toggleUnreadOnly"
        >
          <UIcon :name="unreadOnly ? 'i-lucide-check' : 'i-lucide-filter'" class="size-3.5" />
          <span>{{ $t('notifications.unreadOnly') }}</span>
        </button>

        <!-- Mark all as read -->
        <button
          type="button"
          class="btn btn--tonal btn--sm gap-1.5"
          :disabled="unreadCount === 0 || isMutatingAll"
          @click="markAllAsRead"
        >
          <UIcon name="i-lucide-check-check" class="size-3.5" />
          <span>{{ $t('notifications.markAllRead') }}</span>
        </button>

        <!-- Clear all read -->
        <button
          type="button"
          class="btn btn--ghost btn--sm gap-1.5 text-red-hover hover:bg-red-16"
          :disabled="readCount === 0 || isMutatingAll"
          @click="promptClearAllRead"
        >
          <UIcon name="i-lucide-trash-2" class="size-3.5" />
          <span>{{ $t('notifications.clearAllRead') }}</span>
        </button>
      </div>
    </div>

    <!-- Loading Skeletons -->
    <div v-if="loading" class="flex flex-col gap-3">
      <div v-for="i in 4" :key="i" class="card flex flex-col gap-3 p-4">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2">
            <div class="skeleton h-8 w-8 rounded-lg" />
            <div class="skeleton h-4 w-48" />
          </div>
          <div class="skeleton h-4 w-20" />
        </div>
        <div class="skeleton h-3 w-5/6" />
        <div class="skeleton h-3 w-1/2" />
      </div>
    </div>

    <!-- List -->
    <div v-else-if="notifications.length > 0" class="flex flex-col gap-3">
      <div
        v-for="item in notifications"
        :key="item.id"
        class="card card--hover group relative flex cursor-pointer flex-col gap-2.5 p-4 transition-all duration-150"
        :class="{ 'ring-accent/30 bg-n6': !item.isRead }"
        @click="handleItemClick(item)"
      >
        <!-- Top Row: Unread Dot + Icon + Title + Badges + Actions -->
        <div class="flex items-start justify-between gap-3">
          <div class="flex min-w-0 items-start gap-3">
            <!-- Icon with unread indicator -->
            <div class="relative shrink-0">
              <div
                class="flex h-9 w-9 items-center justify-center rounded-xl transition-colors"
                :class="[
                  item.urgent
                    ? 'bg-red-16 text-red-hover'
                    : item.isAnnouncement
                      ? 'bg-violet-16 text-violet'
                      : !item.isRead
                        ? 'bg-accent/15 text-accent'
                        : 'bg-n8 text-n72',
                ]"
              >
                <UIcon :name="getCategoryIcon(item.category)" class="size-5" />
              </div>
              <!-- Red unread dot -->
              <span
                v-if="!item.isRead"
                class="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-red ring-2 ring-bg"
              />
            </div>

            <!-- Title & Badges -->
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <span
                  class="text-sm font-bold tracking-tight text-fg transition-colors group-hover:text-accent"
                  :class="{ 'font-extrabold': !item.isRead }"
                >
                  {{ getItemTitle(item) }}
                </span>

                <!-- Urgent badge -->
                <span
                  v-if="item.urgent"
                  class="inline-flex items-center rounded bg-red-16 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-red-hover ring-1 ring-inset ring-red/20"
                >
                  {{ $t('notifications.urgent') }}
                </span>

                <!-- Announcement badge -->
                <span
                  v-if="item.isAnnouncement"
                  class="inline-flex items-center rounded bg-violet-16 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-violet ring-1 ring-inset ring-violet/20"
                >
                  {{ $t('notifications.announcement') }}
                </span>
              </div>
            </div>
          </div>

          <!-- Item Action Buttons -->
          <div class="flex shrink-0 items-center gap-1" @click.stop>
            <!-- Mark as read -->
            <button
              v-if="!item.isRead"
              type="button"
              class="btn btn--ghost btn--sm text-xs font-semibold text-accent hover:bg-accent-16"
              :disabled="actionLoading.has(item.id)"
              @click.stop="markAsRead(item)"
            >
              {{ $t('notifications.markAsRead') }}
            </button>

            <!-- Mark as unread (not allowed for announcement) -->
            <button
              v-else-if="!item.isAnnouncement"
              type="button"
              class="btn btn--ghost btn--sm text-xs font-semibold text-n56 hover:bg-n8 hover:text-fg"
              :disabled="actionLoading.has(item.id)"
              @click.stop="markAsUnread(item)"
            >
              {{ $t('notifications.markAsUnread') }}
            </button>

            <!-- Delete (not allowed for announcement) -->
            <button
              v-if="!item.isAnnouncement"
              type="button"
              class="btn btn--ghost btn--sm h-8 w-8 p-0 text-n56 hover:bg-red-16 hover:text-red-hover"
              :title="$t('notifications.delete')"
              :disabled="actionLoading.has(item.id)"
              @click.stop="promptDeleteItem(item)"
            >
              <UIcon name="i-lucide-trash-2" class="size-4" />
            </button>
          </div>
        </div>

        <!-- Content -->
        <p class="text-sm font-medium leading-relaxed text-n72 line-clamp-3 tab:line-clamp-2 pl-12">
          {{ getItemContent(item) }}
        </p>

        <!-- Meta Footer: Category, Time, RelatedId, Channel -->
        <div class="flex flex-wrap items-center gap-x-3 gap-y-1 pl-12 text-xs font-semibold text-n56">
          <span>{{ getCategoryLabel(item.category) }}</span>
          <span class="text-n32">·</span>
          <span class="tabular-nums">{{ formatItemTime(item.sendTime) }}</span>

          <template v-if="item.relatedId">
            <span class="text-n32">·</span>
            <span class="inline-flex items-center gap-1 text-fg/80">
              <span>{{ $t('notifications.relatedOrder') }}:</span>
              <span class="font-bold tabular-nums text-accent hover:underline">{{ item.relatedId }}</span>
            </span>
          </template>

          <span class="text-n32">·</span>
          <span>{{ $t('notifications.channel') }}: {{ $t('notifications.channelInbox') }}</span>
        </div>
      </div>

      <!-- Load more button -->
      <div v-if="hasMore" class="mt-4 flex justify-center">
        <button
          type="button"
          class="btn btn--tonal btn--md"
          :disabled="loadingMore"
          @click="loadMore"
        >
          <UIcon v-if="loadingMore" name="i-lucide-loader-2" class="size-4 animate-spin" />
          <span>{{ loadingMore ? $t('common.loading') : $t('notifications.loadMore') }}</span>
        </button>
      </div>
    </div>

    <!-- Empty State -->
    <div v-else class="card flex flex-col items-center justify-center px-4 py-16 text-center">
      <UIcon name="i-lucide-bell-off" class="mb-3 size-10 text-n32" />
      <div class="text-sm font-bold text-fg">
        {{ $t('notifications.noNotifications') }}
      </div>
      <div class="mt-1 max-w-sm text-sm font-medium text-n56">
        {{ $t('notifications.noNotificationsDesc') }}
      </div>
      <NuxtLink :to="storeContext.path('/products')" class="btn btn--tonal btn--sm mt-5 no-underline">
        {{ $t('orders.goShopping') }}
      </NuxtLink>
    </div>

    <!-- Notification Detail & Announcement Modal -->
    <UModal
      v-model:open="showDetailModal"
      :title="getItemTitle(activeDetailItem) || $t('notifications.detailTitle')"
    >
      <template #body>
        <div v-if="activeDetailItem" class="flex flex-col gap-4">
          <!-- Meta tags -->
          <div class="flex flex-wrap items-center gap-2 text-xs font-semibold text-n56">
            <span class="badge badge--neutral">{{ getCategoryLabel(activeDetailItem.category) }}</span>
            <span v-if="activeDetailItem.urgent" class="badge bg-red-16 text-red-hover">
              {{ $t('notifications.urgent') }}
            </span>
            <span v-if="activeDetailItem.isAnnouncement" class="badge bg-violet-16 text-violet">
              {{ $t('notifications.announcement') }}
            </span>
            <span class="tabular-nums">{{ formatItemTime(activeDetailItem.sendTime) }}</span>
          </div>

          <!-- Content -->
          <div class="rounded-xl bg-n8 p-4 text-sm font-medium leading-relaxed text-fg whitespace-pre-wrap break-words">
            {{ getItemContent(activeDetailItem) }}
          </div>

          <!-- Related Order Info -->
          <div v-if="activeDetailItem.relatedId" class="flex items-center justify-between rounded-xl bg-n4 p-3 ring-1 ring-inset ring-n8">
            <div class="text-xs font-semibold text-n56">
              <span>{{ $t('notifications.relatedOrder') }}: </span>
              <span class="font-bold text-fg tabular-nums">{{ activeDetailItem.relatedId }}</span>
            </div>
            <button
              type="button"
              class="btn btn--filled btn--sm"
              @click="handleItemClick(activeDetailItem)"
            >
              {{ $t('notifications.jumpToRelated') }}
            </button>
          </div>
        </div>
      </template>

      <template #footer>
        <div class="flex justify-end gap-2">
          <button type="button" class="btn btn--tonal btn--md" @click="showDetailModal = false">
            {{ $t('common.close') }}
          </button>
        </div>
      </template>
    </UModal>

    <!-- Clear All Read Confirm Modal -->
    <UModal
      v-model:open="showClearReadModal"
      :title="$t('notifications.deleteConfirmTitle')"
      :description="$t('notifications.deleteConfirmDesc')"
    >
      <template #footer>
        <div class="flex justify-end gap-2">
          <button type="button" class="btn btn--ghost btn--md" @click="showClearReadModal = false">
            {{ $t('common.cancel') }}
          </button>
          <button
            type="button"
            class="btn btn--danger btn--md"
            :disabled="isMutatingAll"
            @click="confirmClearAllRead"
          >
            {{ isMutatingAll ? $t('common.submitting') : $t('notifications.clearAllRead') }}
          </button>
        </div>
      </template>
    </UModal>

    <!-- Delete Single Item Confirm Modal -->
    <UModal
      v-model:open="showDeleteOneModal"
      :title="$t('notifications.deleteOneConfirmTitle')"
      :description="$t('notifications.deleteOneConfirmDesc')"
    >
      <template #footer>
        <div class="flex justify-end gap-2">
          <button type="button" class="btn btn--ghost btn--md" @click="showDeleteOneModal = false">
            {{ $t('common.cancel') }}
          </button>
          <button
            type="button"
            class="btn btn--danger btn--md"
            @click="confirmDeleteOne"
          >
            {{ $t('common.delete') }}
          </button>
        </div>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import type { NotificationPageVM } from '~/composables/useNotificationPage'

const props = defineProps<{
  vm: NotificationPageVM
}>()

const {
  loading,
  loadingMore,
  actionLoading,
  notifications,
  total,
  page,
  pageSize,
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
  itemToDelete,
  isMutatingAll,
  pushNotificationEnabled,
  getItemTitle,
  getItemContent,
  formatItemTime,
  getCategoryIcon,
  getCategoryLabel,
  getCategoryCount,
  fetchList,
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
  openDetailModal,
} = props.vm

const storeContext = useStoreContext()
</script>
