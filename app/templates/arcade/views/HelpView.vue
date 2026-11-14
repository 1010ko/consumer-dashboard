<template>
  <div>
    <PageHeader :title="$t('help.title')" :subtitle="$t('help.description')" back="/">
      <template #right>
        <NuxtLink :to="storeContext.path('/customer-service')" class="btn btn--tonal btn--sm no-underline">
          {{ $t('help.contact') }}
        </NuxtLink>
      </template>
    </PageHeader>
    <div class="card mb-5 p-5">
      <label for="help-search" class="label">{{ $t('help.search') }}</label>
      <input id="help-search" v-model="search" type="search" class="field w-full" :placeholder="$t('help.searchPlaceholder')">
      <div v-if="categories.length" class="mt-4 flex flex-wrap gap-2">
        <button type="button" class="btn btn--sm" :class="category === '' ? 'btn--filled' : 'btn--tonal'" :aria-pressed="category === ''" @click="category = ''">
          {{ $t('common.all') }}
        </button>
        <button v-for="item in categories" :key="item" type="button" class="btn btn--sm" :class="category === item ? 'btn--filled' : 'btn--tonal'" :aria-pressed="category === item" @click="category = item">
          {{ categoryLabel(item) }}
        </button>
      </div>
    </div>
    <div v-if="loading" class="space-y-3" role="status" :aria-label="$t('common.loading')">
      <div v-for="n in 4" :key="n" class="skeleton h-16" />
    </div>
    <div v-else-if="failed" class="card p-8 text-center" role="alert">
      <p class="text-sm text-n72">{{ $t('help.loadFailed') }}</p>
      <button type="button" class="btn btn--tonal mt-4" @click="reload">{{ $t('help.retry') }}</button>
    </div>
    <div v-else-if="!platformItems.length && !storeItems.length" class="card p-10 text-center text-n56">
      {{ $t('help.empty') }}
    </div>
    <div v-else class="space-y-6">
      <section v-if="platformItems.length" class="card p-5 tab:p-6">
        <h2 class="h-card mb-2">{{ $t('help.platform') }}</h2>
        <p class="mb-4 text-sm text-n56">{{ $t('help.platformDescription') }}</p>
        <FaqAccordion :key="platformItems.map(item => item.id).join(',')" :items="platformItems" />
      </section>
      <section v-if="storeItems.length" class="card p-5 tab:p-6">
        <h2 class="h-card mb-2">{{ $t('help.store') }}</h2>
        <p class="mb-4 text-sm text-n56">{{ $t('help.storeDescription') }}</p>
        <FaqAccordion :key="storeItems.map(item => item.id).join(',')" :items="storeItems" />
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { HelpPageVM } from '~/composables/useHelpPage'

const props = defineProps<{ vm: HelpPageVM }>()
const { loading, failed, search, category, categories, platformItems, storeItems, categoryLabel, reload } = toRefs(props.vm)
const storeContext = useStoreContext()
</script>
