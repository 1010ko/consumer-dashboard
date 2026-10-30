<template>
  <TemplateView name="AfterSale" :vm="vm" />
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth', authTab: 'register' })

const vm = useAfterSalePage()
</script>
