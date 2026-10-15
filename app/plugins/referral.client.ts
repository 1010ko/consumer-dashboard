/**
 * 推荐链接（G-a）：任意商城页面带 ?ref={推广码} 进入时捕获推广码（/r/{code} 落地页自己处理）。
 * 商城上下文由全局中间件 store-context 在导航前解析好；未就绪时什么都不做。同一个码每个标签页只报一次。
 */
export default defineNuxtPlugin(() => {
  const router = useRouter()
  const storeContext = useStoreContext()
  const referral = useReferral()
  const handled = new Set<string>()

  router.afterEach((to) => {
    const code = typeof to.query.ref === 'string' ? to.query.ref : ''
    if (!code || handled.has(code) || storeContext.state.value !== 'ready' || /\/r\/[^/]+$/.test(to.path)) return
    handled.add(code)
    referral.capture(code).catch(() => {})
  })
})
