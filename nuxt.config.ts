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
