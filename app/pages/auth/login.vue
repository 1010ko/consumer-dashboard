<template>
  <div />
</template>

<script setup lang="ts">
import { safeReturnPath } from '~/utils/sso'

/**
 * 发起单点登录（切换地区时打开的就是这里）：/auth/login?prompt=none&return_to=/
 * prompt=none：账户中心有登录状态就落地已登录，没有则静默回到 return_to；
 * 其余：整页跳到账户中心登录。商城没有可用账户中心时回到 return_to 并打开本商城登录弹窗。
 */
definePageMeta({ layout: 'blank' })

const route = useRoute()
const authApi = useAuthApi()
const storeContext = useStoreContext()
const { openLogin } = useAuthModal()
const { locale } = useI18n()

onMounted(async () => {
  const prompt = route.query.prompt === 'none' ? 'none' : ''
  const returnTo = safeReturnPath(route.query.return_to)
  try {
    const res = await authApi.ssoStart({ returnTo, prompt, uiLocales: String(locale.value || '') })
    if (res.authorizeUrl) {
      window.location.assign(res.authorizeUrl)
      return
    }
  } catch {}
  await navigateTo(storeContext.path(returnTo), { replace: true })
  if (!prompt) openLogin()
})
</script>
