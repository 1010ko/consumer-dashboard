import { defineStore } from 'pinia'

const REGION_COOKIE_KEY = 'user_region'
const FLAG_COOKIE_KEY = 'user_flag'
const LANG_COOKIE_KEY = 'user_lang'

export const useRegionLangStore = defineStore('regionLang', () => {
  const regionCookie = useCookie<string>(REGION_COOKIE_KEY, { maxAge: 60 * 60 * 24 * 365, path: '/' })
  const flagCookie = useCookie<string>(FLAG_COOKIE_KEY, { maxAge: 60 * 60 * 24 * 365, path: '/' })
  const langCookie = useCookie<string>(LANG_COOKIE_KEY, { maxAge: 60 * 60 * 24 * 365, path: '/' })

  const region = ref<string>(regionCookie.value || 'HK')
  const flag = ref<string>(flagCookie.value || '🇭🇰')
  const lang = ref<string>(langCookie.value || 'ZH')

  function setRegionAndLang(data: { region: string; flag: string; lang: string }) {
    if (data.region) {
      region.value = data.region
      regionCookie.value = data.region
    }
    if (data.flag) {
      flag.value = data.flag
      flagCookie.value = data.flag
    }
    if (data.lang) {
      lang.value = data.lang
      langCookie.value = data.lang
    }
  }

  return {
    region,
    flag,
    lang,
    setRegionAndLang,
  }
})
