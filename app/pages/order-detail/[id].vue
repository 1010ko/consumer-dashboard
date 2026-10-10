<template>
  <TemplateView name="OrderDetail" :vm="vm" />
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const vm = useOrderDetailPage()
</script>
