<template>
  <UModal v-model:open="isOpen" :title="$t('modal.regionLangTitle')" :ui="{ content: 'max-w-lg' }">
    <template #body>
      <div class="tabs mb-4 w-full">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          class="tab flex-1"
          :class="{ 'tab--active': activeTab === tab.key }"
          @click="activeTab = tab.key"
        >
          {{ tab.label }}
        </button>
      </div>

      <div v-if="loading" class="grid grid-cols-2 gap-2 min-[420px]:grid-cols-3">
        <div v-for="n in 6" :key="n" class="skeleton h-20" />
      </div>

      <!-- Region -->
      <div v-else-if="activeTab === 'region'">
        <div v-if="regions.length" class="grid grid-cols-2 gap-2 min-[420px]:grid-cols-3">
          <button
            v-for="r in regions"
            :key="r.code"
            class="flex flex-col items-center gap-1.5 rounded-xl p-3 ring-1 ring-inset transition-colors"
            :class="selectedRegion === r.code ? 'bg-accent-16 ring-accent-56' : 'bg-n4 ring-n8 hover:bg-n8'"
            @click="selectRegion(r)"
          >
            <span class="text-2xl leading-none">{{ r.flag }}</span>
            <span class="text-xs font-bold tracking-tight" :class="selectedRegion === r.code ? 'text-accent' : 'text-white'">{{ r.name }}</span>
            <span v-if="r.currency" class="text-[10px] font-semibold text-n56">{{ r.currency }}</span>
          </button>
        </div>
        <div v-else class="py-10 text-center text-sm font-semibold text-n56">{{ $t('modal.noRegions') }}</div>
      </div>

      <!-- Language -->
      <div v-else class="flex flex-col gap-2">
        <template v-if="languages.length">
          <button
            v-for="lang in languages"
            :key="lang.code"
            class="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left ring-1 ring-inset transition-colors"
            :class="selectedLang === lang.code ? 'bg-accent-16 ring-accent-56' : 'bg-n4 ring-n8 hover:bg-n8'"
            @click="selectedLang = lang.code"
          >
            <span class="text-xl leading-none">{{ lang.flag }}</span>
            <span class="flex-1 text-sm font-bold" :class="selectedLang === lang.code ? 'text-accent' : 'text-white'">{{ lang.name }}</span>
            <span class="badge badge--neutral">{{ lang.code }}</span>
          </button>
        </template>
        <div v-else class="py-10 text-center text-sm font-semibold text-n56">{{ $t('modal.noLanguages') }}</div>
      </div>
    </template>

    <template #footer>
      <button class="btn btn--tonal btn--md flex-1" @click="isOpen = false">{{ $t('common.cancel') }}</button>
      <button class="btn btn--filled btn--md flex-1" @click="confirm">{{ $t('common.confirm') }}</button>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import { defaultFlagMap } from '~/utils/flagMap'
import { normalizeLocale } from '~/stores/regionLang'

const props = defineProps<{
  currentRegion?: string
  currentLang?: string
}>()

const emit = defineEmits<{
  close: []
  confirm: [data: { region: string; flag: string; lang: string }]
}>()

const { t, locale, setLocale } = useI18n()
const globalApi = useGlobalApi()
const regionLangStore = useRegionLangStore()

// Control open state
const isOpen = ref(true)
watch(isOpen, (val) => {
  if (!val) emit('close')
})

const activeTab = ref('region')
const loading = ref(true)

const tabs = computed(() => [
  { key: 'region', label: t('modal.regionTab') },
  { key: 'language', label: t('modal.langTab') },
])

const selectedRegion = ref(props.currentRegion || regionLangStore.region || DEFAULT_REGIONS[0]?.code || 'US')
const selectedFlag = ref(regionLangStore.flag || DEFAULT_REGIONS[0]?.flag || '🇺🇸')
const selectedLang = ref(normalizeLocale(props.currentLang || regionLangStore.lang || (locale.value as string) || 'zh-CN'))

const regions = ref<{ code: string; name: string; flag: string; currency?: string }[]>([])
const languages = ref<{ code: string; name: string; flag: string }[]>([])

const fallbackLanguages = [
  { code: 'zh-CN', name: '简体中文', flag: '🇨🇳' },
  { code: 'zh-TW', name: '繁體中文', flag: '🇹🇼' },
  { code: 'en-US', name: 'English', flag: '🇺🇸' },
]

// 地区代码到语言偏好列表的映射（按优先级尝试匹配当前系统可用 languages）
const REGION_LANGUAGE_MAP: Record<string, string[]> = {
  // 大中华区
  CN: ['zh-CN', 'zh-Hans', 'zh'],
  TW: ['zh-TW', 'zh-HK', 'zh-Hant'],
  HK: ['zh-HK', 'zh-TW', 'zh-Hant'],
  MO: ['zh-MO', 'zh-HK', 'zh-TW', 'zh-Hant'],

  // 英语系国家与地区及常用英文环境
  US: ['en-US', 'en'],
  GB: ['en-GB', 'en-US', 'en'],
  UK: ['en-GB', 'en-US', 'en'],
  CA: ['en-CA', 'en-US', 'en', 'fr-CA', 'fr'],
  AU: ['en-AU', 'en-US', 'en'],
  NZ: ['en-NZ', 'en-US', 'en'],
  SG: ['en-US', 'en', 'zh-CN'],
  IE: ['en-IE', 'en-US', 'en'],
  PH: ['fil-PH', 'tl-PH', 'en-US', 'en'],
  MY: ['ms-MY', 'ms', 'en-US', 'zh-CN'],
  IN: ['hi-IN', 'en-US', 'en'],
  ZA: ['en-ZA', 'en-US', 'en'],

  // 亚洲主要国家
  JP: ['ja-JP', 'ja'],
  KR: ['ko-KR', 'ko'],
  VN: ['vi-VN', 'vi'],
  TH: ['th-TH', 'th'],
  ID: ['id-ID', 'id'],

  // 欧洲主要国家
  DE: ['de-DE', 'de'],
  FR: ['fr-FR', 'fr'],
  ES: ['es-ES', 'es'],
  IT: ['it-IT', 'it'],
  PT: ['pt-PT', 'pt'],
  RU: ['ru-RU', 'ru'],
  NL: ['nl-NL', 'nl'],
  PL: ['pl-PL', 'pl'],
  TR: ['tr-TR', 'tr'],

  // 美洲
  BR: ['pt-BR', 'pt'],
  MX: ['es-MX', 'es'],
  AR: ['es-AR', 'es'],
  CL: ['es-CL', 'es'],
  CO: ['es-CO', 'es'],

  // 中东
  AE: ['ar-AE', 'ar', 'en-US'],
  SA: ['ar-SA', 'ar', 'en-US'],
}

/**
 * 根据地区匹配最适语言：
 * 1. 优先偏好映射匹配已启用语言；
 * 2. 规则推导匹配：语言后缀匹配地区（如 xx-TW 匹配 TW）；
 * 3. 若无对应语言则显示英文（en-US 或任意 en 开头语言）；
 * 4. 防御兜底返回列表第 1 项。
 */
function getLangForRegion(regionCode: string): string {
  if (!languages.value || languages.value.length === 0) {
    return 'en-US'
  }

  const upperRegion = (regionCode || '').trim().toUpperCase()

  // 1. 优先偏好映射匹配
  const preferredList = REGION_LANGUAGE_MAP[upperRegion]
  if (preferredList) {
    for (const pref of preferredList) {
      const match = languages.value.find(
        l => l.code.toLowerCase() === pref.toLowerCase()
      )
      if (match) return match.code
    }
  }

  // 2. 规则推导匹配：例如以 -TW / _TW 结尾等
  const suffixMatch = languages.value.find(l => {
    const parts = l.code.split(/[-_]/)
    return parts.length > 1 && parts[parts.length - 1].toUpperCase() === upperRegion
  })
  if (suffixMatch) return suffixMatch.code

  // 3. 如果没有对应语言就显示英文
  const englishMatch = languages.value.find(
    l => l.code.toLowerCase() === 'en-us' || l.code.toLowerCase().startsWith('en')
  )
  if (englishMatch) return englishMatch.code

  // 4. 防御兜底
  return languages.value[0]?.code || 'en-US'
}

async function fetchGlobalData() {
  loading.value = true
  try {
    const [regRes, langRes] = await Promise.all([
      globalApi.listRegions().catch(() => null),
      globalApi.listLanguages().catch(() => null),
    ])

    if (regRes && regRes.items && regRes.items.length > 0) {
      regions.value = regRes.items.map(r => ({
        code: r.code,
        name: r.name,
        flag: defaultFlagMap[r.code] || '🌐',
        currency: r.currency,
      }))
      const matchedRegion = regions.value.find(r => r.code === selectedRegion.value)
      if (matchedRegion) {
        selectedRegion.value = matchedRegion.code
        selectedFlag.value = matchedRegion.flag
      } else {
        selectedRegion.value = regions.value[0]!.code
        selectedFlag.value = regions.value[0]!.flag
      }
    } else {
      regions.value = [
        { code: 'HK', name: '中国香港', flag: '🇭🇰', currency: 'HKD' },
        { code: 'SG', name: '新加坡', flag: '🇸🇬', currency: 'SGD' },
        { code: 'US', name: '美国', flag: '🇺🇸', currency: 'USD' },
      ]
    }

    if (langRes && langRes.items && langRes.items.length > 0) {
      languages.value = langRes.items.map(l => {
        const normCode = normalizeLocale(l.code)
        const flag = defaultFlagMap[normCode.slice(-2).toUpperCase()] || (normCode.startsWith('zh') ? '🇨🇳' : '🇺🇸')
        return {
          code: normCode,
          name: l.nativeName || l.name,
          flag,
        }
      })
      const matchedLang = languages.value.find(l => l.code === selectedLang.value)
      if (matchedLang) {
        selectedLang.value = matchedLang.code
      } else {
        selectedLang.value = getLangForRegion(selectedRegion.value)
      }
    } else {
      languages.value = fallbackLanguages
      const matchedLang = languages.value.find(l => l.code === selectedLang.value)
      if (!matchedLang) {
        selectedLang.value = getLangForRegion(selectedRegion.value)
      }
    }
  } catch {
    regions.value = [
      { code: 'HK', name: '中国香港', flag: '🇭🇰', currency: 'HKD' },
      { code: 'SG', name: '新加坡', flag: '🇸🇬', currency: 'SGD' },
      { code: 'US', name: '美国', flag: '🇺🇸', currency: 'USD' },
    ]
    languages.value = fallbackLanguages
    const matchedLang = languages.value.find(l => l.code === selectedLang.value)
    if (!matchedLang) {
      selectedLang.value = getLangForRegion(selectedRegion.value)
    }
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  await fetchGlobalData()
})

const selectRegion = (r: { code: string; flag: string }) => {
  selectedRegion.value = r.code
  selectedFlag.value = r.flag
  // 选相应的地区，修改对应的语言，如果没有对应语言就显示英文
  selectedLang.value = getLangForRegion(r.code)
}

const confirm = async () => {
  const normLang = normalizeLocale(selectedLang.value)
  regionLangStore.setRegionAndLang({
    region: selectedRegion.value,
    flag: selectedFlag.value,
    lang: normLang,
  })

  // 切换 Nuxt i18n 语言
  try {
    await setLocale(normLang as any)
  } catch (e) {
    console.error('Failed to switch locale', e)
  }

  emit('confirm', {
    region: selectedRegion.value,
    flag: selectedFlag.value,
    lang: normLang,
  })
}
</script>
