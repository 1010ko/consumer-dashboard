<template>
  <TemplateView name="Layout" :vm="vm">
    <slot />
  </TemplateView>
</template>

<script setup lang="ts">
const vm = await useAppLayout()
</script>
