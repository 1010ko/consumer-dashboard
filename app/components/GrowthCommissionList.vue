<template>
  <div>
    <!-- Status filter -->
    <div class="no-scrollbar -mx-4 mb-4 overflow-x-auto px-4 tab:mx-0 tab:px-0">
      <div class="tabs">
        <button
          v-for="s in STATUSES"
          :key="s"
          type="button"
          class="tab"
          :class="{ 'tab--active': list.status === s }"
          @click="list.setStatus(s)"
        >
          {{ s ? $t(`growth.status.${s}`) : $t('common.all') }}
        </button>
      </div>
    </div>

    <ul v-if="list.items.length" class="card divide-y divide-n8">
      <li v-for="it in list.items" :key="it.id" class="flex items-start gap-3 px-4 py-3">
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-sm font-bold text-fg">{{ label('kind', it.kind) }}</span>
            <span class="badge" :class="STATUS_TONE[it.status] || 'badge--neutral'">{{ label('status', it.status) }}</span>
          </div>
          <div class="mt-0.5 text-xs font-medium text-n56">
            <template v-if="it.orderNo">{{ $t('common.orderNo') }} {{ maskOrderNo(it.orderNo) }} · </template>{{ formatDateTime(it.createdAt) }}
          </div>
          <div v-if="it.status === 'maturing' && it.matureAt" class="mt-0.5 text-xs font-medium text-n56">
            {{ $t('growth.matureAt', { date: formatDateTime(it.matureAt) }) }}
          </div>
          <div v-else-if="it.status === 'credited' && it.creditedAt" class="mt-0.5 text-xs font-medium text-n56">
            {{ $t('growth.creditedAt', { date: formatDateTime(it.creditedAt) }) }}
          </div>
        </div>
        <div class="shrink-0 text-right">
          <div class="text-sm font-black tabular-nums" :class="it.status === 'cancelled' ? 'text-n56 line-through' : 'text-accent'">
            +{{ formatMoney(it.amount, it.currency || 'USD') }}
          </div>
          <div v-if="Number(it.baseAmount || 0) > 0" class="mt-0.5 text-xs font-medium text-n56">
            {{ $t('growth.base', { amount: formatMoney(it.baseAmount, it.currency || 'USD') }) }}
          </div>
        </div>
      </li>
    </ul>
    <div v-else-if="list.loading" class="skeleton h-32 rounded-md" />
    <div v-else class="card px-4 py-10 text-center text-sm font-medium text-n56">
      {{ $t('growth.listEmpty') }}
    </div>

    <div v-if="list.hasMore" class="mt-4 flex justify-center">
      <button type="button" class="btn btn--sm" :disabled="list.loading" @click="list.loadMore()">
        {{ $t('common.viewMore') }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
/** 佣金明细（分销 / 代理共用）：状态筛选 + 列表 + 加载更多。订单号前端脱敏，不含买家信息。 */
import type { CommissionListVM } from '~/composables/useCommissionList'
import { formatDateTime, formatMoney } from '~/utils/money'

defineProps<{ list: CommissionListVM }>()

const { t, te } = useI18n()

const STATUSES = ['', 'pending', 'maturing', 'held', 'credited', 'cancelled']
const STATUS_TONE: Record<string, string> = {
  pending: 'badge--yellow',
  maturing: 'badge--violet',
  held: 'badge--red',
  crediting: 'badge--violet',
  credited: 'badge--green',
  cancelled: 'badge--neutral',
}

function label(group: 'kind' | 'status', value: string): string {
  const key = `growth.${group}.${value}`
  return te(key) ? t(key) : value
}

function maskOrderNo(no: string): string {
  return no.length > 8 ? `${no.slice(0, 4)}****${no.slice(-4)}` : no
}
</script>
