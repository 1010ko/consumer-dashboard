<template>
  <div>
    <PageHeader :title="$t('afterSale.serviceTitle')" back="/after-sale" />
    <StoreFeatureUnavailable
      :title="$t('storeContext.features.afterSaleUnavailableTitle')"
      :description="$t('storeContext.features.afterSaleUnavailable')"
      back-to="/products"
      :back-label="$t('orders.goShopping')"
    />
  </div>
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })
</script>
