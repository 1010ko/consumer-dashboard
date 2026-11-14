<template>
  <div class="flex flex-col gap-10 desk:gap-14">
    <!-- 首屏：左文案 + 右手机主屏插画，渐变柔光底 -->
    <section class="card grid overflow-hidden tab:grid-cols-[1.15fr_0.85fr]" style="background: var(--mk-grad-soft), #ffffff">
      <div class="mk-rise flex flex-col items-start gap-4 px-6 pb-2 pt-8 tab:px-10 tab:py-12">
        <span v-if="installed" class="badge badge--green h-6 gap-1 px-2">
          <UIcon name="i-lucide-badge-check" style="width: 14px; height: 14px" />
          {{ $t('install.installedBadge') }}
        </span>
        <h1 class="mk-display text-fg">
          {{ $t('install.heroLead') }} <span class="mk-grad-text">{{ storeContext.storeName.value }}</span>
        </h1>
        <p class="max-w-[440px] text-sm leading-[22px] text-n72 desk:text-[15px] desk:leading-6">{{ $t('install.subtitle') }}</p>

        <div class="mt-1 flex flex-wrap items-center gap-3">
          <NuxtLink v-if="installed" :to="storeContext.path('/')" class="btn btn--filled btn--md h-11 rounded-lg px-6 no-underline">
            <UIcon name="i-lucide-rocket" class="size-4" />
            {{ $t('install.ctaInstalled') }}
          </NuxtLink>
          <button v-else type="button" class="btn btn--filled btn--md h-11 rounded-lg px-6" :disabled="prompting" @click="onInstall">
            <UIcon :name="prompting ? 'i-lucide-loader-circle' : 'i-lucide-download'" class="size-4" :class="{ 'animate-spin': prompting }" />
            {{ $t('install.cta') }}
          </button>
          <div class="flex items-center gap-2.5 text-n56" :aria-label="$t('install.navHint')" role="img">
            <UIcon name="i-simple-icons-apple" style="width: 18px; height: 18px" />
            <UIcon name="i-simple-icons-android" style="width: 18px; height: 18px" />
            <UIcon name="i-lucide-monitor" style="width: 18px; height: 18px" />
          </div>
        </div>
        <p v-if="promptHint" role="status" class="text-[13px] text-n56">{{ promptHint }}</p>
      </div>

      <div class="overflow-hidden">
        <MarketInstallArt :name="storeContext.storeName.value" :logo="storeLogo" :installed="installed" />
      </div>
    </section>

    <!-- 优势 -->
    <section>
      <h2 class="mk-title mb-4">{{ $t('install.benefitsTitle') }}</h2>
      <div class="mk-stagger grid gap-3 tab:grid-cols-3 tab:gap-4">
        <div v-for="b in benefits" :key="b.title" class="card flex items-start gap-4 p-5">
          <span class="mk-grad-badge h-11 w-11"><UIcon :name="b.icon" style="width: 20px; height: 20px" /></span>
          <div class="min-w-0">
            <div class="mk-h3">{{ b.title }}</div>
            <p class="mt-1 text-sm leading-[22px] text-n56">{{ b.desc }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- 安装步骤 -->
    <section id="steps" ref="stepsSection" tabindex="-1" class="scroll-mt-32 outline-none">
      <h2 class="mk-title">{{ $t('install.stepsTitle') }}</h2>
      <p class="mt-1 text-sm text-n56">{{ $t('install.stepsSubtitle') }}</p>

      <div class="card mt-4 overflow-hidden">
        <div class="no-scrollbar overflow-x-auto border-b border-n8 px-5 tab:px-6">
          <div class="flex gap-6" role="group" :aria-label="$t('install.stepsTitle')">
            <button
              v-for="p in platforms"
              :key="p.key"
              type="button"
              class="relative flex h-12 shrink-0 items-center gap-1.5 whitespace-nowrap text-sm transition-colors duration-150"
              :class="activePlatform === p.key ? 'font-semibold text-fg' : 'text-n56 hover:text-fg'"
              :aria-pressed="activePlatform === p.key"
              @click="activePlatform = p.key"
            >
              <UIcon :name="p.icon" style="width: 16px; height: 16px" />
              {{ p.label }}
              <span v-if="activePlatform === p.key" class="absolute inset-x-0 bottom-0 h-0.5 rounded-full" style="background: var(--mk-grad)" />
            </button>
          </div>
        </div>
        <div class="p-5 tab:p-6">
          <ol class="flex flex-col gap-4">
            <li v-for="(step, i) in steps" :key="i" class="flex items-start gap-3">
              <span class="mk-grad-badge h-7 w-7 text-[13px] font-semibold tabular-nums">{{ i + 1 }}</span>
              <span class="pt-0.5 text-sm leading-[22px] text-fg desk:text-[15px]">{{ step }}</span>
            </li>
          </ol>
        </div>
      </div>
    </section>

    <!-- 常见问题 -->
    <section>
      <h2 class="mk-title">{{ $t('install.faqTitle') }}</h2>
      <div class="card mt-4 px-5 tab:px-6">
        <MarketFaq :items="faq" />
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { InstallAppPageVM } from '~/composables/useInstallAppPage'
import MarketFaq from '../components/MarketFaq.vue'
import MarketInstallArt from '../components/MarketInstallArt.vue'

const props = defineProps<{ vm: InstallAppPageVM }>()
const { installed, platform, prompting, promptHint, install } = toRefs(props.vm)

const { t } = useI18n()
const storeContext = useStoreContext()
const storeLogo = computed(() => storeContext.store.value?.branding.logoUrl || '')
const stepsSection = ref<HTMLElement | null>(null)

/** 浏览器给不了安装提示时，把用户带到手动安装步骤。 */
function onInstall() {
  if (install.value() !== false) return
  stepsSection.value?.focus({ preventScroll: true })
  stepsSection.value?.scrollIntoView({
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    block: 'start',
  })
}

const benefits = computed(() => [
  { icon: 'i-lucide-mouse-pointer-click', title: t('install.benefit1'), desc: t('install.benefit1Desc') },
  { icon: 'i-lucide-smartphone', title: t('install.benefit2'), desc: t('install.benefit2Desc') },
  { icon: 'i-lucide-zap', title: t('install.benefit3'), desc: t('install.benefit3Desc') },
])

type PlatformKey = 'ios' | 'android' | 'desktop'
const platforms = computed<{ key: PlatformKey; label: string; icon: string }[]>(() => [
  { key: 'ios', label: t('install.platformIos'), icon: 'i-simple-icons-apple' },
  { key: 'android', label: t('install.platformAndroid'), icon: 'i-simple-icons-android' },
  { key: 'desktop', label: t('install.platformDesktop'), icon: 'i-lucide-monitor' },
])
const activePlatform = ref<PlatformKey>('ios')
onMounted(() => { activePlatform.value = platform.value })

const steps = computed(() => {
  const keys: Record<PlatformKey, string[]> = {
    ios: ['ios1', 'ios2', 'ios3', 'ios4'],
    android: ['android1', 'android2', 'android3', 'android4'],
    desktop: ['desktop1', 'desktop2', 'desktop3'],
  }
  return keys[activePlatform.value].map(k => t(`install.${k}`, { name: storeContext.storeName.value }))
})

const faq = computed(() => [1, 2, 3, 4, 5].map(n => ({ question: t(`install.faq${n}Q`), answer: t(`install.faq${n}A`) })))
</script>
