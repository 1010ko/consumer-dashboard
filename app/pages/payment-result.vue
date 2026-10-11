<template>
  <TemplateView name="PaymentResult" :vm="vm" />
</template>

<script setup lang="ts">
definePageMeta({ layout: 'blank', middleware: 'auth' })

const vm = usePaymentResultPage()
</script>
