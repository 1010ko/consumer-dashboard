<template>
  <div class="flex flex-col gap-10 desk:gap-14">
    <!-- 默认 Hero 固定为第一张，运营配置的 Banner 从第二张开始追加。 -->
    <section class="hero relative overflow-hidden">
      <div v-if="loading" class="h-[260px] p-4 tab:h-[300px] tab:p-6 desk:h-[340px]">
        <div class="skeleton h-full w-full" />
      </div>

      <div v-else class="relative h-[260px] tab:h-[300px] desk:h-[340px]">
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
              <NuxtLink to="/products" class="btn btn--filled btn--lg no-underline">{{ $t('home.heroCta') }}</NuxtLink>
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
          :to="b.linkUrl || undefined"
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
            <h1 class="text-[22px] font-extrabold leading-7 tracking-tighter text-white tab:text-4xl tab:leading-10 desk:text-5xl desk:leading-[56px]">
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

      <!-- Stats strip 与轮播独立，切换时保持不动。 -->
      <div class="grid grid-cols-3 divide-x divide-n8 border-t border-n8 bg-ink/40">
        <div v-for="s in stats" :key="s.label" class="min-w-0 px-2 py-3 text-center min-[360px]:px-3 tab:px-8 tab:py-4 tab:text-left">
          <div class="text-lg font-extrabold tracking-tight text-white tabular-nums desk:text-xl">{{ s.value }}</div>
          <div class="truncate text-[11px] font-semibold text-n56 min-[360px]:text-xs">{{ s.label }}</div>
        </div>
      </div>
    </section>

    <!-- ── Categories ───────────────────────────────────────────────────── -->
    <section v-if="categories.length">
      <SectionHeading :title="$t('home.browseByCategory')" />
      <div class="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 tab:mx-0 tab:flex-wrap tab:px-0">
        <NuxtLink
          v-for="c in categories"
          :key="c.id"
          :to="`/products?category=${c.id}`"
          class="chip h-11 shrink-0 gap-2 px-4 no-underline"
        >
          <!-- <UIcon :name="c.icon || 'i-lucide-tag'" class="size-4" /> -->
          {{ c.name }}
          <span class="text-xs text-n56">{{ c.productCount }}</span>
        </NuxtLink>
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
        <SectionHeading :title="section.name">
          <NuxtLink
            v-if="section.sectionType === 'PRODUCT_LIST'"
            to="/products"
            class="btn btn--ghost btn--sm gap-1 no-underline"
          >
            {{ $t('home.shopAll') }}
            <UIcon name="i-lucide-chevron-right" class="size-4" />
          </NuxtLink>
        </SectionHeading>

        <template v-if="section.sectionType === 'PRODUCT_LIST'">
          <div v-if="section.products?.length" class="grid grid-cols-2 gap-3 tab:grid-cols-3 desk:grid-cols-4">
            <ProductCard v-for="p in section.products" :key="p.productId" :product="p" major />
          </div>
          <div v-else class="card flex flex-col items-center justify-center py-10 text-center">
            <UIcon name="i-lucide-package-open" class="mb-2 size-7 text-n32" />
            <div class="text-sm font-semibold text-n56">{{ $t('home.noSectionProducts') }}</div>
          </div>
        </template>

        <NuxtLink
          v-else-if="section.sectionType === 'ACTIVITY_ENTRY'"
          :to="section.activityUrl"
          class="card group relative flex min-h-40 overflow-hidden bg-gradient-to-br from-accent-16 via-n4 to-blue-950/40 p-6 no-underline tab:min-h-48 tab:p-8"
        >
          <div class="relative z-10 flex max-w-xl flex-col items-start justify-center">
            <span class="badge badge--accent mb-3">{{ $t('home.activityBadge') }}</span>
            <p class="max-w-lg text-sm font-medium leading-6 text-n72">
              {{ $t('home.activityDesc') }}
            </p>
            <span class="btn btn--filled btn--md mt-5 gap-1">
              {{ $t('home.activityCta') }}
              <UIcon name="i-lucide-arrow-right" class="size-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </div>
          <UIcon name="i-lucide-gift" class="absolute -bottom-8 right-6 size-44 rotate-[-8deg] text-accent opacity-15 tab:right-12 tab:size-56" />
        </NuxtLink>

        <div
          v-else-if="section.sectionType === 'CUSTOM'"
          class="card relative overflow-hidden p-6 tab:p-8"
        >
          <span class="absolute inset-y-0 left-0 w-1 bg-accent" />
          <p class="max-w-4xl whitespace-pre-line text-sm font-medium leading-7 text-n72 tab:text-base">
            {{ section.customContent }}
          </p>
        </div>
      </section>

      <section v-if="!productSections?.length" class="card flex flex-col items-center justify-center px-4 py-14 text-center">
        <UIcon name="i-lucide-package-open" class="mb-3 size-8 text-n32" />
        <h3 class="text-base font-bold text-white">{{ $t('home.noRecommendations') }}</h3>
        <p class="mt-1 max-w-sm text-sm font-medium text-n56">{{ $t('home.noRecommendationsDesc') }}</p>
        <NuxtLink to="/products" class="btn btn--filled btn--md mt-5 no-underline">{{ $t('home.browseAll') }}</NuxtLink>
      </section>
    </template>

    <!-- ── Perks ─────────────────────────────────────────────────────────── -->
    <section>
      <SectionHeading :title="$t('home.perksTitle')" />
      <div class="grid gap-3 tab:grid-cols-2 desk:grid-cols-4">
        <div v-for="p in perks" :key="p.title" class="card flex flex-col gap-3 p-5">
          <span class="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-16 text-accent">
            <UIcon :name="p.icon" class="size-5" />
          </span>
          <div>
            <div class="h-card text-white">{{ p.title }}</div>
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
            <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-n8 text-white">
              <UIcon :name="s.icon" class="size-5" />
            </span>
          </div>
          <div class="h-card text-white">{{ s.title }}</div>
          <p class="mt-1 text-sm font-medium leading-5 text-n56">{{ s.desc }}</p>
        </div>
      </div>
    </section>

    <!-- ── FAQ ───────────────────────────────────────────────────────────── -->
    <section v-if="faqItems.length">
      <SectionHeading :title="$t('home.faqTitle')" :subtitle="$t('home.faqSubtitle')">
        <NuxtLink to="/customer-service" class="btn btn--tonal btn--sm no-underline">{{ $t('home.faqMore') }}</NuxtLink>
      </SectionHeading>
      <FaqAccordion :items="faqItems" />
    </section>
  </div>
</template>

<script setup lang="ts">
import type { BannerItem, HomepageSection, FaqItem } from '~/generated/api/consumer_bff.pb'

const { t } = useI18n()
const BannerLink = resolveComponent('NuxtLink')
const homeApi = useHomeApi()
const productApi = useProductApi()
const ticketApi = useTicketApi()

/**
 * 首页数据一律用 useState 而不是 ref —— 服务端渲染时取到的值要能进 payload
 * 带给客户端。用普通 ref 的话客户端 hydration 拿到的是初始空值，会跟服务端渲染
 * 出来的 DOM 对不上（hydration mismatch），还得在浏览器里再请求一次。
 */
const loading = useState('home-loading', () => true)
const banners = useState<BannerItem[]>('home-banners', () => [])
/** 当前展示第几张轮播 */
const activeBanner = ref(0)
const carouselLength = computed(() => banners.value.length + 1)
let bannerTimer: ReturnType<typeof setTimeout> | undefined
const productSections = useState<HomepageSection[]>('home-sections', () => [])
const faqItems = useState<FaqItem[]>('home-faq', () => [])
// 分类与侧边栏共用同一份（useAppShell，由 layout 在服务端取），别再单独拉一遍
const { categories } = useAppShell()

const heroCovers = ['/images/prod-game-mlbb.svg', '/images/prod-card-steam.svg', '/images/prod-category-video.svg']
const heroCoverPos = ['left-0 top-6 -rotate-6 z-10', 'left-1/2 top-0 -translate-x-1/2 z-20', 'right-0 top-8 rotate-6 z-10']

const stats = computed(() => [
  { value: '200+', label: t('home.stat1') },
  { value: '1.2M', label: t('home.stat2') },
  { value: '< 2 min', label: t('home.stat3') },
])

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

async function load() {
  loading.value = true
  // 分类不在这里取 —— 它归 useAppShell，侧边栏也要用，layout 已在服务端取过一次
  const [home, faq] = await Promise.allSettled([
    homeApi.getHomepage(),
    ticketApi.getFaq(),
  ])

  if (home.status === 'fulfilled') {
    banners.value = [...(home.value.banners ?? [])].sort((a, b) => b.sortOrder - a.sortOrder).slice(0, 3)
    productSections.value = [...(home.value.sections ?? [])].sort((a, b) => b.sortOrder - a.sortOrder)
  }
  if (faq.status === 'fulfilled') faqItems.value = (faq.value.items ?? []).slice(0, 5)

  // Fallback: no configured sections → show a "hot picks" block from the catalog
  if (!productSections.value?.length) {
    try {
      const res = await productApi.listProducts({ page: 1, pageSize: 8, sort: 'sales_desc' })
      if (res.items?.length) {
        productSections.value = [{
          sectionId: 'fallback', name: t('home.hotPicks'), sectionType: 'PRODUCT_LIST', sortOrder: 1,
          activityUrl: '', customContent: '', productCount: res.items.length,
          products: res.items.map(i => ({
            productId: i.productId, name: i.name, coverImageUrl: i.coverImageUrl,
            priceAmount: (Number(i.priceAmount || 0) / 100).toFixed(2), priceCurrency: i.priceCurrency || 'USD',
            category: i.category, tags: i.tags || [], soldOut: i.soldOut,
          })),
        }]
      }
    } catch {}
  }
  loading.value = false
}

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

/**
 * 在**服务端**取数：首屏 HTML 直接带着轮播/板块/分类出去，浏览器不必再请求一轮，
 * 也就不会出现「先渲染一版空数据的兜底，接口回来再换掉」的闪烁。
 *
 * useAsyncData 会把这次调用记账到 payload 里，客户端 hydration 时不重复执行；
 * load() 内部用的是 Promise.allSettled，后端挂了也不抛，退化成兜底 Hero。
 */
await useAsyncData('home-data', async () => {
  await load()
  return true // useAsyncData 要一个可序列化的返回值；数据本身在上面的 useState 里
})

// 客户端首次挂载时轮播定时器还没起过（服务端不跑 watch 的副作用），这里补一次
onMounted(startBannerLoop)
</script>
