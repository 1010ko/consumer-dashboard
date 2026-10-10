<template>
  <TemplateView name="Coupons" :vm="vm" />
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const vm = useCouponsPage()
</script>
