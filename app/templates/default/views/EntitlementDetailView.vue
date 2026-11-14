<template>
  <div>
    <MarketPageHead
      :title="$t('entitlement.detailTitle')"
      parent="/entitlements"
      :parent-label="$t('entitlements.title')"
    />

    <div v-if="loading" class="grid gap-4 desk:grid-cols-[minmax(0,1fr)_360px]">
      <div class="flex flex-col gap-4">
        <div class="skeleton h-28 rounded-lg" />
        <div class="skeleton h-48 rounded-lg" />
      </div>
      <div class="skeleton h-72 rounded-lg" />
    </div>

    <div v-else-if="error || !item" class="card flex flex-col items-center justify-center px-4 py-16 text-center">
      <span class="mk-status mk-status--error mb-4 h-14 w-14"><UIcon name="i-lucide-circle-alert" style="width: 26px; height: 26px" /></span>
      <div class="text-base font-semibold text-fg">{{ error }}</div>
      <button type="button" class="btn btn--outline btn--sm mt-5 h-9 rounded-lg px-5" @click="fetchData">{{ $t('common.retry') }}</button>
    </div>

    <div v-else class="grid grid-cols-[minmax(0,1fr)] gap-4 desk:grid-cols-[minmax(0,1fr)_360px] desk:items-start">
      <div class="flex flex-col gap-4">
        <!-- 权益概要 + 去使用 -->
        <section class="card overflow-hidden">
          <div class="flex items-center gap-4 p-5">
            <MarketThumb :src="item.coverUrl" :name="item.productName" class="h-16 w-16 rounded-lg" text-class="text-2xl" />
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2">
                <h2 class="truncate text-lg font-semibold leading-7 text-fg">{{ item.productName }}</h2>
                <span class="badge shrink-0" :class="entitlementStatusBadge(item.status)">{{ statusText(item.status) }}</span>
              </div>
              <div v-if="item.skuSpec" class="mt-0.5 truncate text-[13px] text-n56">{{ item.skuSpec }}</div>
              <div v-if="valueText" class="mk-price mt-1 text-base">{{ $t('entitlement.value', { value: valueText }) }}</div>
            </div>
          </div>

          <!-- 去使用 / 重新使用 -->
          <div v-if="canUse" class="flex flex-col gap-3 border-t border-n8 bg-n2 p-5 tab:flex-row tab:items-center tab:justify-between">
            <div class="min-w-0 text-[13px] leading-5">
              <p v-if="!usageEnabled" class="text-n56">{{ $t('entitlements.usageDisabled') }}</p>
              <p v-else-if="item.status === 'delivery_failed'" class="text-red">
                {{ $t('entitlement.failedHint') }}
                <NuxtLink :to="storeContext.path('/customer-service')" class="underline">{{ $t('entitlement.contactService') }}</NuxtLink>
              </p>
              <p v-else class="text-n56">{{ $t('entitlement.useHint') }}</p>
            </div>
            <button
              type="button"
              class="btn btn--filled btn--md h-11 shrink-0 gap-1.5 rounded-lg px-6"
              :disabled="!usageEnabled"
              @click="openUse"
            >
              <UIcon :name="item.status === 'delivery_failed' ? 'i-lucide-rotate-ccw' : 'i-lucide-play'" class="size-4" />
              {{ item.status === 'delivery_failed' ? $t('entitlement.retryUse') : $t('entitlement.useNow') }}
            </button>
          </div>
        </section>

        <!-- 交付物：卡密默认脱敏，二次验证后显示 -->
        <section v-if="item.status === 'delivered'" class="card flex flex-col gap-3 p-5">
          <h3 class="mk-title" style="font-size: 16px; line-height: 24px">{{ $t('entitlement.deliverableTitle') }}</h3>
          <div v-if="deliverableLoading" class="flex justify-center py-6">
            <UIcon name="i-lucide-loader-circle" class="size-6 animate-spin text-accent" />
          </div>
          <div v-else-if="deliverableError" class="mk-alert mk-alert--error items-center justify-between">
            <span>{{ deliverableError }}</span>
            <button type="button" class="btn btn--outline btn--sm h-8 shrink-0 rounded-md bg-white" @click="fetchDeliverable">{{ $t('common.retry') }}</button>
          </div>
          <template v-else-if="deliverable">
            <div v-if="deliverable.kind === 'topup'" class="flex flex-col text-sm">
              <div class="mk-alert mk-alert--ok mb-2">
                <UIcon name="i-lucide-circle-check" />
                <span>{{ $t('entitlement.topupDelivered') }}</span>
              </div>
              <div v-for="(val, key) in topupElements" :key="key" class="flex justify-between gap-3 border-b border-n8 py-2.5 last:border-b-0">
                <span class="shrink-0 text-n56">{{ fieldLabel(String(key)) }}</span>
                <span class="truncate font-medium text-fg">{{ val }}</span>
              </div>
            </div>
            <CardSecretPanel v-else :cards="deliverable.cards || []" :masked="!!deliverable.masked" :reveal="revealCards" />
          </template>
        </section>

        <!-- 基本信息 -->
        <section class="card">
          <div class="flex items-center justify-between gap-4 border-b border-n8 px-5 py-3.5 text-sm">
            <span class="shrink-0 text-n56">{{ $t('entitlement.enterprise') }}</span>
            <span class="truncate font-medium text-fg">{{ item.enterpriseName || '—' }}</span>
          </div>
          <div class="flex items-center justify-between gap-4 px-5 py-3.5 text-sm" :class="item.blessing && 'border-b border-n8'">
            <span class="shrink-0 text-n56">{{ $t('entitlement.expiresAt') }}</span>
            <span class="text-right font-medium tabular-nums text-fg">
              {{ expiresText || '—' }}
              <span v-if="canUse" class="font-normal text-n56">{{ $t('entitlement.remainingDays', { n: item.remainingDays }) }}</span>
            </span>
          </div>
          <div v-if="item.blessing" class="px-5 py-3.5 text-sm">
            <div class="text-n56">{{ $t('entitlement.blessing') }}</div>
            <p class="mt-1 whitespace-pre-line break-words leading-[22px] text-fg">{{ item.blessing }}</p>
          </div>
        </section>
      </div>

      <!-- 时间线：领取 → 使用 → 交付 / 失败（过期：领取 → 已过期） -->
      <section class="card p-5">
        <h3 class="mk-title mb-4" style="font-size: 16px; line-height: 24px">{{ $t('entitlement.timelineTitle') }}</h3>
        <ol class="flex flex-col">
          <li v-for="(step, idx) in timeline" :key="step.key" class="relative flex gap-3 pb-5 last:pb-0">
            <span
              v-if="idx < timeline.length - 1"
              class="absolute left-[7px] top-5 h-[calc(100%-16px)] w-px"
              :class="step.state === 'done' ? 'bg-accent' : 'bg-n12'"
            />
            <span
              class="relative mt-1 size-[15px] shrink-0 rounded-full border-2"
              :class="{
                'border-accent bg-accent': step.state === 'done',
                'border-accent bg-white': step.state === 'current',
                'border-n20 bg-white': step.state === 'pending',
                'border-red bg-red': step.state === 'fail',
              }"
            />
            <div class="min-w-0">
              <div class="text-sm font-medium leading-[22px]" :class="step.state === 'fail' ? 'text-red' : step.state === 'pending' ? 'text-n56' : 'text-fg'">
                {{ $t(`entitlement.timeline.${step.key}`) }}
              </div>
              <div class="text-xs tabular-nums text-n56">{{ step.time ? formatDateTime(step.time) : (step.state === 'current' ? $t('entitlement.timeline.waiting') : '—') }}</div>
            </div>
          </li>
        </ol>
      </section>
    </div>

    <!-- 去使用：商品需要下单要素时填表，否则只确认 -->
    <UModal v-model:open="useDialogOpen" :title="$t('entitlement.useDialogTitle')" :description="$t('entitlement.useDialogDesc')" :ui="{ content: 'max-w-md' }">
      <template #body>
        <div v-if="fieldsLoading" class="flex justify-center py-6">
          <UIcon name="i-lucide-loader-circle" class="size-6 animate-spin text-accent" />
        </div>
        <form v-else class="flex flex-col gap-4" @submit.prevent="submitUse">
          <p v-if="!fields.length" class="text-sm text-n56">{{ $t('entitlement.useNoFields') }}</p>
          <div v-for="field in fields" :key="field.atomCode">
            <label class="label">
              {{ fieldLabel(field.atomCode) }}
              <span v-if="field.required" class="text-red">*</span>
            </label>
            <select v-if="fieldOptions[field.atomCode]?.length" v-model="fieldValues[field.atomCode]" class="field h-11 rounded-lg">
              <option value="" disabled>{{ $t('orderConfirm.pleaseSelect') }}</option>
              <option v-for="opt in fieldOptions[field.atomCode]" :key="opt.value" :value="opt.value">{{ opt.nativeName || opt.value }}</option>
            </select>
            <textarea v-else-if="field.control === 'TEXTAREA'" v-model="fieldValues[field.atomCode]" class="field field--textarea min-h-20 rounded-lg" />
            <input v-else v-model="fieldValues[field.atomCode]" type="text" class="field h-11 rounded-lg" :placeholder="$t('orderConfirm.phDefault', { label: fieldLabel(field.atomCode) })">
          </div>
          <div v-if="useError" class="mk-alert mk-alert--error">
            <UIcon name="i-lucide-circle-x" />
            <span>{{ useError }}</span>
          </div>
        </form>
      </template>
      <template #footer>
        <button type="button" class="btn btn--outline btn--md flex-1 rounded-lg" @click="useDialogOpen = false">{{ $t('common.cancel') }}</button>
        <button type="button" class="btn btn--filled btn--md flex-1 gap-1.5 rounded-lg" :disabled="useSubmitting || fieldsLoading || missingRequired" @click="submitUse">
          <UIcon v-if="useSubmitting" name="i-lucide-loader-circle" class="size-4 animate-spin" />
          {{ $t('entitlement.confirmUse') }}
        </button>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import type { EntitlementDetailPageVM } from '~/composables/useEntitlementDetailPage'
import { entitlementStatusBadge } from '~/utils/entitlement'
import { formatDateTime } from '~/utils/money'
import MarketPageHead from '../components/MarketPageHead.vue'
import MarketThumb from '../components/MarketThumb.vue'

const props = defineProps<{ vm: EntitlementDetailPageVM }>()
const {
  item, loading, error, valueText, expiresText, timeline, canUse, usageEnabled,
  deliverable, deliverableLoading, deliverableError, topupElements, fetchDeliverable, revealCards,
  useDialogOpen, useSubmitting, fieldsLoading, fields, fieldOptions, fieldValues, useError, missingRequired,
  fetchData, openUse, submitUse, fieldLabel,
} = toRefs(props.vm)

const storeContext = useStoreContext()
const { t, te } = useI18n()
function statusText(status: string) {
  return te(`entitlement.status.${status}`) ? t(`entitlement.status.${status}`) : t('entitlement.status.unknown')
}
</script>
