<template>
  <TemplateView name="OrderLookup" :vm="vm" />
</template>

<script setup lang="ts">
/** 订单查询（访客凭订单号 + 邮箱验证码找回订单，流程见 useOrderLookupPage）。公开页，不挂 auth 中间件。 */
const vm = useOrderLookupPage()
</script>
