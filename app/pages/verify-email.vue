<template>
  <TemplateView name="VerifyEmail" :vm="vm" />
</template>

<script setup lang="ts">
/** 邮箱激活落地页（流程见 useVerifyEmailPage）。 */
definePageMeta({ layout: 'blank' })

const vm = useVerifyEmailPage()
</script>
