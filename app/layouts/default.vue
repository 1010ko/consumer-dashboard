<template>
  <div class="min-h-dvh bg-bg text-white">
    <AppHeader />
    <div class="flex pt-[var(--header-h)]">
      <AppSidebar />
      <main class="min-w-0 flex-1">
        <div class="container-x pt-4 pb-8 tab:pt-6">
          <slot />
        </div>
        <AppFooter />
      </main>
    </div>
    <MobileNav />
    <ServiceModal v-if="supportOpen" @close="supportOpen = false" />
    <AuthModal />
    <RegionLangModal v-if="showRegionModal" @close="closeRegionModal" />
  </div>
</template>

<script setup lang="ts">
const { supportOpen } = useSidebar()
const { showRegionModal, closeRegionModal } = useRegionModal()

/**
 * 外壳数据（侧边栏分类 / 顶栏余额 / 热搜词）在**服务端**取一次。
 *
 * 放在 layout 而不是各组件里，是因为这三样每页都要渲染：收到这一处取，SSR 出去的
 * HTML 就是完整的，浏览器端不再补请求，也不会出现「先渲染空壳再被数据顶掉」。
 * useAsyncData 的结果进 payload，客户端 hydration 时不重复执行。
 */
const { refreshAll } = useAppShell()
const storeContext = useStoreContext()
await useAsyncData(`app-shell:${storeContext.store.value?.storeId || 'missing'}`, async () => {
  await refreshAll()
  return true // 需要一个可序列化的返回值；数据本身在 useAppShell 的 useState 里
})

watch(() => storeContext.store.value?.storeId, async (next, previous) => {
  if (next && previous && next !== previous) await refreshAll()
})
</script>
