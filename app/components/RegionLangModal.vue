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

const selectedRegion = ref(props.currentRegion || regionLangStore.region || 'HK')
const selectedFlag = ref(regionLangStore.flag || '🇭🇰')
const selectedLang = ref(normalizeLocale(props.currentLang || regionLangStore.lang || (locale.value as string) || 'zh-CN'))

const regions = ref<{ code: string; name: string; flag: string; currency?: string }[]>([])
const languages = ref<{ code: string; name: string; flag: string }[]>([])

const fallbackLanguages = [
  { code: 'zh-CN', name: '简体中文', flag: '🇨🇳' },
  { code: 'en-US', name: 'English', flag: '🇺🇸' },
]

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
        selectedLang.value = languages.value[0]!.code
      }
    } else {
      languages.value = fallbackLanguages
    }
  } catch {
    regions.value = [
      { code: 'HK', name: '中国香港', flag: '🇭🇰', currency: 'HKD' },
      { code: 'SG', name: '新加坡', flag: '🇸🇬', currency: 'SGD' },
      { code: 'US', name: '美国', flag: '🇺🇸', currency: 'USD' },
    ]
    languages.value = fallbackLanguages
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  await fetchGlobalData()

  // 首次访问无本地 Cookie 记录时，自动把默认第 1 个地区与语言同步更新到全局 Store
  const regionCookie = useCookie('user_region')
  if (!regionCookie.value && regions.value.length > 0) {
    const firstReg = regions.value[0]!
    const firstLang = languages.value[0]?.code || 'zh-CN'
    selectedRegion.value = firstReg.code
    selectedFlag.value = firstReg.flag
    selectedLang.value = firstLang

    regionLangStore.setRegionAndLang({
      region: firstReg.code,
      flag: firstReg.flag,
      lang: firstLang,
    })
  }
})

const selectRegion = (r: { code: string; flag: string }) => {
  selectedRegion.value = r.code
  selectedFlag.value = r.flag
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
