<template>
  <TemplateView name="PaymentResult" :vm="vm" />
</template>

<script setup lang="ts">
definePageMeta({ layout: 'blank' })

const vm = usePaymentResultPage()
</script>
