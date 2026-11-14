<template>
  <div class="flex min-h-dvh flex-col bg-bg">
    <ArcadeBrandBar :name="storeName" :logo="storeLogo" />

    <div class="ac-container flex flex-1 flex-col items-center py-8 tab:py-12">
      <div class="ac-panel w-full max-w-[480px] p-6 tab:p-8">
        <div class="flex flex-col items-center text-center">
          <span class="ac-status h-16 w-16" style="background: #efeaff; color: var(--color-accent)">
            <UIcon name="i-lucide-loader-circle" class="animate-spin" style="width: 32px; height: 32px" />
          </span>
          <h1 class="mt-4 text-xl font-bold leading-7 tab:text-2xl tab:leading-8">{{ $t('paymentProcessing.title') }}</h1>
          <p class="ac-muted mt-2 text-sm leading-[22px]">{{ $t('paymentProcessing.subTitle') }}</p>
        </div>

        <!-- 订单摘要 -->
        <div v-if="orderDetail || orderNo" class="mt-6 rounded-lg border px-4" style="border-color: var(--ac-step-line); background: #faf8fc">
          <div v-if="orderDetail" class="flex items-center justify-between gap-4 border-b py-3.5" style="border-color: var(--ac-step-line)">
            <span class="ac-muted text-sm">{{ $t('paymentProcessing.payAmount') }}</span>
            <span class="text-2xl font-bold tabular-nums" style="color: var(--ac-price)">{{ payAmountDisplay }}</span>
          </div>
          <dl class="flex flex-col gap-2.5 py-3.5 text-sm">
            <div v-if="orderNo" class="flex items-center justify-between gap-4">
              <dt class="ac-muted shrink-0">{{ $t('paymentResult.orderNo') }}</dt>
              <dd class="truncate font-semibold tabular-nums">{{ orderNo }}</dd>
            </div>
            <div v-if="orderDetail" class="flex items-center justify-between gap-4">
              <dt class="ac-muted shrink-0">{{ $t('paymentProcessing.productName') }}</dt>
              <dd class="truncate font-semibold">{{ productName }}</dd>
            </div>
            <div v-if="orderDetail?.accountInfo" class="flex items-center justify-between gap-4">
              <dt class="ac-muted shrink-0">{{ $t('paymentProcessing.accountInfo') }}</dt>
              <dd class="truncate font-semibold">{{ orderDetail.accountInfo }}</dd>
            </div>
          </dl>
        </div>

        <div class="ac-alert ac-alert--info mt-4">
          <UIcon name="i-lucide-info" />
          <span>{{ $t('paymentProcessing.paidTip') }}</span>
        </div>

        <div class="mt-6 flex flex-col gap-2.5">
          <!-- 需密码支付时显示立即支付按钮唤起弹窗 -->
          <button v-if="isPasswordRequired" type="button" class="ac-btn ac-btn--primary w-full" @click="openPasswordModal">
            <UIcon name="i-lucide-lock" style="width: 16px; height: 16px" />
            {{ $t('orders.btnPayNow') }}
          </button>
          <!-- 三方收银台跳转按钮 -->
          <button v-else-if="showCashierButton" type="button" class="ac-btn ac-btn--primary w-full" @click="handleGoToCashier">
            <UIcon name="i-lucide-external-link" style="width: 16px; height: 16px" />
            {{ $t('paymentProcessing.goToCashier') }}
          </button>

          <button type="button" class="ac-btn ac-btn--line w-full" @click="checkStatusManual(true)">
            <UIcon name="i-lucide-refresh-cw" style="width: 16px; height: 16px" />
            {{ $t('paymentProcessing.refreshStatus') }}
          </button>
          <button type="button" class="ac-btn w-full text-[#6f5b7b] hover:bg-[#f6f3fa]" @click="handleCancelPay">
            {{ $t('paymentProcessing.cancelPay') }}
          </button>
        </div>
      </div>
    </div>

    <!-- 支付密码 -->
    <UModal
      v-model:open="showPayPasswordModal"
      :title="isPasswordSet ? $t('orderConfirm.payPasswordTitle') : $t('profile.setPayPwdModalTitle')"
      :description="isPasswordSet ? $t('orderConfirm.payPasswordDesc') : $t('orderConfirm.setPayPasswordDesc')"
      :ui="{ content: 'max-w-sm' }"
    >
      <template #body>
        <div v-if="!isPasswordSet" class="flex flex-col gap-3">
          <div>
            <label class="label mb-1 block">{{ $t('profile.payPinLabel') }}</label>
            <input
              v-model="payPassword"
              type="password"
              inputmode="numeric"
              maxlength="6"
              autocomplete="off"
              :placeholder="$t('profile.enter6DigitPin')"
              class="field w-full text-center font-mono text-xl tracking-[0.3em]"
            />
          </div>
          <div>
            <label class="label mb-1 block">{{ $t('profile.confirmPayPinLabel') }}</label>
            <input
              v-model="confirmPayPassword"
              type="password"
              inputmode="numeric"
              maxlength="6"
              autocomplete="off"
              :placeholder="$t('profile.confirm6DigitPin')"
              class="field w-full text-center font-mono text-xl tracking-[0.3em]"
              @keyup.enter="confirmPasswordPay"
            />
          </div>
        </div>
        <div v-else>
          <label for="pay-pin-input" class="label mb-1 block">{{ $t('profile.payPinLabel') }}</label>
          <input
            id="pay-pin-input"
            v-model="payPassword"
            type="password"
            inputmode="numeric"
            maxlength="6"
            autocomplete="off"
            class="field w-full text-center font-mono text-2xl tracking-[0.5em]"
            @keyup.enter="confirmPasswordPay"
          />
        </div>
        <div class="mt-3 flex items-center justify-between text-sm">
          <span class="text-n56">{{ $t('paymentProcessing.payAmount') }}</span>
          <span class="font-bold tabular-nums text-fg">{{ payAmountDisplay }}</span>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ac-btn ac-btn--ghost flex-1" @click="showPayPasswordModal = false">{{ $t('common.cancel') }}</button>
        <button
          type="button"
          class="ac-btn ac-btn--primary flex-1"
          :disabled="isPasswordSet ? (payPassword.length !== 6 || payingWithPassword) : (payPassword.length !== 6 || confirmPayPassword.length !== 6 || payingWithPassword)"
          @click="confirmPasswordPay"
        >
          <UIcon v-if="payingWithPassword" name="i-lucide-loader-circle" class="animate-spin" style="width: 16px; height: 16px" />
          <span>{{ isPasswordSet ? $t('common.confirm') : $t('orderConfirm.setAndPay') }}</span>
        </button>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import type { PaymentProcessingPageVM } from '~/composables/usePaymentProcessingPage'
import ArcadeBrandBar from '../components/ArcadeBrandBar.vue'

const props = defineProps<{ vm: PaymentProcessingPageVM }>()
const {
  storeName, storeLogo, orderNo, orderDetail, showPayPasswordModal, payPassword, confirmPayPassword,
  isPasswordSet, payingWithPassword,
  isPasswordRequired, showCashierButton, productName, payAmountDisplay,
  openPasswordModal, confirmPasswordPay, handleGoToCashier, checkStatusManual, handleCancelPay,
} = toRefs(props.vm)
</script>
