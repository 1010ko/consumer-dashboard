import {
  FALLBACK_REGIONS,
  FALLBACK_LANGUAGES,
  DEFAULT_REGIONS,
  DEFAULT_LANGUAGES,
  detectDefaultRegion,
  detectDefaultLanguage,
  scopeLanguagesToStore,
  type RegionOption,
  type LanguageOption,
} from '~/utils/regionDetect'
import { defaultFlagMap } from '~/utils/flagMap'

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

  // 跨 SSR 与 CSR 共享的站点可用地区与语言，以接口 /v1/consumer/site/regions 为唯一真理源
  const availableRegions = useState<RegionOption[]>('site-available-regions', () => [])
  const availableLanguages = useState<LanguageOption[]>('site-available-languages', () => [])
  const platformLanguages = useState<LanguageOption[]>('platform-available-languages', () => [])
  const storeLanguageCodes = useState<string[]>('store-language-codes', () => [])
  const storeDefaultLanguage = useState<string>('store-default-language', () => '')
  const isLoaded = useState<boolean>('site-region-lang-loaded', () => false)

  const region = ref<string>(regionCookie.value || FALLBACK_REGIONS[0]!.code)
  const flag = ref<string>(flagCookie.value || FALLBACK_REGIONS[0]!.flag)
  const lang = ref<string>(normalizeLocale(langCookie.value || 'zh-CN'))

  function applyStoreLanguageScope() {
    const scoped = scopeLanguagesToStore(
      platformLanguages.value,
      storeLanguageCodes.value,
      storeDefaultLanguage.value,
      lang.value,
    )
    availableLanguages.value = scoped.languages
    if (scoped.language && scoped.language !== lang.value) {
      lang.value = scoped.language
      langCookie.value = scoped.language
    }
    return scoped.language
  }

  function syncWithStoreLanguages(codes: string[], defaultLanguage: string) {
    storeLanguageCodes.value = [...codes]
    storeDefaultLanguage.value = defaultLanguage
    return applyStoreLanguageScope()
  }

  /**
   * 从后端接口获取站点真实启用的地区与语言，并确定合法的当前地区/语言
   * 业务规则：
   * 1. 严格以后端接口 /v1/consumer/site/regions 和 /v1/consumer/site/languages 返回的启用集为准；
   * 2. 若用户本地 Cookie 记录的地区不在接口已启用的列表中（例如接口没开美国，但存了美国），强制重新纠正为接口列表中的合法默认地区；
   * 3. 若无 Cookie，在接口返回的列表中根据客户端环境（语言/时区）探测最优匹配；若环境无法匹配，优先选择接口标记的平台默认项（isDefault: true），若无则取接口第 1 项。
   */
  async function fetchAndInitRegions(acceptLangHeader?: string) {
    const globalApi = useGlobalApi()

    try {
      const [regRes, langRes] = await Promise.all([
        globalApi.listRegions().catch(() => null),
        globalApi.listLanguages().catch(() => null),
      ])

      // 1. 处理可用地区（接口为唯一真理源）
      if (regRes && regRes.items && regRes.items.length > 0) {
        const regItems: RegionOption[] = regRes.items.map(r => ({
          code: r.code,
          name: r.name,
          flag: defaultFlagMap[r.code] || '🌐',
          currency: r.currency,
          isDefault: r.isDefault,
        }))
        availableRegions.value = regItems

        // 校验当前用户地区是否在接口列表中
        const currentCode = regionCookie.value || region.value
        const matched = regItems.find(r => r.code.toUpperCase() === currentCode.toUpperCase())
        if (matched) {
          // 当前地区合法，沿用
          region.value = matched.code
          flag.value = matched.flag
          regionCookie.value = matched.code
          flagCookie.value = matched.flag
        } else {
          // 当前地区非法（例如后台根本没有配置该地区），必须从接口启用的地区中重新推导
          const detected = detectDefaultRegion(regItems)
          region.value = detected.code
          flag.value = detected.flag
          regionCookie.value = detected.code
          flagCookie.value = detected.flag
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
            name: l.nativeName || l.name,
            flag: f,
            isDefault: l.isDefault,
          }
        })
        platformLanguages.value = langItems
        availableLanguages.value = langItems

        const currentLangCode = normalizeLocale(langCookie.value || lang.value)
        const matchedLang = langItems.find(l => l.code === currentLangCode)
        if (matchedLang) {
          lang.value = matchedLang.code
          langCookie.value = matchedLang.code
        } else {
          const detectedLang = detectDefaultLanguage(langItems, acceptLangHeader)
          lang.value = detectedLang
          langCookie.value = detectedLang
        }
      } else if (!platformLanguages.value.length) {
        platformLanguages.value = [...FALLBACK_LANGUAGES]
        availableLanguages.value = [...FALLBACK_LANGUAGES]
      }
      applyStoreLanguageScope()

      isLoaded.value = true
    } catch (e) {
      console.warn('Failed to fetch site regions and languages from API, fallback to default', e)
      if (!availableRegions.value.length) availableRegions.value = [...FALLBACK_REGIONS]
      if (!platformLanguages.value.length) platformLanguages.value = [...FALLBACK_LANGUAGES]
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

    // 当前地区不在可用列表中，从接口列表中重新推导
    const corrected = detectDefaultRegion(regions)
    setRegionAndLang({
      region: corrected.code,
      flag: corrected.flag,
    })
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
    syncWithStoreLanguages,
  }
})
