import { stripStorePrefix } from '~/utils/store-context'

const SESSION_KEY = 'tg_mode'
const SDK_URL = 'https://telegram.org/js/telegram-web-app.js'

/**
 * Telegram Mini App 只读浏览模式（客户端部分）：
 * - hydration 之后才补判 sessionStorage / window.Telegram.WebApp，避免和服务端渲染结果不一致；
 * - 开启后记进 sessionStorage，本标签页后续导航即使不带 tg=1 也保持；
 * - 按需加载 Telegram SDK，ready + expand，顶栏 / 背景色跟商城页面底色，返回键接路由。
 * 不读取、不上报任何 Telegram 用户数据（initData）。
 */
export default defineNuxtPlugin(() => {
  const router = useRouter()
  const storeContext = useStoreContext()
  const { isTelegram, enable } = useTelegramMode()

  onNuxtReady(() => {
    // 先于 SDK 加载判断：已存在 WebApp 说明宿主本身就是 Telegram
    if (sessionStorage.getItem(SESSION_KEY) === '1' || (window as any).Telegram?.WebApp) enable()

    watch(isTelegram, (on) => {
      if (!on) return
      sessionStorage.setItem(SESSION_KEY, '1')
      // hydration 后才开启的（刷新时靠 sessionStorage）：当前页不在开放范围内就回首页
      if (!isTelegramAllowedPath(router.currentRoute.value.path)) {
        router.replace(storeContext.path('/'))
      }
      loadSdk().then(setupWebApp)
    }, { immediate: true })
  })

  function loadSdk(): Promise<any> {
    const existing = (window as any).Telegram?.WebApp
    if (existing) return Promise.resolve(existing)
    return new Promise((resolve) => {
      const script = document.createElement('script')
      script.src = SDK_URL
      script.onload = () => resolve((window as any).Telegram?.WebApp)
      script.onerror = () => resolve(undefined)
      document.head.appendChild(script)
    })
  }

  function setupWebApp(webApp: any) {
    if (!webApp) return
    if (typeof webApp.ready === 'function') webApp.ready()
    if (typeof webApp.expand === 'function') webApp.expand()

    const color = pageBackgroundHex()
    if (color) {
      if (typeof webApp.setHeaderColor === 'function') webApp.setHeaderColor(color)
      if (typeof webApp.setBackgroundColor === 'function') webApp.setBackgroundColor(color)
    }

    const backButton = webApp.BackButton
    if (!backButton) return
    const syncBackButton = (path: string) => {
      if (stripStorePrefix(path).replace(/[?#].*$/, '') === '/') backButton.hide?.()
      else backButton.show?.()
    }
    backButton.onClick?.(() => {
      // vue-router 在 history.state.back 记着上一条站内记录；没有（直接打开的深链）就回首页
      if (router.options.history.state.back) router.back()
      else router.push(storeContext.path('/'))
    })
    syncBackButton(router.currentRoute.value.path)
    router.afterEach(to => syncBackButton(to.path))
  }
})

/** 页面底色转成 Telegram 要的 #RRGGBB；取不到返回空串 */
function pageBackgroundHex(): string {
  const rgb = getComputedStyle(document.body).backgroundColor.match(/\d+(\.\d+)?/g)
  if (!rgb || rgb.length < 3 || rgb[3] === '0') return ''
  return `#${rgb.slice(0, 3).map(v => Math.round(Number(v)).toString(16).padStart(2, '0')).join('')}`
}
