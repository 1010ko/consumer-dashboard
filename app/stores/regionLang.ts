import { defineStore } from 'pinia'
import {
  DEFAULT_REGIONS,
  DEFAULT_LANGUAGES,
  detectDefaultRegion,
  detectDefaultLanguage,
} from '~/utils/regionDetect'

const REGION_COOKIE_KEY = 'user_region'
const FLAG_COOKIE_KEY = 'user_flag'
const LANG_COOKIE_KEY = 'user_lang'

export function normalizeLocale(code?: string): string {
  if (!code) return 'zh-CN'
  const normalized = code.trim().toLowerCase().replace('_', '-')
  // 仅将不带地区后缀的 zh / zh-cn / zh-hans 映射为 zh-CN，
  // zh-TW / zh-HK 等繁体地区变体应原样保留，不能归并到 zh-CN
  if (normalized === 'zh' || normalized === 'zh-cn' || normalized === 'zh-hans' || normalized === 'cn') {
    return 'zh-CN'
  }
  if (normalized === 'zh-tw' || normalized === 'zh-hant-tw') {
    return 'zh-TW'
  }
  if (normalized === 'zh-hk' || normalized === 'zh-hant-hk') {
    return 'zh-HK'
  }
  if (normalized.startsWith('en') || normalized === 'us') {
    return 'en-US'
  }
  return code
}

export const useRegionLangStore = defineStore('regionLang', () => {
  const regionCookie = useCookie<string>(REGION_COOKIE_KEY, { maxAge: 60 * 60 * 24 * 365, path: '/' })
  const flagCookie = useCookie<string>(FLAG_COOKIE_KEY, { maxAge: 60 * 60 * 24 * 365, path: '/' })
  const langCookie = useCookie<string>(LANG_COOKIE_KEY, { maxAge: 60 * 60 * 24 * 365, path: '/' })

  let initialRegion = regionCookie.value
  let initialFlag = flagCookie.value
  let initialLang = langCookie.value

  // 首次访问若无 Cookie，第一时间通过环境（服务端 Accept-Language 或客户端 navigator/时区）探测
  if (!initialRegion) {
    let acceptLangHeader = ''
    if (import.meta.server) {
      try {
        const reqHeaders = useRequestHeaders(['accept-language'])
        acceptLangHeader = reqHeaders?.['accept-language'] || ''
      } catch {}
    }
    const detectedReg = detectDefaultRegion(DEFAULT_REGIONS, acceptLangHeader)
    const detectedLang = detectDefaultLanguage(DEFAULT_LANGUAGES, acceptLangHeader)
    initialRegion = detectedReg.code
    initialFlag = detectedReg.flag
    initialLang = detectedLang

    // 持久化到 cookie，确保后续接口与页面直接沿用
    regionCookie.value = initialRegion
    flagCookie.value = initialFlag
    langCookie.value = initialLang
  }

  const region = ref<string>(initialRegion || 'HK')
  const flag = ref<string>(initialFlag || '🇭🇰')
  const lang = ref<string>(normalizeLocale(initialLang || 'zh-CN'))

  // 客户端挂载时二次核对（利用浏览器端精准的时区与 navigator.languages 再次确认）
  function ensureClientDetected() {
    if (!regionCookie.value && import.meta.client) {
      const detectedReg = detectDefaultRegion(DEFAULT_REGIONS)
      const detectedLang = detectDefaultLanguage(DEFAULT_LANGUAGES)
      setRegionAndLang({
        region: detectedReg.code,
        flag: detectedReg.flag,
        lang: detectedLang,
      })
    }
  }

  function setRegionAndLang(data: { region?: string; flag?: string; lang?: string }) {
    if (data.region) {
      region.value = data.region
      regionCookie.value = data.region
    }
    if (data.flag) {
      flag.value = data.flag
      flagCookie.value = data.flag
    }
    if (data.lang) {
      const normalized = normalizeLocale(data.lang)
      lang.value = normalized
      langCookie.value = normalized
    }
  }

  return {
    region,
    flag,
    lang,
    setRegionAndLang,
    ensureClientDetected,
  }
})
