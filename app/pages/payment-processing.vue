<template>
  <TemplateView name="PaymentProcessing" :vm="vm" />
</template>

<script setup lang="ts">
definePageMeta({ layout: 'blank' })

const vm = usePaymentProcessingPage()
</script>
