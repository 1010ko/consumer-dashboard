<template>
  <div class="flex min-h-dvh flex-col items-center justify-center bg-bg px-4 py-10 text-center">
    <NuxtLink :to="storeContext.path('/')" class="mb-10 inline-flex no-underline">
      <img v-if="storeLogo" :src="storeLogo" :alt="storeName" width="32" height="32" style="width: 32px; height: 32px; max-width: 32px; max-height: 32px; object-fit: contain;" class="h-8 w-auto" />
      <UIcon v-else name="i-lucide-store" class="size-8" />
    </NuxtLink>

    <UIcon name="i-lucide-loader-circle" class="size-10 animate-spin text-accent" />

    <h1 class="h-section mt-6 text-fg">{{ $t('paymentProcessing.title') }}</h1>
    <p class="sub mt-2 max-w-sm">{{ $t('paymentProcessing.subTitle') }}</p>

    <span v-if="orderNo" class="badge badge--neutral mt-4 h-6 px-2 font-mono text-xs">{{ orderNo }}</span>

    <!-- Order summary -->
    <div v-if="orderDetail" class="card mt-6 w-full max-w-sm p-4 text-left">
      <div class="flex flex-col gap-2 text-sm">
        <div class="flex justify-between gap-4">
          <span class="text-n56">{{ $t('paymentProcessing.productName') }}</span>
          <span class="truncate font-semibold text-fg">{{ productName }}</span>
        </div>
        <div class="flex justify-between gap-4">
          <span class="text-n56">{{ $t('paymentProcessing.payAmount') }}</span>
          <span class="font-extrabold tabular-nums tracking-tight text-fg">{{ payAmountDisplay }}</span>
        </div>
        <div v-if="orderDetail.accountInfo" class="flex justify-between gap-4">
          <span class="text-n56">{{ $t('paymentProcessing.accountInfo') }}</span>
          <span class="truncate font-semibold text-fg">{{ orderDetail.accountInfo || $t('paymentProcessing.none') }}</span>
        </div>
      </div>
    </div>

    <p class="mt-6 max-w-sm text-xs font-semibold leading-4 text-n56">{{ $t('paymentProcessing.paidTip') }}</p>

    <!-- Actions -->
    <div class="mt-6 flex w-full max-w-sm flex-col gap-2">
      <!-- 需密码支付时显示立即支付按钮唤起弹窗 -->
      <button v-if="isPasswordRequired" type="button" class="btn btn--filled btn--md w-full" @click="openPasswordModal">
        <UIcon name="i-lucide-lock" class="size-4" />
        {{ $t('orders.btnPayNow') }}
      </button>

      <!-- 三方收银台跳转按钮 -->
      <button v-else-if="showCashierButton" type="button" class="btn btn--tonal btn--md w-full" @click="handleGoToCashier">
        <UIcon name="i-lucide-external-link" class="size-4" />
        {{ $t('paymentProcessing.goToCashier') }}
      </button>

      <button type="button" class="btn btn--tonal btn--md w-full" @click="checkStatusManual(true)">
        <UIcon name="i-lucide-refresh-cw" class="size-4" />
        {{ $t('paymentProcessing.refreshStatus') }}
      </button>
      <button type="button" class="btn btn--ghost btn--md w-full" @click="handleCancelPay">
        {{ $t('paymentProcessing.cancelPay') }}
      </button>
    </div>

    <!-- Payment password dialog -->
    <UModal
      v-model:open="showPayPasswordModal"
      :title="isPasswordSet ? $t('orderConfirm.payPasswordTitle') : $t('profile.setPayPwdModalTitle')"
      :description="isPasswordSet ? $t('orderConfirm.payPasswordDesc') : $t('orderConfirm.setPayPasswordDesc')"
      :ui="{ content: 'max-w-sm' }"
    >
      <template #body>
        <div v-if="!isPasswordSet" class="flex flex-col gap-3">
          <div>
            <label class="block mb-1 text-xs font-semibold text-n56">{{ $t('profile.payPinLabel') }}</label>
            <input
              v-model="payPassword"
              type="password"
              inputmode="numeric"
              maxlength="6"
              autocomplete="off"
              :placeholder="$t('profile.enter6DigitPin')"
              class="field text-center text-xl tracking-[0.3em] font-mono w-full"
            />
          </div>
          <div>
            <label class="block mb-1 text-xs font-semibold text-n56">{{ $t('profile.confirmPayPinLabel') }}</label>
            <input
              v-model="confirmPayPassword"
              type="password"
              inputmode="numeric"
              maxlength="6"
              autocomplete="off"
              :placeholder="$t('profile.confirm6DigitPin')"
              class="field text-center text-xl tracking-[0.3em] font-mono w-full"
              @keyup.enter="confirmPasswordPay"
            />
          </div>
        </div>
        <div v-else>
          <label for="pay-pin-input" class="block mb-1 text-xs font-semibold text-n56">{{ $t('profile.payPinLabel') }}</label>
          <input
            id="pay-pin-input"
            v-model="payPassword"
            type="password"
            inputmode="numeric"
            maxlength="6"
            autocomplete="off"
            class="field text-center text-2xl tracking-[0.5em] font-mono w-full"
            @keyup.enter="confirmPasswordPay"
          />
        </div>
        <div class="mt-3 flex items-center justify-between text-xs font-semibold text-n56">
          <span>{{ $t('paymentProcessing.payAmount') }}</span>
          <span class="tabular-nums text-fg">{{ payAmountDisplay }}</span>
        </div>
      </template>
      <template #footer>
        <button type="button" class="btn btn--tonal btn--md flex-1" @click="showPayPasswordModal = false">{{ $t('common.cancel') }}</button>
        <button
          type="button"
          class="btn btn--filled btn--md flex-1"
          :disabled="isPasswordSet ? (payPassword.length !== 6 || payingWithPassword) : (payPassword.length !== 6 || confirmPayPassword.length !== 6 || payingWithPassword)"
          @click="confirmPasswordPay"
        >
          <UIcon v-if="payingWithPassword" name="i-lucide-loader-circle" class="size-4 animate-spin" />
          <span>{{ isPasswordSet ? $t('common.confirm') : $t('orderConfirm.setAndPay') }}</span>
        </button>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import type { PaymentProcessingPageVM } from '~/composables/usePaymentProcessingPage'

const props = defineProps<{ vm: PaymentProcessingPageVM }>()
const {
  storeName, storeLogo, orderNo, orderDetail, showPayPasswordModal, payPassword, confirmPayPassword,
  isPasswordSet, payingWithPassword,
  isPasswordRequired, showCashierButton, productName, payAmountDisplay,
  openPasswordModal, confirmPasswordPay, handleGoToCashier, checkStatusManual, handleCancelPay,
} = toRefs(props.vm)

const storeContext = useStoreContext()
</script>
