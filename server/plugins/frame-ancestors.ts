import { getRequestHeaders, getRequestURL, getResponseHeader, removeResponseHeader, setResponseHeaders, type H3Event } from 'h3'
import { isDocumentRequest, matchActivityPath, sanitizeEmbedOrigins, withFrameAncestors } from '../utils/frame-ancestors'

/**
 * 防嵌入（点击劫持）：只处理 Nuxt 渲染出的 HTML 文档（静态文件、/v1 代理、_nuxt 资源不经过渲染器）。
 *
 * - 普通商城页：CSP frame-ancestors 'self' + X-Frame-Options: SAMEORIGIN（兼容老浏览器）。
 * - 活动页 /e/<pathKey>/<code>（含 /s/<slug> 前缀）：允许企业已验证的嵌入域名，来源由 consumer-bff
 *   GET /v1/consumer/activities/{pathKey}/embed-origins 给；取不到就 fail-closed 只给 'self'。
 *   不发 X-Frame-Options：它表达不了允许列表，老浏览器会把嵌入全拦掉。
 * 已有 CSP 只替换 frame-ancestors 指令，其余保留。
 *
 * 错误页：Nuxt 错误页经渲染器出 HTML，头会被带上；但错误页自身渲染失败时 Nuxt 回落内置模板、
 * 不经过渲染器，所以页面导航请求（非活动页）在 request 阶段先垫上同样的头兜底。
 */
export default defineNitroPlugin((nitro) => {
  nitro.hooks.hook('request', (event) => {
    if (!isDocumentRequest(event.path, getRequestHeaders(event)) || matchActivityPath(event.path)) return
    setResponseHeaders(event, { 'content-security-policy': "frame-ancestors 'self'", 'x-frame-options': 'SAMEORIGIN' })
  })

  nitro.hooks.hook('render:response', async (response, { event }) => {
    const headers = (response.headers ||= {}) as Record<string, string>
    const typeKey = Object.keys(headers).find(k => k.toLowerCase() === 'content-type')
    if (!typeKey || !String(headers[typeKey]).includes('text/html')) return

    const cspKey = Object.keys(headers).find(k => k.toLowerCase() === 'content-security-policy')
    const existing = (cspKey && headers[cspKey]) || String(getResponseHeader(event, 'content-security-policy') || '')
    if (cspKey) delete headers[cspKey]

    const activity = matchActivityPath(event.path)
    if (!activity) {
      headers['content-security-policy'] = withFrameAncestors(existing, "'self'")
      headers['x-frame-options'] = 'SAMEORIGIN'
      return
    }
    const origins = await fetchEmbedOrigins(event, activity.storeSlug, activity.pathKey)
    headers['content-security-policy'] = withFrameAncestors(existing, ["'self'", ...origins].join(' '))
    for (const k of Object.keys(headers)) if (k.toLowerCase() === 'x-frame-options') delete headers[k]
    removeResponseHeader(event, 'x-frame-options')
  })
})

/** 请求方式同 useApi 的服务端分支：本地 dev 走自身的 Nitro 代理（保留 Host），生产走内网地址并转发原始 Host */
async function fetchEmbedOrigins(event: H3Event, storeSlug: string, pathKey: string): Promise<string[]> {
  const config = useRuntimeConfig(event)
  const baseURL = (import.meta.dev ? getRequestURL(event).origin : '')
    || (config.apiBaseUrlServer as string)
    || (config.public.apiBaseUrl as string)
  if (!baseURL) return []

  const headers: Record<string, string> = {}
  if (storeSlug) headers['X-Store-Slug'] = storeSlug
  const host = event.node.req.headers.host
  if (!import.meta.dev && host && !/[\r\n,]/.test(host)) {
    headers['X-Forwarded-Host'] = host
    headers['Forwarded'] = `host="${host.replace(/["\\]/g, '\\$&')}"`
  }
  try {
    const res = await $fetch<{ origins?: unknown }>(
      `/v1/consumer/activities/${encodeURIComponent(pathKey)}/embed-origins`,
      { baseURL, headers, timeout: 2000 },
    )
    return sanitizeEmbedOrigins(res?.origins)
  } catch {
    return []
  }
}
