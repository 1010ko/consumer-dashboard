<template>
  <div>
    <PageHeader :title="$t('paymentResult.title')" back="/orders" />
    <StoreFeatureUnavailable
      :title="$t('storeContext.features.orderPaymentUnavailableTitle')"
      :description="$t('storeContext.features.ordersUnavailable')"
      back-to="/products"
      :back-label="$t('orders.goShopping')"
    />
  </div>
</template>

<script setup lang="ts">
import type { PaymentResultPageVM } from '~/composables/usePaymentResultPage'

defineProps<{ vm: PaymentResultPageVM }>()
</script>
