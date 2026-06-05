export interface Product {
  id: string
  name: string
  nameEn: string
  desc: string
  descEn: string
  price: number
  originalPrice: number
  discount: string
  image: string
  category: string
  tag?: string
  sold: string
  rating: string
  specs: { label: string; options: string[] }
  accountType: { label: string; options: string[] }
}

export interface CartItem {
  productId: string
  name: string
  price: number
  quantity: number
  image: string
  game?: string
  spec?: string
}

export interface Order {
  id: string
  status: 'pending' | 'paid' | 'shipping' | 'completed' | 'cancelled' | 'dispute'
  statusText: string
  statusClass: string
  createdAt: string
  paidAt?: string
  products: { name: string; spec: string; price: number; quantity: number; image: string }[]
  total: number
  paymentMethod?: string
}

export interface Coupon {
  id: string
  value: number
  condition: string
  name: string
  scope: string
  expiry: string
  color: string
  used?: boolean
  expired?: boolean
}

const PRODUCTS: Product[] = [
  {
    id: 'P001', name: 'MLBB Diamonds 500', nameEn: 'MLBB Diamonds 500',
    desc: 'Mobile Legends: Bang Bang', descEn: 'Mobile Legends: Bang Bang',
    price: 9.99, originalPrice: 12.99, discount: '77折',
    image: '/images/prod-game-mlbb.svg', category: 'game', tag: 'Hot',
    sold: '128,456', rating: '99.8%',
    specs: { label: '钻石数量', options: ['100 Diamonds', '500 Diamonds', '1000 Diamonds', '2500 Diamonds', '5000 Diamonds', '10000 Diamonds'] },
    accountType: { label: '账号类型', options: ['User ID', 'Zone ID'] },
  },
  {
    id: 'P002', name: 'Free Fire Diamonds 600', nameEn: 'Free Fire Diamonds 600',
    desc: 'Instant Top-Up', descEn: 'Instant Top-Up',
    price: 12.99, originalPrice: 15.99, discount: '81折',
    image: '/images/prod-game-ff.svg', category: 'game',
    sold: '98,234', rating: '99.5%',
    specs: { label: '钻石数量', options: ['100 Diamonds', '310 Diamonds', '520 Diamonds', '1060 Diamonds', '2180 Diamonds', '5600 Diamonds'] },
    accountType: { label: '账号类型', options: ['Player ID', 'Facebook'] },
  },
  {
    id: 'P003', name: 'PUBG Mobile 60 UC', nameEn: 'PUBG Mobile 60 UC',
    desc: 'UC Cash Top-Up', descEn: 'UC Cash Top-Up',
    price: 7.99, originalPrice: 9.99, discount: '80折',
    image: '/images/prod-game-pubg.svg', category: 'game',
    sold: '156,789', rating: '99.7%',
    specs: { label: 'UC数量', options: ['60 UC', '325 UC', '660 UC', '1800 UC', '3850 UC', '8100 UC'] },
    accountType: { label: '账号类型', options: ['User ID', 'Email'] },
  },
  {
    id: 'P004', name: 'Genshin 1000 Crystals', nameEn: 'Genshin 1000 Crystals',
    desc: 'Genesis Crystals', descEn: 'Genesis Crystals',
    price: 9.99, originalPrice: 14.99, discount: '67折',
    image: '/images/prod-game-genshin.svg', category: 'game', tag: 'New',
    sold: '89,456', rating: '99.9%',
    specs: { label: '结晶数量', options: ['60 Crystals', '300 Crystals', '980 Crystals', '1980 Crystals', '3280 Crystals', '6480 Crystals'] },
    accountType: { label: '账号类型', options: ['UID', 'Email'] },
  },
  {
    id: 'P005', name: 'LOL RP 1000', nameEn: 'LOL RP 1000',
    desc: 'Riot Points', descEn: 'Riot Points',
    price: 10.00, originalPrice: 13.00, discount: '77折',
    image: '/images/prod-game-lol.svg', category: 'game',
    sold: '201,567', rating: '99.6%',
    specs: { label: '点券数量', options: ['420 RP', '840 RP', '1680 RP', '2850 RP', '5000 RP', '10000 RP'] },
    accountType: { label: '账号类型', options: ['Summoner Name', 'PUUID'] },
  },
  {
    id: 'P006', name: 'Roblox 800 Robux', nameEn: 'Roblox 800 Robux',
    desc: 'Virtual Currency', descEn: 'Virtual Currency',
    price: 9.99, originalPrice: 12.50, discount: '80折',
    image: '/images/prod-game-roblox.svg', category: 'game',
    sold: '78,901', rating: '99.4%',
    specs: { label: 'Robux数量', options: ['400 Robux', '800 Robux', '1700 Robux', '4500 Robux', '10000 Robux', '22500 Robux'] },
    accountType: { label: '账号类型', options: ['Username', 'Player ID'] },
  },
  {
    id: 'P007', name: 'Honkai SR 160 Jades', nameEn: 'Honkai SR 160 Jades',
    desc: 'Stellar Jades', descEn: 'Stellar Jades',
    price: 4.99, originalPrice: 6.49, discount: '77折',
    image: '/images/prod-game-honkai.svg', category: 'game', tag: 'Hot',
    sold: '67,890', rating: '99.8%',
    specs: { label: '星琼数量', options: ['60 Jades', '160 Jades', '320 Jades', '648 Jades', '1280 Jades', '3280 Jades'] },
    accountType: { label: '账号类型', options: ['UID', 'Email'] },
  },
  {
    id: 'P008', name: 'Valorant 1000 VP', nameEn: 'Valorant 1000 VP',
    desc: 'Valorant Points', descEn: 'Valorant Points',
    price: 10.00, originalPrice: 12.00, discount: '83折',
    image: '/images/prod-game-valorant.svg', category: 'game',
    sold: '55,432', rating: '99.5%',
    specs: { label: 'VP数量', options: ['475 VP', '1000 VP', '2050 VP', '3650 VP', '5350 VP', '11000 VP'] },
    accountType: { label: '账号类型', options: ['Riot ID', 'Email'] },
  },
]

const ORDERS: Order[] = [
  {
    id: 'ORD202604150088', status: 'completed', statusText: '已完成', statusClass: 'status-completed',
    createdAt: '2026-04-15 14:30:22', paidAt: '2026-04-15 14:30:45',
    products: [{ name: 'MLBB Diamonds 500', spec: '500 Diamonds', price: 9.99, quantity: 2, image: '/images/prod-game-mlbb.svg' }],
    total: 19.98, paymentMethod: 'GoPay',
  },
  {
    id: 'ORD202604140076', status: 'paid', statusText: '待发货', statusClass: 'status-pending-shipping',
    createdAt: '2026-04-14 10:15:33', paidAt: '2026-04-14 10:16:02',
    products: [{ name: 'PUBG Mobile 60 UC', spec: '60 UC', price: 7.99, quantity: 1, image: '/images/prod-game-pubg.svg' }],
    total: 7.99, paymentMethod: '支付宝',
  },
  {
    id: 'ORD202604130065', status: 'pending', statusText: '待付款', statusClass: 'status-pending-pay',
    createdAt: '2026-04-13 20:45:11',
    products: [
      { name: 'Genshin 1000 Crystals', spec: '980 Crystals', price: 9.99, quantity: 1, image: '/images/prod-game-genshin.svg' },
      { name: 'Honkai SR 160 Jades', spec: '160 Jades', price: 4.99, quantity: 3, image: '/images/prod-game-honkai.svg' },
    ],
    total: 24.96,
  },
  {
    id: 'ORD202604120054', status: 'shipping', statusText: '已发货', statusClass: 'status-shipping',
    createdAt: '2026-04-12 08:22:15', paidAt: '2026-04-12 08:22:40',
    products: [{ name: 'Free Fire Diamonds 600', spec: '520 Diamonds', price: 12.99, quantity: 1, image: '/images/prod-game-ff.svg' }],
    total: 12.99, paymentMethod: 'OVO',
  },
  {
    id: 'ORD202604100032', status: 'cancelled', statusText: '已取消', statusClass: 'status-cancelled',
    createdAt: '2026-04-10 16:05:48',
    products: [{ name: 'Roblox 800 Robux', spec: '800 Robux', price: 9.99, quantity: 1, image: '/images/prod-game-roblox.svg' }],
    total: 9.99,
  },
]

const COUPONS: Coupon[] = [
  { id: 'C001', value: 20, condition: '满200可用', name: '新人专享优惠券', scope: '全品类', expiry: '2026-05-15', color: '#ffd700' },
  { id: 'C002', value: 50, condition: '满500可用', name: '春季大促满减券', scope: '指定品类', expiry: '2026-04-30', color: '#667eea' },
  { id: 'C003', value: 10, condition: '无门槛', name: '会员专享无门槛券', scope: '全品类', expiry: '2026-06-01', color: '#f093fb' },
  { id: 'C004', value: 15, condition: '满150可用', name: '游戏娱乐品类券', scope: '游戏娱乐', expiry: '2026-05-20', color: '#4facfe' },
  { id: 'C005', value: 8, condition: '满88可用', name: '生活服务品类券', scope: '生活服务', expiry: '2026-05-10', color: '#fa709a' },
  { id: 'C006', value: 25, condition: '满250可用', name: '周年庆通用券', scope: '全品类', expiry: '2026-03-15', color: '#ffd700', used: true },
  { id: 'C007', value: 50, condition: '满600可用', name: '春节大促券', scope: '全品类', expiry: '2026-02-28', color: '#667eea', used: true },
  { id: 'C008', value: 10, condition: '无门槛', name: '元旦特惠券', scope: '全品类', expiry: '2026-01-15', color: '#4facfe', expired: true },
]

const CART_ITEMS: CartItem[] = [
  { productId: 'P001', name: 'MLBB Diamonds 500', price: 9.99, quantity: 2, image: '/images/prod-game-mlbb.svg', game: 'Mobile Legends', spec: '500 Diamonds' },
  { productId: 'P003', name: 'PUBG Mobile 60 UC', price: 7.99, quantity: 1, image: '/images/prod-game-pubg.svg', game: 'PUBG Mobile', spec: '60 UC' },
  { productId: 'P007', name: 'Honkai SR 160 Jades', price: 4.99, quantity: 3, image: '/images/prod-game-honkai.svg', game: 'Honkai: Star Rail', spec: '160 Jades' },
]

export function useMockData() {
  return {
    products: PRODUCTS,
    getProduct: (id: string): Product => PRODUCTS.find(p => p.id === id) || PRODUCTS[0]!,
    orders: ORDERS,
    getOrder: (id: string): Order => ORDERS.find(o => o.id === id) || ORDERS[0]!,
    coupons: COUPONS,
    cartItems: CART_ITEMS,
    user: {
      name: '张三',
      avatar: '张',
      level: '黄金会员',
      balance: 54363,
      email: 'zhangsan@example.com',
      phone: '138****8000',
    },
  }
}
