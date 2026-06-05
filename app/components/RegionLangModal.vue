<template>
  <UModal
    v-model:open="isOpen"
    :close="false"
    :ui="{
      content: 'bg-[#0f0f19] border border-white/10 shadow-[0_25px_50px_rgba(0,0,0,0.6)] max-w-lg',
      body: 'p-0 max-h-[520px] overflow-y-auto',
      footer: 'p-4 px-5 border-t border-white/8',
    }"
  >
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

      <!-- Region panel -->
      <div v-if="activeTab === 'region'">
        <div class="text-[11px] text-white/30 font-semibold uppercase tracking-widest mb-4">亚太地区</div>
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

      <!-- Language panel -->
      <div v-else class="flex flex-col gap-2">
        <button
          v-for="lang in currentLangs"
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
const props = defineProps<{
  currentRegion?: string
  currentLang?: string
}>()

const emit = defineEmits<{
  close: []
  confirm: [data: { region: string; flag: string; lang: string }]
}>()

// Control open state: start open, close by setting false
const isOpen = ref(true)
watch(isOpen, (val) => {
  if (!val) emit('close')
})

const activeTab = ref('region')

const tabs = [
  { key: 'region', icon: '🌍', label: '国家/地区' },
  { key: 'language', icon: '🌐', label: '语言' },
]

const selectedRegion = ref(props.currentRegion || 'HK')
const selectedFlag = ref('🇭🇰')
const selectedLang = ref(props.currentLang || 'ZH')

const regions = [
  { code: 'HK', name: '香港', flag: '🇭🇰' },
  { code: 'CN', name: '中国', flag: '🇨🇳' },
  { code: 'TW', name: '台湾', flag: '🇹🇼' },
  { code: 'MO', name: '澳门', flag: '🇲🇴' },
  { code: 'JP', name: '日本', flag: '🇯🇵' },
  { code: 'KR', name: '韩国', flag: '🇰🇷' },
  { code: 'ID', name: '印尼', flag: '🇮🇩' },
  { code: 'MY', name: '马来西亚', flag: '🇲🇾' },
  { code: 'PH', name: '菲律宾', flag: '🇵🇭' },
  { code: 'TH', name: '泰国', flag: '🇹🇭' },
  { code: 'VN', name: '越南', flag: '🇻🇳' },
  { code: 'SG', name: '新加坡', flag: '🇸🇬' },
]

const langMap: Record<string, { code: string; name: string; flag: string }[]> = {
  HK: [
    { code: 'ZH-HK', name: '繁體中文', flag: '🇭🇰' },
    { code: 'EN', name: 'English', flag: '🇺🇸' },
    { code: 'ZH', name: '简体中文', flag: '🇨🇳' },
  ],
  CN: [
    { code: 'ZH', name: '简体中文', flag: '🇨🇳' },
    { code: 'EN', name: 'English', flag: '🇺🇸' },
  ],
  TW: [
    { code: 'ZH-TW', name: '繁體中文', flag: '🇹🇼' },
    { code: 'EN', name: 'English', flag: '🇺🇸' },
    { code: 'ZH', name: '简体中文', flag: '🇨🇳' },
  ],
  MO: [
    { code: 'ZH-HK', name: '繁體中文', flag: '🇲🇴' },
    { code: 'EN', name: 'English', flag: '🇺🇸' },
    { code: 'ZH', name: '简体中文', flag: '🇨🇳' },
  ],
  JP: [
    { code: 'JA', name: '日本語', flag: '🇯🇵' },
    { code: 'EN', name: 'English', flag: '🇺🇸' },
  ],
  KR: [
    { code: 'KO', name: '한국어', flag: '🇰🇷' },
    { code: 'EN', name: 'English', flag: '🇺🇸' },
  ],
  ID: [
    { code: 'ID', name: 'Bahasa Indonesia', flag: '🇮🇩' },
    { code: 'EN', name: 'English', flag: '🇺🇸' },
  ],
  MY: [
    { code: 'MS', name: 'Bahasa Melayu', flag: '🇲🇾' },
    { code: 'EN', name: 'English', flag: '🇺🇸' },
    { code: 'ZH', name: '简体中文', flag: '🇨🇳' },
  ],
  PH: [
    { code: 'EN', name: 'English', flag: '🇵🇭' },
    { code: 'TL', name: 'Filipino', flag: '🇵🇭' },
  ],
  TH: [
    { code: 'TH', name: 'ไทย', flag: '🇹🇭' },
    { code: 'EN', name: 'English', flag: '🇺🇸' },
  ],
  VN: [
    { code: 'VI', name: 'Tiếng Việt', flag: '🇻🇳' },
    { code: 'EN', name: 'English', flag: '🇺🇸' },
  ],
  SG: [
    { code: 'EN', name: 'English', flag: '🇸🇬' },
    { code: 'ZH', name: '简体中文', flag: '🇨🇳' },
    { code: 'ZH-HK', name: '繁體中文', flag: '🇭🇰' },
  ],
}

const currentLangs = computed(() => langMap[selectedRegion.value] || langMap['HK']!)

onMounted(() => {
  const r = regions.find(r => r.code === selectedRegion.value)
  if (r) selectedFlag.value = r.flag
})

const selectRegion = (r: { code: string; flag: string }) => {
  selectedRegion.value = r.code
  selectedFlag.value = r.flag
  const langs = langMap[r.code]
  if (langs && langs.length > 0) {
    selectedLang.value = langs[0]!.code
  }
}

const confirm = () => {
  emit('confirm', {
    region: selectedRegion.value,
    flag: selectedFlag.value,
    lang: selectedLang.value,
  })
}
</script>
