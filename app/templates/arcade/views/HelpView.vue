<template>
  <div>
    <ArcadePageHead :title="$t('help.title')" :subtitle="$t('help.description')" back="/">
      <template #right>
        <NuxtLink :to="storeContext.path('/customer-service')" class="ac-btn ac-btn--ghost ac-btn--sm no-underline">
          <UIcon name="i-lucide-headset" style="width: 16px; height: 16px" />
          <span>{{ $t('help.contact') }}</span>
        </NuxtLink>
      </template>
    </ArcadePageHead>

    <!-- 搜索 + 分类 -->
    <div class="ac-panel mb-5 p-4 tab:p-6">
      <label for="help-search" class="ac-label">{{ $t('help.search') }}</label>
      <div class="relative">
        <UIcon name="i-lucide-search" class="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2" style="width: 18px; height: 18px; color: var(--ac-step-muted)" />
        <input id="help-search" v-model="search" type="search" class="ac-input" style="padding-left: 44px" :placeholder="$t('help.searchPlaceholder')">
      </div>
      <div v-if="categories.length" class="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 tab:mx-0 tab:flex-wrap tab:px-0">
        <button type="button" class="ac-btn ac-btn--sm shrink-0" :class="category === '' ? 'ac-btn--primary' : 'ac-btn--line'" :aria-pressed="category === ''" @click="category = ''">
          {{ $t('common.all') }}
        </button>
        <button v-for="item in categories" :key="item" type="button" class="ac-btn ac-btn--sm shrink-0" :class="category === item ? 'ac-btn--primary' : 'ac-btn--line'" :aria-pressed="category === item" @click="category = item">
          {{ categoryLabel(item) }}
        </button>
      </div>
    </div>

    <div v-if="loading" class="flex flex-col gap-3" role="status" :aria-label="$t('common.loading')">
      <div v-for="n in 4" :key="n" class="skeleton h-16 rounded-xl" />
    </div>

    <div v-else-if="failed" class="ac-panel flex flex-col items-center px-6 py-12 text-center" role="alert">
      <span class="ac-status ac-status--error h-14 w-14"><UIcon name="i-lucide-wifi-off" style="width: 26px; height: 26px" /></span>
      <p class="ac-muted mt-4 text-sm">{{ $t('help.loadFailed') }}</p>
      <button type="button" class="ac-btn ac-btn--primary mt-5" @click="reload">{{ $t('help.retry') }}</button>
    </div>

    <div v-else-if="!platformItems.length && !storeItems.length" class="ac-panel flex flex-col items-center px-6 py-14 text-center">
      <span class="ac-status ac-status--brand h-14 w-14"><UIcon name="i-lucide-message-circle-question" style="width: 26px; height: 26px" /></span>
      <p class="ac-muted mt-4 text-sm">{{ $t('help.empty') }}</p>
      <NuxtLink :to="storeContext.path('/customer-service')" class="ac-btn ac-btn--line mt-5 no-underline">{{ $t('help.contact') }}</NuxtLink>
    </div>

    <div v-else class="grid gap-5 desk:grid-cols-2 desk:items-start">
      <section v-if="platformItems.length" class="ac-panel p-4 tab:p-6">
        <h2 class="text-lg font-bold leading-7">{{ $t('help.platform') }}</h2>
        <p class="ac-muted mt-1 text-sm">{{ $t('help.platformDescription') }}</p>
        <div class="mt-2">
          <ArcadeFaq :key="platformItems.map(item => item.id).join(',')" :items="platformItems" />
        </div>
      </section>
      <section v-if="storeItems.length" class="ac-panel p-4 tab:p-6">
        <h2 class="text-lg font-bold leading-7">{{ $t('help.store') }}</h2>
        <p class="ac-muted mt-1 text-sm">{{ $t('help.storeDescription') }}</p>
        <div class="mt-2">
          <ArcadeFaq :key="storeItems.map(item => item.id).join(',')" :items="storeItems" />
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { HelpPageVM } from '~/composables/useHelpPage'
import ArcadeFaq from '../components/ArcadeFaq.vue'
import ArcadePageHead from '../components/ArcadePageHead.vue'

const props = defineProps<{ vm: HelpPageVM }>()
const { loading, failed, search, category, categories, platformItems, storeItems, categoryLabel, reload } = toRefs(props.vm)
const storeContext = useStoreContext()
</script>
