<template>
  <TemplateView name="OrderConfirm" :vm="vm" />
</template>

<script setup lang="ts">
const vm = await useOrderConfirmPage()
</script>
