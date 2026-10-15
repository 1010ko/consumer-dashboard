<script setup lang="ts">
/**
 * 推荐链接落地（G-a）：商城地址 + /r/{推广码}。校验并记住推广码（见 useReferral）后跳到 ?redirect（站内路径）或商城首页；
 * 码无效同样直接进商城，不提示。
 */
import { isSafeReturnPath } from '~/utils/verify-return'

const route = useRoute()
const storeContext = useStoreContext()
const referral = useReferral()

onMounted(async () => {
  await referral.capture(String(route.params.code || ''))
  const redirect = route.query.redirect
  await navigateTo(storeContext.path(isSafeReturnPath(redirect) ? redirect : '/'), { replace: true })
})
</script>

<template>
  <div class="flex min-h-[40vh] items-center justify-center text-sm opacity-70">
    {{ $t('common.loading') }}
  </div>
</template>
