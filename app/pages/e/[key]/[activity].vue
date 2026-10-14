<template>
  <TemplateView name="Activity" :vm="vm" />
</template>

<script setup lang="ts">
/**
 * 发放活动页（流程见 useActivityPage）。未登录可看封面，故不挂 auth 中间件。
 * 纯客户端渲染（nuxt.config routeRules 对 /e/** 与 /s/*\/e/** 关 SSR），活动布局不带商城导航。
 */
definePageMeta({ layout: 'activity' })

const vm = useActivityPage()
</script>
