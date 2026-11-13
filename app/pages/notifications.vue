<template>
  <TemplateView name="Notification" :vm="vm" />
</template>

<script setup lang="ts">
// 页内声明的 alias 会覆盖 nuxt.config pages:extend 统一加的商城前缀别名，这里要把 /s/:storeSlug 版本一并写上
definePageMeta({ middleware: 'auth', alias: ['/notification', '/s/:storeSlug/notification', '/s/:storeSlug/notifications'] })

const vm = useNotificationPage()
</script>

