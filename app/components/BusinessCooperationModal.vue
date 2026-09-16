<template>
  <UModal v-model:open="isOpen" :title="modalTitle" :description="$t('cooperation.desc')" :ui="{ content: 'max-w-md' }">
    <template #body>
      <!-- Success view -->
      <div v-if="isSubmitted" class="flex flex-col items-center text-center py-2">
        <div class="flex h-14 w-14 items-center justify-center rounded-2xl bg-green/16 text-green mb-3.5">
          <UIcon name="i-lucide-check-circle-2" class="size-8" />
        </div>
        <h3 class="text-lg font-bold text-white mb-1.5">{{ $t('cooperation.successTitle') }}</h3>
        <p class="text-xs font-semibold leading-5 text-n56 mb-4 max-w-sm">
          {{ $t('cooperation.successDesc') }}
        </p>

        <!-- Summary card -->
        <div class="card w-full p-4 text-left flex flex-col gap-2.5 mb-5 bg-n4 border border-n8 rounded-xl">
          <div class="flex items-center justify-between text-xs">
            <span class="font-semibold text-n56">{{ $t('cooperation.typeLabel') }}</span>
            <span class="badge badge--neutral font-bold text-accent">{{ currentTypeLabel }}</span>
          </div>
          <div class="flex items-center justify-between text-xs">
            <span class="font-semibold text-n56">{{ $t('cooperation.companyLabel') }}</span>
            <span class="font-bold text-white max-w-[200px] truncate">{{ form.company }}</span>
          </div>
          <div class="flex items-center justify-between text-xs">
            <span class="font-semibold text-n56">{{ $t('cooperation.contactLabel') }}</span>
            <span class="font-bold text-white">{{ form.contact }}</span>
          </div>
          <div class="flex items-center justify-between text-xs">
            <span class="font-semibold text-n56">{{ $t('cooperation.contactMethodLabel') }}</span>
            <span class="font-bold text-white">{{ form.contactMethod }}</span>
          </div>
          <div v-if="form.notes" class="flex flex-col gap-1 text-xs border-t border-n8 pt-2">
            <span class="font-semibold text-n56">{{ $t('cooperation.notesLabel') }}</span>
            <span class="text-n72 line-clamp-2 leading-relaxed">{{ form.notes }}</span>
          </div>
        </div>

        <div class="flex w-full flex-col gap-2.5">
          <button
            type="button"
            class="btn btn--filled btn--md w-full gap-2"
            @click="handleContactService"
          >
            <UIcon name="i-lucide-headset" class="size-4" />
            {{ $t('cooperation.contactSupportNow') }}
          </button>
          <button
            type="button"
            class="btn btn--tonal btn--md w-full"
            @click="isOpen = false"
          >
            {{ $t('cooperation.close') }}
          </button>
        </div>
      </div>

      <!-- Form view -->
      <form v-else class="flex flex-col gap-4" @submit.prevent="handleSubmit">
        <!-- Cooperation type selector -->
        <div>
          <label class="label">{{ $t('cooperation.typeLabel') }}</label>
          <div class="grid grid-cols-3 gap-2">
            <button
              v-for="item in typeOptions"
              :key="item.key"
              type="button"
              class="flex flex-col items-center justify-center gap-1.5 rounded-xl p-2.5 text-center ring-1 ring-inset transition-colors"
              :class="form.type === item.key ? 'bg-accent-16 ring-accent-56 text-accent' : 'bg-n8 ring-transparent text-n56 hover:bg-n12 hover:text-white'"
              @click="form.type = item.key"
            >
              <UIcon :name="item.icon" class="size-4" />
              <span class="text-xs font-bold">{{ item.label }}</span>
            </button>
          </div>
          <p class="mt-1.5 text-[11px] font-semibold text-n56">
            {{ currentTypeDesc }}
          </p>
        </div>

        <!-- Error alert -->
        <div v-if="errorMsg" class="rounded-xl bg-red-hover/16 px-3.5 py-2.5 text-xs font-semibold text-red-hover flex items-center gap-2">
          <UIcon name="i-lucide-alert-circle" class="size-4 shrink-0" />
          <span>{{ errorMsg }}</span>
        </div>

        <!-- Company Name -->
        <div>
          <label class="label" for="coop-company">
            {{ $t('cooperation.companyLabel') }}
            <span class="text-red-hover">*</span>
          </label>
          <input
            id="coop-company"
            v-model.trim="form.company"
            type="text"
            class="field"
            :placeholder="$t('cooperation.companyPlaceholder')"
            maxlength="100"
            @input="errorMsg = ''"
          />
        </div>

        <!-- Contact Name -->
        <div>
          <label class="label" for="coop-contact">
            {{ $t('cooperation.contactLabel') }}
            <span class="text-red-hover">*</span>
          </label>
          <input
            id="coop-contact"
            v-model.trim="form.contact"
            type="text"
            class="field"
            :placeholder="$t('cooperation.contactPlaceholder')"
            maxlength="50"
            @input="errorMsg = ''"
          />
        </div>

        <!-- Contact Method (Phone / Email) -->
        <div>
          <label class="label" for="coop-method">
            {{ $t('cooperation.contactMethodLabel') }}
            <span class="text-red-hover">*</span>
          </label>
          <input
            id="coop-method"
            v-model.trim="form.contactMethod"
            type="text"
            class="field"
            :placeholder="$t('cooperation.contactMethodPlaceholder')"
            maxlength="100"
            @input="errorMsg = ''"
          />
        </div>

        <!-- Requirements / Notes -->
        <div>
          <label class="label" for="coop-notes">
            {{ $t('cooperation.notesLabel') }}
          </label>
          <textarea
            id="coop-notes"
            v-model.trim="form.notes"
            rows="3"
            class="field field--textarea"
            :placeholder="$t('cooperation.notesPlaceholder')"
            maxlength="500"
          />
        </div>

        <!-- Submit actions -->
        <div class="mt-2 flex gap-3">
          <button
            type="button"
            class="btn btn--tonal btn--md flex-1"
            :disabled="submitting"
            @click="isOpen = false"
          >
            {{ $t('common.cancel') }}
          </button>
          <button
            type="submit"
            class="btn btn--filled btn--md flex-1 gap-2"
            :disabled="submitting"
          >
            <UIcon v-if="submitting" name="i-lucide-loader-2" class="size-4 animate-spin" />
            <span>{{ submitting ? $t('cooperation.submitting') : $t('cooperation.submit') }}</span>
          </button>
        </div>
      </form>
    </template>
  </UModal>
</template>

<script setup lang="ts">
export type CooperationType = 'supply' | 'agent' | 'enterprise'

const props = withDefaults(
  defineProps<{
    initialType?: CooperationType
  }>(),
  {
    initialType: 'supply',
  }
)

const emit = defineEmits<{
  (e: 'close'): void
}>()

const { t } = useI18n()
const toast = useToast()
const { supportOpen } = useSidebar()

const isOpen = ref(true)
watch(isOpen, (val) => {
  if (!val) emit('close')
})

const isSubmitted = ref(false)
const submitting = ref(false)
const errorMsg = ref('')

const form = reactive({
  type: props.initialType,
  company: '',
  contact: '',
  contactMethod: '',
  notes: '',
})

watch(
  () => props.initialType,
  (val) => {
    if (val) form.type = val
  }
)

const typeOptions = computed(() => [
  { key: 'supply' as const, label: t('cooperation.types.supply'), icon: 'i-lucide-package' },
  { key: 'agent' as const, label: t('cooperation.types.agent'), icon: 'i-lucide-users-round' },
  { key: 'enterprise' as const, label: t('cooperation.types.enterprise'), icon: 'i-lucide-building-2' },
])

const currentTypeLabel = computed(() => {
  const match = typeOptions.value.find((item) => item.key === form.type)
  return match?.label || t('cooperation.types.supply')
})

const currentTypeDesc = computed(() => {
  return t(`cooperation.typeDescs.${form.type}`)
})

const modalTitle = computed(() => {
  return `${currentTypeLabel.value} · ${t('cooperation.title')}`
})

function validate(): boolean {
  if (!form.company) {
    errorMsg.value = t('cooperation.requiredCompany')
    return false
  }
  if (!form.contact) {
    errorMsg.value = t('cooperation.requiredContact')
    return false
  }
  if (!form.contactMethod) {
    errorMsg.value = t('cooperation.requiredContactMethod')
    return false
  }
  errorMsg.value = ''
  return true
}

async function handleSubmit() {
  if (!validate()) return
  submitting.value = true

  try {
    // 模拟将合作信息提交至客服服务/本地持久化
    await new Promise((resolve) => setTimeout(resolve, 600))

    const record = {
      id: `COOP-${Date.now()}`,
      type: form.type,
      typeName: currentTypeLabel.value,
      company: form.company,
      contact: form.contact,
      contactMethod: form.contactMethod,
      notes: form.notes,
      createdAt: new Date().toISOString(),
    }

    try {
      const stored = JSON.parse(localStorage.getItem('fulomax_cooperation_records') || '[]')
      stored.unshift(record)
      localStorage.setItem('fulomax_cooperation_records', JSON.stringify(stored.slice(0, 20)))
    } catch {}

    isSubmitted.value = true
    toast.add({
      title: t('cooperation.toastSuccessTitle'),
      description: t('cooperation.toastSuccessDesc'),
      color: 'success',
      icon: 'i-lucide-check-circle-2',
    })
  } catch (err: any) {
    errorMsg.value = err.message || t('common.networkError')
  } finally {
    submitting.value = false
  }
}

function handleContactService() {
  isOpen.value = false
  supportOpen.value = true
}
</script>
