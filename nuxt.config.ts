const devConsumerBffUrl = (
  process.env.NUXT_DEV_CONSUMER_BFF_URL
  || process.env.NUXT_API_BASE_URL_SERVER
  || "http://192.168.3.23:8005"
).replace(/\/+$/, "")
const devStorefrontHost = process.env.NUXT_DEV_STOREFRONT_HOST

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  devServer: {
    host: "0.0.0.0",
    port: 3000,
  },
  runtimeConfig: {
    // 【服务端专用 API 地址】不进 public，浏览器拿不到。
    //
    // public.apiBaseUrl 在部署时是**空串**（同源相对路径，浏览器发 /v1/consumer/xxx 由
    // traefik 按 PathPrefix 转给 consumer-bff）。可 SSR 那一侧没有"当前页面地址"这个概念，
    // 相对路径会被解析到 Nitro 自己身上、必然 404 —— 于是数据只能等到浏览器里再拉，
    // 开着 SSR 却渲染不出内容。这里给服务端一个走内网的绝对地址补上这一环。
    //
    // 取 traefik 而不是直连 consumer-bff：SSR 与浏览器走同一套路由规则，路径语义一致，
    // 将来加别的 BFF 前缀也不用改前端。留空则回落到 public.apiBaseUrl（本地 dev 就是这样，
    // .env 里配的是开发机地址，两侧都能直连）。
    apiBaseUrlServer: process.env.NUXT_API_BASE_URL_SERVER ?? "",
    public: {
      apiBaseUrl: process.env.NUXT_PUBLIC_API_BASE_URL ?? "",
    },
  },
  app: {
    pageTransition: { name: "page", mode: "out-in" },
    layoutTransition: { name: "layout", mode: "out-in" },
    head: {
      htmlAttrs: { lang: "en-US" },
      // 标题由 app.vue 的 titleTemplate 按商城名生成；留空，避免平台品牌出现在商户商城标签页
      title: "",
      link: [
        { rel: "icon", type: "image/x-icon", href: "/favicon.ico" },
        { rel: "apple-touch-icon", href: "/icons/apple-touch-icon.png" },
      ],
      meta: [
        { name: "theme-color", content: "#070708" },
        { name: "application-name", content: "Giftumo" },
        { name: "mobile-web-app-capable", content: "yes" },
        { name: "apple-mobile-web-app-capable", content: "yes" },
        { name: "apple-mobile-web-app-title", content: "Giftumo" },
        { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
        {
          name: "viewport",
          content:
            "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover",
        },
      ],
      style: [
        {
          textContent:
            "html, body { background-color: var(--color-bg, #070708) !important; color: var(--color-fg, #ffffff) !important; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }\n:root { --header-h: 64px; --sidebar-w: 232px; --sidebar-w-compact: 72px; --bottom-nav-h: 56px; }\na { color: inherit !important; text-decoration: none !important; }\nul, ol { list-style: none; padding: 0; margin: 0; }\nimg { max-width: 100%; }\nimg[src*='logo'] { width: 32px !important; height: 32px !important; max-width: 32px !important; max-height: 32px !important; object-fit: contain !important; }\nimg[src*='icon'] { width: 36px !important; height: 36px !important; max-width: 36px !important; max-height: 36px !important; object-fit: cover !important; }\n.iconify { width: 1.25rem; height: 1.25rem; display: inline-block; vertical-align: middle; }\nheader { height: 64px; position: fixed; top: 0; left: 0; right: 0; z-index: 40; background: var(--color-bg, #070708); }\n@media (min-width: 768px) { .flex { display: flex; } aside.sidebar { width: var(--sidebar-w, 232px); flex-shrink: 0; position: sticky; top: 64px; height: calc(100vh - 64px); background: var(--color-bg, #070708); display: flex; flex-direction: column; } aside.sidebar.sidebar--compact { width: var(--sidebar-w-compact, 72px); } }\n@media (max-width: 767px) { aside.sidebar { display: none; } aside.sidebar.max-tab\\:translate-x-0 { display: flex; } }",
        },
      ],
    },
  },
  ssr: true,
  nitro: {
    devProxy: {
      "/v1/consumer": {
        target: `${devConsumerBffUrl}/v1/consumer`,
        changeOrigin: false,
        ...(devStorefrontHost ? { headers: { host: devStorefrontHost } } : {}),
      },
    },
  },
  // 【HTML 不许被缓存住】构建产物文件名带内容指纹，换版本就换名字，而部署是整容器替换、
  // 旧文件不留（见 deploy/webhook/deploy.sh 的 prev-nuxt 兜底）。一旦浏览器缓存住了旧
  // HTML，刷新时它会去要已经不存在的 _nuxt/*.css —— 404 之后页面以**无样式**渲染出来：
  // DOM 里侧边栏排在 main 前面，于是先摊出一列裸菜单（末尾那张「安装 App」卡最显眼，
  // 看着像跳到了 /install-app），等 Nuxt 的 chunk 加载失败触发重载才回到首页。
  routeRules: {
    // 指纹文件可以长缓存 —— 这条要显式写，否则被下面的 /** 覆盖掉
    "/_nuxt/**": { headers: { "cache-control": "public, max-age=31536000, immutable" } },
    // 语言包（/_i18n/<hash>/<locale>/messages.json）也带内容 hash，但**不能在这里配** ——
    // @nuxtjs/i18n 的 handler 自己 setHeader，跑在 routeRules 之后、会把它盖掉（实测过）。
    // 改成在 server/plugins/i18n-cache-header.ts 的 beforeResponse 钩子里覆盖。
    // 其余（HTML 与无指纹的 public 静态文件）每次回源校验
    "/**": { headers: { "cache-control": "no-cache" } },
    // 发放活动页纯客户端渲染（可被企业官网 iframe 嵌入，见 public/embed.js）；平台路径入口带 /s/<slug> 前缀
    "/e/**": { ssr: false },
    "/s/*/e/**": { ssr: false },
  },
  hooks: {
    "pages:extend"(pages) {
      const addStoreAliases = (routes: typeof pages) => {
        for (const page of routes) {
          if (!page.path.startsWith("/s/")) {
            const alias = page.path === "/"
              ? "/s/:storeSlug"
              : `/s/:storeSlug${page.path}`
            const aliases = Array.isArray(page.alias)
              ? page.alias
              : page.alias
                ? [page.alias]
                : []
            page.alias = [...aliases, alias]
          }
          if (page.children) addStoreAliases(page.children)
        }
      }
      addStoreAliases(pages)
    },
  },
  compatibilityDate: "2025-07-15",
  devtools: { enabled: false },
  modules: ["@nuxtjs/i18n", "@nuxt/ui", "@pinia/nuxt", "@vite-pwa/nuxt"],
  ui: {
    colorMode: false,
    fonts: false,
  },
  css: ["~/assets/css/main.css"],
  i18n: {
    langDir: 'locales',
    locales: [
      { code: "en-US", file: "en-US.json", name: "English" },
      { code: "zh-CN", file: "zh-CN.json", name: "简体中文" },
      { code: "zh-TW", file: "zh-TW.json", name: "繁體中文" },
      { code: "zh-HK", file: "zh-TW.json", name: "繁體中文" },
    ],
    defaultLocale: "en-US",
    strategy: "no_prefix",
    detectBrowserLanguage: false,
  },
  pwa: {
    registerType: "autoUpdate",
    manifest: {
      name: "Giftumo",
      short_name: "Giftumo",
      description: "Game top-ups, gift cards and digital subscriptions.",
      theme_color: "#070708",
      background_color: "#070708",
      display: "standalone",
      orientation: "portrait",
      start_url: "/?source=pwa",
      icons: [
        {
          src: "/icons/icon-192.png",
          sizes: "192x192",
          type: "image/png",
        },
        {
          src: "/icons/icon-512.png",
          sizes: "512x512",
          type: "image/png",
        },
        {
          src: "/icons/icon-512-maskable.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "maskable",
        },
      ],
    },
    workbox: {
      navigateFallback: undefined,
      globPatterns: ["**/*.{js,css,png,svg,ico,json,webp,woff2}"],
    },
    client: {
      installPrompt: true,
      periodicSyncForUpdates: 3600,
    },
    devOptions: {
      enabled: false,
    },
  },
});
