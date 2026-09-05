/**
 * 给语言包补上长缓存。
 *
 * @nuxtjs/i18n 的 lazy 模式把语言包做成一个独立请求：
 *   /_i18n/<构建 hash>/<locale>/messages.json    ——  zh-CN 约 49KB、en-US 约 51KB
 * 路径里带的是**构建产物 hash**，改了文案 hash 就变，内容因此是不可变的；可模块自己
 * 只给 `cache-control: max-age=10`，于是这几十 KB 几乎每次刷新都要重下一遍。
 *
 * 为什么不在 nuxt.config 的 routeRules 里配：i18n 的 handler 自己 setHeader，跑在
 * routeRules 之后，会把 routeRules 设的值盖掉（实测确认，仍是 max-age=10）。
 * beforeResponse 在响应发出前触发，是最后一道，能盖回来。
 */
export default defineNitroPlugin((nitro) => {
  nitro.hooks.hook('beforeResponse', (event) => {
    if (event.path?.startsWith('/_i18n/')) {
      setHeader(event, 'cache-control', 'public, max-age=31536000, immutable')
    }
  })
})
