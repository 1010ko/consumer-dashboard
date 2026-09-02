// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  devServer: {
    host: "0.0.0.0",
    port: 3000,
  },
  runtimeConfig: {
    public: {
      apiBaseUrl: process.env.NUXT_PUBLIC_API_BASE_URL ?? "",
      // 生产默认关：留空 API 地址 = 同源相对路径走网关。运行时设 NUXT_PUBLIC_USE_MOCK=true 可开 mock。
      useMock: process.env.NUXT_PUBLIC_USE_MOCK === "true",
    },
  },
  // 本地 dev 默认走 app/mock 的本地数据，不依赖后端；NUXT_PUBLIC_USE_MOCK=false 可关掉
  $development: {
    runtimeConfig: {
      public: {
        useMock: process.env.NUXT_PUBLIC_USE_MOCK !== "false",
      },
    },
  },
  app: {
    pageTransition: { name: "page", mode: "out-in" },
    layoutTransition: { name: "layout", mode: "out-in" },
    head: {
      htmlAttrs: { lang: "zh-CN" },
      title: "FuloMax",
      meta: [
        { name: "theme-color", content: "#070708" },
        {
          name: "viewport",
          content:
            "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover",
        },
      ],
    },
  },
  ssr: true,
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
