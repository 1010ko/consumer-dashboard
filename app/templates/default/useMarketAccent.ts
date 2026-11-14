import { marketAccentVars } from './theme'

/**
 * 把商户主题色推导出的强调色变量写到 <html> 上（弹窗等 Teleport 到 body 的内容也能拿到）。
 * default 布局里调用一次；不走 default 布局的页面（blank / activity 布局）在视图里自己调用。
 */
export function useMarketAccent() {
  const storeContext = useStoreContext()
  const accentStyle = computed(() =>
    Object.entries(marketAccentVars(storeContext.store.value?.branding.primaryColor))
      .map(([k, v]) => `${k}: ${v}`)
      .join('; '),
  )
  useHead(() => ({ htmlAttrs: { style: accentStyle.value } }))
}
