<template>
  <UModal
    v-model:open="isOpen"
    :ui="{
      content: 'max-w-lg',
    }"
  >
    <template #header>
      <div class="flex items-center justify-between w-full">
        <h3 class="text-base font-bold text-white flex items-center gap-2">
          <UIcon name="i-heroicons-globe-alt" class="w-5 h-5 text-[#ffd700]" />
          选择地区与语言
        </h3>
        <button
          class="w-7 h-7 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/15 transition-all cursor-pointer"
          @click="isOpen = false"
        >
          <UIcon name="i-heroicons-x-mark" class="w-4 h-4" />
        </button>
      </div>
    </template>
    <!-- Body: Tab switcher + content -->
    <template #body>
      <!-- Tab switcher -->
      <div class="flex gap-3 p-5 border-b border-white/8">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          :class="[
            'flex-1 px-5 py-3 rounded-xl text-sm font-semibold border transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer',
            activeTab === tab.key
              ? 'bg-gold-400/15 border-gold-400/50 text-gold-400'
              : 'bg-white/5 border-white/10 text-white/55 hover:bg-white/8 hover:text-white',
          ]"
          @click="activeTab = tab.key"
        >
          <span>{{ tab.icon }}</span>
          {{ tab.label }}
        </button>
      </div>

      <!-- Content area -->
      <div class="p-5">
        <!-- Loading state -->
        <div v-if="loading" class="text-center py-12 text-xs text-white/40">
          加载中...
        </div>

        <!-- Region panel -->
        <div v-else-if="activeTab === 'region'">
          <div v-if="regions.length > 0">
            <div class="text-[11px] text-white/30 font-semibold uppercase tracking-widest mb-4">可选国家/地区</div>
            <div class="grid grid-cols-3 gap-2">
              <button
                v-for="r in regions"
                :key="r.code"
                :class="[
                  'p-3 border-2 rounded-xl flex flex-col items-center gap-1.5 transition-all duration-200 cursor-pointer',
                  selectedRegion === r.code
                    ? 'bg-gold-400/10 border-gold-400/55 shadow-[0_0_12px_rgba(255,215,0,0.08)]'
                    : 'bg-white/[0.03] border-transparent hover:bg-white/6 hover:border-white/12',
                ]"
                @click="selectRegion(r)"
              >
                <span class="text-[26px] leading-none">{{ r.flag }}</span>
                <span class="text-[12px] font-medium" :class="selectedRegion === r.code ? 'text-gold-400' : 'text-white/80'">{{ r.name }}</span>
              </button>
            </div>
          </div>
          <div v-else class="text-center py-12 text-xs text-white/40">
            暂无地区数据
          </div>
        </div>

        <!-- Language panel -->
        <div v-else class="flex flex-col gap-2">
          <template v-if="languages.length > 0">
            <button
              v-for="lang in languages"
              :key="lang.code"
              :class="[
                'flex items-center gap-3.5 px-4 py-3.5 border-2 rounded-xl transition-all duration-200 cursor-pointer w-full text-left',
                selectedLang === lang.code
                  ? 'bg-gold-400/10 border-gold-400/55 shadow-[0_0_12px_rgba(255,215,0,0.08)]'
                  : 'bg-white/[0.03] border-transparent hover:bg-white/6 hover:border-white/12',
              ]"
              @click="selectedLang = lang.code"
            >
              <span class="text-2xl leading-none">{{ lang.flag }}</span>
              <span class="flex-1 text-sm font-medium" :class="selectedLang === lang.code ? 'text-gold-400' : 'text-white'">{{ lang.name }}</span>
              <span
                :class="[
                  'text-[11px] font-bold px-2 py-0.5 rounded-md',
                  selectedLang === lang.code ? 'bg-gold-400/20 text-gold-400' : 'bg-white/5 text-white/30',
                ]"
              >{{ lang.code }}</span>
            </button>
          </template>
          <div v-else class="text-center py-12 text-xs text-white/40">
            暂无语言数据
          </div>
        </div>
      </div>
    </template>

    <!-- Footer -->
    <template #footer>
      <div class="flex gap-3 w-full">
        <button
          class="flex-1 py-3 bg-white/5 border border-white/10 rounded-xl text-white/60 text-[14px] font-semibold hover:bg-white/8 hover:text-white transition-all duration-200 cursor-pointer"
          @click="isOpen = false"
        >
          取消
        </button>
        <button
          class="flex-1 py-3 bg-gradient-to-br from-gold-400 to-gold-500 text-dark-800 rounded-xl text-[14px] font-bold hover:shadow-[0_6px_20px_rgba(255,215,0,0.3)] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
          @click="confirm"
        >
          确定
        </button>
      </div>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import { defaultFlagMap } from '~/utils/flagMap'
const props = defineProps<{
  currentRegion?: string
  currentLang?: string
}>()

const emit = defineEmits<{
  close: []
  confirm: [data: { region: string; flag: string; lang: string }]
}>()

const globalApi = useGlobalApi()

// Control open state
const isOpen = ref(true)
watch(isOpen, (val) => {
  if (!val) emit('close')
})

const activeTab = ref('region')
const loading = ref(true)

const tabs = [
  { key: 'region', icon: '', label: '国家/地区' },
  { key: 'language', icon: '', label: '语言' },
]

const selectedRegion = ref(props.currentRegion || '')
const selectedFlag = ref('')
const selectedLang = ref(props.currentLang || '')

const regions = ref<{ code: string; name: string; flag: string; currency?: string }[]>([])
const languages = ref<{ code: string; name: string; flag: string }[]>([])

async function fetchGlobalData() {
  loading.value = true
  try {
    const [regRes, langRes] = await Promise.all([
      globalApi.listRegions(),
      globalApi.listLanguages(),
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
      regions.value = []
    }

    if (langRes && langRes.items && langRes.items.length > 0) {
      languages.value = langRes.items.map(l => ({
        code: l.code,
        name: l.nativeName || l.name,
        flag: defaultFlagMap[l.code.slice(-2).toUpperCase()] || '🌐',
      }))
      const matchedLang = languages.value.find(l => l.code === selectedLang.value)
      if (matchedLang) {
        selectedLang.value = matchedLang.code
      } else {
        selectedLang.value = languages.value[0]!.code
      }
    } else {
      languages.value = []
    }
  } catch {
    regions.value = []
    languages.value = []
  } finally {
    loading.value = false
  }
}

const regionLangStore = useRegionLangStore()

onMounted(async () => {
  await fetchGlobalData()

  // 首次访问无本地 Cookie 记录时，自动把默认第 1 个地区与语言同步更新到全局 Store
  const regionCookie = useCookie('user_region')
  if (!regionCookie.value && regions.value.length > 0) {
    const firstReg = regions.value[0]!
    const firstLang = languages.value[0]?.code || 'ZH'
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
  if (languages.value && languages.value.length > 0) {
    selectedLang.value = languages.value[0]!.code
  }
}

const confirm = () => {
  regionLangStore.setRegionAndLang({
    region: selectedRegion.value,
    flag: selectedFlag.value,
    lang: selectedLang.value,
  })
  emit('confirm', {
    region: selectedRegion.value,
    flag: selectedFlag.value,
    lang: selectedLang.value,
  })
}
</script>
