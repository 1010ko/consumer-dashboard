<template>
  <div class="w-full" style="background: var(--ac-header)">
    <div class="ac-container flex h-14 items-center">
      <NuxtLink :to="storeContext.path('/')" class="flex min-w-0 items-center gap-2 no-underline">
        <img
          v-if="logo"
          :src="logo"
          :alt="name"
          width="32"
          height="32"
          style="width: 32px; height: 32px; max-width: 32px; max-height: 32px; object-fit: contain"
          class="shrink-0"
        />
        <span v-else class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg" style="background: var(--color-accent); color: #fff">
          <UIcon name="i-lucide-store" style="width: 18px; height: 18px" />
        </span>
        <span class="truncate text-base font-bold text-fg">{{ name }}</span>
      </NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
/** 不走 arcade 主布局的页面（blank 布局：支付中 / 支付结果 / 邮箱验证）顶部的商户标识条。不用 <header>：首屏内联 CSS 会把它固定定位。 */
defineProps<{ name?: string, logo?: string }>()

const storeContext = useStoreContext()
</script>
