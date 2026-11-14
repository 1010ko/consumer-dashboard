<template>
  <div>
    <PageHeader :title="$t('entitlement.detailTitle')" back="/entitlements" />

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
        <img v-if="item.coverUrl" :src="item.coverUrl" :alt="item.productName" class="h-16 w-16 shrink-0 rounded-xl object-cover">
        <span v-else class="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-n12 text-fg">
          <UIcon name="i-lucide-gift" class="size-7" />
        </span>
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2">
            <h2 class="truncate text-base font-extrabold text-fg">{{ item.productName }}</h2>
            <span class="badge shrink-0" :class="entitlementStatusBadge(item.status)">{{ statusText(item.status) }}</span>
          </div>
          <div v-if="item.skuSpec" class="mt-0.5 truncate text-xs font-semibold text-n56">{{ item.skuSpec }}</div>
          <div v-if="valueText" class="mt-1 text-sm font-bold tabular-nums text-fg">{{ $t('entitlement.value', { value: valueText }) }}</div>
        </div>
      </section>

      <!-- 去使用 / 重新使用 -->
      <section v-if="canUse" class="card flex flex-col gap-2 p-5">
        <button
          type="button"
          class="btn btn--filled btn--md gap-1.5"
          :disabled="!usageEnabled"
          @click="openUse"
        >
          <UIcon :name="item.status === 'delivery_failed' ? 'i-lucide-rotate-ccw' : 'i-lucide-play'" class="size-4" />
          {{ item.status === 'delivery_failed' ? $t('entitlement.retryUse') : $t('entitlement.useNow') }}
        </button>
        <p v-if="!usageEnabled" class="text-xs font-semibold text-n56">{{ $t('entitlements.usageDisabled') }}</p>
        <p v-else-if="item.status === 'delivery_failed'" class="text-xs font-semibold text-red-hover">
          {{ $t('entitlement.failedHint') }}
          <NuxtLink :to="storeContext.path('/customer-service')" class="underline">{{ $t('entitlement.contactService') }}</NuxtLink>
        </p>
        <p v-else class="text-xs font-semibold text-n56">{{ $t('entitlement.useHint') }}</p>
      </section>

      <!-- 交付物：卡密默认脱敏，二次验证后显示 -->
      <section v-if="item.status === 'delivered'" class="card flex flex-col gap-3 p-5">
        <h3 class="text-sm font-extrabold text-fg">{{ $t('entitlement.deliverableTitle') }}</h3>
        <div v-if="deliverableLoading" class="flex justify-center py-6">
          <UIcon name="i-lucide-loader-circle" class="size-6 animate-spin text-accent" />
        </div>
        <div v-else-if="deliverableError" class="flex items-center justify-between gap-2 text-xs font-semibold text-n56">
          {{ deliverableError }}
          <button class="btn btn--tonal btn--sm" @click="fetchDeliverable">{{ $t('common.retry') }}</button>
        </div>
        <template v-else-if="deliverable">
          <div v-if="deliverable.kind === 'topup'" class="flex flex-col gap-1.5 text-xs">
            <p class="font-semibold text-n56">{{ $t('entitlement.topupDelivered') }}</p>
            <div v-for="(val, key) in topupElements" :key="key" class="flex justify-between gap-3 border-b border-n8/40 py-1.5">
              <span class="text-n56">{{ fieldLabel(String(key)) }}</span>
              <span class="truncate font-semibold text-fg">{{ val }}</span>
            </div>
          </div>
          <CardSecretPanel v-else :cards="deliverable.cards || []" :masked="!!deliverable.masked" :reveal="revealCards" />
        </template>
      </section>

      <!-- 时间线：领取 → 使用 → 交付 / 失败（过期：领取 → 已过期） -->
      <section class="card p-5">
        <h3 class="mb-3 text-sm font-extrabold text-fg">{{ $t('entitlement.timelineTitle') }}</h3>
        <ol class="flex flex-col">
          <li v-for="(step, idx) in timeline" :key="step.key" class="relative flex gap-3 pb-4 last:pb-0">
            <span
              v-if="idx < timeline.length - 1"
              class="absolute left-[7px] top-4 h-[calc(100%-8px)] w-px"
              :class="step.state === 'done' ? 'bg-accent/60' : 'bg-n12'"
            />
            <span
              class="relative mt-0.5 size-[15px] shrink-0 rounded-full border-2"
              :class="{
                'border-accent bg-accent': step.state === 'done',
                'border-accent bg-transparent': step.state === 'current',
                'border-n24 bg-transparent': step.state === 'pending',
                'border-red-hover bg-red-hover': step.state === 'fail',
              }"
            />
            <div class="min-w-0">
              <div class="text-sm font-bold" :class="step.state === 'fail' ? 'text-red-hover' : step.state === 'pending' ? 'text-n48' : 'text-fg'">
                {{ $t(`entitlement.timeline.${step.key}`) }}
              </div>
              <div class="text-xs tabular-nums text-n56">{{ step.time ? formatDateTime(step.time) : (step.state === 'current' ? $t('entitlement.timeline.waiting') : '—') }}</div>
            </div>
          </li>
        </ol>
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
            <span v-if="canUse" class="text-n56">{{ $t('entitlement.remainingDays', { n: item.remainingDays }) }}</span>
          </span>
        </div>
        <div v-if="item.blessing" class="px-5 py-3 text-sm">
          <div class="text-n56">{{ $t('entitlement.blessing') }}</div>
          <p class="mt-1 whitespace-pre-line break-words font-semibold text-fg">{{ item.blessing }}</p>
        </div>
      </section>
    </div>

    <!-- 去使用：商品需要下单要素时填表，否则只确认 -->
    <UModal v-model:open="useDialogOpen" :title="$t('entitlement.useDialogTitle')" :description="$t('entitlement.useDialogDesc')" :ui="{ content: 'max-w-md' }">
      <template #body>
        <div v-if="fieldsLoading" class="flex justify-center py-6">
          <UIcon name="i-lucide-loader-circle" class="size-6 animate-spin text-accent" />
        </div>
        <form v-else class="flex flex-col gap-4" @submit.prevent="submitUse">
          <p v-if="!fields.length" class="text-sm font-semibold text-n56">{{ $t('entitlement.useNoFields') }}</p>
          <div v-for="field in fields" :key="field.atomCode">
            <label class="label">
              {{ fieldLabel(field.atomCode) }}
              <span v-if="field.required" class="text-red-hover">*</span>
            </label>
            <select v-if="fieldOptions[field.atomCode]?.length" v-model="fieldValues[field.atomCode]" class="field">
              <option value="" disabled>{{ $t('orderConfirm.pleaseSelect') }}</option>
              <option v-for="opt in fieldOptions[field.atomCode]" :key="opt.value" :value="opt.value">{{ opt.nativeName || opt.value }}</option>
            </select>
            <textarea v-else-if="field.control === 'TEXTAREA'" v-model="fieldValues[field.atomCode]" class="field field--textarea min-h-20" />
            <input v-else v-model="fieldValues[field.atomCode]" type="text" class="field" :placeholder="$t('orderConfirm.phDefault', { label: fieldLabel(field.atomCode) })">
          </div>
          <p v-if="useError" class="text-xs font-semibold text-red-hover">{{ useError }}</p>
        </form>
      </template>
      <template #footer>
        <button type="button" class="btn btn--tonal btn--md flex-1" @click="useDialogOpen = false">{{ $t('common.cancel') }}</button>
        <button type="button" class="btn btn--filled btn--md flex-1 gap-1.5" :disabled="useSubmitting || fieldsLoading || missingRequired" @click="submitUse">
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
