export interface RegionOption {
  code: string
  name: string
  flag: string
  currency?: string
  isDefault?: boolean
}

export interface LanguageOption {
  code: string
  name: string
  flag: string
  nativeName?: string
  isDefault?: boolean
}

/**
 * 离线容灾兜底列表（仅在后端接口完全失联或网络崩溃时起效）
 * 业务上站点支持的所有可用地区与默认地区严格以后端接口 /v1/consumer/site/regions 为准
 */
export const FALLBACK_REGIONS: RegionOption[] = [
  { code: 'CN', name: '中国', flag: '🇨🇳', currency: 'CNY', isDefault: true },
  { code: 'HK', name: '中国香港', flag: '🇭🇰', currency: 'HKD' },
  { code: 'SG', name: '新加坡', flag: '🇸🇬', currency: 'SGD' },
  { code: 'US', name: '美国', flag: '🇺🇸', currency: 'USD' },
]

export const FALLBACK_LANGUAGES: LanguageOption[] = [
  { code: 'zh-CN', name: '简体中文', flag: '🇨🇳', isDefault: true },
  { code: 'en-US', name: 'English', flag: '🇺🇸' },
]

export const DEFAULT_REGIONS = FALLBACK_REGIONS
export const DEFAULT_LANGUAGES = FALLBACK_LANGUAGES

export function selectStoreLanguage(
  platformLanguages: LanguageOption[],
  storeDefaultLanguage: string,
  currentLanguage: string,
): { languages: LanguageOption[]; language: string } {
  const languages = [...platformLanguages]
  if (languages.length === 0) {
    return { languages, language: '' }
  }

  const current = languages.find(language => language.code.toLowerCase() === currentLanguage.trim().toLowerCase())
  if (current) return { languages, language: current.code }

  const storeDefault = languages.find(
    language => language.code.toLowerCase() === storeDefaultLanguage.trim().toLowerCase(),
  )
  return {
    languages,
    language: storeDefault?.code || languages.find(language => language.isDefault)?.code || languages[0]!.code,
  }
}

/**
 * 探测默认地区（严格在接口返回的可用地区列表中选择）
 * 业务原则：
 * 地区决定币种、合规与物流，绝不使用次选语言（如 en-US）猜测国家。
 * 优先级：
 * 1. 后端指定的平台默认地区（isDefault: true）
 * 2. 客户端物理时区推断（反映实际物理位置，如 Asia/Shanghai -> CN）
 * 3. 兜底返回接口可用地区列表第 1 项
 */
export function detectDefaultRegion(
  availableRegions: RegionOption[] = FALLBACK_REGIONS,
): RegionOption {
  const regions = availableRegions && availableRegions.length > 0 ? availableRegions : FALLBACK_REGIONS
  const platformDefault = regions.find(r => r.isDefault)

  // 1. 尝试物理时区推断实际地理位置
  if (import.meta.client && typeof Intl !== 'undefined') {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''
      let detectedCode = ''
      if (
        tz.includes('Shanghai') ||
        tz.includes('Beijing') ||
        tz.includes('Chongqing') ||
        tz.includes('Urumqi') ||
        tz.includes('Harbin') ||
        tz === 'PRC'
      ) {
        detectedCode = 'CN'
      } else if (tz.includes('Hong_Kong')) {
        detectedCode = 'HK'
      } else if (tz.includes('Taipei')) {
        detectedCode = 'TW'
      } else if (tz.includes('Macau') || tz.includes('Macao')) {
        detectedCode = 'MO'
      } else if (tz.includes('Singapore')) {
        detectedCode = 'SG'
      } else if (tz.includes('Tokyo')) {
        detectedCode = 'JP'
      } else if (tz.includes('Seoul')) {
        detectedCode = 'KR'
      } else if (tz.startsWith('America/')) {
        detectedCode = 'US'
      } else if (tz.includes('London')) {
        detectedCode = 'GB'
      }

      if (detectedCode) {
        const matched = regions.find(r => r.code.toUpperCase() === detectedCode)
        if (matched) return matched
      }
    } catch {}
  }

  // 2. 优先返回后端平台指定的默认地区
  if (platformDefault) return platformDefault

  // 3. 兜底返回列表第 1 项
  return regions[0]!
}

/**
 * 探测默认语言（必须优先从接口返回的可用语言列表中推断）
 * 优先级：
 * 1. 完全匹配语言列表（如 'zh-CN' === 'zh-CN'）
 * 2. 主语言前缀匹配（如 'zh-HK' 匹配到 'zh-CN'，'en-GB' 匹配到 'en-US'）
 * 3. 无法匹配时优先返回接口指定的平台默认语言（isDefault: true），否则返回第 1 个语言
 */
export function detectDefaultLanguage(
  availableLanguages: LanguageOption[] = FALLBACK_LANGUAGES,
  acceptLanguageHeader?: string,
): string {
  const languages = availableLanguages && availableLanguages.length > 0 ? availableLanguages : FALLBACK_LANGUAGES
  const platformDefault = languages.find(l => l.isDefault)?.code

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
    const exact = languages.find(item => item.code.toLowerCase() === norm)
    if (exact) return exact.code
  }

  // 2. 前缀匹配（例如 zh-TW 匹配到 zh-CN，en-GB 匹配到 en-US）
  for (const l of candidates) {
    if (!l) continue
    const prefix = l.toLowerCase().split('-')[0]
    if (prefix) {
      const prefixMatch = languages.find(item => item.code.toLowerCase().startsWith(prefix))
      if (prefixMatch) return prefixMatch.code
    }
  }

  return platformDefault || languages[0]?.code || 'zh-CN'
}

/** 把外部给的语言（如嵌入宿主页的 lang）匹配到已支持语言：先完全匹配，再按主语言前缀；匹配不上返回空串 */
export function matchLanguage(requested: string, supported: readonly string[]): string {
  const norm = requested.trim().toLowerCase().replaceAll('_', '-')
  if (!norm) return ''
  const exact = supported.find(code => code.toLowerCase() === norm)
  if (exact) return exact
  const prefix = norm.split('-')[0]
  return supported.find(code => code.toLowerCase().split('-')[0] === prefix) || ''
}
