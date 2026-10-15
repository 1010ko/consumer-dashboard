<script setup lang="ts">
/**
 * 投放短链落地（M1）：商城地址 + /go/{短码}。记一次触点（首触点存 cookie）后跳到链接配置的落地页并带上 UTM；
 * 短码无效 / 非本商城 / 已暂停或不在投放期时直接进商城首页。
 */
const route = useRoute()
const storeContext = useStoreContext()
const ads = useAdTracking()

onMounted(async () => {
  const code = String(route.params.code || '')
  try {
    const r = await ads.recordTouch({ shortCode: code })
    const target = String(r?.landingPath || '/')
    const query: Record<string, string> = {}
    for (const [k, v] of [['utm_source', r?.utmSource], ['utm_medium', r?.utmMedium], ['utm_campaign', r?.utmCampaign], ['utm_content', r?.utmContent], ['utm_term', r?.utmTerm]] as const) {
      if (v) query[k] = String(v)
    }
    const [path, search = ''] = target.split('?')
    for (const [k, v] of new URLSearchParams(search)) query[k] = v
    if (r?.touchId) ads.skipNextRouteTouch() // 只有真写入了触点，落地页上的 UTM 才不再重复计
    await navigateTo({ path: storeContext.path(path || '/'), query }, { replace: true })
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
