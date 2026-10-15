/**
 * 清理旧版订单页留在 localStorage 里的卡密缓存（X6）。
 *
 * 旧版订单详情把「首次查看拿到的明文卡密」以 `card_secrets_<orderId>_<itemId>` 写进 localStorage，
 * 刷新后直接读出展示——等于明文卡密长期躺在浏览器里，二次验证形同虚设。新版改为默认脱敏、
 * 登录密码验证后只在内存里显示 60 秒，不再写这些键；这里在启动时把历史残留一次性删掉。
 *
 * 保留两个发布版本（覆盖还没打开过新版页面的老用户）后即可移除本插件。
 */
const CARD_SECRET_CACHE_PREFIX = 'card_secrets_'

export default defineNuxtPlugin(() => {
  try {
    const stale: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key?.startsWith(CARD_SECRET_CACHE_PREFIX)) stale.push(key)
    }
    stale.forEach(key => localStorage.removeItem(key))
  } catch {
    // 隐私模式 / 存储被禁用：没有可清理的东西
  }
})
