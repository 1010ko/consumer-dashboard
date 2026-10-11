<template>
  <TemplateView name="PaymentProcessing" :vm="vm" />
</template>

<script setup lang="ts">
definePageMeta({ layout: 'blank', middleware: 'auth' })

const vm = usePaymentProcessingPage()
</script>
