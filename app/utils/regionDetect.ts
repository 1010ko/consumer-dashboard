export interface RegionOption {
  code: string
  name: string
  flag: string
  currency?: string
}

export interface LanguageOption {
  code: string
  name: string
  flag: string
}

export const DEFAULT_REGIONS: RegionOption[] = [
  { code: 'US', name: '美国', flag: '🇺🇸', currency: 'USD' },
  { code: 'HK', name: '中国香港', flag: '🇭🇰', currency: 'HKD' },
  { code: 'SG', name: '新加坡', flag: '🇸🇬', currency: 'SGD' },
]

export const DEFAULT_LANGUAGES: LanguageOption[] = [
  { code: 'en-US', name: 'English', flag: '🇺🇸' },
  { code: 'zh-CN', name: '简体中文', flag: '🇨🇳' },
  { code: 'zh-TW', name: '繁體中文', flag: '🇹🇼' },
]

/**
 * 探测默认地区
 * 优先级：
 * 1. 客户端 navigator.languages / navigator.language 中的地区代码（如 zh-CN -> CN, en-US -> US, zh-HK -> HK）
 * 2. 客户端时区推断（如 Asia/Hong_Kong -> HK, Asia/Shanghai -> CN, America/* -> US）
 * 3. 服务端 Accept-Language 请求头分析
 * 4. 无法匹配时默认返回业务地区列表第 1 个（HK）
 */
export function detectDefaultRegion(
  availableRegions: RegionOption[] = DEFAULT_REGIONS,
  acceptLanguageHeader?: string,
): RegionOption {
  if (!availableRegions.length) {
    return DEFAULT_REGIONS[0]!
  }

  const candidateCodes: string[] = []

  // 1. 客户端环境：通过 navigator.languages / navigator.language / Intl 时区
  if (import.meta.client && typeof navigator !== 'undefined') {
    const navLangs = navigator.languages?.length ? Array.from(navigator.languages) : [navigator.language || '']
    for (const l of navLangs) {
      if (!l) continue
      try {
        if (typeof Intl !== 'undefined' && Intl.Locale) {
          const loc = new Intl.Locale(l)
          if (loc.region) candidateCodes.push(loc.region.toUpperCase())
        }
      } catch {}
      if (l.includes('-')) {
        const part = l.split('-').pop()?.toUpperCase()
        if (part && part.length === 2) candidateCodes.push(part)
      }
    }

    try {
      if (typeof Intl !== 'undefined') {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''
        if (tz.includes('Hong_Kong')) candidateCodes.push('HK')
        else if (tz.includes('Shanghai') || tz.includes('Beijing') || tz.includes('Urumqi')) candidateCodes.push('CN')
        else if (tz.includes('Singapore')) candidateCodes.push('SG')
        else if (tz.includes('Tokyo')) candidateCodes.push('JP')
        else if (tz.includes('Seoul')) candidateCodes.push('KR')
        else if (tz.includes('Taipei')) candidateCodes.push('TW')
        else if (tz.startsWith('America/')) candidateCodes.push('US')
        else if (tz.includes('London')) candidateCodes.push('GB')
      }
    } catch {}
  } else if (acceptLanguageHeader) {
    // 2. 服务端 SSR：解析 Accept-Language 请求头（如 "zh-CN,zh;q=0.9,en-US;q=0.8"）
    const parts = acceptLanguageHeader.split(',').map(s => s.split(';')[0]?.trim()).filter(Boolean) as string[]
    for (const p of parts) {
      if (p.includes('-')) {
        const reg = p.split('-').pop()?.toUpperCase()
        if (reg && reg.length === 2) candidateCodes.push(reg)
      }
    }
  }

  for (const code of candidateCodes) {
    const found = availableRegions.find(r => r.code.toUpperCase() === code)
    if (found) return found
  }

  return availableRegions[0]!
}

/**
 * 探测默认语言
 * 优先级：
 * 1. 完全匹配语言列表（如 'zh-CN' === 'zh-CN'）
 * 2. 主语言前缀匹配（如 'zh-HK' 匹配到 'zh-CN'，'en-GB' 匹配到 'en-US'）
 * 3. 无法匹配时默认返回第 1 个语言（zh-CN）
 */
export function detectDefaultLanguage(
  availableLanguages: LanguageOption[] = DEFAULT_LANGUAGES,
  acceptLanguageHeader?: string,
): string {
  const defaultLang = availableLanguages[0]?.code || 'en-US'
  if (!availableLanguages.length) return defaultLang

  const candidates: string[] = []
  if (import.meta.client && typeof navigator !== 'undefined') {
    if (navigator.languages?.length) {
      candidates.push(...navigator.languages)
    } else if (navigator.language) {
      candidates.push(navigator.language)
    }
  } else if (acceptLanguageHeader) {
    const parts = acceptLanguageHeader.split(',').map(s => s.split(';')[0]?.trim()).filter(Boolean) as string[]
    candidates.push(...parts)
  }

  // 1. 完全匹配
  for (const l of candidates) {
    if (!l) continue
    const norm = l.trim().toLowerCase().replace('_', '-')
    const exact = availableLanguages.find(item => item.code.toLowerCase() === norm)
    if (exact) return exact.code
  }

  // 2. 前缀匹配（例如 zh-TW 匹配到 zh-CN，en-GB 匹配到 en-US）
  for (const l of candidates) {
    if (!l) continue
    const prefix = l.toLowerCase().split('-')[0]
    if (prefix) {
      const prefixMatch = availableLanguages.find(item => item.code.toLowerCase().startsWith(prefix))
      if (prefixMatch) return prefixMatch.code
    }
  }

  return defaultLang
}
