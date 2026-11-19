<template>
  <div />
</template>

<script setup lang="ts">
import { safeReturnPath } from '~/utils/sso'

/**
 * 单点登录回调：账户中心带 code / state（或 error）跳回这里。服务端核对 state、换取身份后签发本商城令牌。
 * 账户中心回错误（如 prompt=none 时未登录）只回到 return_to，不提示；校验失败提示后回首页。
 */
definePageMeta({ layout: 'blank' })

const route = useRoute()
const authApi = useAuthApi()
const authStore = useAuthStore()
const referral = useReferral()
const storeContext = useStoreContext()
const toast = useToast()
const { t } = useI18n()

onMounted(async () => {
  const str = (v: unknown) => (typeof v === 'string' ? v : '')
  try {
    const res = await authApi.ssoCallback({ code: str(route.query.code), state: str(route.query.state), error: str(route.query.error) })
    if (res.token) {
      authStore.setToken(res.token)
      referral.bindPending()
      try { authStore.setUser(await authApi.getMe()) } catch {}
    }
    await navigateTo(storeContext.path(safeReturnPath(res.returnTo)), { replace: true })
  } catch (err: any) {
    toast.add({ title: err?.message || t('common.networkError'), color: 'error', icon: 'i-lucide-circle-x' })
    await navigateTo(storeContext.path('/'), { replace: true })
  }
})
</script>
