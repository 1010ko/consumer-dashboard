<template>
  <nav class="fixed inset-x-0 bottom-0 z-40 grid h-[calc(var(--bottom-nav-h)+env(safe-area-inset-bottom))] grid-cols-5 border-t border-n8 bg-bg pb-[env(safe-area-inset-bottom)] tab:hidden">
    <NuxtLink
      v-for="item in items"
      :key="item.label"
      :to="item.to"
      class="flex min-w-0 flex-col items-center justify-center gap-1 px-1 no-underline"
      :class="isActive(item.match) ? 'text-accent' : 'text-n56'"
    >
      <UIcon :name="item.icon" class="size-5" />
      <span class="w-full truncate text-center text-[10px] font-bold leading-3">{{ item.label }}</span>
    </NuxtLink>
  </nav>
</template>

<script setup lang="ts">
import { stripStorePrefix } from '~/utils/store-context'

const { t } = useI18n()
const route = useRoute()
const storeContext = useStoreContext()
const routePath = computed(() => stripStorePrefix(route.path))

const items = computed(() => [
  { label: t('nav.home'), to: storeContext.path('/'), match: '/', icon: 'i-lucide-house' },
  { label: t('nav.shop'), to: storeContext.path('/products'), match: '/products', icon: 'i-lucide-layout-grid' },
  { label: t('nav.orders'), to: storeContext.path('/orders'), match: '/orders', icon: 'i-lucide-receipt-text' },
  { label: t('nav.balance'), to: storeContext.path('/balance'), match: '/balance', icon: 'i-lucide-wallet' },
  { label: t('nav.account'), to: storeContext.path('/profile'), match: '/profile', icon: 'i-lucide-user' },
])

const isActive = (to: string) => (to === '/' ? routePath.value === '/' : routePath.value.startsWith(to))
</script>
