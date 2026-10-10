<template>
  <TemplateView name="Orders" :vm="vm" />
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const vm = useOrdersPage()
</script>
