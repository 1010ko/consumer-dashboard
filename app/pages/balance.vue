<template>
  <TemplateView name="Balance" :vm="vm" />
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const vm = useBalancePage()
</script>
