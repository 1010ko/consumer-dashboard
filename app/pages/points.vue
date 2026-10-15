<template>
  <div />
</template>

<script setup lang="ts">
/** 积分已下线（D10）：保留 /points 只为兼容旧链接，跳转会员页 */
definePageMeta({
  middleware: [
    () => navigateTo(useStoreContext().path('/member'), { replace: true, redirectCode: 302 }),
  ],
})
</script>
