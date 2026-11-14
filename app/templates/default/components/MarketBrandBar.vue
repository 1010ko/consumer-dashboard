<template>
  <header class="border-b border-n8" style="position: static; height: auto; background: #ffffff">
    <div class="mk-container flex h-14 items-center desk:h-16">
      <NuxtLink :to="storeContext.path('/')" class="flex min-w-0 items-center gap-2 no-underline">
        <img
          v-if="logo"
          :src="logo"
          :alt="name"
          width="28"
          height="28"
          style="width: 28px; height: 28px; max-width: 28px; max-height: 28px; object-fit: contain"
          class="shrink-0 rounded-md"
        />
        <span v-else class="mk-grad-badge h-7 w-7 rounded-md"><UIcon name="i-lucide-store" style="width: 16px; height: 16px" /></span>
        <span class="truncate text-base font-semibold text-fg">{{ name }}</span>
      </NuxtLink>
    </div>
  </header>
</template>

<script setup lang="ts">
/** 不走主布局的页面（支付中 / 支付结果 / 邮箱验证）用的极简顶栏：只有店铺标识，点击回首页。
 * 首屏内联 CSS 把所有 header 设成 fixed + 64 高，这里用行内样式改回随文档流。 */
defineProps<{ name?: string, logo?: string }>()

const storeContext = useStoreContext()
</script>
