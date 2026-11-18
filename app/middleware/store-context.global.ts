import { hasStorePrefix, storeSlugFromPath } from '~/utils/store-context'

export default defineNuxtRouteMiddleware(async (to) => {
  const storeContext = useStoreContext()
  // pinia store 与 nuxtApp 必须在 await 之前取：await 之后已不在注入上下文里，useStore() 退回全局
  // activePinia，而 @pinia/nuxt 每个 SSR 请求渲染完就把它清成 undefined —— 并发请求下偶发
  // 「Cannot read properties of undefined (reading '_s')」整页 500。
  const regionLang = useRegionLangStore()
  const i18n = useNuxtApp().$i18n as any
  const telegram = useTelegramMode()
  // Telegram 只读浏览模式：?tg=1 服务端也认；sessionStorage / window.Telegram 的判断在 telegram.client.ts 里 hydration 后补
  if (to.query.tg === '1') telegram.enable()
  const routeSlug = storeSlugFromPath(to.path)

  if (
    !hasStorePrefix(to.path)
    && !routeSlug
    && storeContext.state.value === 'ready'
    && storeContext.entryMode.value === 'path'
  ) {
    return navigateTo(storeContext.path(to.fullPath), {
      replace: true,
      redirectCode: 302,
    })
  }

  const resolution = await storeContext.resolve(to.path)
  if (resolution.state !== 'ready' || !resolution.context) return

  // Telegram 模式只开放首页 / 商品列表 / 商品详情，其余一律回商城首页；带上 tg=1，服务端 302 后的新请求仍是 Telegram 模式
  if (telegram.isTelegram.value && !isTelegramAllowedPath(to.path)) {
    return navigateTo({ path: storeContext.path('/'), query: { tg: '1' } }, {
      replace: true,
      redirectCode: 302,
    })
  }

  // 活动页被 iframe 嵌入：按 embed.js 传来的宿主语言显示
  if (to.query.embed === '1' && typeof to.query.lang === 'string') {
    regionLang.applyEmbedLanguage(to.query.lang, i18n?.localeCodes?.value || [])
  }
  const language = regionLang.syncWithStoreLanguage(
    resolution.context.defaultLanguage || '',
  )
  regionLang.syncWithStoreCountry(resolution.context.defaultCountry || '')
  if (
    language
    && typeof i18n?.setLocale === 'function'
    && i18n.locale.value !== language
  ) {
    await i18n.setLocale(language)
  }
})
