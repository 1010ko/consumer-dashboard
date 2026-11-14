<template>
  <div>
    <ArcadePageHead :title="$t('afterSale.serviceTitle')" :subtitle="$t('afterSale.serviceSubTitle')" back="/profile" />

    <div class="grid grid-cols-[minmax(0,1fr)] gap-4 desk:grid-cols-[minmax(0,1fr)_440px] desk:items-start">
      <!-- 申请售后（Codashop 步骤卡样式：编号圆标 + 标题） -->
      <section class="ac-step" style="margin-top: 22px">
        <div class="ac-step__head">
          <span class="ac-step__num"><UIcon name="i-lucide-file-pen-line" style="width: 20px; height: 20px" /></span>
          <h2 class="ac-step__title">{{ $t('afterSale.applyAfterSale') }}</h2>
        </div>

        <div class="flex flex-col gap-4">
          <div>
            <label class="ac-label" for="as-order">{{ $t('afterSale.selectOrder') }}</label>
            <div class="relative">
              <select id="as-order" v-model="form.orderId" class="ac-input cursor-pointer appearance-none pr-10">
                <option value="" disabled>{{ $t('afterSale.selectOrderPlaceholder') }}</option>
                <option v-for="o in orderOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
              </select>
              <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#8a7795]" style="width: 16px; height: 16px" />
            </div>
            <p v-if="!orderOptions.length && !loadingOrders" class="ac-step__hint mt-1.5">
              {{ $t('afterSale.noEligibleOrders') }}
            </p>
          </div>

          <div class="grid gap-4 tab:grid-cols-2">
            <div>
              <label class="ac-label" for="as-type">{{ $t('afterSale.type') }}</label>
              <div class="relative">
                <select id="as-type" v-model="form.type" class="ac-input cursor-pointer appearance-none pr-10">
                  <option v-for="o in typeOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
                </select>
                <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#8a7795]" style="width: 16px; height: 16px" />
              </div>
            </div>
            <div>
              <label class="ac-label" for="as-reason">{{ $t('afterSale.reason') }}</label>
              <div class="relative">
                <select id="as-reason" v-model="form.reason" class="ac-input cursor-pointer appearance-none pr-10">
                  <option v-for="o in reasonOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
                </select>
                <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#8a7795]" style="width: 16px; height: 16px" />
              </div>
            </div>
          </div>

          <div>
            <label class="ac-label" for="as-desc">{{ $t('afterSale.desc') }} <span class="text-[#dc2626]">*</span></label>
            <textarea
              id="as-desc"
              v-model="form.desc"
              rows="4"
              maxlength="500"
              :placeholder="$t('afterSale.descPlaceholder')"
              class="ac-input"
            />
            <div class="mt-1.5 flex justify-between gap-2 text-xs">
              <span :class="form.desc.trim().length >= descMinLength ? 'invisible' : 'text-[#b45309]'">
                {{ $t('afterSale.descMinLength', { min: descMinLength }) }}
              </span>
              <span class="ac-step__hint tabular-nums">{{ form.desc.length }} / 500</span>
            </div>
          </div>

          <div>
            <span class="ac-label">{{ $t('afterSale.uploadEvidence') }}</span>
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
              class="upload"
              :data-busy="form.evidenceUploading"
              :disabled="form.evidenceUploading"
              @click="fileInputRef?.click()"
            >
              <template v-if="form.evidenceUploading">
                <UIcon name="i-lucide-loader-circle" class="mx-auto animate-spin text-accent" style="width: 24px; height: 24px" />
                <div class="mt-2 text-xs font-semibold text-accent">{{ $t('afterSale.uploading') }}</div>
              </template>
              <template v-else>
                <div class="flex items-center justify-center gap-2">
                  <UIcon name="i-lucide-camera" style="width: 20px; height: 20px" />
                  <span class="text-[13px] font-semibold">{{ $t('afterSale.uploadEvidenceTip') }}</span>
                </div>
                <div class="ac-step__hint mt-1">{{ $t('afterSale.uploadTip') }}</div>
              </template>
            </button>
            <div v-if="uploadedFileNames.length" class="mt-2 flex flex-wrap gap-2">
              <span v-for="(name, idx) in uploadedFileNames" :key="idx" class="file-chip">
                <UIcon name="i-lucide-image" style="width: 14px; height: 14px" />
                <span class="max-w-36 truncate">{{ name }}</span>
                <button
                  type="button"
                  class="file-chip__x"
                  :aria-label="$t('common.delete')"
                  @click="removeFile(idx)"
                >
                  <UIcon name="i-lucide-x" style="width: 12px; height: 12px" />
                </button>
              </span>
            </div>
          </div>

          <button
            type="button"
            class="ac-btn ac-btn--primary w-full"
            :disabled="!canSubmit || submitting"
            @click="submitAfterSale"
          >
            <UIcon v-if="submitting" name="i-lucide-loader-circle" class="animate-spin" style="width: 16px; height: 16px" />
            <UIcon v-else name="i-lucide-send" style="width: 16px; height: 16px" />
            {{ submitting ? $t('afterSale.submitting') : $t('afterSale.submitBtn') }}
          </button>
        </div>
      </section>

      <!-- 售后记录 -->
      <section class="ac-panel flex flex-col gap-4 p-5 desk:mt-[22px]">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2">
            <UIcon name="i-lucide-history" class="text-accent" style="width: 20px; height: 20px" />
            <h2 class="text-[17px] font-bold">{{ $t('afterSale.afterSaleRecords') }}</h2>
          </div>
          <span v-if="afterSales.length" class="badge badge--neutral">{{ afterSales.length }}</span>
        </div>

        <div v-if="loadingAfterSales" class="flex flex-col gap-3">
          <div v-for="i in 3" :key="i" class="h-20 animate-pulse rounded-lg bg-[#efe9f3]" />
        </div>

        <div v-else-if="!afterSales.length" class="flex flex-col items-center justify-center py-12 text-center">
          <span class="ac-status ac-status--ok mb-3 h-12 w-12"><UIcon name="i-lucide-shield-check" style="width: 24px; height: 24px" /></span>
          <span class="ac-muted text-sm">{{ $t('afterSale.noRequests') }}</span>
        </div>

        <div v-else class="flex flex-col gap-2.5">
          <button
            v-for="item in afterSales"
            :key="item.id"
            type="button"
            class="record"
            @click="viewDetail(item.id)"
          >
            <div class="flex w-full items-center justify-between gap-2">
              <div class="flex min-w-0 items-center gap-2">
                <span class="truncate text-sm font-semibold tabular-nums">{{ item.afterSaleNo }}</span>
                <span class="badge shrink-0" :class="statusBadgeClass(item.status)">{{ statusText(item.status) }}</span>
              </div>
              <span class="shrink-0 text-[15px] font-bold tabular-nums" style="color: var(--ac-price)">
                {{ formatMoney(item.refundAmount, item.refundCurrency || 'USD') }}
              </span>
            </div>
            <div class="ac-muted flex w-full items-center justify-between gap-2 text-xs">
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
import ArcadePageHead from '../components/ArcadePageHead.vue'

const props = defineProps<{ vm: AfterSalePageVM }>()
const {
  form, orderOptions, typeOptions, reasonOptions, loadingOrders, afterSales, loadingAfterSales,
  submitting, uploadedFileNames, canSubmit, descMinLength,
  statusText, statusBadgeClass, recordSubtext, viewDetail, handleFileUpload, removeFile, submitAfterSale,
} = toRefs(props.vm)

const fileInputRef = ref<HTMLInputElement | null>(null)
</script>

<style scoped>
/* 上传区：浅紫虚线框 */
.upload {
  width: 100%; border-radius: 10px; border: 1.5px dashed #d6c9de; background: #faf8fc; padding: 18px; text-align: center;
  color: var(--ac-step-muted); transition: border-color 0.15s ease, background-color 0.15s ease;
}
.upload:hover:not(:disabled) { border-color: var(--color-accent-56); background: #f6f3ff; }
.upload[data-busy="true"] { border-color: var(--color-accent); background: #f6f3ff; }

.file-chip {
  display: inline-flex; height: 28px; align-items: center; gap: 6px; border-radius: 9999px; background: #f3eff6;
  padding: 0 4px 0 10px; font-size: 12px; color: var(--ac-step-ink);
}
.file-chip__x { display: flex; height: 20px; width: 20px; align-items: center; justify-content: center; border-radius: 9999px; color: var(--ac-step-muted); }
.file-chip__x:hover { background: #e6dcee; color: var(--ac-step-ink); }

/* 售后记录行：白底细描边 */
.record {
  display: flex; width: 100%; flex-direction: column; gap: 6px; border-radius: 10px; background: #fff; padding: 12px 14px;
  text-align: left; box-shadow: inset 0 0 0 1px var(--ac-step-line); transition: box-shadow 0.15s ease, background-color 0.15s ease;
}
.record:hover { background: #faf8fc; box-shadow: inset 0 0 0 1px var(--color-accent-56); }

</style>
