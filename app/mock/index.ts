/**
 * Mock API router.
 * Mirrors the consumer BFF contract so every composable works without a backend.
 * State is in-memory per runtime (SSR and client keep their own copy).
 */
import {
  banners, categories, checkoutCountries, faq, fxRates, hotKeywords, languages,
  payMethods, pick, products, regions, sections, tx,
  type MockProduct,
} from './data'

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'
interface Ctx {
  params: Record<string, string>
  query: Record<string, any>
  body: any
  lang: string
  region: string
  authed: boolean
}
type Handler = (ctx: Ctx) => any

export class MockHttpError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

const routes: { method: Method; re: RegExp; keys: string[]; handler: Handler }[] = []
function on(method: Method, pattern: string, handler: Handler) {
  const keys: string[] = []
  const re = new RegExp('^' + pattern.replace(/\//g, '\\/').replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)' }) + '$')
  routes.push({ method, re, keys, handler })
}

const delay = (ms: number) => new Promise(r => setTimeout(r, ms))
const nowIso = () => new Date().toISOString()
const daysAgo = (n: number, h = 0) => new Date(Date.now() - n * 864e5 - h * 36e5).toISOString()
const str = (n: number) => String(n)
let seq = 1000
const nextId = (p: string) => `${p}${++seq}`

// ─── In-memory state ──────────────────────────────────────────────────────
const state = {
  user: {
    userId: '900001',
    nickname: 'Zephyr',
    phone: '+852 5***1234',
    email: 'zephyr@example.com',
    avatarInitial: 'Z',
    memberLevel: 'gold',
    registeredAt: daysAgo(210),
    emailVerified: true,
  },
  settings: { pushNotification: true, smsNotification: false, darkMode: true, language: 'zh-CN' },
  delivery: { deliveryEmail: 'zephyr@example.com', deliveryPhone: '+85251231234' },
  receiving: [
    { id: 'ra1', label: '常用邮箱', accountType: 'email', content: 'zephyr@example.com', isDefault: true, readOnly: false },
    { id: 'ra2', label: '工作邮箱', accountType: 'email', content: 'z.cf@work.io', isDefault: false, readOnly: false },
    { id: 'ra3', label: '手机', accountType: 'phone', content: '+85251231234', isDefault: true, readOnly: false },
  ],
  favorites: new Set<string>(['p-steam', 'p-mlbb']),
  balance: 12850,
  wallet: [
    { id: 'w1', direction: 'in', amount: 5000, bizType: 'recharge', relatedNo: 'RC0007', before: 7850, after: 12850, createdAt: daysAgo(2) },
    { id: 'w2', direction: 'out', amount: 1030, bizType: 'consume', relatedNo: 'ORD0012', before: 8880, after: 7850, createdAt: daysAgo(5) },
    { id: 'w3', direction: 'in', amount: 1499, bizType: 'refund', relatedNo: 'ORD0009', before: 7381, after: 8880, createdAt: daysAgo(9) },
    { id: 'w4', direction: 'in', amount: 10000, bizType: 'recharge', relatedNo: 'RC0005', before: 0, after: 10000, createdAt: daysAgo(30) },
  ],
  recharges: [
    { rechargeNo: 'RC0007', creditedAmount: 5000, payAmount: 39100, payCurrency: 'HKD', status: 'succeeded', createdAt: daysAgo(2), paidAt: daysAgo(2) },
    { rechargeNo: 'RC0006', creditedAmount: 2000, payAmount: 15640, payCurrency: 'HKD', status: 'expired', createdAt: daysAgo(12), paidAt: '' },
    { rechargeNo: 'RC0005', creditedAmount: 10000, payAmount: 78200, payCurrency: 'HKD', status: 'succeeded', createdAt: daysAgo(30), paidAt: daysAgo(30) },
  ],
  coupons: [
    { userCouponId: 'uc1', couponId: 'c-welcome', code: 'WELCOME10', name: tx('新人首单 10% 折扣', 'Welcome 10% off'), type: 'percentage', discountAmount: 100, minOrderAmount: 500, status: 'available', expiresAt: daysAgo(-20) },
    { userCouponId: 'uc2', couponId: 'c-5off', code: 'SAVE5', name: tx('满 $30 减 $5', '$5 off $30'), type: 'discount', discountAmount: 500, minOrderAmount: 3000, status: 'available', expiresAt: daysAgo(-7) },
    { userCouponId: 'uc3', couponId: 'c-2off', code: 'GAME2', name: tx('游戏充值立减 $2', '$2 off game top-up'), type: 'discount', discountAmount: 200, minOrderAmount: 1000, status: 'used', expiresAt: daysAgo(-30) },
    { userCouponId: 'uc4', couponId: 'c-old', code: 'SPRING3', name: tx('春季立减 $3', 'Spring $3 off'), type: 'discount', discountAmount: 300, minOrderAmount: 2000, status: 'expired', expiresAt: daysAgo(10) },
  ],
  claimable: [
    { couponId: 'c-steam3', code: 'STEAM3', name: tx('Steam 卡立减 $3', '$3 off Steam cards'), type: 'discount', discountAmount: 300, minOrderAmount: 5000, expiresAt: daysAgo(-14) },
    { couponId: 'c-video15', code: 'VIDEO15', name: tx('影音会员 15% 折扣', '15% off streaming'), type: 'percentage', discountAmount: 150, minOrderAmount: 0, expiresAt: daysAgo(-30) },
  ],
  orders: [] as MockOrder[],
  payments: new Map<string, { orderNo: string; status: string; createdAt: number }>(),
  tickets: [
    { ticketId: 't1', ticketNo: 'TK0001', ticketType: 'cardkey', orderNo: 'ORD0012', subject: 'Steam 卡密无法兑换', content: '兑换时提示已被使用。', status: 'replied', priority: 'normal', reply: '您好，已为您重新发放新的卡密，请查收邮箱。', createdAt: daysAgo(4), repliedAt: daysAgo(3) },
    { ticketId: 't2', ticketNo: 'TK0002', ticketType: 'payment', orderNo: '', subject: '充值未到账', content: 'GCash 已扣款但余额未增加。', status: 'open', priority: 'high', reply: '', createdAt: daysAgo(1), repliedAt: '' },
  ],
  afterSales: [] as any[],
}

interface MockOrderItem {
  itemId: string
  productId: string
  skuId: string
  qty: number
  unitPrice: number
  elementValues: string
  cardSecretViewStatus: string
  secret?: string
}
interface MockOrder {
  orderId: string
  orderNo: string
  status: string
  fulfillmentStatus: string
  items: MockOrderItem[]
  subtotal: number
  discount: number
  payable: number
  payAmount: number
  payCurrency: string
  fxRateE8: number
  paymentMethod: string
  countryCode: string
  userCouponId: string
  remark: string
  createdAt: string
  payExpireAt: string
}

function seedOrders() {
  const mk = (no: string, pid: string, skuIdx: number, qty: number, status: string, fs: string, days: number, method = 'card', ev = '{}'): MockOrder => {
    const p = products.find(x => x.productId === pid)!
    const s = p.skus[skuIdx]!
    const subtotal = s.priceAmount * qty
    const byBalance = method === 'balance'
    return {
      orderId: no.replace('ORD', '7000'),
      orderNo: no,
      status,
      fulfillmentStatus: fs,
      items: [{
        itemId: `${no}-1`, productId: pid, skuId: s.skuId, qty, unitPrice: s.priceAmount, elementValues: ev,
        cardSecretViewStatus: p.deliveryForm === 'EMAIL_CODE' && status === 'completed' ? 'unviewed' : '',
        secret: p.deliveryForm === 'EMAIL_CODE' ? 'XXXXX-YYYYY-ZZZZZ' : undefined,
      }],
      subtotal, discount: 0, payable: subtotal,
      payAmount: byBalance ? subtotal : Math.ceil(subtotal * 7.82),
      payCurrency: byBalance ? 'USD' : 'HKD',
      fxRateE8: byBalance ? 0 : 782000000,
      paymentMethod: method, countryCode: 'HK', userCouponId: '', remark: '',
      createdAt: daysAgo(days), payExpireAt: status === 'wait_pay' ? new Date(Date.now() + 25 * 60e3).toISOString() : '',
    }
  }
  state.orders = [
    mk('ORD0014', 'p-mlbb', 3, 1, 'wait_pay', 'pending', 0, 'alipay_hk', '{"ACCOUNT":"123456789","SERVER":"2001"}'),
    mk('ORD0013', 'p-netflix', 1, 1, 'paid', 'processing', 0.2),
    mk('ORD0012', 'p-steam', 1, 1, 'completed', 'delivered', 5, 'balance'),
    mk('ORD0011', 'p-pubg', 2, 2, 'completed', 'delivered', 8, 'gcash', '{"ACCOUNT":"5566778899"}'),
    mk('ORD0010', 'p-google', 0, 1, 'refunding', 'delivered', 9),
    mk('ORD0009', 'p-genshin', 2, 1, 'refunded', 'failed', 12, 'card', '{"ACCOUNT":"800123456","SERVER":"os_asia"}'),
    mk('ORD0008', 'p-spotify', 0, 1, 'cancelled', 'pending', 15),
  ]
  state.afterSales = [{
    id: 'as1', afterSaleNo: 'AS0001', orderId: '70000010', orderNo: 'ORD0010', orderItemId: 'ORD0010-1',
    type: 'refund', reason: 'card_invalid', status: 'pending', refundAmount: 1020, refundCurrency: 'USD',
    evidence: [], desc: 'Google Play 卡密提示无效。', createdAt: daysAgo(1),
    timeline: [
      { event: 'created', operator: 'user', description: '提交售后申请', occurredAt: daysAgo(1) },
      { event: 'reviewing', operator: 'support', description: '客服已受理，正在核实', occurredAt: daysAgo(0.5) },
    ],
  }]
}
seedOrders()

// ─── Client-side persistence ──────────────────────────────────────────────
// Keeps the demo coherent across full page reloads. Server (SSR) stays in-memory.
const STORAGE_KEY = 'fulomax_mock_state_v1'
let hydrated = false

function persist() {
  if (typeof localStorage === 'undefined') return
  try {
    const snapshot = {
      ...state,
      favorites: [...state.favorites],
      payments: [...state.payments.entries()],
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot))
  } catch {}
}

function hydrate() {
  if (hydrated || typeof localStorage === 'undefined') return
  hydrated = true
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return
    const snap = JSON.parse(raw)
    Object.assign(state, snap, {
      favorites: new Set<string>(snap.favorites ?? []),
      payments: new Map<string, { orderNo: string; status: string; createdAt: number }>(snap.payments ?? []),
    })
  } catch {}
}

// ─── Projections ──────────────────────────────────────────────────────────
const card = (p: MockProduct, lang: string) => {
  const cheapest = p.skus.reduce((a, b) => (a.priceAmount < b.priceAmount ? a : b))
  return {
    productId: p.productId,
    name: pick(p.name, lang),
    coverImageUrl: p.cover,
    priceAmount: str(cheapest.priceAmount),
    priceCurrency: 'USD',
    category: pick(categories.find(c => c.id === p.category)!.name, lang),
    tags: p.tags,
    soldOut: p.skus.every(s => s.stock === 0),
    salesCount: str(p.salesCount),
  }
}

const homeProduct = (p: MockProduct, lang: string) => {
  const c = card(p, lang)
  return { productId: c.productId, name: c.name, coverImageUrl: c.coverImageUrl, priceAmount: (Number(c.priceAmount) / 100).toFixed(2), priceCurrency: c.priceCurrency, category: c.category, tags: c.tags, soldOut: c.soldOut }
}

function descriptorFields(p: MockProduct) {
  const f = (atomCode: string, layer: string, control = 'TEXT', extra: Partial<any> = {}) => ({
    atomCode, layer, control,
    validation: { format: 'NONE', maxLength: 64, minWords: 0, numericOnly: false },
    dependsOn: [] as string[], optionsMode: 'NONE', presence: 'ALWAYS', required: true, ...extra,
  })
  const out: any[] = []
  if (p.comboCode.includes('ACCOUNT')) out.push(f('ACCOUNT', 'FULFILLMENT', 'TEXT', { validation: { format: 'NONE', maxLength: 32, minWords: 0, numericOnly: true } }))
  if (p.comboCode.includes('SERVER')) out.push(f('SERVER', 'FULFILLMENT', 'SELECT', { optionsMode: 'LOOKUP', dependsOn: ['ACCOUNT'] }))
  if (p.comboCode === 'PHONE') out.push(f('PHONE', 'FULFILLMENT', 'TEXT', { validation: { format: 'PHONE', maxLength: 20, minWords: 0, numericOnly: false } }))
  if (p.deliveryForm === 'EMAIL_CODE') out.push(f('EMAIL', 'DELIVERY', 'TEXT', { validation: { format: 'EMAIL', maxLength: 128, minWords: 0, numericOnly: false } }))
  return out
}

const orderBrief = (o: MockOrder, lang: string) => {
  const it = o.items[0]!
  const p = products.find(x => x.productId === it.productId)!
  const s = p.skus.find(x => x.skuId === it.skuId)!
  const actions: string[] = []
  if (o.status === 'wait_pay') actions.push('pay', 'cancel')
  if (o.status === 'paid') actions.push('confirm')
  if (o.status === 'completed' || o.status === 'paid') actions.push('after_sale')
  return {
    orderId: o.orderId, orderNo: o.orderNo,
    productName: pick(p.name, lang), productImage: p.cover, skuSpec: pick(s.specName, lang),
    quantity: it.qty, totalAmount: str(o.payable), totalCurrency: 'USD',
    status: o.status, createdAt: o.createdAt, actions,
  }
}

const orderDetail = (o: MockOrder, lang: string) => ({
  brief: orderBrief(o, lang),
  accountInfo: (() => { try { const ev = JSON.parse(o.items[0]!.elementValues); return ev.ACCOUNT || ev.EMAIL || ev.PHONE || '' } catch { return '' } })(),
  region: o.countryCode,
  paymentMethod: o.paymentMethod,
  couponDiscountAmount: str(o.discount),
  remark: o.remark,
  items: o.items.map(it => {
    const p = products.find(x => x.productId === it.productId)!
    const s = p.skus.find(x => x.skuId === it.skuId)!
    return { itemId: it.itemId, cardSecretViewStatus: it.cardSecretViewStatus, productId: it.productId, productName: pick(p.name, lang), skuId: it.skuId, skuName: pick(s.specName, lang), qty: it.qty, unitPrice: str(it.unitPrice), currency: 'USD', elementValues: it.elementValues }
  }),
  fulfillmentStatus: o.fulfillmentStatus,
  payAmount: str(o.payAmount), payCurrency: o.payCurrency, fxRateE8: str(o.fxRateE8),
  discountAmount: str(o.discount), discountCurrency: 'USD',
  payExpireAt: o.payExpireAt,
})

const couponOut = (c: any, lang: string) => ({
  couponId: c.couponId, code: c.code, name: pick(c.name, lang), type: c.type,
  discountAmount: str(c.discountAmount), discountCurrency: 'USD', minOrderAmount: str(c.minOrderAmount),
  status: c.status ?? 'available', expiresAt: c.expiresAt,
})

function requireAuth(ctx: Ctx) {
  if (!ctx.authed) throw new MockHttpError(401, 'UNAUTHENTICATED')
}

function rateFor(currency: string) {
  if (currency === 'USD') return 0
  return Number(fxRates.find(r => r.toCurrency === currency)?.rateE8 ?? 0)
}
function convert(usdMinor: number, currency: string) {
  const r = rateFor(currency)
  return r ? Math.ceil(usdMinor * r / 1e8) : usdMinor
}
function applyCoupon(subtotal: number, userCouponId: string) {
  const c = state.coupons.find(x => x.userCouponId === userCouponId && x.status === 'available')
  if (!c || subtotal < c.minOrderAmount) return 0
  if (c.type === 'percentage') return Math.floor(subtotal * c.discountAmount / 1000)
  if (c.type === 'free') return subtotal
  return Math.min(c.discountAmount, subtotal)
}

// ─── Site ─────────────────────────────────────────────────────────────────
on('GET', '/v1/consumer/site/regions', ({ lang }) => ({ items: regions.map(r => ({ ...r, name: pick(r.name, lang) })) }))
on('GET', '/v1/consumer/site/languages', ({ lang }) => ({ items: languages.map(l => ({ ...l, name: pick(l.name, lang) })) }))
on('GET', '/v1/consumer/fx-rates', () => ({ items: fxRates.map(r => ({ ...r, updatedAt: nowIso() })) }))
on('GET', '/v1/consumer/site/policies/:docKey', ({ params, lang }) => ({
  docKey: params.docKey,
  title: params.docKey === 'privacy' ? pick(tx('隐私政策', 'Privacy Policy'), lang) : pick(tx('使用条款', 'Terms of Use'), lang),
  content: pick(tx('<p>本文档为演示内容。</p>', '<p>This document is placeholder content.</p>'), lang),
  version: '1.0',
}))

// ─── Home / catalog ───────────────────────────────────────────────────────
on('GET', '/v1/consumer/homepage', ({ lang }) => ({
  banners: banners.map((b, i) => ({ id: b.id, imageUrl: b.imageUrl, sortOrder: i + 1, title: pick(b.title, lang), subtitle: pick(b.subtitle, lang), ctaText: pick(b.ctaText, lang), altText: pick(b.title, lang), linkUrl: b.linkUrl, displayDuration: 5 })),
  sections: sections.map((s, i) => ({
    sectionId: s.sectionId, name: pick(s.name, lang), sectionType: s.type, sortOrder: i + 1, activityUrl: '', customContent: '',
    productCount: s.products.length,
    products: s.products.map(id => homeProduct(products.find(p => p.productId === id)!, lang)),
  })),
}))
on('GET', '/v1/consumer/homepage/search-suggestions', ({ query, lang }) => {
  const kw = String(query.keyword ?? '').toLowerCase()
  const suggestions = kw
    ? [...hotKeywords.filter(k => k.toLowerCase().includes(kw)), ...products.map(p => pick(p.name, lang)).filter(n => n.toLowerCase().includes(kw))].filter((v, i, a) => a.indexOf(v) === i).slice(0, 10)
    : []
  return { hotKeywords, suggestions }
})
on('GET', '/v1/consumer/categories', ({ lang }) => ({
  items: categories.map(c => ({ id: c.id, name: pick(c.name, lang), parentId: '', sort: c.sort, icon: c.icon, productCount: str(products.filter(p => p.category === c.id).length) })),
}))
on('GET', '/v1/consumer/products', ({ query, lang }) => {
  let list = [...products]
  const kw = String(query.keyword ?? '').trim().toLowerCase()
  if (kw) list = list.filter(p => Object.values(p.name).some(n => n.toLowerCase().includes(kw)) || p.productId.includes(kw))
  if (query.category) list = list.filter(p => p.category === query.category)
  const minPrice = (p: MockProduct) => Math.min(...p.skus.map(s => s.priceAmount))
  switch (query.sort) {
    case 'sales_desc': list.sort((a, b) => b.salesCount - a.salesCount); break
    case 'price_asc': list.sort((a, b) => minPrice(a) - minPrice(b)); break
    case 'price_desc': list.sort((a, b) => minPrice(b) - minPrice(a)); break
    case 'newest': list.sort((a, b) => b.createdAt.localeCompare(a.createdAt)); break
  }
  const page = Number(query.page ?? 1), pageSize = Number(query.pageSize ?? 20)
  return { items: list.slice((page - 1) * pageSize, page * pageSize).map(p => card(p, lang)), page, pageSize, total: str(list.length) }
})
on('GET', '/v1/consumer/products/:id', ({ params, lang, authed }) => {
  const p = products.find(x => x.productId === params.id)
  if (!p) throw new MockHttpError(404, 'PRODUCT_NOT_FOUND')
  return {
    productId: p.productId, name: pick(p.name, lang), description: pick(p.description, lang),
    images: [p.cover], category: pick(categories.find(c => c.id === p.category)!.name, lang),
    skus: p.skus.map(s => ({ skuId: s.skuId, skuCode: s.skuCode, priceAmount: str(s.priceAmount), priceCurrency: 'USD', stock: str(s.stock), soldOut: s.stock === 0, specName: pick(s.specName, lang) })),
    tags: p.tags, serviceGuarantees: [], isFavorited: authed && state.favorites.has(p.productId),
    coverImageUrl: p.cover, comboCode: p.comboCode, deliveryForm: p.deliveryForm,
    orderElements: descriptorFields(p),
  }
})
on('GET', '/v1/consumer/products/:id/related', ({ params, lang }) => {
  const p = products.find(x => x.productId === params.id)
  return { items: p ? products.filter(x => x.category === p.category && x.productId !== p.productId).slice(0, 8).map(x => card(x, lang)) : [] }
})
on('GET', '/v1/consumer/products/:id/order-elements', ({ params }) => {
  const p = products.find(x => x.productId === params.id)
  if (!p) throw new MockHttpError(404, 'PRODUCT_NOT_FOUND')
  return { productId: p.productId, comboCode: p.comboCode, deliveryForm: p.deliveryForm, fields: descriptorFields(p) }
})
on('GET', '/v1/consumer/products/:id/element-options', ({ params, query }) => {
  const servers = params.id === 'p-genshin' || params.id === 'p-honkai'
    ? [{ value: 'os_asia', nativeName: 'Asia' }, { value: 'os_usa', nativeName: 'America' }, { value: 'os_euro', nativeName: 'Europe' }, { value: 'os_cht', nativeName: 'TW/HK/MO' }]
    : [{ value: '2001', nativeName: 'Server 2001' }, { value: '2002', nativeName: 'Server 2002' }, { value: '2003', nativeName: 'Server 2003' }]
  return { atomCode: query.atomCode ?? 'SERVER', items: servers, hasSnapshot: true }
})
on('POST', '/v1/consumer/products/:id/favorites', (ctx) => { requireAuth(ctx); state.favorites.add(ctx.params.id!); return { success: true } })
on('DELETE', '/v1/consumer/products/:id/favorites', (ctx) => { requireAuth(ctx); return { success: state.favorites.delete(ctx.params.id!) } })
on('GET', '/v1/consumer/favorites', (ctx) => { requireAuth(ctx); const items = products.filter(p => state.favorites.has(p.productId)).map(p => card(p, ctx.lang)); return { items, total: str(items.length) } })

// ─── Auth / profile ───────────────────────────────────────────────────────
on('POST', '/v1/consumer/auth/login', ({ body }) => {
  if (!body?.account || !body?.password || String(body.password).length < 6) throw new MockHttpError(400, 'INVALID_CREDENTIALS')
  return { token: 'mock-token', userId: state.user.userId, nickname: state.user.nickname, phone: state.user.phone, avatarInitial: state.user.avatarInitial, emailVerified: true, lockRemainingSeconds: 0 }
})
on('POST', '/v1/consumer/auth/register', ({ body }) => {
  if (!body?.agreementAccepted) throw new MockHttpError(400, 'AGREEMENT_REQUIRED')
  state.user.nickname = body.nickname || state.user.nickname
  state.user.email = body.email || state.user.email
  state.user.avatarInitial = state.user.nickname.charAt(0).toUpperCase()
  return { token: 'mock-token', userId: state.user.userId, nickname: state.user.nickname }
})
on('POST', '/v1/consumer/auth/verify-email', () => ({ success: true }))
on('POST', '/v1/consumer/auth/resend-verify-email', () => ({ success: true, cooldownSeconds: 60 }))
on('POST', '/v1/consumer/auth/forgot-code', () => ({ success: true, cooldownSeconds: 60 }))
on('POST', '/v1/consumer/auth/reset-password', () => ({ success: true }))
on('POST', '/v1/consumer/auth/sms-code', () => ({ success: true, cooldownSeconds: 60 }))
on('POST', '/v1/consumer/auth/email-code', () => ({ success: true, cooldownSeconds: 60 }))
on('GET', '/v1/consumer/auth/me', (ctx) => { requireAuth(ctx); return { ...state.user } })
on('POST', '/v1/consumer/auth/logout', () => ({ success: true }))
on('PUT', '/v1/consumer/auth/password', () => ({ success: true }))
on('PUT', '/v1/consumer/auth/email', ({ body }) => { state.user.email = body?.email ?? state.user.email; return { success: true } })
on('PUT', '/v1/consumer/auth/phone', ({ body }) => { state.user.phone = body?.phone ?? state.user.phone; return { success: true } })
on('POST', '/v1/consumer/profile/payment-password', () => ({}))
on('PUT', '/v1/consumer/profile/payment-password', () => ({}))
on('DELETE', '/v1/consumer/auth/account', () => ({ success: true }))
on('GET', '/v1/consumer/profile', (ctx) => {
  requireAuth(ctx)
  const count = (s: string[]) => str(state.orders.filter(o => s.includes(o.status)).length)
  return {
    userId: state.user.userId, nickname: state.user.nickname, avatarInitial: state.user.avatarInitial,
    memberLevel: state.user.memberLevel, memberLevelIcon: 'crown',
    couponCount: str(state.coupons.filter(c => c.status === 'available').length),
    orderCount: str(state.orders.length),
    orderStats: { pendingPayment: count(['wait_pay']), inProgress: count(['paid']), completed: count(['completed']) },
    settings: { ...state.settings }, deliveryInfo: { ...state.delivery },
  }
})
on('PUT', '/v1/consumer/profile/settings', ({ body }) => { Object.assign(state.settings, body ?? {}); return { ...state.settings } })
on('PUT', '/v1/consumer/profile/delivery-info', ({ body }) => { Object.assign(state.delivery, body ?? {}); return { ...state.delivery } })
on('GET', '/v1/consumer/account/receiving-accounts', () => ({ items: state.receiving.map(r => ({ ...r })) }))
on('POST', '/v1/consumer/account/receiving-accounts', ({ body }) => {
  const item = { id: nextId('ra'), label: body.label, accountType: body.accountType, content: body.content, isDefault: !state.receiving.some(r => r.accountType === body.accountType), readOnly: false }
  state.receiving.push(item)
  return { ...item }
})
on('PUT', '/v1/consumer/account/receiving-accounts/:id', ({ params, body }) => {
  const r = state.receiving.find(x => x.id === params.id)
  if (!r) throw new MockHttpError(404, 'NOT_FOUND')
  Object.assign(r, { label: body.label, content: body.content })
  return { ...r }
})
on('DELETE', '/v1/consumer/account/receiving-accounts/:id', ({ params }) => { state.receiving = state.receiving.filter(x => x.id !== params.id); return {} })
on('POST', '/v1/consumer/account/receiving-accounts/:id/default', ({ params }) => {
  const r = state.receiving.find(x => x.id === params.id)
  if (!r) throw new MockHttpError(404, 'NOT_FOUND')
  state.receiving.forEach(x => { if (x.accountType === r.accountType) x.isDefault = x.id === r.id })
  return { ...r }
})

// ─── Wallet ───────────────────────────────────────────────────────────────
on('GET', '/v1/consumer/account/balance', (ctx) => { requireAuth(ctx); return { balanceAmount: str(state.balance), currency: 'USD', frozenAmount: '0' } })
on('GET', '/v1/consumer/account/wallet/transactions', ({ query }) => {
  const tab = query.tab && query.tab !== 'all' ? String(query.tab) : ''
  const list = state.wallet.filter(w => !tab || w.bizType === tab)
  return { items: list.map(w => ({ id: w.id, direction: w.direction, amount: str(w.amount), currency: 'USD', bizType: w.bizType, relatedNo: w.relatedNo, balanceBefore: str(w.before), balanceAfter: str(w.after), createdAt: w.createdAt })), total: str(list.length) }
})
on('GET', '/v1/consumer/account/recharge/options', () => ({ presets: ['1000', '2000', '5000', '10000', '20000', '50000'], minAmount: '500', currency: 'USD' }))
on('POST', '/v1/consumer/account/recharge', ({ body }) => {
  const usd = Number(body.usdAmount)
  if (usd < 500) throw new MockHttpError(400, 'AMOUNT_TOO_SMALL')
  const currency = payMethods[body.countryCode]?.find(m => m.methodCode === body.methodCode)?.payCurrency ?? 'USD'
  const rechargeNo = nextId('RC')
  const paymentNo = nextId('PAY')
  state.recharges.unshift({ rechargeNo, creditedAmount: usd, payAmount: convert(usd, currency), payCurrency: currency, status: 'pending', createdAt: nowIso(), paidAt: '' })
  state.payments.set(paymentNo, { orderNo: rechargeNo, status: 'pending', createdAt: Date.now() })
  return { rechargeNo, payAmount: str(convert(usd, currency)), payCurrency: currency, fxRateE8: str(rateFor(currency)), paymentNo, clientActionType: 'none', clientActionPayload: '' }
})
on('GET', '/v1/consumer/account/recharge/orders', () => ({ items: state.recharges.map(r => ({ ...r, creditedAmount: str(r.creditedAmount), creditedCurrency: 'USD', payAmount: str(r.payAmount) })), total: str(state.recharges.length) }))

// ─── Coupons ──────────────────────────────────────────────────────────────
on('GET', '/v1/consumer/coupons', ({ query, lang }) => {
  const list = state.coupons.filter(c => !query.tab || c.status === query.tab)
  return { items: list.map(c => couponOut(c, lang)), total: str(list.length) }
})
on('GET', '/v1/consumer/coupons/available', ({ lang }) => ({ items: state.claimable.map(c => couponOut(c, lang)) }))
on('POST', '/v1/consumer/coupons/:id/claim', ({ params, lang }) => {
  const idx = state.claimable.findIndex(c => c.couponId === params.id)
  if (idx < 0) throw new MockHttpError(404, 'COUPON_NOT_FOUND')
  const [c] = state.claimable.splice(idx, 1)
  const owned = { ...c!, userCouponId: nextId('uc'), status: 'available' }
  state.coupons.unshift(owned)
  return couponOut(owned, lang)
})

// ─── Checkout & orders ────────────────────────────────────────────────────
function priceItems(items: { productId: string; skuId: string; qty: number }[]) {
  return items.reduce((sum, it) => {
    const p = products.find(x => x.productId === it.productId)
    const s = p?.skus.find(x => x.skuId === it.skuId)
    if (!p || !s) throw new MockHttpError(404, 'SKU_NOT_FOUND')
    if (s.stock === 0) throw new MockHttpError(400, 'SOLD_OUT')
    return sum + s.priceAmount * Math.max(1, Number(it.qty) || 1)
  }, 0)
}
on('GET', '/v1/consumer/checkout/countries', ({ lang }) => ({ items: checkoutCountries.map(c => ({ ...c, name: pick(c.name, lang) })) }))
on('GET', '/v1/consumer/checkout/pay-methods', ({ query }) => ({
  items: (payMethods[String(query.countryCode ?? 'HK')] ?? payMethods.HK!).map(m => ({ ...m, icon: undefined })),
}))
on('POST', '/v1/consumer/checkout/preview', ({ body }) => {
  const subtotal = priceItems(body.items ?? [])
  const discount = applyCoupon(subtotal, body.userCouponId)
  const payable = subtotal - discount
  const currency = checkoutCountries.find(c => c.code === body.countryCode)?.payCurrency ?? 'USD'
  return { subtotalAmount: str(subtotal), discountAmount: str(discount), payableAmount: str(payable), currency: 'USD', payAmount: str(convert(payable, currency)), payCurrency: currency, fxRateE8: str(rateFor(currency)) }
})
on('POST', '/v1/consumer/checkout/coupons', ({ body }) => {
  const subtotal = priceItems(body.items ?? [])
  return {
    items: state.coupons.filter(c => c.status === 'available' && subtotal >= c.minOrderAmount).map(c => ({
      userCouponId: c.userCouponId, couponId: c.couponId, couponType: c.type, valueAmount: str(c.discountAmount), valueCurrency: 'USD', thresholdAmount: str(c.minOrderAmount), thresholdCurrency: 'USD', expiresAt: c.expiresAt,
    })),
  }
})
on('GET', '/v1/consumer/orders', ({ query, lang }) => {
  const tabMap: Record<string, string[]> = { pending_payment: ['wait_pay'], wait_pay: ['wait_pay'], in_progress: ['paid'], paid: ['paid'], completed: ['completed', 'completed_abnormal'], refunding: ['refunding'], refunded: ['refunded'], cancelled: ['cancelled'] }
  let list = [...state.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  if (query.tab && tabMap[query.tab]) list = list.filter(o => tabMap[query.tab]!.includes(o.status))
  const kw = String(query.keyword ?? '').toLowerCase()
  if (kw) list = list.filter(o => o.orderNo.toLowerCase().includes(kw) || orderBrief(o, lang).productName.toLowerCase().includes(kw))
  const page = Number(query.page ?? 1), pageSize = Number(query.pageSize ?? 20)
  return { items: list.slice((page - 1) * pageSize, page * pageSize).map(o => orderBrief(o, lang)), page, pageSize, total: str(list.length) }
})
on('POST', '/v1/consumer/orders', ({ body }) => {
  const items = (body.items?.length ? body.items : [{ productId: body.productId, skuId: body.skuId, qty: body.quantity || 1, elementValues: body.accountInfo ? JSON.stringify({ ACCOUNT: body.accountInfo }) : '{}' }]) as any[]
  const subtotal = priceItems(items)
  const discount = applyCoupon(subtotal, body.userCouponId)
  const payable = subtotal - discount
  const currency = checkoutCountries.find(c => c.code === body.countryCode)?.payCurrency ?? 'USD'
  const orderNo = nextId('ORD')
  const o: MockOrder = {
    orderId: orderNo.replace('ORD', '7000'), orderNo, status: 'wait_pay', fulfillmentStatus: 'pending',
    items: items.map((it, i) => {
      const p = products.find(x => x.productId === it.productId)!
      const s = p.skus.find(x => x.skuId === it.skuId)!
      return { itemId: `${orderNo}-${i + 1}`, productId: it.productId, skuId: it.skuId, qty: Number(it.qty) || 1, unitPrice: s.priceAmount, elementValues: it.elementValues || '{}', cardSecretViewStatus: '', secret: p.deliveryForm === 'EMAIL_CODE' ? `${orderNo}-AB12C-D3EF4` : undefined }
    }),
    subtotal, discount, payable, payAmount: convert(payable, currency), payCurrency: currency, fxRateE8: rateFor(currency),
    paymentMethod: '', countryCode: body.countryCode || 'HK', userCouponId: body.userCouponId || '', remark: body.remark || '',
    createdAt: nowIso(), payExpireAt: new Date(Date.now() + 30 * 60e3).toISOString(),
  }
  if (discount) { const c = state.coupons.find(x => x.userCouponId === body.userCouponId); if (c) c.status = 'used' }
  state.orders.unshift(o)
  return { orderId: o.orderId, orderNo, totalAmount: str(payable), totalCurrency: 'USD', paymentId: '', expiresAt: o.payExpireAt, payableAmount: str(payable), currency: 'USD', payAmount: str(o.payAmount), payCurrency: currency }
})
const findOrder = (idOrNo: string | undefined) => {
  const o = idOrNo ? state.orders.find(x => x.orderId === idOrNo || x.orderNo === idOrNo) : undefined
  if (!o) throw new MockHttpError(404, 'ORDER_NOT_FOUND')
  return o
}
on('GET', '/v1/consumer/orders/:id', ({ params, lang }) => orderDetail(findOrder(params.id), lang))
on('POST', '/v1/consumer/orders/:id/cancel', ({ params }) => {
  const o = findOrder(params.id)
  if (o.status !== 'wait_pay') throw new MockHttpError(400, 'ORDER_NOT_CANCELLABLE')
  o.status = 'cancelled'
  if (o.userCouponId) { const c = state.coupons.find(x => x.userCouponId === o.userCouponId); if (c) c.status = 'available' }
  return { success: true }
})
on('POST', '/v1/consumer/orders/:id/confirm', ({ params }) => { const o = findOrder(params.id); o.status = 'completed'; o.fulfillmentStatus = 'delivered'; o.items.forEach(it => { if (it.secret) it.cardSecretViewStatus = 'unviewed' }); return { success: true } })
on('GET', '/v1/consumer/orders/:id/card-secret', ({ params, query }) => {
  const o = findOrder(params.id)
  const it = (query.itemId ? o.items.find(x => x.itemId === query.itemId) : o.items[0])
  if (!it) throw new MockHttpError(404, 'ITEM_NOT_FOUND')
  if (!it.secret) return { cardSecret: '', viewStatus: '', kind: 'topup', elementValues: it.elementValues, masked: false }
  const masked = it.cardSecretViewStatus === 'masked'
  const secret = masked ? it.secret.replace(/[A-Z0-9](?=[A-Z0-9-]{4})/g, '*') : it.secret
  it.cardSecretViewStatus = masked ? 'masked' : (it.cardSecretViewStatus === 'viewed' ? 'masked' : 'viewed')
  return { cardSecret: secret, viewStatus: it.cardSecretViewStatus, kind: 'card', elementValues: it.elementValues, masked }
})
on('POST', '/v1/consumer/orders/:no/payments', ({ params, body }) => {
  const o = findOrder(params.no)
  const currency = payMethods[body.countryCode]?.find(m => m.methodCode === body.methodCode)?.payCurrency ?? o.payCurrency
  o.paymentMethod = body.methodCode
  o.payCurrency = currency
  o.payAmount = convert(o.payable, currency)
  o.fxRateE8 = rateFor(currency)
  const paymentNo = nextId('PAY')
  state.payments.set(paymentNo, { orderNo: o.orderNo, status: 'pending', createdAt: Date.now() })
  return { paymentNo, clientActionType: 'none', clientActionPayload: '', payAmount: str(o.payAmount), payCurrency: currency }
})
on('GET', '/v1/consumer/payments/:no', ({ params }) => {
  const p = state.payments.get(params.no!)
  if (!p) throw new MockHttpError(404, 'PAYMENT_NOT_FOUND')
  // Simulate the gateway: succeed ~4s after initiation.
  if (p.status === 'pending' && Date.now() - p.createdAt > 4000) {
    p.status = 'succeeded'
    const o = state.orders.find(x => x.orderNo === p.orderNo)
    if (o) {
      o.status = 'paid'; o.fulfillmentStatus = 'processing'
      const instant = o.items.every(it => products.find(x => x.productId === it.productId)?.deliveryForm === 'EMAIL_CODE')
      if (instant) { o.status = 'completed'; o.fulfillmentStatus = 'delivered'; o.items.forEach(it => { it.cardSecretViewStatus = 'unviewed' }) }
    }
    const r = state.recharges.find(x => x.rechargeNo === p.orderNo)
    if (r) {
      r.status = 'succeeded'; r.paidAt = nowIso()
      const before = state.balance
      state.balance += r.creditedAmount
      state.wallet.unshift({ id: nextId('w'), direction: 'in', amount: r.creditedAmount, bizType: 'recharge', relatedNo: r.rechargeNo, before, after: state.balance, createdAt: nowIso() })
    }
  }
  const o = state.orders.find(x => x.orderNo === p.orderNo)
  return { paymentNo: params.no, status: p.status, orderNo: p.orderNo, orderStatus: o?.status ?? (p.status === 'succeeded' ? 'paid' : 'wait_pay') }
})
on('POST', '/v1/consumer/orders/:no/payments/cancel', ({ params }) => { const o = findOrder(params.no); o.status = 'cancelled'; return { success: true } })
on('POST', '/v1/consumer/orders/:no/payments/switch', ({ params, body }) => {
  const o = findOrder(params.no)
  const currency = payMethods[body.countryCode]?.find(m => m.methodCode === body.methodCode)?.payCurrency ?? o.payCurrency
  o.paymentMethod = body.methodCode; o.payCurrency = currency; o.payAmount = convert(o.payable, currency)
  const paymentNo = nextId('PAY')
  state.payments.set(paymentNo, { orderNo: o.orderNo, status: 'pending', createdAt: Date.now() })
  return { paymentNo, clientActionType: 'none', clientActionPayload: '', payAmount: str(o.payAmount), payCurrency: currency }
})
on('POST', '/v1/consumer/orders/:no/pay-balance', ({ params, body }) => {
  const o = findOrder(params.no)
  if (String(body.paymentPassword ?? '').length !== 6) throw new MockHttpError(400, 'PAYMENT_PASSWORD_INVALID')
  if (state.balance < o.payable) throw new MockHttpError(400, 'INSUFFICIENT_BALANCE')
  const before = state.balance
  state.balance -= o.payable
  state.wallet.unshift({ id: nextId('w'), direction: 'out', amount: o.payable, bizType: 'consume', relatedNo: o.orderNo, before, after: state.balance, createdAt: nowIso() })
  o.paymentMethod = 'balance'; o.payCurrency = 'USD'; o.payAmount = o.payable; o.fxRateE8 = 0
  const instant = o.items.every(it => products.find(x => x.productId === it.productId)?.deliveryForm === 'EMAIL_CODE')
  o.status = instant ? 'completed' : 'paid'
  o.fulfillmentStatus = instant ? 'delivered' : 'processing'
  if (instant) o.items.forEach(it => { it.cardSecretViewStatus = 'unviewed' })
  return { orderNo: o.orderNo, orderStatus: o.status, paidAmount: str(o.payable), paidCurrency: 'USD' }
})

// ─── After-sale & support ─────────────────────────────────────────────────
on('GET', '/v1/consumer/after-sales', ({ query }) => {
  const list = state.afterSales.filter(a => !query.status || a.status === query.status)
  return { items: list.map(a => ({ ...a, refundAmount: str(a.refundAmount) })), page: 1, pageSize: 20, total: str(list.length) }
})
on('POST', '/v1/consumer/after-sales', ({ body }) => {
  const o = findOrder(body.orderId)
  const a = {
    id: nextId('as'), afterSaleNo: nextId('AS'), orderId: o.orderId, orderNo: o.orderNo, orderItemId: body.orderItemId || o.items[0]!.itemId,
    type: body.type || 'refund', reason: body.reason || 'other', status: 'pending', refundAmount: o.payable, refundCurrency: 'USD',
    evidence: (body.evidence ?? []).map((fileId: string) => ({ fileId, url: '' })), desc: body.desc || '', createdAt: nowIso(),
    timeline: [{ event: 'created', operator: 'user', description: 'Submitted', occurredAt: nowIso() }],
  }
  o.status = 'refunding'
  state.afterSales.unshift(a)
  return { ...a, refundAmount: str(a.refundAmount) }
})
on('GET', '/v1/consumer/after-sales/:id', ({ params }) => {
  const a = state.afterSales.find(x => x.id === params.id || x.afterSaleNo === params.id)
  if (!a) throw new MockHttpError(404, 'AFTER_SALE_NOT_FOUND')
  return { ...a, refundAmount: str(a.refundAmount) }
})
on('POST', '/v1/consumer/after-sales/evidence:initiate', () => ({ fileId: nextId('file'), uploadUrl: '', uploadExpiresIn: '600', instantUpload: true }))
on('GET', '/v1/consumer/customer-service/faq', ({ query, lang }) => ({
  items: faq.filter(f => !query.category || f.category === query.category).map(f => ({ question: pick(f.question, lang), answer: pick(f.answer, lang), category: f.category })),
}))
on('GET', '/v1/consumer/customer-service/tickets', () => ({ items: state.tickets.map(t => ({ ticketId: t.ticketId, subject: t.subject, status: t.status, priority: t.priority, createdAt: t.createdAt })), total: str(state.tickets.length) }))
on('POST', '/v1/consumer/customer-service/tickets', ({ body }) => {
  const t = { ticketId: nextId('t'), ticketNo: nextId('TK'), ticketType: body.category || 'other', orderNo: body.orderNo || '', subject: body.subject, content: body.description, status: 'open', priority: body.priority || 'normal', reply: '', createdAt: nowIso(), repliedAt: '' }
  state.tickets.unshift(t)
  return { ticketId: t.ticketId, status: t.status, createdAt: t.createdAt }
})
on('GET', '/v1/consumer/customer-service/tickets/:id', ({ params }) => {
  const t = state.tickets.find(x => x.ticketId === params.id)
  if (!t) throw new MockHttpError(404, 'TICKET_NOT_FOUND')
  return { ...t }
})

// ─── Dispatcher ───────────────────────────────────────────────────────────
export async function mockRequest<T>(
  method: string,
  path: string,
  opts: { query?: Record<string, any>; body?: any; lang?: string; region?: string; token?: string | null },
): Promise<T> {
  const m = method.toUpperCase() as Method
  const clean = path.split('?')[0]!
  for (const r of routes) {
    if (r.method !== m) continue
    const match = r.re.exec(clean)
    if (!match) continue
    const params: Record<string, string> = {}
    r.keys.forEach((k, i) => { params[k] = decodeURIComponent(match[i + 1]!) })
    hydrate()
    await delay(120 + Math.random() * 200)
    const result = r.handler({ params, query: opts.query ?? {}, body: opts.body ?? {}, lang: opts.lang ?? 'zh-CN', region: opts.region ?? 'HK', authed: !!opts.token })
    persist()
    return JSON.parse(JSON.stringify(result)) as T
  }
  throw new MockHttpError(404, `MOCK_ROUTE_NOT_FOUND ${m} ${clean}`)
}
