// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  devServer: {
    host: "0.0.0.0",
    port: 3000,
  },
  runtimeConfig: {
    public: {
      apiBaseUrl: process.env.NUXT_PUBLIC_API_BASE_URL,
    },
  },
  app: {
    pageTransition: { name: "page", mode: "out-in" },
    layoutTransition: { name: "layout", mode: "out-in" },
    head: {
      meta: [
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
