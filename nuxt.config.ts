// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  devServer: {
    host: "0.0.0.0",
    port: 3000,
  },
  runtimeConfig: {
    public: {
      apiBaseUrl: process.env.NUXT_PUBLIC_API_BASE_URL ?? "",
    },
  },
  app: {
    pageTransition: { name: "page", mode: "out-in" },
    layoutTransition: { name: "layout", mode: "out-in" },
    head: {
      htmlAttrs: { lang: "zh-CN" },
      title: "FuloMax",
      link: [
        { rel: "manifest", href: "/manifest.json" },
        { rel: "apple-touch-icon", href: "/icons/apple-touch-icon.png" },
      ],
      meta: [
        { name: "theme-color", content: "#070708" },
        { name: "application-name", content: "FuloMax" },
        { name: "mobile-web-app-capable", content: "yes" },
        { name: "apple-mobile-web-app-capable", content: "yes" },
        { name: "apple-mobile-web-app-title", content: "FuloMax" },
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
            "html, body { background-color: #070708 !important; color: #ffffff !important; }\nimg[src*='logo'] { width: 32px !important; height: 32px !important; max-width: 32px !important; max-height: 32px !important; object-fit: contain !important; }\n.iconify { width: 1.25rem; height: 1.25rem; display: inline-block; vertical-align: middle; }",
        },
      ],
    },
  },
  ssr: true,
  // 【HTML 不许被缓存住】构建产物文件名带内容指纹，换版本就换名字，而部署是整容器替换、
  // 旧文件不留（见 deploy/webhook/deploy.sh 的 prev-nuxt 兜底）。一旦浏览器缓存住了旧
  // HTML，刷新时它会去要已经不存在的 _nuxt/*.css —— 404 之后页面以**无样式**渲染出来：
  // DOM 里侧边栏排在 main 前面，于是先摊出一列裸菜单（末尾那张「安装 App」卡最显眼，
  // 看着像跳到了 /install-app），等 Nuxt 的 chunk 加载失败触发重载才回到首页。
  routeRules: {
    // 指纹文件可以长缓存 —— 这条要显式写，否则被下面的 /** 覆盖掉
    "/_nuxt/**": { headers: { "cache-control": "public, max-age=31536000, immutable" } },
    // 其余（HTML 与无指纹的 public 静态文件）每次回源校验
    "/**": { headers: { "cache-control": "no-cache" } },
  },
  compatibilityDate: "2025-07-15",
  devtools: { enabled: false },
  modules: ["@nuxtjs/i18n", "@nuxt/ui", "@pinia/nuxt"],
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
    ],
    defaultLocale: "zh-CN",
    strategy: "no_prefix",
    detectBrowserLanguage: {
      useCookie: true,
      cookieKey: "i18n_redirected",
      redirectOn: "all",
      alwaysRedirect: true,
      fallbackLocale: "zh-CN",
    },
  },
});
