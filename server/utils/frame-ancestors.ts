/** 防嵌入（点击劫持）响应头的纯函数，见 server/plugins/frame-ancestors.ts */

/** 活动页路径：/e/<pathKey>/<activityCode>，平台路径入口带 /s/<slug> 前缀 */
const ACTIVITY_PATH = /^(?:\/s\/([^/]+))?\/e\/([^/]+)\/[^/]+\/?$/

export function matchActivityPath(path: string): { storeSlug: string, pathKey: string } | null {
  const m = ACTIVITY_PATH.exec(path.split('?')[0] || '')
  if (!m) return null
  try {
    return { storeSlug: decodeURIComponent(m[1] || ''), pathKey: decodeURIComponent(m[2]!) }
  } catch {
    return null
  }
}

/**
 * 浏览器对商城页面的（含 iframe）导航请求：接口代理、构建产物、带扩展名的静态文件除外；
 * 有 Sec-Fetch-Dest 看它，老浏览器没有就看 Accept 是否要 HTML。
 */
export function isDocumentRequest(path: string, headers: { 'sec-fetch-dest'?: string, accept?: string }): boolean {
  const pathname = path.split('?')[0] || ''
  if (/^\/(?:v1|_nuxt|_i18n)\//.test(pathname) || /\.[a-z0-9]+$/i.test(pathname)) return false
  const dest = headers['sec-fetch-dest']
  if (dest) return dest === 'document' || dest === 'iframe' || dest === 'frame'
  return (headers.accept || '').includes('text/html')
}

/** 只放行形如 https://host[:port] 的来源，其余丢弃（防头注入，也不接受 http / 通配） */
export function sanitizeEmbedOrigins(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((v): v is string => typeof v === 'string' && /^https:\/\/[a-z0-9.-]+(?::\d{1,5})?$/i.test(v))
}

/** 在已有 CSP 上设置 frame-ancestors：去掉原有的该指令，其余指令保留 */
export function withFrameAncestors(existing: string | undefined, sources: string): string {
  const rest = (existing || '')
    .split(';')
    .map(d => d.trim())
    .filter(d => d && !/^frame-ancestors(\s|$)/i.test(d))
  return [...rest, `frame-ancestors ${sources}`].join('; ')
}
