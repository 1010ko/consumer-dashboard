<template>
  <TemplateView name="Entitlements" :vm="vm" />
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const vm = useEntitlementsPage()
</script>
