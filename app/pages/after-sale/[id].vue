<template>
  <TemplateView name="AfterSaleDetail" :vm="vm" />
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const vm = useAfterSaleDetailPage()
</script>
