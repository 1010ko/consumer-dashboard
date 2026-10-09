<template>
  <main class="flex min-h-dvh items-center justify-center bg-bg px-4 py-12 text-white">
    <div class="card w-full max-w-lg p-6 text-center tab:p-8">
      <div
        class="mx-auto mb-5 flex size-14 items-center justify-center rounded-2xl"
        :class="state === 'loading' ? 'bg-accent-16 text-accent' : 'bg-n8 text-white'"
      >
        <UIcon :name="icon" class="size-7" :class="{ 'animate-spin': state === 'loading' }" />
      </div>
      <h1 class="text-xl font-extrabold tracking-tight">{{ title }}</h1>
      <p class="mx-auto mt-2 max-w-md text-sm font-medium leading-6 text-n56">{{ description }}</p>
      <button
        v-if="state === 'error'"
        type="button"
        class="btn btn--filled btn--md mt-6"
        @click="retry"
      >
        {{ $t('common.retry') }}
      </button>
    </div>
  </main>
</template>

<script setup lang="ts">
import type { StoreContextState } from '~/types/store'

const props = defineProps<{
  state: StoreContextState
  reason?: string
}>()

const { t } = useI18n()
const storeContext = useStoreContext()

const icon = computed(() => ({
  loading: 'i-lucide-loader-circle',
  unbound: 'i-lucide-link-2-off',
  unavailable: 'i-lucide-store',
  conflict: 'i-lucide-shield-alert',
  error: 'i-lucide-cloud-alert',
  ready: 'i-lucide-store',
}[props.state]))

const title = computed(() => props.reason === 'STORE_SLUG_DEBUG_DISABLED'
  ? t('storeContext.debugDisabledTitle')
  : t(`storeContext.${props.state}.title`))
const description = computed(() => {
  if (props.reason === 'STORE_SLUG_DEBUG_DISABLED') {
    return t('apiErrors.STORE_SLUG_DEBUG_DISABLED')
  }
  if (props.state === 'unavailable' && props.reason === 'STORE_SUSPENDED') {
    return t('storeContext.unavailable.suspended')
  }
  if (props.state === 'unavailable' && props.reason === 'STORE_CLOSED') {
    return t('storeContext.unavailable.closed')
  }
  if (props.state === 'unavailable' && props.reason === 'STORE_DOMAIN_BLOCKED') {
    return t('storeContext.unavailable.blocked')
  }
  if (
    props.state === 'unavailable'
    && ['STORE_DOMAIN_PENDING', 'STORE_DOMAIN_NOT_ACTIVE'].includes(props.reason || '')
  ) {
    return t('storeContext.unavailable.pending')
  }
  return t(`storeContext.${props.state}.description`)
})

async function retry() {
  await storeContext.resolve(useRoute().path, true)
}
</script>
