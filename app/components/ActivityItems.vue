<template>
  <div class="w-full">
    <template v-if="grantType === 'balance'">
      <div v-for="(item, i) in items" :key="i" class="text-center">
        <div class="text-xs font-bold text-n56">{{ $t('grantClaim.balanceLabel') }}</div>
        <div class="mt-1 text-3xl font-extrabold tabular-nums tracking-tighter text-fg">{{ formatMoney(item.amount, item.currency || 'USD') }}</div>
      </div>
    </template>
    <ul v-else class="flex flex-col gap-3">
      <li v-for="(item, i) in items" :key="i" class="flex items-center gap-3 text-left">
        <img v-if="item.coverUrl" :src="item.coverUrl" alt="" class="size-12 shrink-0 rounded-lg object-cover">
        <span v-else class="flex size-12 shrink-0 items-center justify-center rounded-lg bg-n12 text-n56">
          <UIcon name="i-lucide-gift" class="size-6" />
        </span>
        <div class="min-w-0 flex-1">
          <div class="text-sm font-extrabold text-fg break-words">
            {{ item.productName || $t('grantClaim.unknownProduct') }}
            <span v-if="(item.qty || 0) > 1" class="text-n56">× {{ item.qty }}</span>
          </div>
          <div v-if="item.skuSpec" class="mt-0.5 text-xs font-semibold text-n56 break-words">{{ item.skuSpec }}</div>
          <div v-if="Number(item.displayPrice) > 0" class="mt-0.5 text-xs font-semibold text-n56">
            {{ $t('grantClaim.productValue', { value: formatMoney(item.displayPrice, item.currency || 'USD') }) }}
          </div>
        </div>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import type { ActivityItem } from '~/utils/grant-claim'
import { formatMoney } from '~/utils/money'

/** 活动内容：余额金额或商品列表（领取前预览 / 揭晓 / 已领取共用） */
defineProps<{ items: ActivityItem[], grantType: string }>()
</script>
