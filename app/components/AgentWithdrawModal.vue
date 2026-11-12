<template>
  <UModal v-model:open="isOpen" :title="$t('agent.withdrawModalTitle')" :ui="{ content: 'max-w-md' }">
    <template #body>
      <div class="flex flex-col gap-4">
        <!-- 账户选择 -->
        <div>
          <div class="flex items-center justify-between mb-1.5">
            <label class="label mb-0">{{ $t('agent.selectPayoutAccount') }}</label>
            <button
              type="button"
              class="text-xs font-semibold text-accent hover:underline flex items-center gap-1"
              @click="openAccountsManagement"
            >
              <UIcon name="i-lucide-settings-2" class="size-3.5" />
              <span>{{ $t('agent.btnManageAccounts') }}</span>
            </button>
          </div>

          <div v-if="!payoutAccounts || !payoutAccounts.length" class="surface flex flex-col items-center justify-center p-4 text-center rounded-xl">
            <UIcon name="i-lucide-credit-card" class="size-8 text-n32 mb-1.5" />
            <p class="text-xs font-medium text-n56 mb-3">{{ $t('agent.noPayoutAccount') }}</p>
            <button type="button" class="btn btn--tonal btn--sm" @click="openAccountsManagement">
              <UIcon name="i-lucide-plus" class="size-3.5" />
              {{ $t('agent.addPayoutAccount') }}
            </button>
          </div>

          <div v-else class="flex flex-col gap-2">
            <div
              v-for="acc in payoutAccounts"
              :key="acc.id"
              class="card p-3 cursor-pointer transition-all border flex items-center justify-between"
              :class="selectedAccountId === acc.id
                ? 'border-accent bg-accent/5 ring-1 ring-accent'
                : 'border-n8 hover:border-n16'"
              @click="selectedAccountId = acc.id"
            >
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-2">
                  <span class="text-xs font-bold px-1.5 py-0.5 rounded bg-n8 text-fg">{{ accountTypeLabel(acc.accountType) }}</span>
                  <span class="text-sm font-bold text-fg truncate">{{ acc.holderName }}</span>
                </div>
                <div class="mt-1 text-xs font-medium text-n56 font-mono">
                  {{ acc.accountNo }}
                  <span v-if="acc.bankName" class="ml-1 text-n48">({{ acc.bankName }})</span>
                </div>
              </div>
              <div
                class="size-5 rounded-full border flex items-center justify-center shrink-0 ml-3"
                :class="selectedAccountId === acc.id ? 'border-accent bg-accent text-white' : 'border-n24'"
              >
                <UIcon v-if="selectedAccountId === acc.id" name="i-lucide-check" class="size-3" />
              </div>
            </div>
          </div>
        </div>

        <!-- 提现金额 -->
        <div>
          <label class="label" for="withdraw-amount">{{ $t('agent.withdrawAmount') }}</label>
          <div class="relative flex items-center">
            <span class="absolute left-3.5 text-base font-bold text-n56 pointer-events-none">$</span>
            <input
              id="withdraw-amount"
              v-model="amountInput"
              type="number"
              step="0.01"
              min="0"
              class="field pl-8 pr-20 font-bold tabular-nums"
              :placeholder="$t('agent.withdrawAmountPlaceholder')"
            >
            <button
              type="button"
              class="absolute right-2.5 text-xs font-bold text-accent hover:opacity-80 px-2 py-1"
              @click="handleAllIn"
            >
              {{ $t('agent.withdrawAll') }}
            </button>
          </div>

          <!-- 提示与限制说明 -->
          <div class="mt-2 flex flex-col gap-1 text-xs font-medium text-n56">
            <div class="flex justify-between items-center">
              <span>{{ $t('agent.availableAmount') }}:</span>
              <span class="font-bold text-fg tabular-nums">{{ formatMoney(wallet?.availableAmount || 0, 'USD') }}</span>
            </div>
            <div v-if="minAmountValue > 0" class="flex justify-between items-center">
              <span>{{ $t('agent.minAmountHint', { amount: formatMoney(minAmountValue, 'USD') }) }}</span>
            </div>
          </div>

          <p v-if="validationError" class="mt-2 text-xs font-medium text-red-500">
            {{ validationError }}
          </p>
        </div>
      </div>
    </template>

    <template #footer>
      <div class="flex w-full items-center justify-end gap-3">
        <button type="button" class="btn btn--tonal btn--sm" :disabled="submittingWithdrawal" @click="isOpen = false">
          {{ $t('common.cancel') }}
        </button>
        <button
          type="button"
          class="btn btn--filled btn--sm"
          :disabled="!canSubmit || submittingWithdrawal"
          @click="handleSubmit"
        >
          <UIcon v-if="submittingWithdrawal" name="i-lucide-loader-circle" class="size-3.5 animate-spin mr-1" />
          {{ submittingWithdrawal ? $t('common.submitting') : $t('agent.btnWithdraw') }}
        </button>
      </div>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import type { AgentPageVM } from '~/composables/useAgentPage'
import { formatMoney, toMajor, toMinor } from '~/utils/money'

const props = defineProps<{
  modelValue: boolean
  vm: AgentPageVM
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
}>()

const { t } = useI18n()

const {
  wallet,
  withdrawRule,
  payoutAccounts,
  submittingWithdrawal,
  submitWithdrawal,
  showPayoutAccountsModal,
} = toRefs(props.vm)

const isOpen = computed({
  get: () => props.modelValue,
  set: val => emit('update:modelValue', val),
})

const selectedAccountId = ref('')
const amountInput = ref('')
const clientToken = ref('')

const availableMinor = computed(() => Number(wallet.value?.availableAmount || 0))
const minAmountValue = computed(() => Number(withdrawRule.value?.minAmount || 0))

function accountTypeLabel(type: string): string {
  if (type === 'bank_card') return t('agent.typeBankCard')
  if (type === 'paypal') return t('agent.typePaypal')
  if (type === 'stripe') return t('agent.typeStripe')
  return type
}

function generateClientToken(): string {
  return `cwt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`
}

// 每次打开弹窗时重置输入和幂等 token
watch(isOpen, (val) => {
  if (val) {
    clientToken.value = generateClientToken()
    amountInput.value = ''
    if (payoutAccounts.value && payoutAccounts.value.length > 0) {
      if (!selectedAccountId.value || !payoutAccounts.value.some(a => a.id === selectedAccountId.value)) {
        selectedAccountId.value = payoutAccounts.value[0]?.id || ''
      }
    } else {
      selectedAccountId.value = ''
    }
  }
})

// 当账户列表更新且当前选中不存在时，默认选中第一项
watch(payoutAccounts, (list) => {
  if (list && list.length > 0 && !selectedAccountId.value) {
    selectedAccountId.value = list[0]?.id || ''
  }
}, { immediate: true })

function handleAllIn() {
  const major = toMajor(availableMinor.value, 'USD')
  amountInput.value = major > 0 ? String(major) : '0'
}

const inputMinor = computed(() => {
  const val = parseFloat(amountInput.value)
  if (isNaN(val) || val <= 0) return 0
  return toMinor(val, 'USD')
})

const validationError = computed(() => {
  if (!amountInput.value) return ''
  if (inputMinor.value <= 0) return t('agent.withdrawAmountPlaceholder')
  if (inputMinor.value > availableMinor.value) {
    return t('apiErrors.COMMISSION_WALLET_INSUFFICIENT')
  }
  if (minAmountValue.value > 0 && inputMinor.value < minAmountValue.value) {
    return t('agent.minAmountHint', { amount: formatMoney(minAmountValue.value, 'USD') })
  }
  return ''
})

const canSubmit = computed(() => {
  if (!selectedAccountId.value) return false
  if (inputMinor.value <= 0) return false
  if (inputMinor.value > availableMinor.value) return false
  if (minAmountValue.value > 0 && inputMinor.value < minAmountValue.value) return false
  return true
})

function openAccountsManagement() {
  showPayoutAccountsModal.value = true
}

async function handleSubmit() {
  if (!canSubmit.value || submittingWithdrawal.value) return
  try {
    await submitWithdrawal.value({
      payoutAccountId: selectedAccountId.value,
      amount: String(inputMinor.value),
      clientToken: clientToken.value,
    })
    isOpen.value = false
  } catch {
    // 失败时不刷新 clientToken，允许重试同一单；错误已被 toast 提示
  }
}
</script>

