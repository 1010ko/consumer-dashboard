<template>
  <div class="flex min-h-dvh flex-col bg-bg">
    <ArcadeBrandBar :name="storeName" :logo="storeLogo" />

    <div class="ac-container flex flex-1 flex-col items-center py-8 tab:py-12">
      <div class="ac-panel w-full max-w-[480px] p-6 tab:p-8">
        <div class="flex flex-col items-center text-center">
          <span
            class="ac-status h-16 w-16"
            :class="resultStatus === 'success' ? 'ac-status--ok' : resultStatus === 'fail' ? 'ac-status--error' : 'ac-status--warn'"
          >
            <UIcon
              :name="resultStatus === 'success' ? 'i-lucide-check' : resultStatus === 'fail' ? 'i-lucide-x' : 'i-lucide-clock'"
              style="width: 32px; height: 32px"
            />
          </span>

          <h1 class="mt-4 text-xl font-bold leading-7 tab:text-2xl tab:leading-8">
            <template v-if="resultStatus === 'success'">{{ $t('paymentResult.successTitle') }}</template>
            <template v-else-if="resultStatus === 'fail'">{{ $t('paymentResult.failTitle') }}</template>
            <template v-else>{{ $t('paymentResult.pendingTitle') }}</template>
          </h1>
          <p class="ac-muted mt-2 text-sm leading-[22px]">
            <template v-if="resultStatus === 'success'">{{ $t('paymentResult.successDesc') }}</template>
            <template v-else-if="resultStatus === 'fail'">{{ $t('paymentResult.failDesc') }}</template>
            <template v-else>{{ $t('paymentResult.pendingDesc') }}</template>
          </p>
          <p v-if="resultStatus === 'success'" class="ac-muted mt-1 text-[13px]">
            {{ isLoggedIn ? $t('paymentResult.instantProcessing') : $t('paymentResult.instantProcessingGuest') }}
          </p>
        </div>

        <!-- 实付金额 + 明细 -->
        <div class="mt-6 rounded-lg border px-4" style="border-color: var(--ac-step-line); background: #faf8fc">
          <div class="flex items-center justify-between gap-4 border-b py-3.5" style="border-color: var(--ac-step-line)">
            <span class="ac-muted text-sm">{{ $t('paymentResult.actualPay') }}</span>
            <span class="text-2xl font-bold tabular-nums" style="color: var(--ac-price)">{{ payAmountDisplay }}</span>
          </div>
          <dl class="flex flex-col gap-2.5 py-3.5 text-sm">
            <div class="flex items-center justify-between gap-4">
              <dt class="ac-muted shrink-0">{{ $t('paymentResult.orderNo') }}</dt>
              <dd class="truncate font-semibold tabular-nums">{{ orderNo || '—' }}</dd>
            </div>
            <div v-if="orderDetail?.accountInfo" class="flex items-center justify-between gap-4">
              <dt class="ac-muted shrink-0">{{ $t('paymentResult.accountInfo') }}</dt>
              <dd class="truncate font-semibold">{{ orderDetail.accountInfo }}</dd>
            </div>
            <div v-if="orderDetail?.paymentMethod" class="flex items-center justify-between gap-4">
              <dt class="ac-muted shrink-0">{{ $t('paymentResult.payMethod') }}</dt>
              <dd class="font-semibold capitalize">{{ orderDetail.paymentMethod }}</dd>
            </div>
            <div
              v-for="item in orderDetail?.items || []"
              :key="item.itemId || item.productId"
              class="flex items-center justify-between gap-4"
            >
              <dt class="truncate">{{ item.productName || item.name || $t('common.details') }} × {{ item.qty || item.quantity || 1 }}</dt>
              <dd class="shrink-0 font-semibold tabular-nums">{{ formatMoney(item.unitPrice ?? item.priceAmount, item.currency || item.priceCurrency || 'USD') }}</dd>
            </div>
            <div v-if="campaignDiscountMinor > 0" class="flex items-center justify-between gap-4">
              <dt class="ac-muted">{{ $t('orderConfirm.payCampaignDiscount') }}</dt>
              <dd class="font-semibold tabular-nums text-[#15803d]">-{{ formatMoney(campaignDiscountMinor, campaignDiscountCurrency) }}</dd>
            </div>
          </dl>
        </div>

        <!-- 失败排查 -->
        <div v-if="resultStatus === 'fail'" class="ac-alert ac-alert--warn mt-4">
          <UIcon name="i-lucide-lightbulb" />
          <div>
            <div class="font-semibold">{{ $t('paymentResult.solutionTitle') }}</div>
            <ol class="mt-1 flex list-decimal flex-col gap-0.5" style="padding-left: 18px">
              <li>{{ $t('paymentResult.solution1') }}</li>
              <li>{{ $t('paymentResult.solution2') }}</li>
              <li>{{ $t('paymentResult.solution3') }}</li>
            </ol>
          </div>
        </div>

        <div class="mt-6 flex flex-col gap-2.5">
          <template v-if="resultStatus === 'fail'">
            <button type="button" class="ac-btn ac-btn--primary w-full" @click="handleRetryPay">{{ $t('paymentResult.retryPay') }}</button>
            <NuxtLink :to="storeContext.path('/orders')" class="ac-btn ac-btn--line w-full no-underline">{{ $t('paymentResult.gotoOrders') }}</NuxtLink>
          </template>
          <template v-else>
            <NuxtLink
              :to="storeContext.path(orderNo ? `/order-detail/${encodeURIComponent(orderNo)}` : '/orders')"
              class="ac-btn ac-btn--primary w-full no-underline"
            >
              {{ $t('paymentResult.viewOrder') }}
            </NuxtLink>
            <NuxtLink :to="storeContext.path('/')" class="ac-btn ac-btn--line w-full no-underline">{{ $t('paymentResult.backHome') }}</NuxtLink>
          </template>
        </div>
      </div>

      <p class="mt-5 flex items-center gap-1.5 text-xs text-secondary">
        <UIcon name="i-lucide-shield-check" style="width: 14px; height: 14px" />
        {{ $t('paymentResult.securityGuarantee') }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { PaymentResultPageVM } from '~/composables/usePaymentResultPage'
import { formatMoney } from '~/utils/money'
import ArcadeBrandBar from '../components/ArcadeBrandBar.vue'

const props = defineProps<{ vm: PaymentResultPageVM }>()
const {
  storeName, storeLogo, orderNo, orderDetail, resultStatus,
  payAmountDisplay, campaignDiscountMinor, campaignDiscountCurrency,
  handleRetryPay, isLoggedIn,
} = toRefs(props.vm)

const storeContext = useStoreContext()
</script>
