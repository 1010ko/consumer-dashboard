<template>
  <div class="flex flex-col gap-10 tab:gap-12">
    <div v-if="homeError" class="ac-panel p-3">
      <div class="ac-alert ac-alert--error">
        <UIcon name="i-lucide-triangle-alert" />
        <div>
          <div class="font-bold">{{ $t('storeContext.features.homepageInvalidTitle') }}</div>
          <p class="mt-0.5">{{ homeError }}</p>
        </div>
      </div>
    </div>

    <!-- Banner carousel (or a brand card when none is configured) -->
    <section class="-mx-3 min-[360px]:-mx-4 tab:mx-0">
      <div v-if="loading" class="mx-auto aspect-[1.9/1] w-full max-w-[600px] tab:rounded-xl">
        <div class="skeleton h-full w-full tab:rounded-xl" />
      </div>
      <template v-else-if="banners.length">
        <div class="relative mx-auto aspect-[1.9/1] w-full max-w-[600px] overflow-hidden bg-n8 tab:rounded-xl">
          <component
            :is="bannerLinkable(b.linkUrl) ? BannerLink : 'div'"
            v-for="(b, i) in banners"
            v-show="i === activeBanner"
            :key="b.id"
            :to="bannerLinkable(b.linkUrl) ? storeAwareActivityUrl(b.linkUrl) : undefined"
            class="absolute inset-0 block no-underline"
          >
            <img v-if="b.imageUrl" :src="b.imageUrl" :alt="b.altText || b.title" class="h-full w-full object-cover" />
            <div v-else class="flex h-full w-full items-center justify-center bg-gradient-to-br from-accent to-fuchsia-600 p-6 text-center text-2xl font-black text-white">
              {{ b.title }}
            </div>
          </component>
        </div>
        <div v-if="banners.length > 1" class="mt-3 flex justify-center gap-2">
          <button
            v-for="(b, i) in banners"
            :key="`dot-${b.id}`"
            type="button"
            class="h-2.5 w-2.5 rounded-full transition-colors"
            :class="i === activeBanner ? 'bg-white' : 'bg-white/30 hover:bg-white/50'"
            :aria-label="b.title"
            @click="selectBanner(i)"
          />
        </div>
      </template>
      <div
        v-else
        class="relative mx-auto flex aspect-[1.9/1] w-full max-w-[600px] flex-col items-center justify-center gap-3 overflow-hidden bg-gradient-to-br from-[#5b2bd6] via-[#8a2be2] to-[#d6338a] px-6 text-center tab:rounded-xl"
      >
        <span class="text-xs font-black uppercase tracking-[0.2em] text-white/80">{{ storeName }}</span>
        <h1 class="text-2xl font-black leading-tight text-white tab:text-[32px]">{{ $t('arcade.brandTitle') }}</h1>
        <p class="max-w-md text-sm font-semibold text-white/85 tab:text-base">{{ $t('arcade.brandSubtitle') }}</p>
        <NuxtLink :to="storeContext.path('/products')" class="mt-1 inline-flex h-10 items-center rounded-full bg-white px-6 text-sm font-black no-underline">
          <!-- 全局 a { color: inherit !important }（nuxt.config 首屏 CSS），颜色只能放内层 -->
          <span class="text-[#5b2bd6]">{{ $t('arcade.brandCta') }}</span>
        </NuxtLink>
      </div>
    </section>

    <!-- Sections -->
    <template v-if="loading">
      <section v-for="n in 2" :key="n">
        <div class="skeleton mb-4 h-8 w-44" />
        <div class="grid grid-cols-3 gap-2.5 min-[360px]:gap-3 tab:grid-cols-4 tab:gap-4 desk:grid-cols-6">
          <div v-for="m in 6" :key="m" class="skeleton aspect-[3/4] rounded-xl" />
        </div>
      </section>
    </template>

    <template v-else>
      <section v-for="section in visibleSections" :key="section.sectionId">
        <div v-if="section.name && section.sectionType !== 'ACTIVITY_ENTRY'" class="mb-4 flex items-end justify-between gap-3">
          <h2 class="ac-title">{{ section.name }}</h2>
          <NuxtLink
            v-if="section.sectionType === 'PRODUCT_LIST'"
            :to="storeContext.path('/products')"
            class="flex shrink-0 items-center gap-0.5 text-sm font-semibold no-underline"
          >
            <span class="text-fg/80 hover:text-fg">{{ $t('home.shopAll') }}</span>
            <UIcon name="i-lucide-chevron-right" class="text-fg/80" style="width: 16px; height: 16px" />
          </NuxtLink>
        </div>

        <template v-if="section.sectionType === 'PRODUCT_LIST'">
          <div v-if="section.products?.length" class="grid grid-cols-3 gap-2.5 min-[360px]:gap-3 tab:grid-cols-4 tab:gap-4 desk:grid-cols-6">
            <ArcadeTile v-for="p in section.products" :key="storeProductIdOf(p)" :product="p" major />
          </div>
          <div v-else class="flex flex-col items-center justify-center rounded-xl py-10 text-center" style="background: var(--color-surface-card)">
            <UIcon name="i-lucide-package-open" class="mb-2 text-fg/40" style="width: 28px; height: 28px" />
            <div class="text-sm text-secondary">{{ $t('home.noSectionProducts') }}</div>
          </div>
        </template>

        <component
          :is="section.activityUrl ? BannerLink : 'div'"
          v-else-if="section.sectionType === 'ACTIVITY_ENTRY'"
          :to="section.activityUrl ? storeAwareActivityUrl(section.activityUrl) : undefined"
          class="group flex min-h-36 flex-col overflow-hidden rounded-xl bg-gradient-to-r from-accent to-fuchsia-600 no-underline tab:flex-row tab:items-stretch"
        >
          <div v-if="section.imageUrl" class="relative aspect-[16/9] shrink-0 overflow-hidden tab:aspect-auto tab:w-2/5">
            <img
              :src="section.imageUrl"
              :alt="section.name"
              class="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          </div>
          <div class="flex flex-1 flex-col gap-4 p-6 tab:flex-row tab:items-center tab:justify-between tab:gap-6 tab:p-8">
            <div class="min-w-0">
              <span class="badge mb-2 bg-white/20 text-white">{{ $t('home.activityBadge') }}</span>
              <h2 v-if="section.name" class="text-xl font-black leading-7 text-white tab:text-2xl">{{ section.name }}</h2>
              <p class="mt-1 max-w-lg text-sm font-semibold leading-6 text-white/90">{{ section.subtitle || $t('home.activityDesc') }}</p>
            </div>
            <span v-if="section.activityUrl" class="inline-flex h-10 shrink-0 items-center gap-1 self-start rounded-full bg-white px-5 text-sm font-black text-accent tab:self-center">
              {{ $t('home.activityCta') }}
              <UIcon name="i-lucide-arrow-right" class="size-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </div>
        </component>

        <div v-else-if="section.sectionType === 'CUSTOM'" class="rounded-xl p-6 tab:p-8" style="background: var(--color-surface-card)">
          <!-- 后端写入时已按白名单过滤，这里再过一遍（纵深防御） -->
          <div class="rich-text max-w-4xl" v-html="sanitizeRichHtml(section.customContent)" />
        </div>
      </section>

      <section v-if="!productSections?.length" class="ac-panel flex flex-col items-center justify-center px-4 py-14 text-center">
        <span class="ac-status ac-status--brand mb-3 h-14 w-14"><UIcon name="i-lucide-package-open" style="width: 26px; height: 26px" /></span>
        <h3 class="text-base font-bold">{{ $t('home.noRecommendations') }}</h3>
        <p class="ac-muted mt-1 max-w-sm text-sm">{{ $t('home.noRecommendationsDesc') }}</p>
        <NuxtLink :to="storeContext.path('/products')" class="ac-btn ac-btn--primary mt-5 no-underline">{{ $t('home.browseAll') }}</NuxtLink>
      </section>
    </template>

    <!-- Why shop here -->
    <section>
      <h2 class="ac-title mb-2">{{ $t('arcade.whyTitle', { store: storeName }) }}</h2>
      <div class="grid gap-x-12 gap-y-6 pt-4 tab:grid-cols-2">
        <div v-for="p in perks" :key="p.title" class="flex items-start gap-4">
          <span class="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white text-accent">
            <UIcon :name="p.icon" style="width: 28px; height: 28px" />
          </span>
          <div>
            <div class="text-lg font-bold leading-7 text-fg">{{ p.title }}</div>
            <p class="mt-1 text-[15px] leading-6 text-fg/80">{{ p.desc }}</p>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { HomePageVM } from '~/composables/useHomePage'
import { sanitizeRichHtml } from '~/utils/rich-text'
import { storeProductIdOf } from '~/utils/store-context'
import ArcadeTile from '../components/ArcadeTile.vue'

const props = defineProps<{ vm: HomePageVM }>()
const { loading, banners, productSections, homeError, storeAwareActivityUrl } = toRefs(props.vm)

const { t } = useI18n()
const BannerLink = resolveComponent('NuxtLink')
const storeContext = useStoreContext()
const { isTelegram } = useTelegramMode()
// Telegram 只读浏览模式：活动入口板块整块隐藏，横幅只在指向开放页面时可点
const visibleSections = computed(() => isTelegram.value
  ? productSections.value.filter(s => s.sectionType !== 'ACTIVITY_ENTRY')
  : productSections.value)
function bannerLinkable(url?: string) {
  return !!url && (!isTelegram.value || isTelegramAllowedPath(url))
}
const storeName = computed(() => storeContext.storeName.value)

const activeBanner = ref(0)
let bannerTimer: ReturnType<typeof setTimeout> | undefined

const perks = computed(() => [
  { icon: 'i-lucide-zap', title: t('home.perk1'), desc: t('home.perk1Desc') },
  { icon: 'i-lucide-coins', title: t('home.perk2'), desc: t('home.perk2Desc') },
  { icon: 'i-lucide-shield-check', title: t('home.perk3'), desc: t('home.perk3Desc') },
  { icon: 'i-lucide-wallet', title: t('home.perk4'), desc: t('home.perk4Desc') },
])

/** 运营横幅轮播：按各自 displayDuration 停留（最少 2 秒，缺省 5 秒）。 */
function startBannerLoop() {
  stopBannerLoop()
  if (banners.value.length <= 1) return
  const sec = Number(banners.value[activeBanner.value]?.displayDuration) || 5
  bannerTimer = setTimeout(() => {
    activeBanner.value = (activeBanner.value + 1) % banners.value.length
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
onMounted(startBannerLoop)
onUnmounted(stopBannerLoop)
</script>
