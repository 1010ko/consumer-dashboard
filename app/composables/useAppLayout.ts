/**
 * 默认布局的外壳数据（侧边栏分类 / 顶栏余额 / 热搜词）。外壳长什么样归模板的 LayoutView。
 *
 * 注意：useAsyncData 必须是最后一个 await —— 之后再注册 watch 会脱离组件生命周期。
 */
export async function useAppLayout() {
  const { refreshAll } = useAppShell()
  const storeContext = useStoreContext()

  watch(() => storeContext.store.value?.storeId, async (next, previous) => {
    if (next && previous && next !== previous) await refreshAll()
  })

  /**
   * 外壳数据在**服务端**取一次。
   *
   * 放在 layout 而不是各组件里，是因为这三样每页都要渲染：收到这一处取，SSR 出去的
   * HTML 就是完整的，浏览器端不再补请求，也不会出现「先渲染空壳再被数据顶掉」。
   * useAsyncData 的结果进 payload，客户端 hydration 时不重复执行。
   */
  await useAsyncData(`app-shell:${storeContext.store.value?.storeId || 'missing'}`, async () => {
    await refreshAll()
    return true // 需要一个可序列化的返回值；数据本身在 useAppShell 的 useState 里
  })

  return reactive({})
}

export type AppLayoutVM = Awaited<ReturnType<typeof useAppLayout>>
