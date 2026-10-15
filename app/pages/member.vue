<template>
  <TemplateView name="Member" :vm="vm" />
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const vm = useMemberPage()
</script>
