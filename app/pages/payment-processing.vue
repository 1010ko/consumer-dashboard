<template>
  <TemplateView name="PaymentProcessing" :vm="vm" />
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const vm = usePaymentProcessingPage()
</script>
