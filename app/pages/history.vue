<template>
  <TemplateView name="History" :vm="vm" />
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const { t } = useI18n()

useHead({
  title: computed(() => `${t('history.title')} - Giftumo`),
})

const vm = useHistoryPage()
</script>
