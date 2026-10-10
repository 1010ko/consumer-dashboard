<template>
  <TemplateView name="AfterSale" :vm="vm" />
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const vm = useAfterSalePage()
</script>
