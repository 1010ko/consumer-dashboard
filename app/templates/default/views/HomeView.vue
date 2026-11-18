<template>
  <div class="flex flex-col gap-8 desk:gap-12">
    <div v-if="homeError" class="card flex items-start gap-3 p-4">
      <UIcon name="i-lucide-triangle-alert" class="mt-0.5 size-5 shrink-0 text-red" />
      <div>
        <div class="text-sm font-semibold text-fg">{{ $t('storeContext.features.homepageInvalidTitle') }}</div>
        <p class="mt-1 text-sm leading-5 text-n56">{{ homeError }}</p>
      </div>
    </div>

    <!-- ── Hero：有运营横幅就只轮播横幅，没有时显示品牌色默认页 ───────────── -->
    <!-- 没有运营横幅时品牌页高度随内容（没有图可看，不占首屏；固定高度会把文案挤掉） -->
    <section
      class="relative overflow-hidden rounded-2xl"
      :class="loading || banners.length ? 'h-[180px] tab:h-[280px] desk:h-[340px]' : ''"
    >
      <div v-if="loading" class="skeleton h-full w-full" />

      <template v-else-if="banners.length">
        <!-- 横幅叠放在同一位置，切换时交叉淡入淡出 -->
        <Transition v-for="(b, i) in banners" :key="b.id" name="mk-xfade">
          <component
            :is="bannerLinkable(b.linkUrl) ? BannerLink : 'div'"
            v-show="i === active"
            :to="bannerLinkable(b.linkUrl) ? storeAwareActivityUrl(b.linkUrl) : undefined"
            class="absolute inset-0 block no-underline"
          >
            <img v-if="b.imageUrl" :src="b.imageUrl" :alt="b.altText || b.title" class="absolute inset-0 h-full w-full object-cover" />
            <template v-if="b.title">
              <span class="absolute inset-0 bg-gradient-to-r from-black/60 via-black/25 to-transparent" />
              <div class="relative flex h-full max-w-lg flex-col items-start justify-center gap-2 p-5 tab:gap-3 tab:p-10">
                <h2 class="mk-display text-white">{{ b.title }}</h2>
                <p v-if="b.subtitle" class="line-clamp-2 text-xs leading-5 text-white/85 tab:text-base tab:leading-6">{{ b.subtitle }}</p>
                <span v-if="b.ctaText" class="btn btn--filled btn--md mt-1 rounded-full">{{ b.ctaText }}</span>
              </div>
            </template>
          </component>
        </Transition>
      </template>

      <!-- 默认横幅：深色主题底 + 流动丝带 + 右侧插画（版式参考 3:1 运营横幅） -->
      <div v-else class="mk-hero relative flex min-h-[240px] items-center overflow-hidden tab:min-h-[300px] desk:min-h-[344px]">
        <svg class="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 1200 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="mk-ribbon-a" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" style="stop-color: var(--mk-brand)" stop-opacity="0" />
              <stop offset="0.6" style="stop-color: var(--mk-brand)" stop-opacity="0.4" />
              <stop offset="1" style="stop-color: var(--mk-brand-2)" stop-opacity="0.2" />
            </linearGradient>
            <linearGradient id="mk-ribbon-b" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stop-color="#ffffff" stop-opacity="0.10" />
              <stop offset="1" stop-color="#ffffff" stop-opacity="0" />
            </linearGradient>
          </defs>
          <path d="M-40 330C220 220 360 380 620 270S980 60 1260 120V420H-40Z" fill="url(#mk-ribbon-a)" />
          <path d="M-40 80C180 20 340 150 560 110S900 -40 1260 40V-20H-40Z" fill="url(#mk-ribbon-b)" />
          <path d="M300 420C420 300 640 330 780 230S1040 130 1260 210" fill="none" stroke="#ffffff" stroke-opacity="0.08" stroke-width="60" />
          <path d="M520 420C640 340 820 360 940 280S1120 200 1260 250" fill="none" stroke="#ffffff" stroke-opacity="0.06" stroke-width="28" />
        </svg>

        <div class="relative z-10 flex w-full flex-col items-start gap-3 px-6 py-8 tab:w-[58%] tab:px-10 desk:px-14">
          <div class="mk-rise flex items-center gap-2">
            <img v-if="storeLogo" :src="storeLogo" :alt="storeContext.storeName.value" class="h-7 w-7 rounded-lg object-contain" />
            <span v-else class="flex h-7 w-7 items-center justify-center rounded-lg" style="background: var(--mk-grad)"><UIcon name="i-lucide-store" class="text-white" /></span>
            <span class="text-sm font-bold text-white/90">{{ storeContext.storeName.value }}</span>
          </div>
          <h1 class="mk-hero__title mk-rise" style="animation-delay: 50ms">{{ $t('home.heroTitle') }}</h1>
          <p class="mk-hero__accent mk-rise" style="animation-delay: 90ms">{{ $t('home.heroKicker') }}</p>
          <p class="mk-rise line-clamp-2 max-w-[30em] text-pretty text-[13px] leading-5 text-white/70 tab:text-sm tab:leading-6" style="animation-delay: 120ms">{{ $t('home.heroSubtitle') }}</p>
          <NuxtLink
            :to="storeContext.path('/products')"
            class="group mk-rise mt-2 inline-flex h-11 items-center gap-1.5 rounded-full px-6 no-underline shadow-[0_10px_24px_rgba(0,0,0,0.25)]"
            style="animation-delay: 150ms; background: var(--mk-grad)"
          >
            <span class="text-sm font-bold" style="color: var(--mk-on-brand)">{{ $t('home.heroCta') }}</span>
            <UIcon name="i-lucide-arrow-right" class="transition-transform duration-200 group-hover:translate-x-0.5" style="color: var(--mk-on-brand)" />
          </NuxtLink>
        </div>

        <!-- 外层负责亮相，内层负责漂浮：两段动画都作用在 transform 上，分开挂才不会互相覆盖 -->
        <div class="mk-rise pointer-events-none absolute inset-y-0 right-4 hidden items-center tab:flex desk:right-8" style="animation-delay: 180ms">
          <div class="mk-float h-[250px] desk:h-[310px]">
            <MarketHeroArt />
          </div>
        </div>
      </div>

      <template v-if="!loading && banners.length > 1">
        <button
          type="button"
          class="absolute left-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-fg shadow-sm transition-colors hover:bg-white desk:flex"
          :aria-label="$t('market.prevBanner')"
          @click="select(active - 1)"
        >
          <UIcon name="i-lucide-chevron-left" class="size-5" />
        </button>
        <button
          type="button"
          class="absolute right-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-fg shadow-sm transition-colors hover:bg-white desk:flex"
          :aria-label="$t('market.nextBanner')"
          @click="select(active + 1)"
        >
          <UIcon name="i-lucide-chevron-right" class="size-5" />
        </button>
        <!-- 指示点等宽，长短用 scaleX 表达：不动画 width（会触发重排） -->
        <div class="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-0.5">
          <button
            v-for="(b, i) in banners"
            :key="`dot-${b.id}`"
            type="button"
            class="mk-dot h-1.5 w-5 rounded-full"
            :class="i === active ? 'bg-white' : 'scale-x-[0.3] bg-white/50 hover:bg-white/80'"
            :aria-label="b.title || `${i + 1}`"
            @click="select(i)"
          />
        </div>
      </template>
    </section>

    <!-- ── 信任条 ────────────────────────────────────────────────────────── -->
    <section class="card grid grid-cols-2 gap-y-4 px-4 py-4 tab:grid-cols-4 tab:px-6" style="background: var(--mk-grad-soft), #ffffff">
      <div v-for="p in perks" :key="p.title" class="flex min-w-0 items-center gap-3">
        <span class="mk-grad-badge h-10 w-10">
          <UIcon :name="p.icon" />
        </span>
        <div class="min-w-0">
          <div class="truncate text-sm font-semibold leading-[22px] text-fg">{{ p.title }}</div>
          <div class="mk-meta hidden truncate desk:block">{{ p.desc }}</div>
        </div>
      </div>
    </section>

    <!-- ── 分类入口（桌面端页头已有分类栏） ──────────────────────────────── -->
    <!-- desk:hidden 放外层：首屏内联 CSS 有不分层的 .flex { display: flex }，同一元素上的 desk:hidden 压不过它 -->
    <div v-if="categories.length" class="-mt-2 desk:hidden">
      <nav class="flex gap-2 overflow-x-auto no-scrollbar" :aria-label="$t('market.categories')">
        <NuxtLink :to="storeContext.path('/products')" class="chip shrink-0 bg-white no-underline">{{ $t('market.allProducts') }}</NuxtLink>
        <NuxtLink
          v-for="c in categories"
          :key="c.id"
          :to="{ path: storeContext.path('/products'), query: { category: c.id } }"
          class="chip shrink-0 bg-white no-underline"
        >
          {{ c.name }}
        </NuxtLink>
      </nav>
    </div>

    <!-- ── 商品板块 ──────────────────────────────────────────────────────── -->
    <template v-if="loading">
      <section v-for="n in 2" :key="n">
        <div class="skeleton mb-4 h-7 w-40 rounded-lg" />
        <div class="grid grid-cols-3 gap-x-3 gap-y-4 tab:grid-cols-5 tab:gap-4 desk:grid-cols-7">
          <div v-for="m in 7" :key="m" class="skeleton aspect-[3/4] rounded-xl" />
        </div>
      </section>
    </template>

    <template v-else>
      <section v-for="section in visibleSections" :key="section.sectionId">
        <div v-if="section.name && section.sectionType !== 'ACTIVITY_ENTRY'" class="mb-4 flex items-end justify-between gap-4">
          <h2 class="mk-title">{{ section.name }}</h2>
          <NuxtLink v-if="section.sectionType === 'PRODUCT_LIST'" :to="storeContext.path('/products')" class="-my-2.5 flex shrink-0 items-center gap-0.5 py-2.5 no-underline">
            <span class="mk-link">{{ $t('home.shopAll') }}</span>
            <UIcon name="i-lucide-chevron-right" class="size-4 text-n56" />
          </NuxtLink>
        </div>

        <template v-if="section.sectionType === 'PRODUCT_LIST'">
          <div v-if="section.products?.length" class="mk-stagger grid grid-cols-3 gap-x-3 gap-y-4 tab:grid-cols-5 tab:gap-4 desk:grid-cols-7">
            <MarketProductCard v-for="p in section.products" :key="storeProductIdOf(p)" :product="p" major />
          </div>
          <div v-else class="card flex flex-col items-center justify-center py-10 text-center">
            <UIcon name="i-lucide-package-open" class="mb-2 size-7 text-n32" />
            <div class="text-sm text-n56">{{ $t('home.noSectionProducts') }}</div>
          </div>
        </template>

        <component
          :is="section.activityUrl ? BannerLink : 'div'"
          v-else-if="section.sectionType === 'ACTIVITY_ENTRY'"
          :to="section.activityUrl ? storeAwareActivityUrl(section.activityUrl) : undefined"
          class="card group flex flex-col overflow-hidden no-underline tab:flex-row"
        >
          <div v-if="section.imageUrl" class="relative aspect-[16/9] shrink-0 overflow-hidden tab:aspect-auto tab:w-2/5">
            <img :src="section.imageUrl" :alt="section.name" class="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
          </div>
          <div class="flex flex-col items-start justify-center p-6 tab:p-8">
            <span class="badge badge--accent mb-3">{{ $t('home.activityBadge') }}</span>
            <h2 v-if="section.name" class="mk-title">{{ section.name }}</h2>
            <p class="mt-2 max-w-lg text-sm leading-6 text-n56">{{ section.subtitle || $t('home.activityDesc') }}</p>
            <span v-if="section.activityUrl" class="btn btn--filled btn--md mt-5 gap-1 rounded-full">
              {{ $t('home.activityCta') }}
              <UIcon name="i-lucide-arrow-right" class="size-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </div>
        </component>

        <div v-else-if="section.sectionType === 'CUSTOM'" class="card p-6 tab:p-8">
          <!-- 后端写入时已按白名单过滤，这里再过一遍（纵深防御） -->
          <div class="rich-text max-w-4xl" v-html="sanitizeRichHtml(section.customContent)" />
        </div>
      </section>

      <section v-if="!productSections?.length" class="card flex flex-col items-center justify-center px-4 py-14 text-center">
        <UIcon name="i-lucide-package-open" class="mb-3 size-8 text-n32" />
        <h3 class="text-base font-semibold text-fg">{{ $t('home.noRecommendations') }}</h3>
        <p class="mt-1 max-w-sm text-sm text-n56">{{ $t('home.noRecommendationsDesc') }}</p>
        <NuxtLink :to="storeContext.path('/products')" class="btn btn--filled btn--md mt-5 rounded-full no-underline">{{ $t('home.browseAll') }}</NuxtLink>
      </section>
    </template>

    <!-- ── 购买流程 ──────────────────────────────────────────────────────── -->
    <section>
      <h2 class="mk-title mb-4">{{ $t('home.howTitle') }}</h2>
      <!-- 内边距放外层：首屏内联 CSS 有不分层的 ul, ol { padding: 0 }，会吃掉 ol 上的 p-* -->
      <div class="card p-5 tab:p-6">
        <ol class="grid gap-5 tab:grid-cols-3 tab:gap-6">
          <li v-for="(s, i) in steps" :key="s.title" class="flex gap-3">
            <span class="mk-grad-badge h-8 w-8 text-sm font-bold">{{ i + 1 }}</span>
            <div class="min-w-0">
              <div class="text-[15px] font-semibold leading-6 text-fg">{{ s.title }}</div>
              <p class="mk-body mt-0.5 text-n56">{{ s.desc }}</p>
            </div>
          </li>
        </ol>
      </div>
    </section>

    <!-- ── FAQ ───────────────────────────────────────────────────────────── -->
    <section v-if="faqItems.length">
      <div class="mb-4 flex items-end justify-between gap-4">
        <h2 class="mk-title">{{ $t('home.faqTitle') }}</h2>
        <NuxtLink v-if="!isTelegram" :to="storeContext.path('/help')" class="-my-2.5 flex shrink-0 items-center gap-0.5 py-2.5 no-underline">
          <span class="mk-link">{{ $t('home.faqMore') }}</span>
          <UIcon name="i-lucide-chevron-right" class="size-4 text-n56" />
        </NuxtLink>
      </div>
      <FaqAccordion :items="faqItems" />
    </section>
  </div>
</template>

<script setup lang="ts">
import type { HomePageVM } from '~/composables/useHomePage'
import { sanitizeRichHtml } from '~/utils/rich-text'
import { storeProductIdOf } from '~/utils/store-context'
import MarketHeroArt from '../components/MarketHeroArt.vue'
import MarketProductCard from '../components/MarketProductCard.vue'

const props = defineProps<{ vm: HomePageVM }>()
const { loading, banners, productSections, faqItems, homeError, storeAwareActivityUrl } = toRefs(props.vm)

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
const { categories } = useAppShell()

const perks = computed(() => [
  { icon: 'i-lucide-badge-check', title: t('home.perk1'), desc: t('home.perk1Desc') },
  { icon: 'i-lucide-coins', title: t('home.perk2'), desc: t('home.perk2Desc') },
  { icon: 'i-lucide-shield-check', title: t('home.perk3'), desc: t('home.perk3Desc') },
  { icon: 'i-lucide-wallet', title: t('home.perk4'), desc: t('home.perk4Desc') },
])

const storeLogo = computed(() => storeContext.store.value?.branding.logoUrl || '')

const steps = computed(() => [
  { title: t('home.step1'), desc: t('home.step1Desc') },
  { title: t('home.step2'), desc: t('home.step2Desc') },
  { title: t('home.step3'), desc: t('home.step3Desc') },
])

/** 当前展示第几张横幅；各张按自己的 displayDuration 停留（默认 5 秒） */
const active = ref(0)
let timer: ReturnType<typeof setTimeout> | undefined

function stop() {
  if (timer) {
    clearTimeout(timer)
    timer = undefined
  }
}

function start() {
  stop()
  const count = banners.value.length
  if (count <= 1) return
  const sec = Number(banners.value[active.value]?.displayDuration) || 5
  timer = setTimeout(() => {
    active.value = (active.value + 1) % count
    start()
  }, Math.max(sec, 2) * 1000)
}

function select(index: number) {
  const count = banners.value.length
  active.value = (index + count) % count
  start()
}

watch(banners, () => {
  active.value = 0
  start()
})

onMounted(start)
onUnmounted(stop)
</script>

<style scoped>
/* 默认横幅：固定深靛蓝底（冷色），主题色只做光晕/丝带/点缀，形成互补对比；白字在任何主题色下都清楚 */
.mk-hero {
  color: #ffffff;
  background:
    radial-gradient(circle at 80% 55%, color-mix(in oklab, var(--mk-brand-2) 50%, transparent) 0, transparent 48%),
    radial-gradient(circle at 0% 0%, color-mix(in oklab, var(--mk-brand) 35%, transparent) 0, transparent 40%),
    linear-gradient(120deg, #0e0f33 0%, #1b1650 55%, #2a1a66 100%);
}
.mk-hero__title { font-size: 30px; line-height: 38px; font-weight: 800; color: #ffffff; text-wrap: balance; }
.mk-hero__accent {
  font-size: 18px;
  line-height: 26px;
  font-weight: 800;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  background: linear-gradient(90deg, color-mix(in oklab, var(--mk-brand) 50%, #ffffff), color-mix(in oklab, var(--mk-brand-2) 30%, #ffffff));
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
@media (min-width: 45rem) {
  .mk-hero__title { font-size: 40px; line-height: 50px; }
  .mk-hero__accent { font-size: 22px; line-height: 30px; }
}
@media (min-width: 63.75rem) {
  .mk-hero__title { font-size: 52px; line-height: 62px; }
  .mk-hero__accent { font-size: 26px; line-height: 34px; }
}
/* 首屏唯一的常驻动效：插画缓慢上下漂浮（营销区，非功能 UI；慢、幅度小，不抢注意力） */
.mk-float { animation: mk-float 6s ease-in-out infinite alternate; }
/* 横幅指示点：屏内形变 → ease-in-out */
.mk-dot { transition: scale 250ms var(--mk-ease-in-out), background-color 250ms ease; }
@keyframes mk-float {
  from { transform: translateY(0); }
  to { transform: translateY(-8px); }
}
@media (prefers-reduced-motion: reduce) {
  .mk-float { animation: none; }
}
</style>
