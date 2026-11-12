<template>
  <UModal v-model:open="isOpen" :title="modalTitle" :ui="{ content: 'max-w-lg' }">
    <template #body>
      <!-- ===== 表单视图 (新增 / 编辑) ===== -->
      <div v-if="mode === 'form'" class="flex flex-col gap-4">
        <!-- 账户类型 -->
        <div>
          <label class="label">{{ $t('agent.accountType') }}</label>
          <div class="grid grid-cols-3 gap-2">
            <button
              v-for="item in ACCOUNT_TYPES"
              :key="item.key"
              type="button"
              class="flex flex-col items-center gap-1.5 rounded-xl border p-2.5 text-center transition-all"
              :class="form.accountType === item.key
                ? 'border-accent bg-accent/10 text-accent font-bold shadow-sm'
                : 'border-n8 bg-n4 text-n64 hover:border-n16 hover:bg-n8 font-semibold'"
              @click="form.accountType = item.key"
            >
              <UIcon :name="item.icon" class="size-4" />
              <span class="text-xs">{{ $t(item.labelKey) }}</span>
            </button>
          </div>
        </div>

        <!-- 开户人姓名 -->
        <div>
          <label class="label" for="acc-holder-name">
            {{ $t('agent.holderName') }}
            <span class="text-red-500">*</span>
          </label>
          <input
            id="acc-holder-name"
            v-model="form.holderName"
            type="text"
            maxlength="64"
            class="field"
            :placeholder="$t('agent.holderNamePlaceholder')"
          >
        </div>

        <!-- 收款账号 -->
        <div>
          <label class="label" for="acc-no">
            {{ $t('agent.accountNo') }}
            <span v-if="isCreating" class="text-red-500">*</span>
          </label>
          <input
            id="acc-no"
            v-model="form.accountNo"
            type="text"
            maxlength="64"
            class="field font-mono"
            :placeholder="isCreating ? $t('agent.accountNoPlaceholder') : $t('agent.accountNoEditPlaceholder')"
          >
          <p v-if="!isCreating" class="mt-1 text-[11px] font-medium text-n48">
            {{ $t('agent.accountNoEditPlaceholder') }}
          </p>
        </div>

        <!-- 银行名称 (银行卡类型时展示) -->
        <div v-if="form.accountType === 'bank_card'">
          <label class="label" for="acc-bank-name">
            {{ $t('agent.bankName') }}
          </label>
          <input
            id="acc-bank-name"
            v-model="form.bankName"
            type="text"
            maxlength="64"
            class="field"
            :placeholder="$t('agent.bankNamePlaceholder')"
          >
        </div>

        <!-- 备注 -->
        <div>
          <label class="label" for="acc-remark">{{ $t('agent.accountRemark') }}</label>
          <input
            id="acc-remark"
            v-model="form.remark"
            type="text"
            maxlength="100"
            class="field"
            :placeholder="$t('agent.accountRemarkPlaceholder')"
          >
        </div>

        <p v-if="formError" class="text-xs font-medium text-red-500">
          {{ formError }}
        </p>
      </div>

      <!-- ===== 列表视图 ===== -->
      <div v-else class="flex flex-col gap-3">
        <div class="flex items-center justify-between text-xs text-n56">
          <span>{{ $t('agent.accountLimitNotice') }}</span>
          <span class="font-bold tabular-nums">{{ payoutAccounts.length }} / 10</span>
        </div>

        <!-- 列表 -->
        <div v-if="payoutAccounts.length" class="flex flex-col gap-2 max-h-[50vh] overflow-y-auto pr-1">
          <div
            v-for="acc in payoutAccounts"
            :key="acc.id"
            class="card p-3.5 flex items-center justify-between border border-n8 gap-3"
          >
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2">
                <span class="text-xs font-bold px-1.5 py-0.5 rounded bg-n8 text-fg">
                  {{ accountTypeLabel(acc.accountType) }}
                </span>
                <span class="text-sm font-bold text-fg truncate">{{ acc.holderName }}</span>
              </div>
              <div class="mt-1 text-xs font-medium text-n56 font-mono">
                {{ acc.accountNo }}
                <span v-if="acc.bankName" class="ml-1 text-n48">({{ acc.bankName }})</span>
              </div>
              <div v-if="acc.remark" class="mt-0.5 text-[11px] text-n48 truncate">
                {{ acc.remark }}
              </div>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <button
                type="button"
                class="btn btn--tonal btn--sm p-1.5"
                :title="$t('common.edit')"
                @click="openEdit(acc)"
              >
                <UIcon name="i-lucide-pencil" class="size-3.5" />
              </button>
              <button
                type="button"
                class="btn btn--tonal btn--sm p-1.5 text-red-500 hover:text-red-600"
                :title="$t('common.delete')"
                @click="confirmDelete(acc.id)"
              >
                <UIcon name="i-lucide-trash-2" class="size-3.5" />
              </button>
            </div>
          </div>
        </div>

        <div v-else class="surface flex flex-col items-center justify-center p-8 text-center rounded-xl">
          <UIcon name="i-lucide-credit-card" class="size-10 text-n32 mb-2" />
          <p class="text-xs font-medium text-n56">{{ $t('agent.noPayoutAccount') }}</p>
        </div>

        <!-- 添加按钮 -->
        <button
          v-if="payoutAccounts.length < 10"
          type="button"
          class="btn btn--tonal btn--md w-full mt-2"
          @click="openCreate"
        >
          <UIcon name="i-lucide-plus" class="size-4" />
          {{ $t('agent.addPayoutAccount') }}
        </button>
      </div>
    </template>

    <template #footer>
      <div v-if="mode === 'form'" class="flex w-full items-center justify-end gap-3">
        <button type="button" class="btn btn--tonal btn--sm" :disabled="saving" @click="mode = 'list'">
          {{ $t('common.back') }}
        </button>
        <button
          type="button"
          class="btn btn--filled btn--sm"
          :disabled="saving"
          @click="handleSave"
        >
          <UIcon v-if="saving" name="i-lucide-loader-circle" class="size-3.5 animate-spin mr-1" />
          {{ saving ? $t('common.submitting') : $t('common.save') }}
        </button>
      </div>
      <div v-else class="flex w-full justify-end">
        <button type="button" class="btn btn--tonal btn--sm" @click="isOpen = false">
          {{ $t('common.close') }}
        </button>
      </div>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import type { AgentPageVM } from '~/composables/useAgentPage'
import type { MyPayoutAccount } from '~/generated/v1/consumer_growth.pb'

const props = defineProps<{
  modelValue: boolean
  vm: AgentPageVM
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
}>()

const { t } = useI18n()
const toast = useToast()

const {
  payoutAccounts,
  createPayoutAccount,
  updatePayoutAccount,
  deletePayoutAccount,
} = toRefs(props.vm)

const isOpen = computed({
  get: () => props.modelValue,
  set: val => emit('update:modelValue', val),
})

const mode = ref<'list' | 'form'>('list')
const editingId = ref('')
const isCreating = computed(() => !editingId.value)
const saving = ref(false)
const formError = ref('')

const ACCOUNT_TYPES = [
  { key: 'bank_card', labelKey: 'agent.typeBankCard', icon: 'i-lucide-credit-card' },
  { key: 'paypal', labelKey: 'agent.typePaypal', icon: 'i-lucide-wallet' },
  { key: 'stripe', labelKey: 'agent.typeStripe', icon: 'i-lucide-badge-dollar-sign' },
]

const form = reactive({
  accountType: 'bank_card',
  holderName: '',
  accountNo: '',
  bankName: '',
  remark: '',
})

const modalTitle = computed(() => {
  if (mode.value === 'form') {
    return isCreating.value ? t('agent.addAccountTitle') : t('agent.editAccountTitle')
  }
  return t('agent.accountModalTitle')
})

function accountTypeLabel(type: string): string {
  if (type === 'bank_card') return t('agent.typeBankCard')
  if (type === 'paypal') return t('agent.typePaypal')
  if (type === 'stripe') return t('agent.typeStripe')
  return type
}

function resetForm() {
  editingId.value = ''
  form.accountType = 'bank_card'
  form.holderName = ''
  form.accountNo = ''
  form.bankName = ''
  form.remark = ''
  formError.value = ''
}

function openCreate() {
  resetForm()
  mode.value = 'form'
}

function openEdit(acc: MyPayoutAccount) {
  resetForm()
  editingId.value = acc.id
  form.accountType = acc.accountType || 'bank_card'
  form.holderName = acc.holderName || ''
  // 关键：编辑时 accountNo 保持为空，留空表示不修改，绝不回填脱敏带星号的账号
  form.accountNo = ''
  form.bankName = acc.bankName || ''
  form.remark = acc.remark || ''
  mode.value = 'form'
}

watch(isOpen, (val) => {
  if (val) {
    mode.value = 'list'
    resetForm()
  }
})

async function confirmDelete(id: string) {
  if (!confirm(t('agent.deleteAccountConfirm'))) return
  try {
    await deletePayoutAccount.value(id)
  } catch (err: any) {
    toast.add({ title: err?.message || t('common.networkError'), color: 'error', icon: 'i-lucide-circle-x' })
  }
}

async function handleSave() {
  formError.value = ''
  const holder = form.holderName.trim()
  const accNo = form.accountNo.trim()

  if (!holder) {
    formError.value = t('agent.holderNamePlaceholder')
    return
  }

  if (isCreating.value) {
    if (!accNo) {
      formError.value = t('agent.accountNoPlaceholder')
      return
    }
    if (form.accountType === 'bank_card' && !/^\d{6,32}$/.test(accNo)) {
      formError.value = t('apiErrors.PAYOUT_ACCOUNT_INVALID')
      return
    }
    if (form.accountType === 'paypal' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(accNo)) {
      formError.value = t('apiErrors.PAYOUT_ACCOUNT_INVALID')
      return
    }
  } else if (accNo) {
    // 编辑时，若填写了新账号则做格式校验
    if (form.accountType === 'bank_card' && !/^\d{6,32}$/.test(accNo)) {
      formError.value = t('apiErrors.PAYOUT_ACCOUNT_INVALID')
      return
    }
    if (form.accountType === 'paypal' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(accNo)) {
      formError.value = t('apiErrors.PAYOUT_ACCOUNT_INVALID')
      return
    }
  }

  saving.value = true
  try {
    if (isCreating.value) {
      await createPayoutAccount.value({
        accountType: form.accountType,
        holderName: holder,
        accountNo: accNo,
        bankName: form.bankName.trim() || undefined,
        remark: form.remark.trim() || undefined,
      })
    } else {
      await updatePayoutAccount.value(editingId.value, {
        accountType: form.accountType,
        holderName: holder,
        accountNo: accNo || undefined, // 留空则不改
        bankName: form.bankName.trim() || undefined,
        remark: form.remark.trim() || undefined,
      })
    }
    mode.value = 'list'
  } catch (err: any) {
    formError.value = err?.message || t('common.networkError')
  } finally {
    saving.value = false
  }
}
</script>

