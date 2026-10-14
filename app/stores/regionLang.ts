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
// 地区 Cookie 在自动探测时也会写入，单凭它分不清是否用户亲手选的；此标记只在用户显式切换地区时写入
const REGION_PREF_COOKIE_KEY = 'user_region_pref'

export function normalizeLocale(code?: string): string {
  return (code || '').trim().replaceAll('_', '-')
}

export const useRegionLangStore = defineStore('regionLang', () => {
  const regionCookie = useCookie<string>(REGION_COOKIE_KEY, { maxAge: 60 * 60 * 24 * 365, path: '/' })
  const flagCookie = useCookie<string>(FLAG_COOKIE_KEY, { maxAge: 60 * 60 * 24 * 365, path: '/' })
  const langCookie = useCookie<string>(LANG_COOKIE_KEY, { maxAge: 60 * 60 * 24 * 365, path: '/' })
  const regionPrefCookie = useCookie<string>(REGION_PREF_COOKIE_KEY, { maxAge: 60 * 60 * 24 * 365, path: '/' })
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

  /**
   * 在可用地区中确定当前地区，优先级：
   * 用户显式选择（且仍启用）> 商城默认国家（且启用）> 已有地区 Cookie / 环境探测 > 平台默认 / 第 1 项
   */
  function resolveRegion(regions: RegionOption[]): RegionOption {
    const byCode = (code: string) => regions.find(r => r.code.toUpperCase() === code.trim().toUpperCase())
    const current = byCode(regionCookie.value || region.value)
    if (regionPrefCookie.value && current) return current
    return byCode(storeDefaultCountry.value) || current || detectDefaultRegion(regions)
  }

  function applyRegion(option: RegionOption) {
    region.value = option.code
    flag.value = option.flag
    regionCookie.value = option.code
    flagCookie.value = option.flag
  }

  function syncWithStoreCountry(defaultCountry: string) {
    storeDefaultCountry.value = defaultCountry
    if (!availableRegions.value.length) return
    const resolved = resolveRegion(availableRegions.value)
    if (resolved.code !== region.value) applyRegion(resolved)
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
        globalApi.listLanguages().catch((error: unknown) => {
          console.error('Failed to fetch platform languages', error)
          return null
        }),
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

        // 用户显式选择 > 商城默认国家 > 已有地区 / 环境探测；非法地区（后台未启用）一律重新推导
        applyRegion(resolveRegion(regItems))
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

    // 当前地区不在可用列表中，从接口列表中重新推导（自动纠正不算用户显式选择）
    applyRegion(resolveRegion(regions))
  }

  function setRegionAndLang(data: { region?: string; flag?: string; lang?: string }) {
    if (data.region) {
      region.value = data.region
      regionCookie.value = data.region
      regionPrefCookie.value = '1'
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
