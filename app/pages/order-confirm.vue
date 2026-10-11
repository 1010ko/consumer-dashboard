<template>
  <TemplateView name="OrderConfirm" :vm="vm" />
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const vm = useOrderConfirmPage()
</script>
