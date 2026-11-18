/**
 * 投放归因与浏览器像素（M1，store-aware）。
 *
 * - 触点：带短链（/go/{code}）或 UTM / fl_lk 进入商城时上报 `POST /v1/consumer/stores/{slug}/ad-touches`；
 *   首触点 id 存 cookie `fl_ad_{storeId}`（30 天，已有则不覆盖 = 首触点模型），注册 / 下单时随请求带上（adTouchId）。
 * - 访客标识：cookie `fl_vid`（1 年），用于 UV 去重。
 * - 像素：按 `GET /v1/consumer/stores/{slug}/ad-pixels` 只加载本商城配置了 Pixel ID 的渠道
 *   （Meta Pixel / gtag / TikTok Pixel），未配置的平台一个脚本都不加载；标准事件按渠道的回传事件开关上报。
 *   注册 / 购买的 eventID 与服务端回传一致（register_{userId} / purchase_{orderNo}），投放平台据此去重。
 */

import type { RecordStoreTrafficVisitRequest } from '~/generated/v1/consumer_store.pb'

type Win = Window & Record<string, any>

export interface StoreAdPixel {
  platform: 'facebook' | 'google_ads' | 'tiktok' | string
  pixelId: string
  events: string[]
}

export interface AdTouchQuery {
  shortCode?: string
  utmSource?: string
  utmMedium?: string
  utmCampaign?: string
  utmContent?: string
  utmTerm?: string
  landingPath?: string
}

const TOUCH_MAX_AGE = 30 * 24 * 3600
// Pixel ID 会拼进脚本地址 / 调用参数，只放行与后端同口径的格式；Google Ads 转化 ID 可带 /转化标签
const PIXEL_ID_RE = /^[\w-]{1,64}(?:\/[\w-]{1,64})?$/
const VISITOR_RE = /^[\w-]{1,64}$/

// 进程（标签页）级状态：像素只装一次；/go 跳转后的那次路由不再重复记触点。
const pixelState: { storeId: string, pixels: StoreAdPixel[], loading: Promise<void> | null } = { storeId: '', pixels: [], loading: null }
let skipNextTouch = false
// 同一路径短时间内重复触发（重定向 / replace 导航）只报一次 PageView / 访问采集
let lastPageView = { path: '', at: 0 }
let lastVisit = { key: '', at: 0 }
const handledTouchKeys = new Set<string>()

function randomId(): string {
  const c = globalThis.crypto
  if (c?.randomUUID) return c.randomUUID().replace(/-/g, '')
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`
}

function injectScript(src: string) {
  const s = document.createElement('script')
  s.async = true
  s.src = src
  document.head.appendChild(s)
}

function installFacebook(ids: string[]) {
  const w = window as Win
  if (!w.fbq) {
    const n: any = function (...args: any[]) {
      n.callMethod ? n.callMethod(...args) : n.queue.push(args)
    }
    n.push = n
    n.loaded = true
    n.version = '2.0'
    n.queue = []
    // 关掉 Meta 像素对 history 变化的自动 PageView：路由切换由 onRoute 统一上报，否则每次切换报两次
    n.disablePushState = true
    w.fbq = n
    w._fbq = n
    injectScript('https://connect.facebook.net/en_US/fbevents.js')
  }
  for (const id of ids) w.fbq('init', id)
}

function installGtag(ids: string[]) {
  const w = window as Win
  ids = [...new Set(ids.map(id => id.split('/')[0]!))] // AW-xxx/标签：config 用不带标签的账号 ID
  if (!w.gtag) {
    w.dataLayer = w.dataLayer || []
    w.gtag = function () {
      // gtag 约定推 arguments 对象
      // eslint-disable-next-line prefer-rest-params
      w.dataLayer.push(arguments)
    }
    w.gtag('js', new Date())
    injectScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ids[0]!)}`)
  }
  for (const id of ids) w.gtag('config', id, { send_page_view: false })
}

function installTiktok(ids: string[]) {
  const w = window as Win
  if (!w.ttq) {
    w.TiktokAnalyticsObject = 'ttq'
    const ttq: any = (w.ttq = [])
    ttq.methods = ['page', 'track', 'identify', 'instances', 'debug', 'on', 'off', 'once', 'ready', 'alias', 'group', 'enableCookie', 'disableCookie']
    ttq.setAndDefer = (t: any, e: string) => {
      t[e] = (...args: any[]) => t.push([e, ...args])
    }
    for (const m of ttq.methods) ttq.setAndDefer(ttq, m)
    ttq.instance = (t: string) => {
      const e = ttq._i[t] || []
      for (const m of ttq.methods) ttq.setAndDefer(e, m)
      return e
    }
    ttq.load = (e: string, n?: any) => {
      const src = 'https://analytics.tiktok.com/i18n/pixel/events.js'
      ttq._i = ttq._i || {}
      ttq._i[e] = []
      ttq._i[e]._u = src
      ttq._t = ttq._t || {}
      ttq._t[e] = Date.now()
      ttq._o = ttq._o || {}
      ttq._o[e] = n || {}
      injectScript(`${src}?sdkid=${encodeURIComponent(e)}&lib=ttq`)
    }
  }
  for (const id of ids) w.ttq.load(id)
}

export function useAdTracking() {
  const api = useApi()
  const storeContext = useStoreContext()

  // 只在浏览器里读写（触点 / 像素都是客户端行为），不依赖 Nuxt 上下文，路由钩子里也能用。
  function readCookie(name: string): string {
    if (import.meta.server) return ''
    const m = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`))
    return m ? decodeURIComponent(m[1]!) : ''
  }

  function writeCookie(name: string, value: string, maxAge: number) {
    if (import.meta.server) return
    document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${maxAge}; Path=/; SameSite=Lax`
  }

  function visitorId(): string {
    let v = readCookie('fl_vid')
    if (!VISITOR_RE.test(v)) {
      v = randomId()
      writeCookie('fl_vid', v, 365 * 24 * 3600)
    }
    return v
  }

  /** 当前商城的首触点 id（注册 / 下单时上报）；没有返回空串。 */
  function currentTouchId(): string {
    const storeId = storeContext.store.value?.storeId
    if (!storeId) return ''
    return readCookie(`fl_ad_${storeId}`)
  }

  function rememberTouch(touchId: string) {
    const storeId = storeContext.store.value?.storeId
    if (!storeId || !touchId) return
    if (!readCookie(`fl_ad_${storeId}`)) writeCookie(`fl_ad_${storeId}`, touchId, TOUCH_MAX_AGE) // 首触点：已有不覆盖
  }

  async function recordTouch(q: AdTouchQuery) {
    const reply = await api.post<any>(storeContext.apiPath('/ad-touches'), { ...q, visitorId: visitorId() })
    if (reply?.touchId) rememberTouch(String(reply.touchId))
    return reply
  }

  // ===== 像素 =====
  async function ensurePixels() {
    const storeId = storeContext.store.value?.storeId
    if (!storeId || import.meta.server) return
    if (pixelState.storeId === storeId && pixelState.loading) return pixelState.loading
    pixelState.storeId = storeId
    pixelState.loading = (async () => {
      try {
        const r = await api.get<any>(storeContext.apiPath('/ad-pixels'))
        const pixels: StoreAdPixel[] = (r?.pixels || []).filter((p: StoreAdPixel) => PIXEL_ID_RE.test(p.pixelId))
        pixelState.pixels = pixels
        const ids = (platform: string) => pixels.filter(p => p.platform === platform).map(p => p.pixelId)
        if (ids('facebook').length) installFacebook(ids('facebook'))
        if (ids('google_ads').length) installGtag(ids('google_ads'))
        if (ids('tiktok').length) installTiktok(ids('tiktok'))
      } catch {
        pixelState.pixels = []
      }
    })()
    return pixelState.loading
  }

  /** 上报标准事件：只发给开启了该事件的像素。 */
  function track(event: 'page_view' | 'purchase' | 'register', data: { currency?: string, eventId?: string, orderNo?: string, value?: number } = {}) {
    if (import.meta.server) return
    const w = window as Win
    for (const p of pixelState.pixels) {
      if (!p.events.includes(event)) continue
      try {
        if (p.platform === 'facebook' && w.fbq) {
          const name = event === 'page_view' ? 'PageView' : event === 'register' ? 'CompleteRegistration' : 'Purchase'
          const params = event === 'purchase' ? { value: data.value, currency: data.currency } : {}
          w.fbq('trackSingle', p.pixelId, name, params, data.eventId ? { eventID: data.eventId } : undefined)
        } else if (p.platform === 'google_ads' && w.gtag) {
          // GA4（G-…）报标准事件；Google Ads 转化 ID（AW-…/标签）购买时报 conversion 到该转化标签
          const isAdsConversion = p.pixelId.startsWith('AW-')
          const name = event === 'page_view' ? 'page_view' : event === 'register' ? 'sign_up' : isAdsConversion ? 'conversion' : 'purchase'
          w.gtag('event', name, {
            send_to: event === 'purchase' || !isAdsConversion ? p.pixelId : p.pixelId.split('/')[0],
            ...(event === 'purchase' ? { transaction_id: data.orderNo, value: data.value, currency: data.currency } : {}),
          })
        } else if (p.platform === 'tiktok' && w.ttq) {
          const inst = w.ttq.instance(p.pixelId)
          if (event === 'page_view') inst.page()
          else inst.track(event === 'register' ? 'CompleteRegistration' : 'CompletePayment', event === 'purchase' ? { value: data.value, currency: data.currency } : {}, data.eventId ? { event_id: data.eventId } : undefined)
        }
      } catch {}
    }
  }

  /**
   * 站点访问采集（M1 新增接口）：POST /v1/consumer/stores/{slug}/visits
   * IP 从可信代理链派生，商城由 Host/slug 解析，地区取 X-Region。
   * referrer 为落地页 document.referrer；商品访问须传本商城可见的 store_product_id。
   * 返回商城范围的来源 Cookie，后续浏览及下单据此沿用来源。
   */
  async function recordTrafficVisit(params: Partial<RecordStoreTrafficVisitRequest> = {}) {
    if (import.meta.server) return null
    const slug = params.slug || storeContext.slug.value || ''
    if (!slug) return null
    const payload: RecordStoreTrafficVisitRequest = {
      slug,
      storeProductId: params.storeProductId || '',
      referrer: params.referrer ?? (typeof document !== 'undefined' ? document.referrer : ''),
      utmSource: params.utmSource || '',
      utmMedium: params.utmMedium || '',
    }
    try {
      return await api.post(storeContext.apiPath('/visits'), payload)
    } catch {
      return null
    }
  }

  /** 路由变化：装像素 → 站点访问采集（/visits） → 带 UTM / fl_lk 进店时记触点 → PageView。 */
  async function onRoute(to: { fullPath: string, path: string, query: Record<string, any> }) {
    if (storeContext.state.value !== 'ready') return
    await ensurePixels()
    const q = (k: string) => (typeof to.query[k] === 'string' ? (to.query[k] as string) : '')
    const isGo = /\/go\/[^/]+$/.test(to.path)

    // 站点访问采集：对非 /go 路由记录站点访问（商品详情页自动带上 storeProductId）
    if (!isGo) {
      let storeProductId = ''
      if (to.path.startsWith('/product-detail/')) {
        storeProductId = to.path.slice('/product-detail/'.length).split('/')[0] || ''
      }
      const visitKey = `${to.path}?spid=${storeProductId}&src=${q('utm_source')}&med=${q('utm_medium')}`
      if (lastVisit.key !== visitKey || Date.now() - lastVisit.at > 2000) {
        lastVisit = { key: visitKey, at: Date.now() }
        recordTrafficVisit({
          storeProductId,
          utmSource: q('utm_source'),
          utmMedium: q('utm_medium'),
        }).catch(() => {})
      }
    }

    if (!isGo && (q('utm_source') || q('fl_lk'))) {
      const key = to.fullPath
      if (skipNextTouch) {
        skipNextTouch = false
      } else if (!handledTouchKeys.has(key)) {
        handledTouchKeys.add(key)
        const landingPath = to.path.replace(/^\/s\/[^/]+/, '') || '/'
        const utm = { utmSource: q('utm_source'), utmMedium: q('utm_medium'), utmCampaign: q('utm_campaign'), utmContent: q('utm_content'), utmTerm: q('utm_term'), landingPath }
        try {
          await recordTouch({ ...utm, shortCode: q('fl_lk') })
        } catch {
          // 链接码失效：仍按纯 UTM 计一次访问（无 utm_source 则放弃）
          if (q('fl_lk') && utm.utmSource) await recordTouch(utm).catch(() => {})
        }
      }
    }
    if (!isGo && !(lastPageView.path === to.path && Date.now() - lastPageView.at < 1500)) {
      lastPageView = { path: to.path, at: Date.now() }
      track('page_view')
    }
  }

  return {
    visitorId,
    currentTouchId,
    recordTouch,
    recordTrafficVisit,
    ensurePixels,
    track,
    onRoute,
    skipNextRouteTouch: () => {
      skipNextTouch = true
    },
  }
}
