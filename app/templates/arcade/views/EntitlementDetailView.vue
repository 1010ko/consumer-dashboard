<template>
  <div>
    <ArcadePageHead :title="$t('entitlement.detailTitle')" back="/entitlements" />

    <div v-if="loading" class="flex flex-col gap-4">
      <div class="ac-panel h-28 animate-pulse" />
      <div class="ac-panel h-48 animate-pulse" />
    </div>

    <div v-else-if="error || !item" class="ac-panel flex flex-col items-center justify-center px-4 py-16 text-center">
      <span class="ac-status ac-status--error mb-4 h-14 w-14"><UIcon name="i-lucide-circle-alert" style="width: 26px; height: 26px" /></span>
      <div class="text-base font-bold">{{ error }}</div>
      <button type="button" class="ac-btn ac-btn--primary mt-5" @click="fetchData">{{ $t('common.retry') }}</button>
    </div>

    <div v-else class="grid grid-cols-[minmax(0,1fr)] gap-4 desk:grid-cols-[minmax(0,1fr)_380px] desk:items-start">
      <div class="flex flex-col gap-4">
        <!-- 商品概要 + 去使用 -->
        <section class="ac-panel">
          <div class="flex items-center gap-4 p-5">
            <ArcadeThumb :src="item.coverUrl" :name="item.productName" class="h-16 w-16 rounded-lg" text-class="text-2xl" />
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2">
                <h2 class="truncate text-[17px] font-bold">{{ item.productName }}</h2>
                <span class="badge shrink-0" :class="entitlementStatusBadge(item.status)">{{ statusText(item.status) }}</span>
              </div>
              <div v-if="item.skuSpec" class="ac-muted mt-0.5 truncate text-[13px]">{{ item.skuSpec }}</div>
              <div v-if="valueText" class="mt-1 text-sm font-bold tabular-nums" style="color: var(--ac-price)">{{ $t('entitlement.value', { value: valueText }) }}</div>
            </div>
          </div>

          <!-- 去使用 / 重新使用 -->
          <div v-if="canUse" class="ac-line flex flex-col gap-2 border-t px-5 py-4 tab:flex-row tab:items-center tab:justify-between">
            <p v-if="!usageEnabled" class="ac-muted text-[13px]">{{ $t('entitlements.usageDisabled') }}</p>
            <p v-else-if="item.status === 'delivery_failed'" class="text-[13px] text-[#b91c1c]">
              {{ $t('entitlement.failedHint') }}
              <NuxtLink :to="storeContext.path('/customer-service')" class="underline">{{ $t('entitlement.contactService') }}</NuxtLink>
            </p>
            <p v-else class="ac-muted text-[13px]">{{ $t('entitlement.useHint') }}</p>
            <button
              type="button"
              class="ac-btn ac-btn--primary shrink-0"
              :disabled="!usageEnabled"
              @click="openUse"
            >
              <UIcon :name="item.status === 'delivery_failed' ? 'i-lucide-rotate-ccw' : 'i-lucide-play'" style="width: 16px; height: 16px" />
              {{ item.status === 'delivery_failed' ? $t('entitlement.retryUse') : $t('entitlement.useNow') }}
            </button>
          </div>
        </section>

        <!-- 交付物：卡密默认脱敏，二次验证后显示 -->
        <section v-if="item.status === 'delivered'" class="ac-panel flex flex-col gap-3 p-5">
          <h3 class="text-[17px] font-bold">{{ $t('entitlement.deliverableTitle') }}</h3>
          <div v-if="deliverableLoading" class="flex justify-center py-6">
            <UIcon name="i-lucide-loader-circle" class="animate-spin text-accent" style="width: 24px; height: 24px" />
          </div>
          <div v-else-if="deliverableError" class="ac-alert ac-alert--error items-center justify-between">
            <span>{{ deliverableError }}</span>
            <button type="button" class="ac-btn ac-btn--line ac-btn--sm" @click="fetchDeliverable">{{ $t('common.retry') }}</button>
          </div>
          <template v-else-if="deliverable">
            <div v-if="deliverable.kind === 'topup'" class="flex flex-col text-sm">
              <p class="ac-alert ac-alert--ok mb-2">
                <UIcon name="i-lucide-circle-check" />
                <span>{{ $t('entitlement.topupDelivered') }}</span>
              </p>
              <div v-for="(val, key) in topupElements" :key="key" class="ac-line flex justify-between gap-3 border-b py-2 last:border-b-0">
                <span class="ac-muted">{{ fieldLabel(String(key)) }}</span>
                <span class="truncate font-semibold">{{ val }}</span>
              </div>
            </div>
            <!-- 卡密面板是共享组件（深色设计），放在深色内衬里保持原样可读 -->
            <div v-else class="secret-well">
              <CardSecretPanel :cards="deliverable.cards || []" :masked="!!deliverable.masked" :reveal="revealCards" />
            </div>
          </template>
        </section>

        <!-- 基本信息 -->
        <section class="ac-panel">
          <dl class="text-sm">
            <div class="flex items-center justify-between gap-4 px-5 py-3.5">
              <dt class="ac-muted shrink-0">{{ $t('entitlement.enterprise') }}</dt>
              <dd class="truncate font-semibold">{{ item.enterpriseName || '—' }}</dd>
            </div>
            <div class="ac-line flex items-center justify-between gap-4 border-t px-5 py-3.5">
              <dt class="ac-muted shrink-0">{{ $t('entitlement.expiresAt') }}</dt>
              <dd class="text-right font-semibold tabular-nums">
                {{ expiresText || '—' }}
                <span v-if="canUse" class="ac-muted font-normal">{{ $t('entitlement.remainingDays', { n: item.remainingDays }) }}</span>
              </dd>
            </div>
            <div v-if="item.blessing" class="ac-line border-t px-5 py-3.5">
              <dt class="ac-muted">{{ $t('entitlement.blessing') }}</dt>
              <dd class="mt-1 whitespace-pre-line break-words font-semibold">{{ item.blessing }}</dd>
            </div>
          </dl>
        </section>
      </div>

      <!-- 时间线：领取 → 使用 → 交付 / 失败（过期：领取 → 已过期） -->
      <aside class="desk:sticky desk:top-[calc(var(--header-h)+16px)]">
        <section class="ac-panel p-5">
          <h3 class="mb-4 text-[17px] font-bold">{{ $t('entitlement.timelineTitle') }}</h3>
          <ol class="flex flex-col">
            <li v-for="(step, idx) in timeline" :key="step.key" class="relative flex gap-3 pb-5 last:pb-0">
              <span
                v-if="idx < timeline.length - 1"
                class="absolute left-[7px] top-4 h-[calc(100%-8px)] w-0.5"
                :style="{ background: step.state === 'done' ? 'var(--color-accent)' : 'var(--ac-step-line)' }"
              />
              <span class="tl-dot relative mt-0.5 size-4 shrink-0 rounded-full" :data-state="step.state" />
              <div class="min-w-0">
                <div
                  class="text-sm font-semibold"
                  :class="step.state === 'fail' ? 'text-[#b91c1c]' : step.state === 'pending' ? 'ac-muted' : ''"
                >
                  {{ $t(`entitlement.timeline.${step.key}`) }}
                </div>
                <div class="ac-muted text-xs tabular-nums">
                  {{ step.time ? formatDateTime(step.time) : (step.state === 'current' ? $t('entitlement.timeline.waiting') : '—') }}
                </div>
              </div>
            </li>
          </ol>
        </section>
      </aside>
    </div>

    <!-- 去使用：商品需要下单要素时填表，否则只确认 -->
    <UModal v-model:open="useDialogOpen" :title="$t('entitlement.useDialogTitle')" :description="$t('entitlement.useDialogDesc')" :ui="{ content: 'max-w-md' }">
      <template #body>
        <div v-if="fieldsLoading" class="flex justify-center py-6">
          <UIcon name="i-lucide-loader-circle" class="animate-spin text-accent" style="width: 24px; height: 24px" />
        </div>
        <form v-else class="flex flex-col gap-4" @submit.prevent="submitUse">
          <p v-if="!fields.length" class="text-sm text-n56">{{ $t('entitlement.useNoFields') }}</p>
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
          <p v-if="useError" class="text-xs text-red-hover">{{ useError }}</p>
        </form>
      </template>
      <template #footer>
        <button type="button" class="ac-btn ac-btn--ghost flex-1" @click="useDialogOpen = false">{{ $t('common.cancel') }}</button>
        <button type="button" class="ac-btn ac-btn--primary flex-1" :disabled="useSubmitting || fieldsLoading || missingRequired" @click="submitUse">
          <UIcon v-if="useSubmitting" name="i-lucide-loader-circle" class="animate-spin" style="width: 16px; height: 16px" />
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
import ArcadePageHead from '../components/ArcadePageHead.vue'
import ArcadeThumb from '../components/ArcadeThumb.vue'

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

<style scoped>
/* 时间线圆点：完成 = 实心紫；当前 = 紫圈；待定 = 灰圈；失败 = 实心红 */
.tl-dot { background: #fff; box-shadow: inset 0 0 0 2px var(--ac-step-line); }
.tl-dot[data-state="done"] { background: var(--color-accent); box-shadow: none; }
.tl-dot[data-state="current"] { box-shadow: inset 0 0 0 2px var(--color-accent); }
.tl-dot[data-state="fail"] { background: #dc2626; box-shadow: none; }

/* 卡密面板（共享组件，按深色底设计）放在深紫内衬里 */
.secret-well { border-radius: 10px; background: var(--color-bg); padding: 12px; color: var(--color-fg); }

</style>
