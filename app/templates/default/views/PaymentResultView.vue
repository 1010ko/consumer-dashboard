<template>
  <div class="mk-page flex min-h-dvh flex-col">
    <MarketBrandBar :name="storeName" :logo="storeLogo" />

    <main class="mk-container flex flex-1 flex-col items-center py-8 desk:py-12">
      <div class="card mk-rise w-full max-w-[480px] p-6 desk:p-8">
        <div class="flex flex-col items-center text-center">
          <span
            class="mk-status h-14 w-14"
            :class="resultStatus === 'success' ? 'mk-status--ok' : resultStatus === 'fail' ? 'mk-status--error' : 'mk-status--warn'"
          >
            <UIcon
              :name="resultStatus === 'success' ? 'i-lucide-check' : resultStatus === 'fail' ? 'i-lucide-x' : 'i-lucide-clock'"
              style="width: 28px; height: 28px"
            />
          </span>

          <h1 class="mt-4 text-xl font-semibold leading-7 text-fg desk:text-2xl desk:leading-8">
            <template v-if="resultStatus === 'success'">{{ $t('paymentResult.successTitle') }}</template>
            <template v-else-if="resultStatus === 'fail'">{{ $t('paymentResult.failTitle') }}</template>
            <template v-else>{{ $t('paymentResult.pendingTitle') }}</template>
          </h1>
          <p class="mt-2 text-sm leading-[22px] text-n56">
            <template v-if="resultStatus === 'success'">{{ $t('paymentResult.successDesc') }}</template>
            <template v-else-if="resultStatus === 'fail'">{{ $t('paymentResult.failDesc') }}</template>
            <template v-else>{{ $t('paymentResult.pendingDesc') }}</template>
          </p>
          <p v-if="resultStatus === 'success'" class="mt-1 text-[13px] text-n56">
            {{ isLoggedIn ? $t('paymentResult.instantProcessing') : $t('paymentResult.instantProcessingGuest') }}
          </p>
        </div>

        <!-- 实付金额 + 明细 -->
        <div class="mt-6 rounded-lg bg-n2 px-4 ring-1 ring-inset ring-n8">
          <div class="flex items-center justify-between gap-4 border-b border-n8 py-3.5">
            <span class="text-sm text-n56">{{ $t('paymentResult.actualPay') }}</span>
            <span class="mk-price text-2xl">{{ payAmountDisplay }}</span>
          </div>
          <dl class="flex flex-col gap-2.5 py-3.5 text-sm">
            <div class="flex items-center justify-between gap-4">
              <dt class="shrink-0 text-n56">{{ $t('paymentResult.orderNo') }}</dt>
              <dd class="truncate font-medium tabular-nums text-fg">{{ orderNo || '—' }}</dd>
            </div>
            <div v-if="orderDetail?.accountInfo" class="flex items-center justify-between gap-4">
              <dt class="shrink-0 text-n56">{{ $t('paymentResult.accountInfo') }}</dt>
              <dd class="truncate font-medium text-fg">{{ orderDetail.accountInfo }}</dd>
            </div>
            <div v-if="orderDetail?.paymentMethod" class="flex items-center justify-between gap-4">
              <dt class="shrink-0 text-n56">{{ $t('paymentResult.payMethod') }}</dt>
              <dd class="font-medium capitalize text-fg">{{ orderDetail.paymentMethod }}</dd>
            </div>
            <div
              v-for="item in orderDetail?.items || []"
              :key="item.itemId || item.productId"
              class="flex items-center justify-between gap-4"
            >
              <dt class="truncate text-n72">{{ item.productName || item.name || $t('common.details') }} × {{ item.qty || item.quantity || 1 }}</dt>
              <dd class="shrink-0 font-medium tabular-nums text-fg">{{ formatMoney(item.unitPrice ?? item.priceAmount, item.currency || item.priceCurrency || 'USD') }}</dd>
            </div>
            <div v-if="campaignDiscountMinor > 0" class="flex items-center justify-between gap-4">
              <dt class="text-n56">{{ $t('orderConfirm.payCampaignDiscount') }}</dt>
              <dd class="font-medium tabular-nums text-green">-{{ formatMoney(campaignDiscountMinor, campaignDiscountCurrency) }}</dd>
            </div>
          </dl>
        </div>

        <!-- 失败排查 -->
        <div v-if="resultStatus === 'fail'" class="mk-alert mk-alert--warn mt-4">
          <UIcon name="i-lucide-lightbulb" />
          <div>
            <div class="font-medium">{{ $t('paymentResult.solutionTitle') }}</div>
            <ol class="mt-1 flex list-decimal flex-col gap-0.5" style="padding-left: 18px">
              <li>{{ $t('paymentResult.solution1') }}</li>
              <li>{{ $t('paymentResult.solution2') }}</li>
              <li>{{ $t('paymentResult.solution3') }}</li>
            </ol>
          </div>
        </div>

        <div class="mt-6 flex flex-col gap-2">
          <template v-if="resultStatus === 'fail'">
            <button type="button" class="btn btn--filled btn--md h-11 w-full rounded-lg" @click="handleRetryPay">{{ $t('paymentResult.retryPay') }}</button>
            <NuxtLink :to="storeContext.path('/orders')" class="btn btn--outline btn--md h-11 w-full rounded-lg no-underline">{{ $t('paymentResult.gotoOrders') }}</NuxtLink>
          </template>
          <template v-else>
            <NuxtLink
              :to="storeContext.path(orderNo ? `/order-detail/${encodeURIComponent(orderNo)}` : '/orders')"
              class="btn btn--filled btn--md h-11 w-full rounded-lg no-underline"
            >
              {{ $t('paymentResult.viewOrder') }}
            </NuxtLink>
            <NuxtLink :to="storeContext.path('/')" class="btn btn--outline btn--md h-11 w-full rounded-lg no-underline">{{ $t('paymentResult.backHome') }}</NuxtLink>
          </template>
        </div>
      </div>

      <p class="mt-5 flex items-center gap-1.5 text-xs text-n56">
        <UIcon name="i-lucide-shield-check" style="width: 14px; height: 14px" />
        {{ $t('paymentResult.securityGuarantee') }}
      </p>
    </main>
  </div>
</template>

<script setup lang="ts">
import type { PaymentResultPageVM } from '~/composables/usePaymentResultPage'
import { formatMoney } from '~/utils/money'
import MarketBrandBar from '../components/MarketBrandBar.vue'
import { useMarketAccent } from '../useMarketAccent'

const props = defineProps<{ vm: PaymentResultPageVM }>()
const {
  storeName, storeLogo, orderNo, orderDetail, resultStatus,
  payAmountDisplay, campaignDiscountMinor, campaignDiscountCurrency,
  handleRetryPay, isLoggedIn,
} = toRefs(props.vm)

const storeContext = useStoreContext()
useMarketAccent()
</script>
