<template>
  <div class="mk-page flex min-h-dvh flex-col">
    <MarketBrandBar :name="storeName" :logo="storeLogo" />

    <main class="mk-container flex flex-1 flex-col items-center py-8 desk:py-12">
      <div class="card mk-rise w-full max-w-[480px] p-6 desk:p-8">
        <div class="flex flex-col items-center text-center">
          <span class="mk-status mk-status--muted h-14 w-14">
            <UIcon name="i-lucide-loader-circle" class="animate-spin text-accent" style="width: 28px; height: 28px" />
          </span>
          <h1 class="mt-4 text-xl font-semibold leading-7 text-fg desk:text-2xl desk:leading-8">{{ $t('paymentProcessing.title') }}</h1>
          <p class="mt-2 text-sm leading-[22px] text-n56">{{ $t('paymentProcessing.subTitle') }}</p>
        </div>

        <!-- 订单摘要 -->
        <div v-if="orderDetail || orderNo" class="mt-6 rounded-lg bg-n2 px-4 ring-1 ring-inset ring-n8">
          <div v-if="orderDetail" class="flex items-center justify-between gap-4 border-b border-n8 py-3.5">
            <span class="text-sm text-n56">{{ $t('paymentProcessing.payAmount') }}</span>
            <span class="mk-price text-2xl">{{ payAmountDisplay }}</span>
          </div>
          <dl class="flex flex-col gap-2.5 py-3.5 text-sm">
            <div v-if="orderNo" class="flex items-center justify-between gap-4">
              <dt class="shrink-0 text-n56">{{ $t('paymentResult.orderNo') }}</dt>
              <dd class="truncate font-medium tabular-nums text-fg">{{ orderNo }}</dd>
            </div>
            <div v-if="orderDetail" class="flex items-center justify-between gap-4">
              <dt class="shrink-0 text-n56">{{ $t('paymentProcessing.productName') }}</dt>
              <dd class="truncate font-medium text-fg">{{ productName }}</dd>
            </div>
            <div v-if="orderDetail?.accountInfo" class="flex items-center justify-between gap-4">
              <dt class="shrink-0 text-n56">{{ $t('paymentProcessing.accountInfo') }}</dt>
              <dd class="truncate font-medium text-fg">{{ orderDetail.accountInfo }}</dd>
            </div>
          </dl>
        </div>

        <div class="mk-alert mk-alert--info mt-4">
          <UIcon name="i-lucide-info" />
          <span>{{ $t('paymentProcessing.paidTip') }}</span>
        </div>

        <div class="mt-6 flex flex-col gap-2">
          <!-- 需密码支付时显示立即支付按钮唤起弹窗 -->
          <button v-if="isPasswordRequired" type="button" class="btn btn--filled btn--md h-11 w-full rounded-lg" @click="openPasswordModal">
            <UIcon name="i-lucide-lock" class="size-4" />
            {{ $t('orders.btnPayNow') }}
          </button>
          <!-- 三方收银台跳转按钮 -->
          <button v-else-if="showCashierButton" type="button" class="btn btn--filled btn--md h-11 w-full rounded-lg" @click="handleGoToCashier">
            <UIcon name="i-lucide-external-link" class="size-4" />
            {{ $t('paymentProcessing.goToCashier') }}
          </button>

          <button type="button" class="btn btn--outline btn--md h-11 w-full rounded-lg" @click="checkStatusManual(true)">
            <UIcon name="i-lucide-refresh-cw" class="size-4" />
            {{ $t('paymentProcessing.refreshStatus') }}
          </button>
          <button type="button" class="btn btn--ghost btn--md h-11 w-full rounded-lg" @click="handleCancelPay">
            {{ $t('paymentProcessing.cancelPay') }}
          </button>
        </div>
      </div>
    </main>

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
          <span class="mk-price text-fg">{{ payAmountDisplay }}</span>
        </div>
      </template>
      <template #footer>
        <button type="button" class="btn btn--outline btn--md flex-1 rounded-lg" @click="showPayPasswordModal = false">{{ $t('common.cancel') }}</button>
        <button
          type="button"
          class="btn btn--filled btn--md flex-1 rounded-lg"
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
import MarketBrandBar from '../components/MarketBrandBar.vue'
import { useMarketAccent } from '../useMarketAccent'

const props = defineProps<{ vm: PaymentProcessingPageVM }>()
const {
  storeName, storeLogo, orderNo, orderDetail, showPayPasswordModal, payPassword, confirmPayPassword,
  isPasswordSet, payingWithPassword,
  isPasswordRequired, showCashierButton, productName, payAmountDisplay,
  openPasswordModal, confirmPasswordPay, handleGoToCashier, checkStatusManual, handleCancelPay,
} = toRefs(props.vm)

useMarketAccent()
</script>
