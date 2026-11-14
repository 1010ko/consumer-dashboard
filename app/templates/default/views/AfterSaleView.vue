<template>
  <div>
    <MarketPageHead :title="$t('afterSale.serviceTitle')" :subtitle="$t('afterSale.serviceSubTitle')" />

    <div class="grid grid-cols-[minmax(0,1fr)] gap-4 desk:grid-cols-[minmax(0,1fr)_440px] desk:items-start">
      <!-- 申请售后 -->
      <section class="card flex flex-col gap-4 p-5 desk:p-6">
        <h2 class="mk-title" style="font-size: 18px; line-height: 26px">{{ $t('afterSale.applyAfterSale') }}</h2>

        <div>
          <label class="label" for="as-order">{{ $t('afterSale.selectOrder') }}</label>
          <div class="relative">
            <select id="as-order" v-model="form.orderId" class="field h-11 cursor-pointer appearance-none rounded-lg pr-10">
              <option value="" disabled>{{ $t('afterSale.selectOrderPlaceholder') }}</option>
              <option v-for="o in orderOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
            </select>
            <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-n56" style="width: 16px; height: 16px" />
          </div>
          <p v-if="!orderOptions.length && !loadingOrders" class="mt-1.5 text-xs text-n56">
            {{ $t('afterSale.noEligibleOrders') }}
          </p>
        </div>

        <div class="grid gap-4 tab:grid-cols-2">
          <div>
            <label class="label" for="as-type">{{ $t('afterSale.type') }}</label>
            <div class="relative">
              <select id="as-type" v-model="form.type" class="field h-11 cursor-pointer appearance-none rounded-lg pr-10">
                <option v-for="o in typeOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
              </select>
              <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-n56" style="width: 16px; height: 16px" />
            </div>
          </div>
          <div>
            <label class="label" for="as-reason">{{ $t('afterSale.reason') }}</label>
            <div class="relative">
              <select id="as-reason" v-model="form.reason" class="field h-11 cursor-pointer appearance-none rounded-lg pr-10">
                <option v-for="o in reasonOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
              </select>
              <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-n56" style="width: 16px; height: 16px" />
            </div>
          </div>
        </div>

        <div>
          <label class="label" for="as-desc">{{ $t('afterSale.desc') }} <span class="text-red">*</span></label>
          <textarea
            id="as-desc"
            v-model="form.desc"
            rows="4"
            maxlength="500"
            :placeholder="$t('afterSale.descPlaceholder')"
            class="field field--textarea rounded-lg"
          />
          <div class="mt-1.5 flex justify-between gap-2 text-xs">
            <span :class="form.desc.trim().length >= descMinLength ? 'invisible' : 'text-yellow'">
              {{ $t('afterSale.descMinLength', { min: descMinLength }) }}
            </span>
            <span class="tabular-nums text-n56">{{ form.desc.length }} / 500</span>
          </div>
        </div>

        <div>
          <span class="label block">{{ $t('afterSale.uploadEvidence') }}</span>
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
            class="w-full rounded-lg border border-dashed p-5 text-center transition-colors"
            :class="form.evidenceUploading ? 'border-accent bg-accent-16' : 'border-n20 bg-n2 hover:border-accent hover:bg-white'"
            :disabled="form.evidenceUploading"
            @click="fileInputRef?.click()"
          >
            <template v-if="form.evidenceUploading">
              <UIcon name="i-lucide-loader-circle" class="mx-auto size-6 animate-spin text-accent" />
              <div class="mt-2 text-[13px] font-medium text-accent-pressed">{{ $t('afterSale.uploading') }}</div>
            </template>
            <template v-else>
              <div class="flex items-center justify-center gap-2 text-n72">
                <UIcon name="i-lucide-camera" style="width: 18px; height: 18px" />
                <span class="text-sm font-medium">{{ $t('afterSale.uploadEvidenceTip') }}</span>
              </div>
              <div class="mt-1 text-xs text-n56">{{ $t('afterSale.uploadTip') }}</div>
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
          class="btn btn--filled btn--md h-11 w-full rounded-lg"
          :disabled="!canSubmit || submitting"
          @click="submitAfterSale"
        >
          <UIcon v-if="submitting" name="i-lucide-loader-circle" class="size-4 animate-spin" />
          <UIcon v-else name="i-lucide-send" class="size-4" />
          {{ submitting ? $t('afterSale.submitting') : $t('afterSale.submitBtn') }}
        </button>
      </section>

      <!-- 售后记录 -->
      <section class="card flex flex-col gap-4 p-5 desk:p-6">
        <div class="flex items-center justify-between">
          <h2 class="mk-title" style="font-size: 18px; line-height: 26px">{{ $t('afterSale.afterSaleRecords') }}</h2>
          <span v-if="afterSales.length" class="text-sm tabular-nums text-n56">{{ afterSales.length }}</span>
        </div>

        <div v-if="loadingAfterSales" class="flex flex-col gap-3">
          <div v-for="i in 3" :key="i" class="skeleton h-20 rounded-lg" />
        </div>

        <div v-else-if="!afterSales.length" class="flex flex-col items-center justify-center py-12 text-center">
          <span class="mk-status mk-status--muted mb-3 h-12 w-12"><UIcon name="i-lucide-shield-check" style="width: 22px; height: 22px" /></span>
          <span class="text-sm text-n56">{{ $t('afterSale.noRequests') }}</span>
        </div>

        <div v-else class="flex flex-col gap-2">
          <button
            v-for="item in afterSales"
            :key="item.id"
            type="button"
            class="flex flex-col gap-1.5 rounded-lg bg-white p-3.5 text-left ring-1 ring-inset ring-n8 transition-shadow hover:ring-accent-56"
            @click="viewDetail(item.id)"
          >
            <div class="flex w-full items-center justify-between gap-2">
              <div class="flex min-w-0 items-center gap-2">
                <span class="truncate text-sm font-medium tabular-nums text-fg">{{ item.afterSaleNo }}</span>
                <span class="badge shrink-0" :class="statusBadgeClass(item.status)">{{ statusText(item.status) }}</span>
              </div>
              <span class="mk-price shrink-0 text-base">
                {{ formatMoney(item.refundAmount, item.refundCurrency || 'USD') }}
              </span>
            </div>
            <div class="flex w-full items-center justify-between gap-2 text-xs text-n56">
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
import MarketPageHead from '../components/MarketPageHead.vue'

const props = defineProps<{ vm: AfterSalePageVM }>()
const {
  form, orderOptions, typeOptions, reasonOptions, loadingOrders, afterSales, loadingAfterSales,
  submitting, uploadedFileNames, canSubmit, descMinLength,
  statusText, statusBadgeClass, recordSubtext, viewDetail, handleFileUpload, removeFile, submitAfterSale,
} = toRefs(props.vm)

const fileInputRef = ref<HTMLInputElement | null>(null)
</script>
