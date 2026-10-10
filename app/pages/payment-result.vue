<template>
  <TemplateView name="PaymentResult" :vm="vm" />
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const vm = usePaymentResultPage()
</script>
