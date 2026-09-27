<template>
  <div>
    <PageHeader :title="$t('orders.title')" back="/profile" />
    <StoreFeatureUnavailable
      :title="$t('storeContext.features.ordersUnavailableTitle')"
      :description="$t('storeContext.features.ordersUnavailable')"
      back-to="/products"
      :back-label="$t('orders.goShopping')"
    />
  </div>
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })
</script>
