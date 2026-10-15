/**
 * 投放归因 / 浏览器像素（M1）：每次路由完成后按当前商城装像素、记 UTM 触点、上报 PageView。
 * 商城上下文由全局中间件 store-context 在导航前解析好；未就绪（非商城页 / 商城不可用）时什么都不做。
 */
export default defineNuxtPlugin(() => {
  const router = useRouter()
  const ads = useAdTracking()
  // 首屏导航也会触发 afterEach（客户端水合时路由初始化），不再另挂 app:mounted，避免首屏 PageView 重复。
  router.afterEach((to) => {
    ads.onRoute(to).catch(() => {})
  })
})
