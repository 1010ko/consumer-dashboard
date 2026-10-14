/**
 * 邮箱验证后回到原页面：活动页 / 领取页 / 兑换页把当前页面（站内路径，含 query）交给登录注册弹窗，
 * 弹窗只在注册（切到注册视图 / 提交注册）时记下，登录成功即清；验证成功页读出来给「返回继续领取」。
 * 24 小时过期，读一次即清。
 *
 * 嵌入（iframe）场景存储按顶级站点分区，验证页在商城顶层读不到 —— 走通用文案，原页面靠 focus 刷新续上。
 * 只接受站内相对路径，防开放重定向。
 */
const KEY = 'verify_return_to'
const TTL_MS = 24 * 60 * 60 * 1000

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export function isSafeReturnPath(path: unknown): path is string {
  // "//host" 与 "/\host" 浏览器都当协议相对地址；控制字符一律拒绝
  return typeof path === 'string' && path.startsWith('/') && !path.startsWith('//') && !/[\\\u0000-\u001F]/.test(path)
}

export function saveVerifyReturn(path: string, now = Date.now(), storage?: StorageLike) {
  if (!isSafeReturnPath(path)) return
  try {
    (storage ?? localStorage).setItem(KEY, JSON.stringify({ path, at: now }))
  } catch {
    // 存储不可用（隐私模式/被禁用）：验证页走通用文案
  }
}

export function clearVerifyReturn(storage?: StorageLike) {
  try {
    (storage ?? localStorage).removeItem(KEY)
  } catch {
    // 存储不可用：本来也没存上
  }
}

/** 读出并清掉；不存在、过期或不合法返回空串 */
export function takeVerifyReturn(now = Date.now(), storage?: StorageLike): string {
  try {
    const s = storage ?? localStorage
    const raw = s.getItem(KEY)
    if (!raw) return ''
    s.removeItem(KEY)
    const { path, at } = JSON.parse(raw)
    return isSafeReturnPath(path) && typeof at === 'number' && now - at >= 0 && now - at <= TTL_MS ? path : ''
  } catch {
    return ''
  }
}
