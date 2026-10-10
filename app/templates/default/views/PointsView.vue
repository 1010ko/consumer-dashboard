<template>
  <div>
    <PageHeader :title="$t('points.title')" back="/profile" />

    <!-- Balance -->
    <section class="card mb-5 flex items-center gap-4 px-5 py-5">
      <div class="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">
        <UIcon name="i-lucide-coins" class="size-6" />
      </div>
      <div class="min-w-0">
        <div class="text-sm font-medium text-n56">{{ $t('points.balance') }}</div>
        <div class="text-3xl font-black tabular-nums text-fg">{{ balance }}</div>
      </div>
      <div class="ml-auto hidden max-w-72 text-right text-xs font-medium text-n56 tab:block">
        {{ $t('points.hint') }}
      </div>
    </section>

    <!-- History -->
    <section>
      <SectionHeading :title="$t('points.historyTitle')" />

      <div v-if="loading" class="flex flex-col gap-2">
        <div v-for="i in 4" :key="i" class="skeleton h-16 rounded-md" />
      </div>

      <div v-else-if="error" class="card px-4 py-10 text-center text-sm font-medium text-n56">
        {{ error }}
        <button type="button" class="btn btn--sm ml-2" @click="fetchPoints">{{ $t('common.retry') }}</button>
      </div>

      <ul v-else-if="items.length" class="card divide-y divide-n8">
        <li v-for="it in items" :key="it.id" class="flex items-center gap-3 px-4 py-3">
          <div class="min-w-0 flex-1">
            <div class="truncate text-sm font-bold text-fg">{{ it.reason || bizTypeText(it.bizType) }}</div>
            <div class="mt-0.5 text-xs font-medium text-n56">
              {{ bizTypeText(it.bizType) }} · {{ formatDateTime(it.createdAt) }}
            </div>
          </div>
          <div class="text-right">
            <div class="text-base font-black tabular-nums" :class="Number(it.change) > 0 ? 'text-green-500' : 'text-red-hover'">
              {{ Number(it.change) > 0 ? '+' : '' }}{{ it.change }}
            </div>
            <div class="text-xs font-medium tabular-nums text-n56">{{ $t('points.balanceAfter', { n: it.balanceAfter }) }}</div>
          </div>
        </li>
      </ul>

      <div v-else class="card flex flex-col items-center justify-center px-4 py-16 text-center">
        <UIcon name="i-lucide-coins" class="mb-3 size-8 text-n32" />
        <div class="text-sm font-bold text-fg">{{ $t('points.empty') }}</div>
        <div class="mt-1 text-sm font-medium text-n56">{{ $t('points.emptyDesc') }}</div>
      </div>

      <div v-if="pageCount > 1" class="mt-4 flex items-center justify-center gap-3 text-sm font-medium text-n72">
        <button type="button" class="btn btn--sm" :disabled="page <= 1" @click="goPage(page - 1)">
          <UIcon name="i-lucide-chevron-left" class="size-4" />
        </button>
        <span class="tabular-nums">{{ page }} / {{ pageCount }}</span>
        <button type="button" class="btn btn--sm" :disabled="page >= pageCount" @click="goPage(page + 1)">
          <UIcon name="i-lucide-chevron-right" class="size-4" />
        </button>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { PointsPageVM } from '~/composables/usePointsPage'
import { formatDateTime } from '~/utils/money'

const props = defineProps<{ vm: PointsPageVM }>()
const {
  loading, error, balance, items, page, pageCount,
  bizTypeText, fetchPoints, goPage,
} = toRefs(props.vm)
</script>
