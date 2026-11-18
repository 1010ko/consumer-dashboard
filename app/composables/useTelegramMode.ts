import { stripStorePrefix } from '~/utils/store-context'

/**
 * Telegram Mini App 只读浏览模式：只能看首页、商品列表（分类 / 搜索）、商品详情，不能下单、登录。
 *
 * 开启条件：URL 带 ?tg=1（服务端也认），或启动时已有 window.Telegram.WebApp（客户端插件补判）。
 * 一旦开启，本标签页内一直保持（sessionStorage 'tg_mode'，由 telegram.client.ts 读写）。
 * useApi 直接读同一个 useState key 'tg-mode' 加请求头 X-Client-Mode。
 */
export function useTelegramMode() {
  const state = useState<boolean>('tg-mode', () => false)

  function enable() {
    state.value = true
  }

  return { isTelegram: readonly(state), enable }
}

/** Telegram 模式下允许访问的页面：首页、商品列表、商品详情（入参可带 /s/{slug} 前缀与 query） */
export function isTelegramAllowedPath(target: string): boolean {
  const path = stripStorePrefix(target).replace(/[?#].*$/, '').replace(/\/+$/, '') || '/'
  return path === '/' || path === '/products' || path.startsWith('/product-detail/')
}
