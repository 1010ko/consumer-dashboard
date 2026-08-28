<template>
  <footer class="mt-10">
    <!-- Brand + Features -->
    <div class="bg-dark-300 py-12 px-5">
      <div class="max-w-[1200px] mx-auto">
        <div class="flex flex-col gap-8">
          <div class="text-center">
            <div class="flex items-center justify-center gap-2 text-[32px] font-black text-gold-400 mb-3">
              <img src="/logo.png" alt="FuloMax" class="w-10 h-10 object-contain" /> FuloMax
            </div>
            <p class="text-gray-400 text-sm max-w-[600px] mx-auto leading-relaxed">{{ $t('footer.brandDesc') }}</p>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6">
            <div
              v-for="f in features"
              :key="f.title"
              class="flex items-center gap-3 p-4 bg-white/[0.03] rounded-xl hover:bg-gold-400/10 hover:-translate-y-0.5 transition-all duration-300"
            >
              <img :src="f.icon" :alt="f.title" class="w-10 h-10 min-w-[40px] object-contain" />
              <div>
                <div class="font-bold text-white text-sm mb-0.5">{{ f.title }}</div>
                <div class="text-gray-500 text-xs">{{ f.desc }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Links + Newsletter -->
    <div class="bg-gold-400 py-10 px-5">
      <div class="max-w-[1200px] mx-auto">
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <div class="text-dark-800 font-extrabold text-base mb-4">{{ $t('footer.partner') }}</div>
            <div>
              <a href="#" class="block text-dark-800 text-sm mb-2 no-underline hover:underline">Google Play</a>
              <a href="#" class="block text-dark-800 text-sm mb-2 no-underline hover:underline">App Store</a>
              <a href="#" class="block text-dark-800 text-sm mb-2 no-underline hover:underline">Steam</a>
              <a href="#" class="block text-dark-800 text-sm mb-2 no-underline hover:underline">{{ $t('footer.more') }}</a>
            </div>
          </div>
          <div>
            <div class="text-dark-800 font-extrabold text-base mb-4">{{ $t('common.needHelp') }}</div>
            <div>
              <NuxtLink to="/customer-service" class="block text-dark-800 text-sm mb-2 no-underline hover:underline">{{ $t('footer.faq') }}</NuxtLink>
              <NuxtLink to="/customer-service" class="block text-dark-800 text-sm mb-2 no-underline hover:underline">{{ $t('footer.contactUs') }}</NuxtLink>
              <NuxtLink to="/customer-service" class="block text-dark-800 text-sm mb-2 no-underline hover:underline">{{ $t('footer.refundPolicy') }}</NuxtLink>
              <NuxtLink to="/customer-service" class="block text-dark-800 text-sm mb-2 no-underline hover:underline">{{ $t('footer.termsOfUse') }}</NuxtLink>
            </div>
          </div>
          <div>
            <div class="text-dark-800 font-extrabold text-base mb-4">{{ $t('footer.regionSelect') }}</div>
            <div v-if="loadingRegions" class="text-xs text-dark-800/60 py-2 animate-pulse">
              {{ $t('footer.loadingRegions') }}
            </div>
            <div v-else class="flex flex-col gap-2 max-h-52 overflow-y-auto pr-1">
              <button
                v-for="r in displayRegions"
                :key="r.code"
                :class="[
                  'py-2.5 px-4 rounded-lg text-sm font-bold cursor-pointer text-left flex items-center justify-between transition-all duration-300 border-none',
                  currentRegion === r.code
                    ? 'bg-dark-800 text-gold-400 shadow-md ring-1 ring-gold-400/40'
                    : 'bg-dark-800/80 text-gold-400/80 hover:bg-dark-800 hover:text-gold-400 hover:scale-[1.02]',
                ]"
                @click="handleSelectRegion(r)"
              >
                <span>{{ r.flag }} {{ r.name }}</span>
                <span v-if="currentRegion === r.code" class="text-xs font-black">✓</span>
              </button>
            </div>
          </div>
          <div>
            <div class="text-dark-800 font-extrabold text-base mb-4">{{ $t('footer.newsletter') }}</div>
            <div class="flex flex-col md:flex-row gap-2 mb-4">
              <input type="email" :placeholder="$t('footer.emailPlaceholder')" class="flex-1 py-2.5 px-4 bg-dark-800 text-gold-400 placeholder:text-zinc-500 border-none rounded-lg text-sm outline-none" />

              <button class="bg-dark-800 text-gold-400 border-none py-2.5 px-5 rounded-lg font-bold cursor-pointer hover:bg-dark-300 transition-all duration-300">{{ $t('footer.subscribe') }}</button>
            </div>
            <div class="flex gap-3">
              <a href="#" class="w-10 h-10 bg-dark-800 text-gold-400 rounded-full flex items-center justify-center text-xl font-bold no-underline hover:bg-dark-300 hover:scale-110 transition-all duration-300" title="Facebook">f</a>
              <a href="#" class="w-10 h-10 bg-dark-800 text-gold-400 rounded-full flex items-center justify-center text-xl font-bold no-underline hover:bg-dark-300 hover:scale-110 transition-all duration-300" title="Twitter">𝕏</a>
              <a href="#" class="w-10 h-10 bg-dark-800 text-gold-400 rounded-full flex items-center justify-center text-xl font-bold no-underline hover:bg-dark-300 hover:scale-110 transition-all duration-300" title="Instagram">◎</a>
            </div>
            <div class="mt-4 pt-4 border-t border-black/20">
              <a href="#" class="text-dark-800 no-underline text-xs font-bold py-2 px-5 bg-white/90 rounded-full inline-block hover:bg-white hover:-translate-y-0.5 hover:shadow-[0_4px_12px_rgba(0,0,0,0.2)] transition-all duration-300 tracking-wide">{{ $t('footer.businessCooperation') }}</a>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Bottom -->
    <div class="bg-dark-800 py-8 px-5 border-t border-white/5">
      <div class="max-w-[1200px] mx-auto">
        <div class="flex flex-col items-center gap-4 text-center">
          <div class="flex items-center gap-2 font-black text-gold-400">
            <img src="/logo.png" alt="FuloMax" class="w-6 h-6 object-contain" /> FuloMax
          </div>
          <div class="flex gap-6 flex-wrap justify-center">
            <NuxtLink to="/customer-service" class="text-zinc-400 no-underline text-xs hover:text-gold-400 transition-colors duration-300">{{ $t('footer.privacyPolicy') }}</NuxtLink>
            <NuxtLink to="/customer-service" class="text-zinc-400 no-underline text-xs hover:text-gold-400 transition-colors duration-300">{{ $t('footer.termsOfUse') }}</NuxtLink>
            <NuxtLink to="/customer-service" class="text-zinc-400 no-underline text-xs hover:text-gold-400 transition-colors duration-300">{{ $t('footer.cookiePolicy') }}</NuxtLink>
          </div>
          <div class="text-gray-400 text-xs">{{ $t('footer.copyright') }}</div>
        </div>
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
import { defaultFlagMap } from '~/utils/flagMap'

const { t } = useI18n()
const globalApi = useGlobalApi()
const regionLangStore = useRegionLangStore()

const currentRegion = computed(() => regionLangStore.region)

const loadingRegions = ref(true)
const displayRegions = ref<{ code: string; name: string; flag: string }[]>([])

const features = computed(() => [
  { icon: '/img/Frame@2x(7).png', title: t('footer.featSimple'), desc: t('footer.featSimpleDesc') },
  { icon: '/img/Frame@2x(8).png', title: t('footer.featPayment'), desc: t('footer.featPaymentDesc') },
  { icon: '/img/Frame@2x(9).png', title: t('footer.featInstant'), desc: t('footer.featInstantDesc') },
  { icon: '/img/Frame@2x(10).png', title: t('footer.featPromo'), desc: t('footer.featPromoDesc') },
  { icon: '/img/Frame@2x(11).png', title: t('footer.featSupport'), desc: t('footer.featSupportDesc') },
])

async function fetchFooterRegions() {
  loadingRegions.value = true
  try {
    const res = await globalApi.listRegions()
    if (res && res.items && res.items.length > 0) {
      displayRegions.value = res.items.map(r => ({
        code: r.code,
        name: r.name,
        flag: defaultFlagMap[r.code] || '🌐',
      }))
    } else {
      displayRegions.value = [
        { code: 'HK', name: '中国香港', flag: '🇭🇰' },
        { code: 'SG', name: '新加坡', flag: '🇸🇬' },
        { code: 'US', name: '美国', flag: '🇺🇸' },
      ]
    }
  } catch {
    displayRegions.value = [
      { code: 'HK', name: '中国香港', flag: '🇭🇰' },
      { code: 'SG', name: '新加坡', flag: '🇸🇬' },
      { code: 'US', name: '美国', flag: '🇺🇸' },
    ]
  } finally {
    loadingRegions.value = false
  }
}

function handleSelectRegion(r: { code: string; name: string; flag: string }) {
  regionLangStore.setRegionAndLang({
    region: r.code,
    flag: r.flag,
  })
  if (typeof window !== 'undefined') {
    window.location.reload()
  }
}

onMounted(() => {
  fetchFooterRegions()
})
</script>
