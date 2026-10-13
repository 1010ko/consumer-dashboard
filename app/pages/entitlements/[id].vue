<template>
  <TemplateView name="EntitlementDetail" :vm="vm" />
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const vm = useEntitlementDetailPage()
</script>
