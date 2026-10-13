<template>
  <TemplateView name="Redeem" :vm="vm" />
</template>

<script setup lang="ts">
/** 兑换码落地页（流程见 useRedeemPage）。未登录也展示预填的码，提交时再引导登录，故不挂 auth 中间件。 */
const vm = useRedeemPage()
</script>
