<template>
  <div />
</template>

<script setup lang="ts">
import { normalizeLocale } from '~/stores/regionLang'
import { hubArFromQuery } from '~/utils/sso'

/**
 * 登录 / 注册不再是独立页面，统一在当前页弹窗完成。
 * 保留 /login 路由有两个用途：
 * 1. 兼容旧链接（邮件激活链接、收藏的书签）：原样把 tab / redirect / token 参数带到首页，由 AuthModal 打开弹窗。
 * 2. 账户中心登录页（单点登录）：带 ar（授权请求 id）时停在本页打开登录弹窗，登录 / 注册成功后整页回到发起登录的商城。
 */
definePageMeta({
  layout: 'blank',
  middleware: [
    (to) => {
      if (hubArFromQuery(to.query.ar)) return
      const query: Record<string, string> = { auth: to.query.tab === 'register' ? 'register' : 'login' }
      for (const key of ['redirect', 'token', 'verify_token'] as const) {
        const v = to.query[key]
        if (typeof v === 'string' && v) query[key] = v
      }
      return navigateTo({ path: useStoreContext().path('/'), query }, { replace: true, redirectCode: 302 })
    },
  ],
})

const route = useRoute()
const { openLogin, openRegister } = useAuthModal()
const { setLocale } = useI18n()
const regionLangStore = useRegionLangStore()

onMounted(async () => {
  // 账户中心按发起登录的商城语言展示（ui_locales）
  const lang = typeof route.query.lang === 'string' ? route.query.lang : ''
  if (lang) {
    const normalized = normalizeLocale(lang)
    regionLangStore.setRegionAndLang({ lang: normalized })
    try { await setLocale(normalized as any) } catch {}
  }
  if (route.query.tab === 'register') openRegister()
  else openLogin()
})
</script>
