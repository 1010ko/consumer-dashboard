<template>
  <div>
    <PageHeader :title="$t('entitlement.detailTitle')" back="/profile" />

    <div v-if="loading" class="flex flex-col gap-4">
      <div class="skeleton h-28 rounded-xl" />
      <div class="skeleton h-48 rounded-xl" />
    </div>

    <div v-else-if="error || !item" class="card flex flex-col items-center justify-center px-4 py-16 text-center">
      <UIcon name="i-lucide-circle-alert" class="mb-3 size-8 text-n32" />
      <div class="text-sm font-bold text-fg">{{ error }}</div>
      <button class="btn btn--tonal btn--sm mt-5" @click="fetchData">{{ $t('common.retry') }}</button>
    </div>

    <div v-else class="flex flex-col gap-4">
      <section class="card flex items-center gap-4 p-5">
        <img v-if="item.coverUrl" :src="item.coverUrl" :alt="item.productName" class="h-16 w-16 shrink-0 rounded-xl object-cover" />
        <span v-else class="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-n12 text-fg">
          <UIcon name="i-lucide-gift" class="size-7" />
        </span>
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2">
            <h2 class="truncate text-base font-extrabold text-fg">{{ item.productName }}</h2>
            <span class="badge shrink-0" :class="entitlementStatusBadge(item.status)">{{ $te(`entitlement.status.${item.status}`) ? $t(`entitlement.status.${item.status}`) : $t('entitlement.status.unknown') }}</span>
          </div>
          <div v-if="item.skuSpec" class="mt-0.5 truncate text-xs font-semibold text-n56">{{ item.skuSpec }}</div>
          <div v-if="valueText" class="mt-1 text-sm font-bold tabular-nums text-fg">{{ $t('entitlement.value', { value: valueText }) }}</div>
        </div>
      </section>

      <section class="card divide-y divide-n8">
        <div class="flex items-center justify-between gap-4 px-5 py-3 text-sm">
          <span class="text-n56">{{ $t('entitlement.enterprise') }}</span>
          <span class="truncate font-semibold text-fg">{{ item.enterpriseName || '—' }}</span>
        </div>
        <div class="flex items-center justify-between gap-4 px-5 py-3 text-sm">
          <span class="text-n56">{{ $t('entitlement.expiresAt') }}</span>
          <span class="font-semibold tabular-nums text-fg">
            {{ expiresText || '—' }}
            <span v-if="item.status === 'unused'" class="text-n56">{{ $t('entitlement.remainingDays', { n: item.remainingDays }) }}</span>
          </span>
        </div>
        <div v-if="usedText" class="flex items-center justify-between gap-4 px-5 py-3 text-sm">
          <span class="text-n56">{{ $t('entitlement.usedAt') }}</span>
          <span class="font-semibold tabular-nums text-fg">{{ usedText }}</span>
        </div>
        <div v-if="item.blessing" class="px-5 py-3 text-sm">
          <div class="text-n56">{{ $t('entitlement.blessing') }}</div>
          <p class="mt-1 whitespace-pre-line break-words font-semibold text-fg">{{ item.blessing }}</p>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { EntitlementDetailPageVM } from '~/composables/useEntitlementDetailPage'
import { entitlementStatusBadge } from '~/utils/entitlement'

const props = defineProps<{ vm: EntitlementDetailPageVM }>()
const { item, loading, error, valueText, expiresText, usedText, fetchData } = toRefs(props.vm)
</script>
