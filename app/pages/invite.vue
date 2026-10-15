<template>
  <TemplateView name="Invite" :vm="vm" />
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const vm = useInvitePage()
</script>
