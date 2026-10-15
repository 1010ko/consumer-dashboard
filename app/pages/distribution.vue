<template>
  <TemplateView name="Distribution" :vm="vm" />
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const vm = useDistributionPage()
</script>
