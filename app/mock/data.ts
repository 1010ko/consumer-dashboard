/**
 * Mock catalog – static seed data for the mock API.
 * Money is in minor units (USD cents) to match the backend contract.
 */
export type Lang = 'zh-CN' | 'en-US'
export type I18nText = Record<Lang, string>

export const tx = (zh: string, en: string): I18nText => ({ 'zh-CN': zh, 'en-US': en })
export const pick = (t: I18nText | string, lang: string): string =>
  typeof t === 'string' ? t : (t[lang as Lang] ?? t['zh-CN'])

export interface MockSku {
  skuId: string
  skuCode: string
  specName: I18nText
  priceAmount: number
  stock: number
}

export interface MockProduct {
  productId: string
  name: I18nText
  description: I18nText
  category: string
  cover: string
  tags: string[]
  salesCount: number
  skus: MockSku[]
  comboCode: string
  deliveryForm: string
  createdAt: string
}

export const categories = [
  { id: 'game', name: tx('游戏充值', 'Game Top-up'), icon: 'i-lucide-gamepad-2', sort: 1 },
  { id: 'gift-card', name: tx('礼品卡', 'Gift Cards'), icon: 'i-lucide-gift', sort: 2 },
  { id: 'video', name: tx('影音会员', 'Streaming'), icon: 'i-lucide-clapperboard', sort: 3 },
  { id: 'music', name: tx('音乐', 'Music'), icon: 'i-lucide-music-2', sort: 4 },
  { id: 'phone', name: tx('话费流量', 'Mobile Load'), icon: 'i-lucide-smartphone', sort: 5 },
  { id: 'other', name: tx('其他', 'Other'), icon: 'i-lucide-layers', sort: 6 },
]

const sku = (id: string, spec: I18nText, price: number, stock = 999): MockSku => ({
  skuId: id,
  skuCode: id.toUpperCase(),
  specName: spec,
  priceAmount: price,
  stock,
})

const d = (daysAgo: number) => new Date(Date.now() - daysAgo * 864e5).toISOString()

export const products: MockProduct[] = [
  {
    productId: 'p-mlbb',
    name: tx('Mobile Legends 钻石', 'Mobile Legends Diamonds'),
    description: tx(
      '<p>官方渠道直充，输入游戏 ID 与区服后钻石即时到账。</p><ul><li>支持全球服</li><li>7×24 小时自动发货</li><li>充值失败全额退款</li></ul>',
      '<p>Official direct top-up. Enter your Game ID and server, diamonds arrive instantly.</p><ul><li>Global servers supported</li><li>24/7 automated delivery</li><li>Full refund on failure</li></ul>',
    ),
    category: 'game',
    cover: '/images/prod-game-mlbb.svg',
    tags: ['HOT'],
    salesCount: 128430,
    skus: [
      sku('mlbb-86', tx('86 钻石', '86 Diamonds'), 199),
      sku('mlbb-172', tx('172 钻石', '172 Diamonds'), 399),
      sku('mlbb-257', tx('257 钻石', '257 Diamonds'), 599),
      sku('mlbb-706', tx('706 钻石', '706 Diamonds'), 1499),
      sku('mlbb-2195', tx('2195 钻石', '2195 Diamonds'), 4499),
      sku('mlbb-pass', tx('Twilight Pass', 'Twilight Pass'), 899),
    ],
    comboCode: 'ACCOUNT_SERVER',
    deliveryForm: 'DIRECT',
    createdAt: d(120),
  },
  {
    productId: 'p-pubg',
    name: tx('PUBG Mobile UC', 'PUBG Mobile UC'),
    description: tx('<p>PUBG Mobile 国际服 UC 直充，输入角色 ID 即可。</p>', '<p>PUBG Mobile global UC top-up. Character ID only.</p>'),
    category: 'game',
    cover: '/images/prod-game-pubg.svg',
    tags: ['HOT'],
    salesCount: 98210,
    skus: [
      sku('pubg-60', tx('60 UC', '60 UC'), 99),
      sku('pubg-325', tx('325 UC', '325 UC'), 499),
      sku('pubg-660', tx('660 UC', '660 UC'), 999),
      sku('pubg-1800', tx('1800 UC', '1800 UC'), 2499),
      sku('pubg-3850', tx('3850 UC', '3850 UC'), 4999),
    ],
    comboCode: 'ACCOUNT',
    deliveryForm: 'DIRECT',
    createdAt: d(110),
  },
  {
    productId: 'p-genshin',
    name: tx('原神 创世结晶', 'Genshin Impact Genesis Crystals'),
    description: tx('<p>原神创世结晶直充，支持亚服 / 美服 / 欧服。</p>', '<p>Genesis Crystals direct top-up for Asia / America / Europe servers.</p>'),
    category: 'game',
    cover: '/images/prod-game-genshin.svg',
    tags: [],
    salesCount: 54200,
    skus: [
      sku('gi-60', tx('60 结晶', '60 Crystals'), 99),
      sku('gi-300', tx('300+30 结晶', '300+30 Crystals'), 499),
      sku('gi-980', tx('980+110 结晶', '980+110 Crystals'), 1499),
      sku('gi-1980', tx('1980+260 结晶', '1980+260 Crystals'), 2999),
      sku('gi-3280', tx('3280+600 结晶', '3280+600 Crystals'), 4999),
      sku('gi-6480', tx('6480+1600 结晶', '6480+1600 Crystals'), 9999),
    ],
    comboCode: 'ACCOUNT_SERVER',
    deliveryForm: 'DIRECT',
    createdAt: d(95),
  },
  {
    productId: 'p-honkai',
    name: tx('崩坏：星穹铁道 古老梦华', 'Honkai: Star Rail Oneiric Shards'),
    description: tx('<p>星穹铁道古老梦华直充。</p>', '<p>Oneiric Shards direct top-up.</p>'),
    category: 'game',
    cover: '/images/prod-game-honkai.svg',
    tags: ['NEW'],
    salesCount: 21800,
    skus: [
      sku('hsr-60', tx('60 梦华', '60 Shards'), 99),
      sku('hsr-300', tx('300+30 梦华', '300+30 Shards'), 499),
      sku('hsr-980', tx('980+110 梦华', '980+110 Shards'), 1499),
      sku('hsr-3280', tx('3280+600 梦华', '3280+600 Shards'), 4999),
    ],
    comboCode: 'ACCOUNT_SERVER',
    deliveryForm: 'DIRECT',
    createdAt: d(20),
  },
  {
    productId: 'p-ff',
    name: tx('Free Fire 钻石', 'Free Fire Diamonds'),
    description: tx('<p>Free Fire 钻石直充。</p>', '<p>Free Fire Diamonds direct top-up.</p>'),
    category: 'game',
    cover: '/images/prod-game-ff.svg',
    tags: [],
    salesCount: 76500,
    skus: [
      sku('ff-100', tx('100 钻石', '100 Diamonds'), 99),
      sku('ff-310', tx('310 钻石', '310 Diamonds'), 299),
      sku('ff-520', tx('520 钻石', '520 Diamonds'), 499),
      sku('ff-1060', tx('1060 钻石', '1060 Diamonds'), 999),
    ],
    comboCode: 'ACCOUNT',
    deliveryForm: 'DIRECT',
    createdAt: d(140),
  },
  {
    productId: 'p-lol',
    name: tx('英雄联盟 RP', 'League of Legends RP'),
    description: tx('<p>英雄联盟 RP 点数卡，兑换码邮件发送。</p>', '<p>LoL RP code, delivered by email.</p>'),
    category: 'game',
    cover: '/images/prod-game-lol.svg',
    tags: [],
    salesCount: 33100,
    skus: [
      sku('lol-10', tx('$10 RP 卡', '$10 RP Card'), 1000),
      sku('lol-25', tx('$25 RP 卡', '$25 RP Card'), 2500),
      sku('lol-50', tx('$50 RP 卡', '$50 RP Card'), 5000, 0),
    ],
    comboCode: 'NONE',
    deliveryForm: 'EMAIL_CODE',
    createdAt: d(80),
  },
  {
    productId: 'p-roblox',
    name: tx('Roblox Robux 礼品卡', 'Roblox Gift Card'),
    description: tx('<p>Roblox 官方礼品卡，兑换码即时发送。</p>', '<p>Official Roblox gift card code, delivered instantly.</p>'),
    category: 'game',
    cover: '/images/prod-game-roblox.svg',
    tags: [],
    salesCount: 45700,
    skus: [
      sku('rbx-10', tx('$10 · 800 Robux', '$10 · 800 Robux'), 1000),
      sku('rbx-25', tx('$25 · 2000 Robux', '$25 · 2000 Robux'), 2500),
      sku('rbx-50', tx('$50 · 4500 Robux', '$50 · 4500 Robux'), 5000),
    ],
    comboCode: 'NONE',
    deliveryForm: 'EMAIL_CODE',
    createdAt: d(60),
  },
  {
    productId: 'p-valorant',
    name: tx('Valorant Points', 'Valorant Points'),
    description: tx('<p>Valorant VP 兑换码。</p>', '<p>Valorant Points redeem code.</p>'),
    category: 'game',
    cover: '/images/prod-game-valorant.svg',
    tags: [],
    salesCount: 19800,
    skus: [
      sku('vp-10', tx('$10 · 1000 VP', '$10 · 1000 VP'), 1000),
      sku('vp-25', tx('$25 · 2500 VP', '$25 · 2500 VP'), 2500),
    ],
    comboCode: 'NONE',
    deliveryForm: 'EMAIL_CODE',
    createdAt: d(70),
  },
  {
    productId: 'p-steam',
    name: tx('Steam 充值卡', 'Steam Wallet Code'),
    description: tx('<p>Steam 钱包充值码（美区），邮件发送。</p>', '<p>Steam Wallet code (US), delivered by email.</p>'),
    category: 'gift-card',
    cover: '/images/prod-card-steam.svg',
    tags: ['HOT'],
    salesCount: 210400,
    skus: [
      sku('steam-5', tx('$5', '$5'), 520),
      sku('steam-10', tx('$10', '$10'), 1030),
      sku('steam-20', tx('$20', '$20'), 2050),
      sku('steam-50', tx('$50', '$50'), 5090),
      sku('steam-100', tx('$100', '$100'), 10150),
    ],
    comboCode: 'NONE',
    deliveryForm: 'EMAIL_CODE',
    createdAt: d(200),
  },
  {
    productId: 'p-google',
    name: tx('Google Play 礼品卡', 'Google Play Gift Card'),
    description: tx('<p>Google Play 礼品卡（美区）。</p>', '<p>Google Play gift card (US).</p>'),
    category: 'gift-card',
    cover: '/images/prod-card-google.svg',
    tags: [],
    salesCount: 88800,
    skus: [
      sku('gp-10', tx('$10', '$10'), 1020),
      sku('gp-25', tx('$25', '$25'), 2540),
      sku('gp-50', tx('$50', '$50'), 5060),
    ],
    comboCode: 'NONE',
    deliveryForm: 'EMAIL_CODE',
    createdAt: d(180),
  },
  {
    productId: 'p-itunes',
    name: tx('iTunes 礼品卡', 'Apple Gift Card'),
    description: tx('<p>Apple / iTunes 礼品卡（美区）。</p>', '<p>Apple / iTunes gift card (US).</p>'),
    category: 'gift-card',
    cover: '/images/prod-card-itunes.svg',
    tags: [],
    salesCount: 67200,
    skus: [
      sku('it-10', tx('$10', '$10'), 1030),
      sku('it-25', tx('$25', '$25'), 2560),
      sku('it-50', tx('$50', '$50'), 5080),
      sku('it-100', tx('$100', '$100'), 10120),
    ],
    comboCode: 'NONE',
    deliveryForm: 'EMAIL_CODE',
    createdAt: d(170),
  },
  {
    productId: 'p-psn',
    name: tx('PlayStation 充值卡', 'PlayStation Store Card'),
    description: tx('<p>PSN 充值卡（美区）。</p>', '<p>PlayStation Store card (US).</p>'),
    category: 'gift-card',
    cover: '/images/prod-card-psn.svg',
    tags: [],
    salesCount: 41000,
    skus: [
      sku('psn-10', tx('$10', '$10'), 1040),
      sku('psn-25', tx('$25', '$25'), 2570),
      sku('psn-50', tx('$50', '$50'), 5100),
    ],
    comboCode: 'NONE',
    deliveryForm: 'EMAIL_CODE',
    createdAt: d(160),
  },
  {
    productId: 'p-netflix',
    name: tx('Netflix 高级会员', 'Netflix Premium'),
    description: tx('<p>Netflix 高级会员礼品卡，4K + 4 屏。</p>', '<p>Netflix Premium gift card, 4K + 4 screens.</p>'),
    category: 'video',
    cover: '/images/prod-category-video.svg',
    tags: ['HOT'],
    salesCount: 59900,
    skus: [
      sku('nf-1m', tx('1 个月', '1 Month'), 1599),
      sku('nf-3m', tx('3 个月', '3 Months'), 4599),
      sku('nf-12m', tx('12 个月', '12 Months'), 16999),
    ],
    comboCode: 'NONE',
    deliveryForm: 'EMAIL_CODE',
    createdAt: d(90),
  },
  {
    productId: 'p-youtube',
    name: tx('YouTube Premium', 'YouTube Premium'),
    description: tx('<p>YouTube Premium 会员，无广告 + 后台播放。</p>', '<p>YouTube Premium, ad-free + background play.</p>'),
    category: 'video',
    cover: '/images/prod-category-video.svg',
    tags: [],
    salesCount: 24300,
    skus: [
      sku('yt-1m', tx('1 个月', '1 Month'), 1199),
      sku('yt-12m', tx('12 个月', '12 Months'), 11999),
    ],
    comboCode: 'NONE',
    deliveryForm: 'EMAIL_CODE',
    createdAt: d(50),
  },
  {
    productId: 'p-spotify',
    name: tx('Spotify Premium', 'Spotify Premium'),
    description: tx('<p>Spotify Premium 礼品卡。</p>', '<p>Spotify Premium gift card.</p>'),
    category: 'music',
    cover: '/images/prod-category-music.svg',
    tags: [],
    salesCount: 31500,
    skus: [
      sku('sp-1m', tx('1 个月', '1 Month'), 1099),
      sku('sp-3m', tx('3 个月', '3 Months'), 2999),
      sku('sp-12m', tx('12 个月', '12 Months'), 9999),
    ],
    comboCode: 'NONE',
    deliveryForm: 'EMAIL_CODE',
    createdAt: d(85),
  },
  {
    productId: 'p-globe',
    name: tx('Globe 话费充值', 'Globe Prepaid Load'),
    description: tx('<p>菲律宾 Globe 话费直充，输入手机号即可。</p>', '<p>Globe (PH) prepaid load, phone number only.</p>'),
    category: 'phone',
    cover: '/images/prod-category-phone.svg',
    tags: [],
    salesCount: 15200,
    skus: [
      sku('gl-50', tx('₱50', '₱50'), 99),
      sku('gl-100', tx('₱100', '₱100'), 189),
      sku('gl-300', tx('₱300', '₱300'), 549),
    ],
    comboCode: 'PHONE',
    deliveryForm: 'DIRECT',
    createdAt: d(30),
  },
]

export const banners = [
  {
    id: 'b1',
    imageUrl: '/images/prod-game-mlbb.svg',
    title: tx('新用户首单立减 10%', 'Save 10% on your first order'),
    subtitle: tx('注册即送优惠券，全场游戏充值可用', 'Sign up and get a coupon for any game top-up'),
    ctaText: tx('立即领取', 'Claim now'),
    linkUrl: '/coupons',
  },
  {
    id: 'b2',
    imageUrl: '/images/prod-card-steam.svg',
    title: tx('Steam 充值卡 限时 97 折', 'Steam Wallet · 3% off this week'),
    subtitle: tx('邮件秒发，支持多币种支付', 'Instant email delivery, multi-currency checkout'),
    ctaText: tx('去购买', 'Shop now'),
    linkUrl: '/product-detail/p-steam',
  },
  {
    id: 'b3',
    imageUrl: '/images/prod-category-video.svg',
    title: tx('Netflix 年卡 直降 $20', 'Netflix 12-month · $20 off'),
    subtitle: tx('4K 画质 · 4 屏同享', '4K · 4 screens'),
    ctaText: tx('查看详情', 'View deal'),
    linkUrl: '/product-detail/p-netflix',
  },
]

export const sections = [
  { sectionId: 's-hot', name: tx('热门游戏', 'Hot Games'), type: 'hot_game', products: ['p-mlbb', 'p-pubg', 'p-genshin', 'p-ff', 'p-honkai', 'p-roblox', 'p-lol', 'p-valorant'] },
  { sectionId: 's-cards', name: tx('礼品卡', 'Gift Cards'), type: 'product_list', products: ['p-steam', 'p-google', 'p-itunes', 'p-psn'] },
  { sectionId: 's-stream', name: tx('影音会员', 'Streaming & Music'), type: 'product_list', products: ['p-netflix', 'p-youtube', 'p-spotify', 'p-globe'] },
]

export const hotKeywords = ['Mobile Legends', 'PUBG UC', 'Steam', 'Netflix', 'Genshin Impact', 'Google Play', 'Spotify', 'Free Fire']

export const regions = [
  { code: 'HK', name: tx('中国香港', 'Hong Kong'), currency: 'HKD', dialCode: '+852', isDefault: true },
  { code: 'SG', name: tx('新加坡', 'Singapore'), currency: 'SGD', dialCode: '+65', isDefault: false },
  { code: 'MY', name: tx('马来西亚', 'Malaysia'), currency: 'MYR', dialCode: '+60', isDefault: false },
  { code: 'PH', name: tx('菲律宾', 'Philippines'), currency: 'PHP', dialCode: '+63', isDefault: false },
  { code: 'TW', name: tx('中国台湾', 'Taiwan'), currency: 'TWD', dialCode: '+886', isDefault: false },
  { code: 'JP', name: tx('日本', 'Japan'), currency: 'JPY', dialCode: '+81', isDefault: false },
  { code: 'US', name: tx('美国', 'United States'), currency: 'USD', dialCode: '+1', isDefault: false },
]

export const languages = [
  { code: 'zh-CN', name: tx('简体中文', 'Simplified Chinese'), nativeName: '简体中文', isDefault: true },
  { code: 'en-US', name: tx('英语', 'English'), nativeName: 'English', isDefault: false },
]

export const fxRates = [
  { fromCurrency: 'USD', toCurrency: 'HKD', rateE8: '782000000' },
  { fromCurrency: 'USD', toCurrency: 'SGD', rateE8: '134500000' },
  { fromCurrency: 'USD', toCurrency: 'MYR', rateE8: '471000000' },
  { fromCurrency: 'USD', toCurrency: 'PHP', rateE8: '5620000000' },
  { fromCurrency: 'USD', toCurrency: 'TWD', rateE8: '3210000000' },
  { fromCurrency: 'USD', toCurrency: 'JPY', rateE8: '15080000000' },
]

export const checkoutCountries = [
  { code: 'HK', name: tx('中国香港', 'Hong Kong'), payCurrency: 'HKD' },
  { code: 'SG', name: tx('新加坡', 'Singapore'), payCurrency: 'SGD' },
  { code: 'MY', name: tx('马来西亚', 'Malaysia'), payCurrency: 'MYR' },
  { code: 'PH', name: tx('菲律宾', 'Philippines'), payCurrency: 'PHP' },
  { code: 'US', name: tx('美国', 'United States'), payCurrency: 'USD' },
]

export const payMethods: Record<string, { methodCode: string; payCurrency: string }[]> = {
  HK: [
    { methodCode: 'alipay_hk', payCurrency: 'HKD' },
    { methodCode: 'wechat_pay', payCurrency: 'HKD' },
    { methodCode: 'card', payCurrency: 'HKD' },
    { methodCode: 'balance', payCurrency: 'USD' },
  ],
  SG: [
    { methodCode: 'paynow', payCurrency: 'SGD' },
    { methodCode: 'card', payCurrency: 'SGD' },
    { methodCode: 'balance', payCurrency: 'USD' },
  ],
  MY: [
    { methodCode: 'fpx', payCurrency: 'MYR' },
    { methodCode: 'card', payCurrency: 'MYR' },
    { methodCode: 'balance', payCurrency: 'USD' },
  ],
  PH: [
    { methodCode: 'gcash', payCurrency: 'PHP' },
    { methodCode: 'maya', payCurrency: 'PHP' },
    { methodCode: 'card', payCurrency: 'PHP' },
    { methodCode: 'balance', payCurrency: 'USD' },
  ],
  US: [
    { methodCode: 'card', payCurrency: 'USD' },
    { methodCode: 'paypal', payCurrency: 'USD' },
    { methodCode: 'balance', payCurrency: 'USD' },
  ],
}

export const faq = [
  { category: 'order', question: tx('下单后多久到账？', 'How fast is delivery?'), answer: tx('直充类商品通常 1–5 分钟内到账；卡密类商品支付成功后即时发送到您的邮箱。', 'Direct top-ups usually arrive within 1–5 minutes. Card codes are emailed instantly after payment.') },
  { category: 'order', question: tx('可以取消订单吗？', 'Can I cancel an order?'), answer: tx('待付款订单可随时取消；已支付的订单进入履约流程后无法取消，如遇问题可申请售后。', 'Unpaid orders can be cancelled any time. Paid orders enter fulfilment and cannot be cancelled; please open an after-sale request instead.') },
  { category: 'payment', question: tx('支持哪些支付方式？', 'Which payment methods are supported?'), answer: tx('支持 Visa / Mastercard、支付宝 HK、微信支付、GCash、PayNow、FPX 等本地支付方式，也可使用账户余额。', 'Visa / Mastercard, Alipay HK, WeChat Pay, GCash, PayNow, FPX and more, plus your account balance.') },
  { category: 'payment', question: tx('支付币种是怎么确定的？', 'How is the payment currency decided?'), answer: tx('结算页选择支付国家后，系统按实时汇率折算为该国币种；实付金额以结算页展示为准。', 'Select a payment country at checkout and we convert at the live rate. The amount shown at checkout is what you pay.') },
  { category: 'account', question: tx('如何修改接收卡密的邮箱？', 'How do I change the delivery email?'), answer: tx('进入「个人中心 → 接收账号」即可新增、编辑或设为默认。', 'Go to Profile → Receiving Accounts to add, edit or set a default.') },
  { category: 'account', question: tx('忘记密码怎么办？', 'I forgot my password'), answer: tx('在登录页点击「忘记密码」，通过邮箱验证码重置。', 'Use "Forgot password" on the login page to reset via email code.') },
  { category: 'refund', question: tx('卡密无效如何处理？', 'The code does not work'), answer: tx('请在订单详情页申请售后并上传截图凭证，客服将在 24 小时内处理。', 'Open an after-sale request from the order page with a screenshot. Support responds within 24 hours.') },
  { category: 'refund', question: tx('退款多久到账？', 'When will I get my refund?'), answer: tx('审核通过后原路退回，一般 3–7 个工作日；余额支付即时退回。', 'Refunds go back to the original method within 3–7 business days; balance refunds are instant.') },
]
