<template>
  <TemplateView name="Agent" :vm="vm" />
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const vm = useAgentPage()
</script>
