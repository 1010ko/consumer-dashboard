<template>
  <TemplateView name="Notification" :vm="vm" />
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth', alias: ['/notification'] })

const vm = useNotificationPage()
</script>

