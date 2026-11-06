<template>
  <TemplateView name="Favorites" :vm="vm" />
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const { t } = useI18n()

useHead({
  title: computed(() => `${t('favorites.title')} - Giftumo`),
})

const vm = useFavoritesPage()
</script>
