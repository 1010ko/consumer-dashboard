import {
  FALLBACK_REGIONS,
  detectDefaultRegion,
  detectDefaultLanguage,
  matchLanguage,
  selectStoreLanguage,
  type RegionOption,
  type LanguageOption,
} from '~/utils/regionDetect'
import { defaultFlagMap } from '~/utils/flagMap'

const REGION_COOKIE_KEY = 'user_region'
const FLAG_COOKIE_KEY = 'user_flag'
const LANG_COOKIE_KEY = 'user_lang'

export function normalizeLocale(code?: string): string {
  return (code || '').trim().replaceAll('_', '-')
}

export const useRegionLangStore = defineStore('regionLang', () => {
  const regionCookie = useCookie<string>(REGION_COOKIE_KEY, { maxAge: 60 * 60 * 24 * 365, path: '/' })
  const flagCookie = useCookie<string>(FLAG_COOKIE_KEY, { maxAge: 60 * 60 * 24 * 365, path: '/' })
  const langCookie = useCookie<string>(LANG_COOKIE_KEY, { maxAge: 60 * 60 * 24 * 365, path: '/' })
  const hasLanguagePreference = ref(Boolean(langCookie.value))

  // 跨 SSR 与 CSR 共享的站点可用地区与语言，以接口 /v1/consumer/site/regions 为唯一真理源
  const availableRegions = useState<RegionOption[]>('site-available-regions', () => [])
  const availableLanguages = useState<LanguageOption[]>('site-available-languages', () => [])
  const platformLanguages = useState<LanguageOption[]>('platform-available-languages', () => [])
  const storeDefaultLanguage = useState<string>('store-default-language', () => '')
  const storeDefaultCountry = useState<string>('store-default-country', () => '')
  const languageLoadFailed = useState<boolean>('site-language-load-failed', () => false)
  const isLoaded = useState<boolean>('site-region-lang-loaded', () => false)

  const region = ref<string>(regionCookie.value || FALLBACK_REGIONS[0]!.code)
  const flag = ref<string>(flagCookie.value || FALLBACK_REGIONS[0]!.flag)
  const lang = ref<string>(normalizeLocale(langCookie.value))

  function applyStoreLanguageScope() {
    const scoped = selectStoreLanguage(
      platformLanguages.value,
      storeDefaultLanguage.value,
      hasLanguagePreference.value ? lang.value : '',
    )
    availableLanguages.value = scoped.languages
    if (scoped.language && scoped.language !== lang.value) {
      lang.value = scoped.language
      langCookie.value = scoped.language
    }
    return scoped.language
  }

  function syncWithStoreLanguage(defaultLanguage: string) {
    storeDefaultLanguage.value = defaultLanguage
    return applyStoreLanguageScope()
  }

  /**
   * 嵌入模式（活动页被企业官网 iframe 嵌入）按宿主语言显示：只接受平台启用且有语言包的语言，
   * 只在内存里设偏好、不写 cookie（跨站 iframe 里 cookie 读写不了）；匹配不上不动，回退商城默认。
   */
  function applyEmbedLanguage(requested: string, bundled: readonly string[]) {
    const enabled = platformLanguages.value.map(l => l.code)
    const supported = enabled.length ? enabled.filter(code => bundled.includes(code)) : bundled
    const code = matchLanguage(requested, supported)
    if (!code) return
    lang.value = code
    hasLanguagePreference.value = true
  }

  function syncWithStoreCountry(defaultCountry: string) {
    if (!defaultCountry) return
    storeDefaultCountry.value = defaultCountry
    const upper = defaultCountry.toUpperCase()
    region.value = upper
    flag.value = defaultFlagMap[upper] || '🌐'
    regionCookie.value = upper
    flagCookie.value = flag.value
  }

  /**
   * 从后端接口获取站点真实启用的地区站点与语言
   * 业务规则：
   * 1. 严格以后端接口 /v1/consumer/site/regions 和 /v1/consumer/site/languages 返回的启用集为准；
   * 2. 当前站点所属地区由当前商城上下文决定，各地区项包含对应商城的独立访问地址（canonicalBaseUrl）用于跨站点跳转；
   */
  async function fetchAndInitRegions(acceptLangHeader?: string) {
    const globalApi = useGlobalApi()

    try {
      const [regRes, langRes] = await Promise.all([
        globalApi.listRegions().catch(() => null),
        globalApi.listLanguages().catch((error: unknown) => {
          console.error('Failed to fetch platform languages', error)
          return null
        }),
      ])

      // 1. 处理可用地区站点（包含 storeId, canonicalBaseUrl, currency）
      if (regRes && regRes.items && regRes.items.length > 0) {
        const regItems: RegionOption[] = regRes.items.map(r => ({
          code: r.code,
          name: r.name,
          flag: defaultFlagMap[r.code] || '🌐',
          currency: r.currency,
          dialCode: r.dialCode,
          storeId: r.storeId,
          canonicalBaseUrl: r.canonicalBaseUrl,
        }))
        availableRegions.value = regItems

        // 若当前已有商城默认国家，直接同步；否则使用第 1 项或已有值
        if (storeDefaultCountry.value) {
          syncWithStoreCountry(storeDefaultCountry.value)
        } else if (!region.value && regItems[0]) {
          syncWithStoreCountry(regItems[0].code)
        }
      } else if (!availableRegions.value.length) {
        availableRegions.value = [...FALLBACK_REGIONS]
      }

      // 2. 处理可用语言（接口为唯一真理源）
      if (langRes && langRes.items && langRes.items.length > 0) {
        const langItems: LanguageOption[] = langRes.items.map(l => {
          const normCode = normalizeLocale(l.code)
          const f = defaultFlagMap[normCode.slice(-2).toUpperCase()] || (normCode.startsWith('zh') ? '🇨🇳' : '🇺🇸')
          return {
            code: normCode,
            name: l.nativeName,
            nativeName: l.nativeName,
            flag: f,
            isDefault: l.isDefault,
          }
        })
        platformLanguages.value = langItems
        availableLanguages.value = langItems
        languageLoadFailed.value = false

        const currentLangCode = normalizeLocale(langCookie.value || '')
        const matchedLang = langItems.find(l => l.code.toLowerCase() === currentLangCode.toLowerCase())
        if (matchedLang) {
          lang.value = matchedLang.code
          langCookie.value = matchedLang.code
        } else {
          const detectedLang = selectStoreLanguage(
            langItems, storeDefaultLanguage.value, '',
          ).language || detectDefaultLanguage(langItems, acceptLangHeader)
          lang.value = detectedLang
          langCookie.value = detectedLang
        }
      } else {
        languageLoadFailed.value = true
        platformLanguages.value = []
        availableLanguages.value = []
        console.error('Platform language catalog is unavailable or empty')
      }
      applyStoreLanguageScope()

      isLoaded.value = !languageLoadFailed.value
    } catch (e) {
      console.warn('Failed to fetch site regions and languages from API, fallback to default', e)
      if (!availableRegions.value.length) availableRegions.value = [...FALLBACK_REGIONS]
      languageLoadFailed.value = true
      platformLanguages.value = []
      applyStoreLanguageScope()
    }
  }

  // 客户端挂载时二次核对
  async function ensureClientDetected() {
    if (!isLoaded.value || !availableRegions.value.length) {
      await fetchAndInitRegions()
    } else {
      // 已有接口列表，校核当前 region 是否在列表中
      syncWithAvailableRegions(availableRegions.value)
    }
  }

  function syncWithAvailableRegions(regions: RegionOption[]) {
    if (!regions || regions.length === 0) return

    const exists = regions.find(r => r.code.toUpperCase() === region.value.toUpperCase())
    if (exists) {
      if (flag.value !== exists.flag) {
        flag.value = exists.flag
        flagCookie.value = exists.flag
      }
      return
    }

    if (storeDefaultCountry.value) {
      syncWithStoreCountry(storeDefaultCountry.value)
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
      const selected = availableLanguages.value.find(language =>
        language.code.toLowerCase() === normalized.toLowerCase(),
      )
      if (!selected) {
        console.error('Requested language is not enabled by the platform', normalized)
        return
      }
      lang.value = selected.code
      langCookie.value = selected.code
      hasLanguagePreference.value = true
    }
  }

  const currentLangLabel = computed(() => {
    const found = availableLanguages.value.find(l => l.code === lang.value)
    if (found) return found.nativeName || found.name
    if (lang.value === 'en-US') return 'English'
    if (lang.value === 'zh-TW') return '繁體中文'
    if (lang.value.startsWith('zh')) return '简体中文'
    return lang.value
  })

  const currentLangShortLabel = computed(() => {
    if (lang.value === 'en-US') return 'EN'
    if (lang.value === 'zh-TW') return '繁中'
    if (lang.value.startsWith('zh')) return '中文'
    const found = availableLanguages.value.find(l => l.code === lang.value)
    return found ? (found.nativeName || found.name) : lang.value
  })

  return {
    region,
    flag,
    lang,
    availableRegions,
    availableLanguages,
    isLoaded,
    currentLangLabel,
    currentLangShortLabel,
    fetchAndInitRegions,
    setRegionAndLang,
    ensureClientDetected,
    syncWithAvailableRegions,
    syncWithStoreLanguage,
    syncWithStoreCountry,
    applyEmbedLanguage,
    languageLoadFailed,
  }
})
