<template>
  <div class="bg-bg text-fg" :class="{ 'min-h-[760px]': embedded && authOpen }">
    <!-- 注释放在根节点内：放在外面会被当成第二个根节点，Nuxt 布局要求单一根节点，否则跨布局跳转（如「查看权益」）会白屏 -->
    <!-- 不撑满视口：高度随内容（被 iframe 嵌入时按内容调高）。嵌入时登录弹窗是 fixed、不占文档高度，打开时给足高度免得被 iframe 截断 -->
    <slot />
    <AuthModal />
  </div>
</template>

<script setup lang="ts">
const embedded = useRoute().query.embed === '1'
const { open: authOpen } = useAuthModal()
</script>
