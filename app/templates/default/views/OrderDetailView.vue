<template>
  <div>
    <PageHeader :title="$t('orderDetail.title')" back="/orders" />
    <StoreFeatureUnavailable
      :title="$t('storeContext.features.orderDetailUnavailableTitle')"
      :description="$t('storeContext.features.ordersUnavailable')"
      back-to="/orders"
    />
  </div>
</template>

<script setup lang="ts">
import type { OrderDetailPageVM } from '~/composables/useOrderDetailPage'

defineProps<{ vm: OrderDetailPageVM }>()
</script>
