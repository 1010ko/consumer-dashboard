/**
 * 领取页（/grant/claim?token=）接口形状与展示态。
 *
 * 接口（claim-view 拆成公私两个；生成类型未更新，这里按 JSON 字段名手写）：
 * - GET /v1/consumer/grants/claim-view?claimToken=     公开：封面，不读登录态
 * - GET /v1/consumer/grants/claim-view/me?claimToken=  需登录（未登录 401）：本人状态与内容
 * 后端只返稳定状态码（claimStatus + notClaimableReason 子码），这里折成页面态，文案归语言包。
 */
export interface GrantClaimCover {
  enterpriseName: string
  enterpriseLogoUrl: string
  /** balance | product | gift_pack */
  grantType: string
  blessing: string
  expiresAt: string
  lang: string
  /** 任务状态：created 已创建|sent 已发放|claimed 领取中|fulfilled 已完成 (亦兼容 active|ended|expired) */
  taskStatus: string
  /** 活动入口（企业 pathKey + 活动码）；无活动的发放为空 */
  pathKey: string
  activityCode: string
  /** 商品发放方式：h5（H5凭证领取）、direct（直接发放到账号） */
  deliveryMethod?: string
  /** 商品 H5 领取有效期天数 */
  claimValidityDays?: number
}

export interface GrantClaimMine {
  /** claimable | claimed | not_eligible | expired */
  claimStatus: string
  /** not_eligible 子码：TASK_NOT_CLAIMABLE | EMAIL_MISMATCH | PENDING_RESEND；账号不可用时不给子码 */
  notClaimableReason: string
  /** 余额金额（minor units，int64 → 字符串）；商品 / 未揭晓为 "0" */
  amount: string
  currency: string
  productId: string
  productName: string
  qty: number
  displayPrice: string
  displayCurrency: string
  lang: string
  /** 已领取商品的权益 id（余额 / 未领取为空；后端未带时缺省） */
  entitlementIds?: string[]
}

/**
 * 旧领取链接遇到自选礼包：只能在活动页选礼领取，带着个人凭证跳过去（路径不含商城前缀，由调用方补）。
 * 其余品类留在本页，返回空串。
 */
export function grantClaimActivityPath(cover: Pick<GrantClaimCover, 'grantType' | 'pathKey' | 'activityCode'>, claimToken: string): string {
  if (cover.grantType !== 'gift_pack' || !cover.pathKey || !cover.activityCode) return ''
  return `/e/${encodeURIComponent(cover.pathKey)}/${encodeURIComponent(cover.activityCode)}?t=${encodeURIComponent(claimToken)}`
}

export type GrantClaimState =
  | 'claimable'
  | 'claimed'
  | 'expired'
  | 'cancelled' // TASK_NOT_CLAIMABLE：任务已取消或已结束
  | 'emailMismatch'
  | 'pendingResend'
  | 'guest' // 未登录：引导登录/注册
  | 'accountIneligible' // not_eligible 且无子码：账号跨商户/未验证/停用（后端不透露原因），中性提示 + 切换账号
  | 'notEligible' // 其余不可领取

/** not_eligible 子码 → 页面态（领取页与活动页共用） */
function notEligibleState(reason: string): GrantClaimState {
  switch (reason) {
    case 'TASK_NOT_CLAIMABLE': return 'cancelled'
    case 'EMAIL_MISMATCH': return 'emailMismatch'
    case 'PENDING_RESEND': return 'pendingResend'
    case '': return 'accountIneligible'
  }
  return 'notEligible'
}

/**
 * 封面 + 本人状态 → 页面态。mine 为 null = 未登录（没有登录态，或 /me 返回 401）。
 * 已领取优先，其次任务已过期/已结束，未登录引导登录，再看本人状态。
 */
export function grantClaimState(
  cover: Pick<GrantClaimCover, 'taskStatus'>,
  mine: Pick<GrantClaimMine, 'claimStatus' | 'notClaimableReason'> | null,
): GrantClaimState {
  if (mine?.claimStatus === 'claimed') return 'claimed'
  if (cover.taskStatus === 'expired' || mine?.claimStatus === 'expired') return 'expired'
  if (cover.taskStatus === 'ended' || cover.taskStatus === 'cancelled') return 'cancelled'
  if (!mine) return 'guest'
  if (mine.claimStatus === 'claimable') return 'claimable'
  return notEligibleState(mine.notClaimableReason)
}

/**
 * 活动页（/e/<pathKey>/<activityCode>）的接口形状与纯函数。
 *
 * 接口（consumer_bff.proto；生成类型里还没有，这里按 proto 的 JSON 字段名手写）：
 * - GET  /v1/consumer/activities/{pathKey}/{activityCode}        公开：封面，不读登录态、不带 t
 * - GET  /v1/consumer/activities/{pathKey}/{activityCode}/me?t=  需登录（未登录 401）：本人状态与内容
 * - POST /v1/consumer/activities/{pathKey}/{activityCode}/claim  需登录：领取
 * int64 字段（amount / displayPrice）在 JSON 里是字符串。
 * 揭晓类活动（刮刮卡/盲盒）在本人领取前，/me 不返回内容（items 为空），内容只在领取回执里。
 */
export interface ActivityItem {
  /** 余额金额（minor units）；商品为 "0" */
  amount: string
  /** 余额为到账币种；商品为展示价币种 */
  currency: string
  productId: string
  productName: string
  skuId: string
  skuSpec: string
  /** 份数；余额为 0 */
  qty: number
  /** 展示价值（minor units）；余额为 "0" */
  displayPrice: string
  coverUrl: string
}

export interface ActivityOption {
  optionId: string
  productId: string
  productName: string
  skuId: string
  skuSpec: string
  qty: number
  displayPrice: string
  currency: string
  coverUrl: string
  /** 剩余可选人数 */
  remaining: number
  /** 已选满（含活动结束已结算） */
  soldOut: boolean
}

/** 公开封面 */
export interface ActivityView {
  enterpriseName: string
  /** 当前恒空，用企业名首字降级 */
  enterpriseLogoUrl: string
  title: string
  blessing: string
  /** balance | product | gift_pack */
  grantType: string
  /** none | scratch | blindbox */
  revealStyle: string
  expiresAt: string
  /** 商品 / 礼包：active | ended | expired；余额：created | sent | claimed | fulfilled */
  activityStatus: string
  /** 是否允许不带个人凭证、按登录邮箱在名单中认领 */
  publicLinkEnabled: boolean
  /** 允许嵌入本活动的宿主来源（https://host），embed 模式 postMessage 只发给其中之一 */
  embedOrigins: string[]
  lang: string
  /** 商品发放方式：h5、direct */
  deliveryMethod?: string
  /** 商品 H5 领取有效期天数 */
  claimValidityDays?: number
}

/** 本人（/me） */
export interface ActivityMine {
  /** claimable | claimed | not_in_list | not_eligible */
  myStatus: string
  /** not_eligible 子码：TASK_NOT_CLAIMABLE | EMAIL_MISMATCH | PENDING_RESEND | PUBLIC_LINK_DISABLED */
  notClaimableReason: string
  items: ActivityItem[]
  entitlementIds: string[]
  /** 礼包选项：仅在名单内返回 */
  options: ActivityOption[]
  chosenOptionId: string
}

export interface ActivityClaimReply {
  grantType: string
  items: ActivityItem[]
  entitlementIds: string[]
  claimedAt: string
  chosenOptionId: string
}

/**
 * 在领取页状态之外：
 * - notInList：公开链接下登录账号不在名单，中性提示不泄露名单；
 * - linkRequired：未开公开链接又没带个人凭证，只能看封面，登录也领不了，要用邮件里的链接。
 */
export type ActivityState = GrantClaimState | 'notInList' | 'linkRequired'

export type ActivityMode = 'plain' | 'scratch' | 'blindbox' | 'giftPack'

/**
 * 封面 + 本人状态 → 页面态。mine 为 null = 未登录（没有登录态，或 /me 返回 401）。
 * 已领取优先（过期后仍可看结果），其次活动已过期/已结束；未登录时公开链接关且没带个人凭证
 * 直接提示走专属链接（登录也没用），否则引导登录。
 */
export function activityState(
  view: Pick<ActivityView, 'activityStatus' | 'publicLinkEnabled'> & Partial<Pick<ActivityView, 'expiresAt'>>,
  mine: Pick<ActivityMine, 'myStatus' | 'notClaimableReason'> | null,
  hasLinkToken: boolean,
  now: number = Date.now(),
): ActivityState {
  if (mine?.myStatus === 'claimed') return 'claimed'
  if (view.activityStatus === 'expired') return 'expired'
  if (view.activityStatus === 'ended' || view.activityStatus === 'cancelled') return 'cancelled'
  // 余额活动返回任务四阶段（created / sent / claimed / fulfilled）：过了领取期限算已过期
  // （到期扫描前任务仍停在 created / sent / claimed）；fulfilled 未过期是被取消 / 已领完
  if (['created', 'sent', 'claimed', 'fulfilled'].includes(view.activityStatus)) {
    const end = view.expiresAt ? Date.parse(view.expiresAt) : Number.NaN
    if (!Number.isNaN(end) && now >= end) return 'expired'
    if (view.activityStatus === 'fulfilled') return 'cancelled'
  }
  if (!mine) return !hasLinkToken && !view.publicLinkEnabled ? 'linkRequired' : 'guest'
  switch (mine.myStatus) {
    case 'claimable': return 'claimable'
    case 'not_in_list': return 'notInList'
  }
  if (mine.notClaimableReason === 'PUBLIC_LINK_DISABLED') return 'linkRequired'
  // 无子码：账号跨商户 / 邮箱未验证 / 停用（后端不透露原因），或凭证不属于本活动 —— 提示核对账号、可切换
  return notEligibleState(mine.notClaimableReason)
}

export function activityMode(view: Pick<ActivityView, 'grantType' | 'revealStyle'>): ActivityMode {
  if (view.grantType === 'gift_pack') return 'giftPack'
  if (view.revealStyle === 'scratch') return 'scratch'
  if (view.revealStyle === 'blindbox') return 'blindbox'
  return 'plain'
}

/** 领取结果的去处：余额 → 余额页；单个权益 → 权益详情；多个 → 个人中心权益列表 */
export function activityResultTarget(grantType: string, entitlementIds: readonly string[]): string {
  if (grantType === 'balance') return '/balance'
  return entitlementIds.length === 1 ? `/entitlements/${entitlementIds[0]}` : '/profile'
}

/** 刮刮卡涂层被擦掉的比例：RGBA 像素数据里每隔 step 个像素取样，alpha 低于一半算已擦除 */
export function clearedRatio(rgba: ArrayLike<number>, step = 1): number {
  const pixels = Math.floor(rgba.length / 4)
  if (!pixels) return 0
  const stride = Math.max(1, Math.floor(step))
  let sampled = 0
  let cleared = 0
  for (let i = 0; i < pixels; i += stride) {
    sampled++
    if (rgba[i * 4 + 3]! < 128) cleared++
  }
  return cleared / sampled
}

/**
 * 嵌入模式 postMessage 的目标来源：依次取 document.referrer 的 origin、location.ancestorOrigins[0]，
 * 必须在活动允许列表里；都拿不到（宿主不发 referrer 且浏览器没有 ancestorOrigins）时对允许列表逐个发，
 * 消息不含敏感数据，来源不符的浏览器直接丢弃。
 */
export function embedTargetOrigins(referrer: string, ancestorOrigin: string, allowed: readonly string[]): string[] {
  for (const candidate of [referrer, ancestorOrigin]) {
    if (!candidate) continue
    let origin: string
    try {
      origin = new URL(candidate).origin
    } catch {
      continue
    }
    if (allowed.includes(origin)) return [origin]
  }
  return [...allowed]
}
