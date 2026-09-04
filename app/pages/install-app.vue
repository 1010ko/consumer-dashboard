<template>
  <div class="flex flex-col gap-10 desk:gap-14">
    <!-- ── Hero ─────────────────────────────────────────────────────────── -->
    <section class="hero hero--lime relative overflow-hidden">
      <div class="grid items-center gap-8 p-5 tab:grid-cols-[1.15fr_1fr] tab:p-8 desk:grid-cols-[1.1fr_1fr] desk:p-10">
        <div class="flex flex-col items-start gap-4">
          <span v-if="installed" class="badge badge--green h-6 gap-1 px-2">
            <UIcon name="i-lucide-badge-check" class="size-3.5" />
            {{ $t('install.installedBadge') }}
          </span>
          <span v-else class="badge badge--accent h-6 px-2">PWA · {{ $t('install.navHint') }}</span>

          <h1 class="title-gradient--lime text-[32px] font-extrabold leading-10 tracking-tighter tab:text-4xl desk:text-5xl desk:leading-[56px]">
            {{ $t('install.title') }}
          </h1>
          <p class="max-w-md text-sm font-semibold leading-5 text-n72 desk:text-base desk:leading-6">
            {{ $t('install.subtitle') }}
          </p>

          <div class="mt-2 flex flex-wrap gap-2">
            <NuxtLink v-if="installed" to="/" class="btn btn--filled btn--lg no-underline">
              <UIcon name="i-lucide-rocket" class="size-4" />
              {{ $t('install.ctaInstalled') }}
            </NuxtLink>
            <button v-else type="button" class="btn btn--filled btn--lg" :disabled="prompting" @click="onInstall">
              <UIcon :name="prompting ? 'i-lucide-loader-circle' : 'i-lucide-download'" class="size-4" :class="{ 'animate-spin': prompting }" />
              {{ $t('install.cta') }}
            </button>
            <a href="#steps" class="btn btn--tonal btn--lg no-underline">{{ $t('install.ctaHow') }}</a>
          </div>
          <p v-if="promptHint" class="text-xs font-semibold text-n56">{{ promptHint }}</p>
        </div>

        <!-- Device mock-up -->
        <div class="relative hidden h-[360px] tab:block desk:h-[420px]">
          <div class="absolute left-1/2 top-6 -translate-x-1/2 -rotate-[4deg] desk:top-8">
            <IphoneMockup :scale="0.7" />
          </div>
        </div>
      </div>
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
    <section id="steps" class="scroll-mt-20">
      <SectionHeading :title="$t('install.stepsTitle')" :subtitle="$t('install.stepsSubtitle')" />
      <div class="tabs mb-4">
        <button
          v-for="p in platforms"
          :key="p.key"
          type="button"
          class="tab gap-1.5"
          :class="{ 'tab--active': activePlatform === p.key }"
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
const { canPrompt, installed, platform, prompt } = useInstallApp()

const prompting = ref(false)
const promptHint = ref('')

async function onInstall() {
  promptHint.value = ''
  if (!canPrompt.value) {
    promptHint.value = t('install.promptUnavailable')
    document.getElementById('steps')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    return
  }
  prompting.value = true
  try {
    await prompt()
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

useHead({ title: `${t('install.navLabel')} · FuloMax` })
</script>
