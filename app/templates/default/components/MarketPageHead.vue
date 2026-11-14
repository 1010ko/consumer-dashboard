<template>
  <div class="mb-5">
    <nav class="flex min-w-0 items-center gap-1 text-sm" :aria-label="$t('market.breadcrumb')">
      <NuxtLink :to="storeContext.path(parentTo)" class="shrink-0 no-underline">
        <span class="mk-link">{{ parentLabel }}</span>
      </NuxtLink>
      <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-n32" />
      <span class="truncate font-medium text-fg">{{ crumb || title }}</span>
    </nav>

    <div class="mt-3 flex items-end justify-between gap-4 border-b border-n8 pb-4">
      <div class="min-w-0">
        <h1 class="text-2xl font-semibold leading-8 text-fg desk:text-[32px] desk:leading-10">{{ title }}</h1>
        <p v-if="subtitle" class="mt-1 text-sm text-n56">{{ subtitle }}</p>
      </div>
      <div v-if="$slots.right" class="flex shrink-0 items-center gap-2">
        <slot name="right" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
/** 页面标题区：面包屑（上级 › 当前）+ 标题 + 右侧操作，与订单列表页同一规格。上级默认为个人中心。 */
const props = defineProps<{
  title: string
  subtitle?: string
  /** 面包屑最后一级，默认同标题 */
  crumb?: string
  /** 上级页面路径（店铺内相对路径），默认 /profile；未登录时回首页 */
  parent?: string
  parentLabel?: string
}>()

const { t } = useI18n()
const storeContext = useStoreContext()
const authStore = useAuthStore()

const parentTo = computed(() => props.parent ?? (authStore.isLoggedIn ? '/profile' : '/'))
const parentLabel = computed(() => props.parentLabel ?? (parentTo.value === '/profile' ? t('header.userProfile') : t('nav.home')))
</script>
