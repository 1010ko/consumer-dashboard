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
  if (!code) return DEFAULT_LANGUAGES[0]?.code || 'en-US'
  const normalized = code.trim().toLowerCase().replace('_', '-')
  // 仅将不带地区后缀的 zh / zh-cn / zh-hans 映射为 zh-CN，
  // zh-TW / zh-HK 等繁体地区变体应原样保留，不能归并到 zh-CN
  if (normalized === 'zh' || normalized === 'zh-cn' || normalized === 'zh-hans' || normalized === 'cn') {
    return 'zh-CN'
  }
  if (normalized === 'zh-tw' || normalized === 'zh-hant-tw' || normalized === 'tw') {
    return 'zh-TW'
  }
  if (normalized === 'zh-hk' || normalized === 'zh-hant-hk' || normalized === 'hk' || normalized === 'zh-hant') {
    return 'zh-TW'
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

  const defaultRegion = DEFAULT_REGIONS[0] || { code: 'US', flag: '🇺🇸' }
  const defaultLang = DEFAULT_LANGUAGES[0]?.code || 'en-US'

  let initialRegion = regionCookie.value
  let initialFlag = flagCookie.value
  let initialLang = langCookie.value

  // 策略 A：首次访问若无 Cookie，统一默认使用系统配置的默认地区与语言（US / en-US）
  if (!initialRegion) {
    initialRegion = defaultRegion.code
    initialFlag = defaultRegion.flag
    initialLang = defaultLang

    // 持久化到 cookie，确保后续接口与页面直接沿用
    regionCookie.value = initialRegion
    flagCookie.value = initialFlag
    langCookie.value = initialLang
  }

  const region = ref<string>(initialRegion || defaultRegion.code)
  const flag = ref<string>(initialFlag || defaultRegion.flag)
  const lang = ref<string>(normalizeLocale(initialLang || defaultLang))

  // 客户端挂载时二次核对（策略 A 下默认保持英文，不随浏览器系统语言自动变中文）
  function ensureClientDetected() {
    // 首次访问若仍无 Cookie，直接确保赋默认值
    if (!regionCookie.value && import.meta.client) {
      setRegionAndLang({
        region: defaultRegion.code,
        flag: defaultRegion.flag,
        lang: defaultLang,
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
