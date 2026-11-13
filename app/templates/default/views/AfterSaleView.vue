<template>
  <div>
    <PageHeader :title="$t('afterSale.serviceTitle')" :subtitle="$t('afterSale.serviceSubTitle')" back="/profile" />

    <div class="grid grid-cols-[minmax(0,1fr)] gap-4 desk:grid-cols-[1.1fr_1fr] desk:items-start">
      <!-- 申请售后 -->
      <section class="card flex flex-col gap-4 p-5">
        <div class="flex items-center gap-2">
          <UIcon name="i-lucide-file-pen-line" class="size-5 text-accent" />
          <h2 class="h-card text-fg">{{ $t('afterSale.applyAfterSale') }}</h2>
        </div>

        <div>
          <label class="label">{{ $t('afterSale.selectOrder') }}</label>
          <div class="relative">
            <select v-model="form.orderId" class="field cursor-pointer appearance-none pr-10">
              <option value="" disabled>{{ $t('afterSale.selectOrderPlaceholder') }}</option>
              <option v-for="o in orderOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
            </select>
            <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-n56" />
          </div>
          <p v-if="!orderOptions.length && !loadingOrders" class="mt-1.5 text-xs font-semibold text-n56">
            {{ $t('afterSale.noEligibleOrders') }}
          </p>
        </div>

        <div class="grid gap-4 tab:grid-cols-2">
          <div>
            <label class="label">{{ $t('afterSale.type') }}</label>
            <div class="relative">
              <select v-model="form.type" class="field cursor-pointer appearance-none pr-10">
                <option v-for="o in typeOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
              </select>
              <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-n56" />
            </div>
          </div>
          <div>
            <label class="label">{{ $t('afterSale.reason') }}</label>
            <div class="relative">
              <select v-model="form.reason" class="field cursor-pointer appearance-none pr-10">
                <option v-for="o in reasonOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
              </select>
              <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-n56" />
            </div>
          </div>
        </div>

        <div>
          <label class="label">{{ $t('afterSale.desc') }} <span class="text-accent">*</span></label>
          <textarea
            v-model="form.desc"
            rows="4"
            maxlength="500"
            :placeholder="$t('afterSale.descPlaceholder')"
            class="field field--textarea"
          />
          <div class="mt-1.5 flex justify-between gap-2 text-xs font-semibold">
            <span :class="form.desc.trim().length >= descMinLength ? 'invisible' : 'text-yellow'">
              {{ $t('afterSale.descMinLength', { min: descMinLength }) }}
            </span>
            <span class="tabular-nums text-n56">{{ form.desc.length }} / 500</span>
          </div>
        </div>

        <div>
          <label class="label">{{ $t('afterSale.uploadEvidence') }}</label>
          <input
            ref="fileInputRef"
            type="file"
            multiple
            accept="image/png,image/jpeg,image/webp"
            class="hidden"
            @change="handleFileUpload"
          />
          <button
            type="button"
            class="w-full rounded-xl border border-dashed p-5 text-center transition-colors"
            :class="form.evidenceUploading ? 'border-accent bg-accent-16' : 'border-n16 bg-n4 hover:bg-n8'"
            :disabled="form.evidenceUploading"
            @click="fileInputRef?.click()"
          >
            <template v-if="form.evidenceUploading">
              <UIcon name="i-lucide-loader-circle" class="mx-auto size-6 animate-spin text-accent" />
              <div class="mt-2 text-xs font-bold text-accent">{{ $t('afterSale.uploading') }}</div>
            </template>
            <template v-else>
              <div class="flex items-center justify-center gap-2 text-n56">
                <UIcon name="i-lucide-camera" class="size-5" />
                <span class="text-xs font-bold">{{ $t('afterSale.uploadEvidenceTip') }}</span>
              </div>
              <div class="mt-1 text-xs font-medium text-n56">{{ $t('afterSale.uploadTip') }}</div>
            </template>
          </button>
          <div v-if="uploadedFileNames.length" class="mt-2 flex flex-wrap gap-2">
            <span v-for="(name, idx) in uploadedFileNames" :key="idx" class="badge badge--neutral h-7 gap-1.5 pl-2 pr-1">
              <UIcon name="i-lucide-image" class="size-3.5 text-n56" />
              <span class="max-w-36 truncate">{{ name }}</span>
              <button
                type="button"
                class="flex size-5 items-center justify-center rounded text-n56 hover:bg-n12 hover:text-fg"
                :aria-label="$t('common.delete')"
                @click="removeFile(idx)"
              >
                <UIcon name="i-lucide-x" class="size-3" />
              </button>
            </span>
          </div>
        </div>

        <button
          type="button"
          class="btn btn--filled btn--lg w-full"
          :disabled="!canSubmit || submitting"
          @click="submitAfterSale"
        >
          <UIcon v-if="submitting" name="i-lucide-loader-circle" class="size-4 animate-spin" />
          <UIcon v-else name="i-lucide-send" class="size-4" />
          {{ submitting ? $t('afterSale.submitting') : $t('afterSale.submitBtn') }}
        </button>
      </section>

      <!-- 售后记录 -->
      <section class="card flex flex-col gap-4 p-5">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2">
            <UIcon name="i-lucide-history" class="size-5 text-accent" />
            <h2 class="h-card text-fg">{{ $t('afterSale.afterSaleRecords') }}</h2>
          </div>
          <span v-if="afterSales.length" class="badge badge--neutral">{{ afterSales.length }}</span>
        </div>

        <div v-if="loadingAfterSales" class="flex flex-col gap-3">
          <div v-for="i in 3" :key="i" class="skeleton h-20 rounded-xl" />
        </div>

        <div v-else-if="!afterSales.length" class="flex flex-col items-center justify-center py-14 text-center">
          <UIcon name="i-lucide-shield-check" class="mb-2 size-10 text-n32" />
          <span class="text-sm font-semibold text-n56">{{ $t('afterSale.noRequests') }}</span>
        </div>

        <div v-else class="flex flex-col gap-3">
          <button
            v-for="item in afterSales"
            :key="item.id"
            type="button"
            class="card card--hover flex flex-col gap-2 bg-n4 p-4 text-left"
            @click="viewDetail(item.id)"
          >
            <div class="flex w-full items-center justify-between gap-2">
              <div class="flex min-w-0 items-center gap-2">
                <span class="truncate text-sm font-bold tabular-nums text-fg">{{ item.afterSaleNo }}</span>
                <span class="badge shrink-0" :class="statusBadgeClass(item.status)">{{ statusText(item.status) }}</span>
              </div>
              <span class="shrink-0 text-base font-extrabold tabular-nums text-fg">
                {{ formatMoney(item.refundAmount, item.refundCurrency || 'USD') }}
              </span>
            </div>
            <div class="flex w-full items-center justify-between gap-2 text-xs font-semibold text-n56">
              <span class="min-w-0 truncate">{{ recordSubtext(item) }}</span>
              <span class="shrink-0 tabular-nums">{{ formatDateTime(item.createdAt) }}</span>
            </div>
          </button>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { AfterSalePageVM } from '~/composables/useAfterSalePage'
import { formatDateTime, formatMoney } from '~/utils/money'

const props = defineProps<{ vm: AfterSalePageVM }>()
const {
  form, orderOptions, typeOptions, reasonOptions, loadingOrders, afterSales, loadingAfterSales,
  submitting, uploadedFileNames, canSubmit, descMinLength,
  statusText, statusBadgeClass, recordSubtext, viewDetail, handleFileUpload, removeFile, submitAfterSale,
} = toRefs(props.vm)

const fileInputRef = ref<HTMLInputElement | null>(null)
</script>
