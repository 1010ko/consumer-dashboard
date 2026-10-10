<template>
  <TemplateView name="Home" :vm="vm" />
</template>

<script setup lang="ts">
const vm = await useHomePage()
</script>
