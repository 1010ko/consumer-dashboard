<template>
  <div class="flex flex-col gap-8 desk:gap-12">
    <!-- ── 首屏：文案 + 安装按钮 | 手机主屏插画 ───────────────────────── -->
    <section class="install-hero">
      <div class="install-hero__copy">
        <span v-if="installed" class="inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-xs font-semibold" style="background: #dcfce7; color: #15803d">
          <UIcon name="i-lucide-badge-check" style="width: 14px; height: 14px" />
          {{ $t('install.installedBadge') }}
        </span>
        <h1 class="install-hero__title">
          {{ $t('install.heroLead') }} <span class="install-hero__name">{{ storeContext.storeName.value }}</span>
        </h1>
        <p class="install-hero__description">{{ $t('install.subtitle') }}</p>

        <div class="mt-1">
          <NuxtLink v-if="installed" :to="storeContext.path('/')" class="ac-btn ac-btn--primary h-12 px-7 no-underline">
            <UIcon name="i-lucide-rocket" style="width: 18px; height: 18px" />
            {{ $t('install.ctaInstalled') }}
          </NuxtLink>
          <button v-else type="button" class="ac-btn ac-btn--primary h-12 px-7" :disabled="prompting" @click="onInstall">
            <UIcon :name="prompting ? 'i-lucide-loader-circle' : 'i-lucide-download'" :class="{ 'animate-spin': prompting }" style="width: 18px; height: 18px" />
            {{ $t('install.cta') }}
          </button>
        </div>
        <div class="install-hero__platforms" :aria-label="$t('install.navHint')" role="img">
          <UIcon name="i-simple-icons-apple" />
          <UIcon name="i-simple-icons-android" />
          <UIcon name="i-lucide-monitor" />
        </div>
        <p v-if="promptHint" role="status" class="text-[13px] leading-5 text-secondary">{{ promptHint }}</p>
      </div>

      <ArcadeInstallArt :name="storeContext.storeName.value" :logo="storeLogo" :installed="installed" />
    </section>

    <!-- ── 优势 ───────────────────────────────────────────────────────── -->
    <section>
      <h2 class="ac-title mb-4">{{ $t('install.benefitsTitle') }}</h2>
      <div class="grid gap-4 tab:grid-cols-3">
        <div v-for="b in benefits" :key="b.title" class="ac-panel flex flex-col gap-3 p-5">
          <span class="ac-status ac-status--brand h-11 w-11">
            <UIcon :name="b.icon" style="width: 20px; height: 20px" />
          </span>
          <div>
            <div class="text-base font-bold leading-6">{{ b.title }}</div>
            <p class="ac-muted mt-1 text-sm leading-6">{{ b.desc }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- ── 安装步骤 ───────────────────────────────────────────────────── -->
    <section id="steps" ref="stepsSection" tabindex="-1" class="scroll-mt-20 outline-none">
      <h2 class="ac-title">{{ $t('install.stepsTitle') }}</h2>
      <p class="mt-1 mb-4 text-sm text-secondary">{{ $t('install.stepsSubtitle') }}</p>
      <div class="ac-panel overflow-hidden">
        <div class="flex gap-1 border-b px-3 pt-3 tab:px-5" style="border-color: var(--ac-step-line)" role="group" :aria-label="$t('install.stepsTitle')">
          <button
            v-for="p in platforms"
            :key="p.key"
            type="button"
            class="relative flex h-11 items-center gap-1.5 px-3 text-sm font-semibold transition-colors duration-150"
            :style="activePlatform === p.key ? 'color: var(--color-accent)' : 'color: var(--ac-step-muted)'"
            :aria-pressed="activePlatform === p.key"
            @click="activePlatform = p.key"
          >
            <UIcon :name="p.icon" style="width: 16px; height: 16px" />
            {{ p.label }}
            <span v-if="activePlatform === p.key" class="absolute inset-x-2 bottom-0 h-[3px] rounded-full" style="background: var(--color-accent)" />
          </button>
        </div>
        <div class="p-5 tab:p-6">
          <ol class="flex flex-col gap-4">
            <li v-for="(step, i) in steps" :key="i" class="flex items-start gap-3">
              <span class="ac-status ac-status--brand h-8 w-8 text-sm font-bold tabular-nums">{{ i + 1 }}</span>
              <span class="pt-1 text-[15px] leading-6" style="color: var(--ac-step-ink)">{{ step }}</span>
            </li>
          </ol>
        </div>
      </div>
    </section>

    <!-- ── 常见问题 ───────────────────────────────────────────────────── -->
    <section>
      <h2 class="ac-title mb-4">{{ $t('install.faqTitle') }}</h2>
      <div class="ac-panel px-5 py-1 tab:px-6">
        <ArcadeFaq :items="faq" />
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { InstallAppPageVM } from '~/composables/useInstallAppPage'
import ArcadeFaq from '../components/ArcadeFaq.vue'
import ArcadeInstallArt from '../components/ArcadeInstallArt.vue'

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

<style scoped>
/* 首屏：Codashop 式深紫横幅，主色光晕从右下透出 */
.install-hero {
  display: grid;
  grid-template-columns: 1.1fr 0.9fr;
  align-items: stretch;
  min-height: 320px;
  overflow: hidden;
  border-radius: 16px;
  background:
    radial-gradient(ellipse at 88% 115%, rgb(98 66 252 / 0.55), transparent 55%),
    radial-gradient(ellipse at 0% 0%, rgb(255 95 134 / 0.18), transparent 50%),
    var(--ac-header);
}
.install-hero__copy { display: flex; flex-direction: column; align-items: flex-start; justify-content: center; gap: 14px; padding: 36px 40px; }
.install-hero__title { font-size: 32px; line-height: 1.25; font-weight: 800; color: var(--color-fg); }
.install-hero__name { color: #b9a8ff; }
.install-hero__description { max-width: 460px; font-size: 15px; line-height: 1.75; color: var(--color-secondary); text-wrap: pretty; }
.install-hero__platforms { display: flex; gap: 14px; align-items: center; color: var(--color-secondary); }
.install-hero__platforms :deep(.iconify) { width: 18px; height: 18px; }
@media (min-width: 720px) and (max-width: 1100px) {
  .install-hero__copy { padding: 30px 24px; }
  .install-hero__title { font-size: 26px; }
}
@media (max-width: 719px) {
  .install-hero { grid-template-columns: 1fr; }
  .install-hero__copy { align-items: center; padding: 28px 20px 8px; text-align: center; }
  .install-hero__title { font-size: 26px; }
}
</style>
