const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const

export interface AdLandingTouch {
  landingPath?: string
  utmSource?: string
  utmMedium?: string
  utmCampaign?: string
  utmContent?: string
  utmTerm?: string
}

/**
 * 短链（/go/{code}）跳转到落地页时的地址：UTM 以链接配置为准；访问短链时带来的其余参数（投放平台追加的
 * fbclid / gclid / ttclid 等点击 ID）原样带到落地页，浏览器像素才能据此记录点击。
 */
export function adLandingTarget(touch: AdLandingTouch, incoming: Record<string, unknown>): { path: string, query: Record<string, string> } {
  const query: Record<string, string> = {}
  for (const [k, v] of Object.entries(incoming)) {
    if (typeof v === 'string' && v && !(UTM_KEYS as readonly string[]).includes(k)) query[k] = v
  }
  const utm = [touch.utmSource, touch.utmMedium, touch.utmCampaign, touch.utmContent, touch.utmTerm]
  UTM_KEYS.forEach((k, i) => {
    if (utm[i]) query[k] = String(utm[i])
  })
  const [path, search = ''] = String(touch.landingPath || '/').split('?')
  for (const [k, v] of new URLSearchParams(search)) query[k] = v
  return { path: path || '/', query }
}
