<template>
  <TemplateView name="Promote" :vm="vm" />
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const vm = usePromotePage()
</script>
