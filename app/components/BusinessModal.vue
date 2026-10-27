<template>
  <UModal v-model:open="isOpen" :title="$t('business.modalTitle')" :ui="{ content: 'max-w-lg' }">
    <template #body>
      <!-- Success State -->
      <div v-if="isSuccess" class="flex flex-col items-center py-6 text-center">
        <div class="mb-4 flex size-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-500">
          <UIcon name="i-lucide-check-circle-2" class="size-8" />
        </div>
        <h3 class="text-lg font-bold text-fg">{{ $t('business.submitSuccess') }}</h3>
        <p class="mt-2 max-w-sm text-sm font-medium leading-relaxed text-n56">
          {{ $t('business.submitSuccessDesc') }}
        </p>
        <button
          type="button"
          class="btn btn--filled btn--md mt-6 w-full max-w-xs"
          @click="isOpen = false"
        >
          {{ $t('business.understood') }}
        </button>
      </div>

      <!-- Form State -->
      <div v-else class="flex flex-col gap-4">
        <p class="text-xs font-medium text-n56">
          {{ $t('business.modalDesc') }}
        </p>

        <!-- Partner Type Selection -->
        <div>
          <label class="label">{{ $t('business.partnerType') }}</label>
          <div class="grid grid-cols-3 gap-2">
            <button
              v-for="t in partnerTypes"
              :key="t.key"
              type="button"
              class="flex flex-col items-center gap-1.5 rounded-xl border p-2.5 text-center transition-all"
              :class="partnerType === t.key
                ? 'border-accent bg-accent/10 text-accent font-bold shadow-sm'
                : 'border-n8 bg-n4 text-n64 hover:border-n16 hover:bg-n8 font-semibold'"
              @click="partnerType = t.key"
            >
              <UIcon :name="t.icon" class="size-4" />
              <span class="text-xs">{{ $t(t.labelKey) }}</span>
            </button>
          </div>
          <p class="mt-1.5 text-[11px] font-medium text-n48">
            {{ currentTypeDesc }}
          </p>
        </div>

        <!-- Form fields -->
        <form class="flex flex-col gap-3.5" @submit.prevent="handleSubmit">
          <!-- Company Name -->
          <div>
            <label class="label" for="bm-company">
              {{ $t('business.companyName') }}
              <span class="text-rose-500">*</span>
            </label>
            <input
              id="bm-company"
              v-model="form.companyName"
              type="text"
              maxlength="128"
              class="field"
              :placeholder="$t('business.companyNamePlaceholder')"
              @input="clearError"
            />
          </div>

          <!-- Contact Name -->
          <div>
            <label class="label" for="bm-contact-name">
              {{ $t('business.contactName') }}
              <span class="text-rose-500">*</span>
            </label>
            <input
              id="bm-contact-name"
              v-model="form.contactName"
              type="text"
              maxlength="64"
              class="field"
              :placeholder="$t('business.contactNamePlaceholder')"
              @input="clearError"
            />
          </div>

          <!-- Contact Way -->
          <div>
            <label class="label" for="bm-contact-way">
              {{ $t('business.contactWay') }}
              <span class="text-rose-500">*</span>
            </label>
            <input
              id="bm-contact-way"
              v-model="form.contactWay"
              type="text"
              maxlength="254"
              class="field"
              :placeholder="$t('business.contactWayPlaceholder')"
              @input="clearError"
            />
          </div>

          <!-- Remark -->
          <div>
            <div class="flex items-center justify-between">
              <label class="label" for="bm-remark">
                {{ $t('business.remark') }}
              </label>
              <span class="text-[11px] text-n48">{{ form.remark.length }}/2000</span>
            </div>
            <textarea
              id="bm-remark"
              v-model="form.remark"
              maxlength="2000"
              class="field field--textarea"
              :placeholder="$t('business.remarkPlaceholder')"
              rows="3"
            />
          </div>

          <!-- Error Alert Banner -->
          <div
            v-if="errorMessage"
            role="alert"
            class="flex items-start gap-2 rounded-xl bg-rose-500/10 p-3 text-xs font-semibold text-rose-500 border border-rose-500/20"
          >
            <UIcon name="i-lucide-alert-circle" class="size-4 shrink-0 mt-0.5" />
            <span class="flex-1">{{ errorMessage }}</span>
          </div>
        </form>
      </div>
    </template>

    <template #footer>
      <div v-if="!isSuccess" class="flex w-full items-center justify-end gap-3">
        <button
          type="button"
          class="btn btn--tonal btn--md"
          :disabled="isSubmitting"
          @click="isOpen = false"
        >
          {{ $t('common.cancel') }}
        </button>
        <button
          type="button"
          class="btn btn--filled btn--md min-w-[100px]"
          :disabled="isSubmitting"
          @click="handleSubmit"
        >
          <UIcon v-if="isSubmitting" name="i-lucide-loader-2" class="size-4 animate-spin" />
          <span>{{ isSubmitting ? $t('business.submitting') : $t('business.submit') }}</span>
        </button>
      </div>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import type { BusinessPartnerType } from '~/composables/useBusinessModal'

const emit = defineEmits<{
  close: []
}>()

const { t } = useI18n()
const { initialPartnerType } = useBusinessModal()
const { submitBusinessApplication } = useBusinessApi()

const isOpen = ref(true)
watch(isOpen, (val) => {
  if (!val) {
    emit('close')
  }
})

const partnerTypes = [
  { key: 'supplier' as BusinessPartnerType, labelKey: 'business.supplier', descKey: 'business.supplierDesc', icon: 'i-lucide-package' },
  { key: 'agency' as BusinessPartnerType, labelKey: 'business.agency', descKey: 'business.agencyDesc', icon: 'i-lucide-briefcase' },
  { key: 'enterprise' as BusinessPartnerType, labelKey: 'business.enterprise', descKey: 'business.enterpriseDesc', icon: 'i-lucide-building-2' },
]

const partnerType = ref<BusinessPartnerType>(initialPartnerType.value || 'supplier')

const currentTypeDesc = computed(() => {
  const current = partnerTypes.find(p => p.key === partnerType.value)
  return current ? t(current.descKey) : ''
})

const form = reactive({
  companyName: '',
  contactName: '',
  contactWay: '',
  remark: '',
})

const isSubmitting = ref(false)
const isSuccess = ref(false)
const errorMessage = ref('')

function clearError() {
  if (errorMessage.value) errorMessage.value = ''
}

async function handleSubmit() {
  clearError()

  const company = form.companyName.trim()
  const contact = form.contactName.trim()
  const contactWay = form.contactWay.trim()
  const remark = form.remark.trim()

  if (!company || !contact || !contactWay) {
    errorMessage.value = t('business.fillRequired')
    return
  }

  // 手机号或邮箱基本格式验证
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactWay)
  const isPhone = /^[\d\s+\-()]{6,32}$/.test(contactWay)
  if (!isEmail && !isPhone) {
    errorMessage.value = t('business.invalidContact')
    return
  }

  isSubmitting.value = true
  try {
    await submitBusinessApplication({
      partnerType: partnerType.value,
      companyName: company,
      contactName: contact,
      contactWay,
      remark,
    })
    isSuccess.value = true
  } catch (err: any) {
    errorMessage.value = err?.message || t('apiErrors.unknown')
  } finally {
    isSubmitting.value = false
  }
}
</script>
