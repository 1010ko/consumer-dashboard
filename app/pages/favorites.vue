<template>
  <TemplateView name="Favorites" :vm="vm" />
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const { t } = useI18n()

useHead({
  title: computed(() => `${t('favorites.title')} - FuloMax`),
})

const vm = useFavoritesPage()
</script>
