/**
 * 投放归因与浏览器像素（M1，store-aware）。
 *
 * - 触点：带短链（/go/{code}）或 UTM / fl_lk 进入商城时上报 `POST /v1/consumer/stores/{slug}/ad-touches`；
 *   首触点 id 存 cookie `fl_ad_{storeId}`（30 天，已有则不覆盖 = 首触点模型），注册 / 下单时随请求带上（adTouchId）。
 * - 访客标识：cookie `fl_vid`（1 年），用于 UV 去重。
 * - 像素：按 `GET /v1/consumer/stores/{slug}/ad-pixels` 只加载本商城配置了 Pixel ID 的渠道
 *   （Meta Pixel / gtag / TikTok Pixel），未配置的平台一个脚本都不加载；标准事件按渠道的回传事件开关上报。
 *   注册 / 下单 / 购买的 eventID 与服务端回传一致（register_{userId} / checkout_{orderNo} / purchase_{orderNo}），投放平台据此去重。
 * - 同意：商城要求同意（consentRequired）时先出横幅，访客同意前不加载任何像素脚本、不写 _fbc、不把匹配信息
 *   （fbp / fbc / 页面地址）交给服务端；选择存 cookie `fl_adc_{storeId}`（1 = 同意，0 = 拒绝，180 天）。
 * - 金额：浏览器事件的金额与服务端回传同口径 = 扣券后应付（商品币），不含支付手续费。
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

export type AdEvent = 'page_view' | 'view_content' | 'register' | 'checkout' | 'purchase'

const TOUCH_MAX_AGE = 30 * 24 * 3600
const CONSENT_MAX_AGE = 180 * 24 * 3600
const FBC_MAX_AGE = 90 * 24 * 3600
// Pixel ID 会拼进脚本地址 / 调用参数，只放行与后端同口径的格式；Google Ads 转化 ID 可带 /转化标签
const PIXEL_ID_RE = /^[\w-]{1,64}(?:\/[\w-]{1,64})?$/
const VISITOR_RE = /^[\w-]{1,64}$/

// 进程（标签页）级状态：像素只装一次；/go 跳转后的那次路由不再重复记触点。
// configured = 商城配置的像素；pixels = 已加载（同意后）的像素，事件只发给它们。
const pixelState: { storeId: string, configured: StoreAdPixel[], pixels: StoreAdPixel[], consentRequired: boolean, loading: Promise<void> | null } = {
  storeId: '',
  configured: [],
  pixels: [],
  consentRequired: true,
  loading: null,
}
// 落地时带来的 Meta 点击 ID（fbclid）：同意后才写成 _fbc cookie
let pendingFbclid = ''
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
  // 同意横幅是否显示（AdConsentBanner 读它）
  const consentPrompt = useState('ad-consent-prompt', () => false)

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

  // ===== 同意 =====
  function consentKey() {
    return `fl_adc_${storeContext.store.value?.storeId || ''}`
  }

  /** 当前是否允许投放追踪：商城不要求同意，或访客已同意。 */
  function consentGranted(): boolean {
    return !pixelState.consentRequired || readCookie(consentKey()) === '1'
  }

  function rememberFbc() {
    if (!pendingFbclid || !consentGranted()) return
    if (!readCookie('_fbc')) writeCookie('_fbc', `fb.1.${Date.now()}.${pendingFbclid}`, FBC_MAX_AGE)
    pendingFbclid = ''
  }

  /** 服务端回传要用的匹配信息（未同意时只报「未同意」）。页面地址不带查询串，避免个人信息外传。 */
  function matchFields() {
    if (import.meta.server || !consentGranted()) return { consent: false, fbp: '', fbc: '', sourceUrl: '' }
    return { consent: true, fbp: readCookie('_fbp'), fbc: readCookie('_fbc'), sourceUrl: `${location.origin}${location.pathname}` }
  }

  /** 下单请求里的投放字段。 */
  function orderMatch() {
    const m = matchFields()
    return { adConsent: m.consent, adFbp: m.fbp, adFbc: m.fbc, adSourceUrl: m.sourceUrl }
  }

  async function recordTouch(q: AdTouchQuery) {
    await ensurePixels() // 先拿到商城的同意要求，才知道能不能带匹配信息
    const reply = await api.post<any>(storeContext.apiPath('/ad-touches'), { ...q, ...matchFields(), visitorId: visitorId() })
    if (reply?.touchId) rememberTouch(String(reply.touchId))
    return reply
  }

  // ===== 像素 =====
  function installPixels() {
    if (pixelState.pixels.length || !consentGranted()) return
    const pixels = pixelState.configured
    pixelState.pixels = pixels
    const ids = (platform: string) => pixels.filter(p => p.platform === platform).map(p => p.pixelId)
    if (ids('facebook').length) installFacebook(ids('facebook'))
    if (ids('google_ads').length) installGtag(ids('google_ads'))
    if (ids('tiktok').length) installTiktok(ids('tiktok'))
  }

  async function ensurePixels() {
    const storeId = storeContext.store.value?.storeId
    if (!storeId || import.meta.server) return
    if (pixelState.storeId === storeId && pixelState.loading) return pixelState.loading
    pixelState.storeId = storeId
    pixelState.pixels = [] // 换商城：按新商城的配置与同意状态重新装
    pixelState.loading = (async () => {
      try {
        const r = await api.get<any>(storeContext.apiPath('/ad-pixels'))
        pixelState.configured = (r?.pixels || []).filter((p: StoreAdPixel) => PIXEL_ID_RE.test(p.pixelId))
        pixelState.consentRequired = r?.consentRequired !== false
      } catch {
        pixelState.configured = []
      }
      // 没配像素就没有要告知的第三方追踪，不打扰访客
      consentPrompt.value = pixelState.configured.length > 0 && pixelState.consentRequired && readCookie(consentKey()) === ''
      installPixels()
      rememberFbc()
    })()
    return pixelState.loading
  }

  /** 访客在横幅上的选择。同意后立即加载像素并补报当前页的 PageView。 */
  function setConsent(granted: boolean) {
    writeCookie(consentKey(), granted ? '1' : '0', CONSENT_MAX_AGE)
    consentPrompt.value = false
    if (!granted) return
    installPixels()
    rememberFbc()
    lastPageView = { path: location.pathname, at: Date.now() }
    track('page_view')
  }

  /** 上报标准事件：只发给已加载且开启了该事件的像素。金额为扣券后应付（商品币，主单位）。 */
  function track(event: AdEvent, data: { contentId?: string, currency?: string, eventId?: string, orderNo?: string, value?: number } = {}) {
    if (import.meta.server) return
    const w = window as Win
    const money = data.value !== undefined ? { value: data.value, currency: data.currency } : {}
    for (const p of pixelState.pixels) {
      if (!p.events.includes(event)) continue
      try {
        if (p.platform === 'facebook' && w.fbq) {
          const name = { page_view: 'PageView', view_content: 'ViewContent', register: 'CompleteRegistration', checkout: 'InitiateCheckout', purchase: 'Purchase' }[event]
          const params = event === 'view_content'
            ? { ...money, content_ids: [data.contentId], content_type: 'product' }
            : event === 'checkout' || event === 'purchase' ? money : {}
          w.fbq('trackSingle', p.pixelId, name, params, data.eventId ? { eventID: data.eventId } : undefined)
        } else if (p.platform === 'google_ads' && w.gtag) {
          // GA4（G-…）报标准事件；Google Ads 转化 ID（AW-…/标签）只有购买报 conversion 到该转化标签
          const isAdsConversion = p.pixelId.startsWith('AW-')
          if (isAdsConversion && event === 'purchase') {
            w.gtag('event', 'conversion', { send_to: p.pixelId, transaction_id: data.orderNo, ...money })
            continue
          }
          const name = { page_view: 'page_view', view_content: 'view_item', register: 'sign_up', checkout: 'begin_checkout', purchase: 'purchase' }[event]
          w.gtag('event', name, {
            send_to: isAdsConversion ? p.pixelId.split('/')[0] : p.pixelId,
            ...(event === 'view_content' ? { ...money, items: [{ item_id: data.contentId }] } : {}),
            ...(event === 'checkout' || event === 'purchase' ? { transaction_id: data.orderNo, ...money } : {}),
          })
        } else if (p.platform === 'tiktok' && w.ttq) {
          const inst = w.ttq.instance(p.pixelId)
          if (event === 'page_view') {
            inst.page()
            continue
          }
          const name = { view_content: 'ViewContent', register: 'CompleteRegistration', checkout: 'InitiateCheckout', purchase: 'CompletePayment' }[event]
          const params = event === 'view_content' ? { ...money, content_id: data.contentId, content_type: 'product' } : event === 'register' ? {} : money
          inst.track(name, params, data.eventId ? { event_id: data.eventId } : undefined)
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
    const q = (k: string) => (typeof to.query[k] === 'string' ? (to.query[k] as string) : '')
    if (/^[\w-]{1,500}$/.test(q('fbclid'))) pendingFbclid = q('fbclid')
    await ensurePixels()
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
    consentGranted,
    setConsent,
    orderMatch,
    skipNextRouteTouch: () => {
      skipNextTouch = true
    },
  }
}
