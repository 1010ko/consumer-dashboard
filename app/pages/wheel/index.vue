<template>
  <TemplateView name="Wheel" :vm="vm" />
</template>

<script setup lang="ts">
/**
 * 大转盘抽奖落地页（支持 /wheel 及 /wheel?id=...）
 * PC 端自适应商城完整布局；在 iframe 嵌入时（?embed=1）使用极简活动布局
 */
const route = useRoute()
if (route.query.embed === '1') {
  setPageLayout('activity')
}

const vm = useWheelPage()
</script>

