<template>
  <div class="flex flex-col gap-10 desk:gap-14">
    <!-- ── Hero ─────────────────────────────────────────────────────────── -->
    <section class="install-banner">
        <div class="install-banner__copy">
          <span v-if="installed" class="badge badge--green h-6 gap-1 px-2">
            <UIcon name="i-lucide-badge-check" class="size-3.5" />
            {{ $t('install.installedBadge') }}
          </span>
          <h1 class="install-banner__title">
            {{ $t('install.heroLead') }} <span class="text-accent">Giftumo App</span>
          </h1>
          <p class="install-banner__description">
            {{ $t('install.subtitle') }}
          </p>

          <div class="mt-2 flex justify-center">
            <NuxtLink v-if="installed" :to="storeContext.path('/')" class="btn btn--filled btn--lg no-underline">
              <UIcon name="i-lucide-rocket" class="size-4" />
              {{ $t('install.ctaInstalled') }}
            </NuxtLink>
            <button v-else type="button" class="btn btn--filled btn--lg" :disabled="prompting" @click="onInstall">
              <UIcon :name="prompting ? 'i-lucide-loader-circle' : 'i-lucide-download'" class="size-4" :class="{ 'animate-spin': prompting }" />
              {{ $t('install.cta') }}
            </button>
          </div>
          <div class="install-banner__platforms" :aria-label="$t('install.navHint')" role="img">
            <UIcon name="i-simple-icons-apple" />
            <UIcon name="i-simple-icons-android" />
            <UIcon name="i-lucide-monitor" />
          </div>
          <p v-if="promptHint" role="status" class="text-xs font-semibold text-n56">{{ promptHint }}</p>
        </div>

        <IphoneMockup :installed="installed" :pending="prompting" @install="onInstall" />
    </section>

    <!-- ── Benefits ─────────────────────────────────────────────────────── -->
    <section>
      <SectionHeading :title="$t('install.benefitsTitle')" />
      <div class="grid gap-3 tab:grid-cols-3">
        <div v-for="b in benefits" :key="b.title" class="card flex flex-col gap-3 p-5">
          <span class="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-16 text-accent">
            <UIcon :name="b.icon" class="size-5" />
          </span>
          <div>
            <div class="h-card text-white">{{ b.title }}</div>
            <p class="mt-1 text-sm font-medium leading-5 text-n56">{{ b.desc }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- ── Steps ────────────────────────────────────────────────────────── -->
    <section id="steps" ref="stepsSection" tabindex="-1" class="scroll-mt-20">
      <SectionHeading :title="$t('install.stepsTitle')" :subtitle="$t('install.stepsSubtitle')" />
      <div class="tabs mb-4" role="group" :aria-label="$t('install.stepsTitle')">
        <button
          v-for="p in platforms"
          :key="p.key"
          type="button"
          class="tab gap-1.5"
          :class="{ 'tab--active': activePlatform === p.key }"
          :aria-pressed="activePlatform === p.key"
          @click="activePlatform = p.key"
        >
          <UIcon :name="p.icon" class="size-4" />
          {{ p.label }}
        </button>
      </div>
      <div class="card p-5 tab:p-6">
        <ol class="flex flex-col gap-3">
          <li v-for="(step, i) in steps" :key="i" class="flex items-start gap-3">
            <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-n8 text-xs font-extrabold text-white tabular-nums">{{ i + 1 }}</span>
            <span class="pt-1 text-sm font-semibold leading-5 text-n72">{{ step }}</span>
          </li>
        </ol>
      </div>
    </section>

    <!-- ── FAQ ──────────────────────────────────────────────────────────── -->
    <section>
      <SectionHeading :title="$t('install.faqTitle')" />
      <FaqAccordion :items="faq" />
    </section>
  </div>
</template>

<script setup lang="ts">
const { t } = useI18n()
const storeContext = useStoreContext()
const { canPrompt, installed, platform, prompt } = useInstallApp()

const prompting = ref(false)
const promptHint = ref('')
const stepsSection = ref<HTMLElement | null>(null)

async function onInstall() {
  promptHint.value = ''
  if (!canPrompt.value) {
    promptHint.value = t('install.promptUnavailable')
    stepsSection.value?.focus({ preventScroll: true })
    stepsSection.value?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      block: 'start',
    })
    return
  }
  prompting.value = true
  try {
    await prompt()
  } catch (error) {
    console.error('Failed to show the install prompt', error)
    promptHint.value = t('install.promptFailed')
  } finally {
    prompting.value = false
  }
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
  return keys[activePlatform.value].map(k => t(`install.${k}`))
})

const faq = computed(() => [1, 2, 3, 4, 5].map(n => ({ question: t(`install.faq${n}Q`), answer: t(`install.faq${n}A`) })))

useHead(() => ({ title: `${t('install.navLabel')} · Giftumo` }))
</script>

<style scoped>
.install-banner {
  display: grid;
  grid-template-columns: 1fr 1fr;
  align-items: center;
  min-height: 300px;
  overflow: hidden;
  border-radius: 20px;
  background:
    radial-gradient(ellipse at 86% 110%, rgb(202 173 25 / 0.4), transparent 55%),
    linear-gradient(110deg, #17181a 10%, #272917 60%, #514918);
}
.install-banner__copy { position: relative; z-index: 1; display: flex; align-items: center; flex-direction: column; gap: 14px; padding: 30px 24px; text-align: center; }
.install-banner__title { font-size: 30px; line-height: 1.25; font-weight: 800; letter-spacing: -0.025em; }
.install-banner__description { max-width: 430px; color: var(--color-n72); font-size: 14px; line-height: 1.8; font-weight: 600; text-wrap: pretty; }
.install-banner__platforms { display: flex; gap: 12px; align-items: center; color: var(--color-n56); }
.install-banner__platforms :deep(.iconify) { width: 18px; height: 18px; }
@media (min-width: 720px) and (max-width: 1100px) {
  .install-banner { grid-template-columns: 1.1fr 0.9fr; }
  .install-banner__title { font-size: 26px; }
  .install-banner__copy { padding-inline: 18px; }
}
@media (max-width: 719px) {
  .install-banner { grid-template-columns: 1fr; }
  .install-banner__copy { padding: 28px 20px 12px; }
  .install-banner__title { font-size: 28px; }
}
</style>
