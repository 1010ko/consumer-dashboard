<template>
  <!-- 不撑满视口：高度随内容（被 iframe 嵌入时按内容调高）。嵌入时登录弹窗是 fixed、不占文档高度，打开时给足高度免得被 iframe 截断 -->
  <div class="bg-bg text-fg" :class="{ 'min-h-[760px]': embedded && authOpen }">
    <slot />
    <AuthModal />
  </div>
</template>

<script setup lang="ts">
const embedded = useRoute().query.embed === '1'
const { open: authOpen } = useAuthModal()
</script>
