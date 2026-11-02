<template>
  <div>
    <TemplateView name="Home" :vm="vm" />
    <HomeCouponModal />
  </div>
</template>

<script setup lang="ts">
const vm = await useHomePage()
</script>
