<template>
  <div />
</template>

<script setup lang="ts">
/**
 * 登录 / 注册不再是独立页面，统一在当前页弹窗完成。
 * 保留 /login 路由只为兼容旧链接（邮件激活链接、收藏的书签）：
 * 原样把 tab / redirect / token 参数带到首页，由 AuthModal 打开弹窗。
 */
definePageMeta({
  layout: 'blank',
  middleware: [
    (to) => {
      const query: Record<string, string> = { auth: to.query.tab === 'register' ? 'register' : 'login' }
      for (const key of ['redirect', 'token', 'verify_token'] as const) {
        const v = to.query[key]
        if (typeof v === 'string' && v) query[key] = v
      }
      return navigateTo({ path: useStoreContext().path('/'), query }, { replace: true, redirectCode: 302 })
    },
  ],
})
</script>
