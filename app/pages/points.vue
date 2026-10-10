<template>
  <TemplateView name="Points" :vm="vm" />
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const vm = usePointsPage()
</script>
