<template>
  <TemplateView name="GrantClaim" :vm="vm" />
</template>

<script setup lang="ts">
/** 企业福利领取落地页（流程见 useGrantClaimPage）。未登录可看领取信息，故不挂 auth 中间件。 */
const vm = useGrantClaimPage()
</script>
