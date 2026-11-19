import { defineEventHandler, proxyRequest } from 'h3'

/**
 * 直连本容器（不经 traefik）时，浏览器同源发的 /v1/**（及单点登录的 /oidc/**）转给 apiBaseUrlServer（内网 traefik）。
 *
 * 线上是「域名 → traefik：/v1 给 BFF，其余给前端」，/v1 在 traefik 就被分走，到不了这里；
 * 但直接访问容器端口（如 e2e 平台按 http://<机器>:5005 测）时没有 traefik 在前面，
 * /v1 落到 Nitro 自己身上必然 404，页面拿不到任何数据。
 *
 * 原始 Host 的传法与 useApi 的生产 SSR 分支一致（X-Forwarded-Host + Forwarded）；
 * 浏览器自带的这两个头不可信，一律用连接上的 Host 覆盖，与 traefik 的做法相同。
 */
export default defineEventHandler((event) => {
  if (import.meta.dev || !(event.path.startsWith('/v1/') || event.path.startsWith('/oidc/'))) return
  const base = String(useRuntimeConfig(event).apiBaseUrlServer || '').replace(/\/+$/, '')
  if (!base) return
  const host = event.node.req.headers.host
  const headers: Record<string, string> = { 'x-forwarded-host': '', forwarded: '' }
  if (host && !/[\r\n,]/.test(host)) {
    headers['x-forwarded-host'] = host
    headers.forwarded = `host="${host.replace(/["\\]/g, '\\$&')}"`
  }
  return proxyRequest(event, `${base}${event.path}`, { headers })
})
