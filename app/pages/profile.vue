<template>
  <TemplateView name="Profile" :vm="vm" />
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const vm = useProfilePage()
</script>
