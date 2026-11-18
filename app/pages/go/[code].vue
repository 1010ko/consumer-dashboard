<script setup lang="ts">
/**
 * 投放短链落地（M1）：商城地址 + /go/{短码}。记一次触点（首触点存 cookie）后跳到链接配置的落地页并带上 UTM；
 * 短码无效 / 非本商城 / 已暂停或不在投放期时直接进商城首页。
 */
import { adLandingTarget } from '~/utils/ad-landing'

const route = useRoute()
const storeContext = useStoreContext()
const ads = useAdTracking()

onMounted(async () => {
  const code = String(route.params.code || '')
  try {
    const r = await ads.recordTouch({ shortCode: code })
    const { path, query } = adLandingTarget(r || {}, route.query)
    if (r?.touchId) ads.skipNextRouteTouch() // 只有真写入了触点，落地页上的 UTM 才不再重复计
    await navigateTo({ path: storeContext.path(path), query }, { replace: true })
  } catch {
    await navigateTo(storeContext.path('/'), { replace: true })
  }
})
</script>

<template>
  <div class="flex min-h-[40vh] items-center justify-center text-sm opacity-70">
    {{ $t('common.loading') }}
  </div>
</template>
