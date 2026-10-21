<template>
  <div class="flex flex-col gap-10 desk:gap-14">
    <div v-if="homeError" class="card flex items-start gap-3 border border-red-500/20 p-4">
      <UIcon name="i-lucide-triangle-alert" class="mt-0.5 size-5 shrink-0 text-red-hover" />
      <div>
        <div class="text-sm font-bold text-fg">{{ $t('storeContext.features.homepageInvalidTitle') }}</div>
        <p class="mt-1 text-sm font-medium leading-5 text-n56">{{ homeError }}</p>
      </div>
    </div>

    <!-- 默认 Hero 固定为第一张，运营配置的 Banner 从第二张开始追加。 -->
    <section class="hero relative overflow-hidden">
      <div v-if="loading" class="h-[330px] p-4 tab:h-[380px] tab:p-6 desk:h-[420px]">
        <div class="skeleton h-full w-full" />
      </div>

      <div v-else class="relative h-[330px] tab:h-[380px] desk:h-[420px]">
        <div
          v-show="activeBanner === 0"
          class="grid h-full items-center gap-6 p-5 tab:grid-cols-[1.2fr_1fr] tab:p-8 desk:p-10"
        >
          <div class="flex flex-col items-start gap-4">
            <span class="badge badge--accent h-6 px-2">{{ $t('home.heroKicker') }}</span>
            <h1 class="title-gradient text-[32px] font-extrabold leading-10 tracking-tighter tab:text-4xl desk:text-5xl desk:leading-[56px]">
              {{ $t('home.heroTitle') }}
            </h1>
            <p class="max-w-md text-sm font-semibold leading-5 text-n72 desk:text-base desk:leading-6">
              {{ $t('home.heroSubtitle') }}
            </p>
            <div class="mt-2 flex flex-wrap gap-2">
              <NuxtLink :to="storeContext.path('/products')" class="btn btn--filled btn--lg no-underline">{{ $t('home.heroCta') }}</NuxtLink>
              <a href="#how" class="btn btn--tonal btn--lg no-underline">{{ $t('home.heroSecondary') }}</a>
            </div>
          </div>

          <div class="relative hidden h-56 tab:block desk:h-64">
            <img
              v-for="(img, i) in heroCovers"
              :key="img"
              :src="img"
              alt=""
              class="absolute h-36 w-36 rounded-xl object-cover ring-1 ring-n16 shadow-[0_24px_48px_rgba(0,0,0,0.5)] desk:h-44 desk:w-44"
              :class="heroCoverPos[i]"
            />
          </div>
        </div>

        <component
          :is="b.linkUrl ? BannerLink : 'div'"
          v-for="(b, i) in banners"
          v-show="i + 1 === activeBanner"
          :key="b.id"
          :to="b.linkUrl ? storeAwareActivityUrl(b.linkUrl) : undefined"
          class="absolute inset-0 block h-full no-underline"
        >
          <img
            v-if="b.imageUrl"
            :src="b.imageUrl"
            :alt="b.altText || b.title"
            class="absolute inset-0 h-full w-full object-cover object-right tab:object-center"
          />
          <!-- 左侧渐变遮罩：保证文案在任何图上都读得清 -->
          <span class="absolute inset-0 bg-gradient-to-r from-ink/95 via-ink/78 via-62% to-ink/20 tab:from-ink/85 tab:via-ink/55 tab:via-50% tab:to-transparent" />

          <div class="relative flex h-full max-w-xl flex-col items-start justify-center gap-2 p-4 tab:gap-3 tab:p-8 desk:p-10">
            <h1 class="text-[22px] font-extrabold leading-7 tracking-tighter text-fg tab:text-4xl tab:leading-10 desk:text-5xl desk:leading-[56px]">
              {{ b.title }}
            </h1>
            <p v-if="b.subtitle" class="line-clamp-2 max-w-md text-xs font-semibold leading-4 text-n72 tab:text-sm tab:leading-5 desk:text-base desk:leading-6">
              {{ b.subtitle }}
            </p>
            <span v-if="b.ctaText" class="btn btn--filled btn--lg mt-0.5 tab:mt-1">{{ b.ctaText }}</span>
          </div>
        </component>

        <div v-if="carouselLength > 1" class="absolute bottom-3 left-4 flex gap-1.5 tab:bottom-4 tab:left-8 desk:left-10">
          <button
            type="button"
            class="h-1.5 rounded-full transition-all duration-200"
            :class="activeBanner === 0 ? 'w-5 bg-accent' : 'w-1.5 bg-n32 hover:bg-n56'"
            :aria-label="$t('home.heroTitle')"
            @click="selectBanner(0)"
          />
          <button
            v-for="(b, i) in banners"
            :key="`dot-${b.id}`"
            type="button"
            class="h-1.5 rounded-full transition-all duration-200"
            :class="i + 1 === activeBanner ? 'w-5 bg-accent' : 'w-1.5 bg-n32 hover:bg-n56'"
            :aria-label="b.title"
            @click="selectBanner(i + 1)"
          />
        </div>
      </div>


    </section>

    <!-- ── Product sections ─────────────────────────────────────────────── -->
    <template v-if="loading">
      <section v-for="n in 2" :key="n">
        <div class="skeleton mb-4 h-7 w-40" />
        <div class="grid grid-cols-2 gap-3 tab:grid-cols-3 desk:grid-cols-4">
          <div v-for="m in 4" :key="m" class="skeleton aspect-[3/4]" />
        </div>
      </section>
    </template>

    <template v-else>
      <section v-for="section in productSections" :key="section.sectionId">
        <SectionHeading v-if="section.name && section.sectionType !== 'ACTIVITY_ENTRY'" :title="section.name">
          <NuxtLink
            v-if="section.sectionType === 'PRODUCT_LIST'"
            :to="storeContext.path('/products')"
            class="btn btn--ghost btn--sm gap-1 no-underline"
          >
            {{ $t('home.shopAll') }}
            <UIcon name="i-lucide-chevron-right" class="size-4" />
          </NuxtLink>
        </SectionHeading>

        <template v-if="section.sectionType === 'PRODUCT_LIST'">
          <div v-if="section.products?.length" class="grid grid-cols-2 gap-3 tab:grid-cols-3 desk:grid-cols-4">
            <ProductCard v-for="p in section.products" :key="storeProductIdOf(p)" :product="p" major />
          </div>
          <div v-else class="card flex flex-col items-center justify-center py-10 text-center">
            <UIcon name="i-lucide-package-open" class="mb-2 size-7 text-n32" />
            <div class="text-sm font-semibold text-n56">{{ $t('home.noSectionProducts') }}</div>
          </div>
        </template>

        <component
          :is="section.activityUrl ? BannerLink : 'div'"
          v-else-if="section.sectionType === 'ACTIVITY_ENTRY'"
          :to="section.activityUrl ? storeAwareActivityUrl(section.activityUrl) : undefined"
          class="card group relative flex min-h-40 flex-col overflow-hidden bg-gradient-to-br from-accent-16 via-n4 to-blue-950/40 no-underline tab:min-h-48 tab:flex-row"
        >
          <div v-if="section.imageUrl" class="relative aspect-[16/9] shrink-0 overflow-hidden tab:aspect-auto tab:w-2/5">
            <img
              :src="section.imageUrl"
              :alt="section.name"
              class="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          </div>
          <div class="relative z-10 flex max-w-xl flex-col items-start justify-center p-6 tab:p-8">
            <span class="badge badge--accent mb-3">{{ $t('home.activityBadge') }}</span>
            <h2 v-if="section.name" class="h-section text-fg">{{ section.name }}</h2>
            <p class="mt-2 max-w-lg text-sm font-medium leading-6 text-n72">
              {{ section.subtitle || $t('home.activityDesc') }}
            </p>
            <span v-if="section.activityUrl" class="btn btn--filled btn--md mt-5 gap-1">
              {{ $t('home.activityCta') }}
              <UIcon name="i-lucide-arrow-right" class="size-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </div>
          <UIcon v-if="!section.imageUrl" name="i-lucide-gift" class="absolute -bottom-8 right-6 size-44 rotate-[-8deg] text-accent opacity-15 tab:right-12 tab:size-56" />
        </component>

        <div
          v-else-if="section.sectionType === 'CUSTOM'"
          class="card relative overflow-hidden p-6 tab:p-8"
        >
          <span class="absolute inset-y-0 left-0 w-1 bg-accent" />
          <!-- 后端写入时已按白名单过滤，这里再过一遍（纵深防御） -->
          <div class="rich-text max-w-4xl" v-html="sanitizeRichHtml(section.customContent)" />
        </div>
      </section>

      <section v-if="!productSections?.length" class="card flex flex-col items-center justify-center px-4 py-14 text-center">
        <UIcon name="i-lucide-package-open" class="mb-3 size-8 text-n32" />
        <h3 class="text-base font-bold text-fg">{{ $t('home.noRecommendations') }}</h3>
        <p class="mt-1 max-w-sm text-sm font-medium text-n56">{{ $t('home.noRecommendationsDesc') }}</p>
        <NuxtLink :to="storeContext.path('/products')" class="btn btn--filled btn--md mt-5 no-underline">{{ $t('home.browseAll') }}</NuxtLink>
      </section>
    </template>

    <!-- ── Perks ─────────────────────────────────────────────────────────── -->
    <section>
      <SectionHeading :title="$t('home.perksTitle', { name: storeContext.storeName.value })" />
      <div class="grid gap-3 tab:grid-cols-2 desk:grid-cols-4">
        <div v-for="p in perks" :key="p.title" class="card flex flex-col gap-3 p-5">
          <span class="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-16 text-accent">
            <UIcon :name="p.icon" class="size-5" />
          </span>
          <div>
            <div class="h-card text-fg">{{ p.title }}</div>
            <p class="mt-1 text-sm font-medium leading-5 text-n56">{{ p.desc }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- ── How it works ─────────────────────────────────────────────────── -->
    <section id="how" class="scroll-mt-20">
      <SectionHeading :title="$t('home.howTitle')" :subtitle="$t('home.howSubtitle')" />
      <div class="grid gap-3 tab:grid-cols-3">
        <div v-for="(s, i) in steps" :key="s.title" class="card relative overflow-hidden p-5">
          <div class="mb-4 flex items-center justify-between">
            <span class="badge badge--neutral">Step {{ i + 1 }}</span>
            <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-n8 text-fg">
              <UIcon :name="s.icon" class="size-5" />
            </span>
          </div>
          <div class="h-card text-fg">{{ s.title }}</div>
          <p class="mt-1 text-sm font-medium leading-5 text-n56">{{ s.desc }}</p>
        </div>
      </div>
    </section>

    <!-- ── FAQ ───────────────────────────────────────────────────────────── -->
    <section v-if="faqItems.length">
      <SectionHeading :title="$t('home.faqTitle')" :subtitle="$t('home.faqSubtitle')">
        <NuxtLink :to="storeContext.path('/help')" class="btn btn--tonal btn--sm no-underline">{{ $t('home.faqMore') }}</NuxtLink>
      </SectionHeading>
      <FaqAccordion :items="faqItems" />
    </section>
  </div>
</template>

<script setup lang="ts">
import type { HomePageVM } from '~/composables/useHomePage'
import { sanitizeRichHtml } from '~/utils/rich-text'
import { storeProductIdOf } from '~/utils/store-context'

const props = defineProps<{ vm: HomePageVM }>()
const { loading, banners, productSections, faqItems, homeError, storeAwareActivityUrl } = toRefs(props.vm)

const { t } = useI18n()
const BannerLink = resolveComponent('NuxtLink')
const storeContext = useStoreContext()

/** 当前展示第几张轮播 */
const activeBanner = ref(0)
const carouselLength = computed(() => banners.value.length + 1)
let bannerTimer: ReturnType<typeof setTimeout> | undefined

const heroCovers = ['/images/prod-game-mlbb.svg', '/images/prod-card-steam.svg', '/images/prod-category-video.svg']
const heroCoverPos = ['left-0 top-6 -rotate-6 z-10', 'left-1/2 top-0 -translate-x-1/2 z-20', 'right-0 top-8 rotate-6 z-10']

const perks = computed(() => [
  { icon: 'i-lucide-badge-check', title: t('home.perk1'), desc: t('home.perk1Desc') },
  { icon: 'i-lucide-coins', title: t('home.perk2'), desc: t('home.perk2Desc') },
  { icon: 'i-lucide-shield-check', title: t('home.perk3'), desc: t('home.perk3Desc') },
  { icon: 'i-lucide-wallet', title: t('home.perk4'), desc: t('home.perk4Desc') },
])

const steps = computed(() => [
  { icon: 'i-lucide-mouse-pointer-click', title: t('home.step1'), desc: t('home.step1Desc') },
  { icon: 'i-lucide-clipboard-pen', title: t('home.step2'), desc: t('home.step2Desc') },
  { icon: 'i-lucide-zap', title: t('home.step3'), desc: t('home.step3Desc') },
])

/**
 * 轮播自动切换。
 *
 * 默认 Hero 停留 5 秒；运营图按各自 displayDuration 停留。
 */
function startBannerLoop() {
  stopBannerLoop()
  if (carouselLength.value <= 1) return
  const banner = banners.value[activeBanner.value - 1]
  const sec = Number(banner?.displayDuration) || 5
  bannerTimer = setTimeout(() => {
    activeBanner.value = (activeBanner.value + 1) % carouselLength.value
    startBannerLoop()
  }, Math.max(sec, 2) * 1000)
}

function stopBannerLoop() {
  if (bannerTimer) {
    clearTimeout(bannerTimer)
    bannerTimer = undefined
  }
}

function selectBanner(index: number) {
  activeBanner.value = index
  startBannerLoop()
}

watch(banners, () => {
  activeBanner.value = 0
  startBannerLoop()
})

onUnmounted(stopBannerLoop)

// 客户端首次挂载时轮播定时器还没起过（服务端不跑 watch 的副作用），这里补一次
onMounted(startBannerLoop)
</script>
