<template>
  <div>
    <TemplateView name="Home" :vm="vm" />
    <HomeCouponModal v-if="!isTelegram" />
  </div>
</template>

<script setup lang="ts">
const { isTelegram } = useTelegramMode()
const vm = await useHomePage()
</script>
