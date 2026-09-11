<template>
  <div class="flex flex-col gap-10 desk:gap-14">
    <!-- ── Hero 区：骨架 / 轮播 / 写死文案 三选一，共用同一个外壳与下方 stats ──
         配了轮播就用配的（这才是"轮播图"该出现的位置），一张也没配才回落到写死文案的
         Hero —— 否则运营配了半天，前台显示的还是前端硬编码的宣传语。

         【骨架这一档为什么留着】数据现已在服务端取好（见下方 useAsyncData），首屏直接
         就是最终形态，正常路径下走不到骨架。留它是给取数还没完成的边缘情形兜底 ——
         早先数据在 onMounted 才拉，SSR 那版 banners 必然是空的，于是首屏先渲染写死
         Hero、接口一回来又被轮播顶掉，明晃晃闪一张「开始选购」的卡片（实际撞到过，
         看着像跳了另一个页面）。骨架与轮播等高，替换时不跳版；stats 只写一份，
         三种状态下那一条纹丝不动。
    -->
    <section class="hero relative overflow-hidden">
      <div v-if="loading" class="h-[200px] p-4 tab:h-[300px] tab:p-6 desk:h-[340px]">
        <div class="skeleton h-full w-full" />
      </div>

      <div v-else-if="banners.length" class="relative">
        <!-- 图铺满整块，文案叠在上面。
             图本身不含文字（由 seed 生成的纯视觉背景），所以不会和这里的文案重复；
             文案走 i18n，跟着界面语言走。

             【响应式】图是 8:3 的宽图，主体（商品卡）在右侧。手机上容器只有 ~2:1，
             object-cover 会按高度撑满、横向裁掉四分之一——默认居中裁正好把右侧卡片
             切成半截（实测出现过半个「USD」）。三处配合：
               ① 窄屏靠右对齐（object-right）保住卡片，宽屏回居中；
               ② 窄屏高度压到 200px —— 容器越接近图的宽高比，横向裁得越少；
               ③ 窄屏没有足够横向空间让文案与卡片分家，重叠不可避免，
                  故遮罩在文案区（左 62%）压到 .95/.78 让字读得清，右端只留 .20 透出卡片。 -->
        <NuxtLink
          v-for="(b, i) in banners"
          v-show="i === activeBanner"
          :key="b.id"
          :to="b.linkUrl || '/products'"
          class="relative block h-[200px] no-underline tab:h-[300px] desk:h-[340px]"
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
        </NuxtLink>

        <!-- 指示点：多于一张才有意义 -->
        <div v-if="banners.length > 1" class="absolute bottom-3 left-4 flex gap-1.5 tab:bottom-4 tab:left-8 desk:left-10">
          <button
            v-for="(b, i) in banners"
            :key="`dot-${b.id}`"
            type="button"
            class="h-1.5 rounded-full transition-all duration-200"
            :class="i === activeBanner ? 'w-5 bg-accent' : 'w-1.5 bg-n32 hover:bg-n56'"
            :aria-label="b.title"
            @click="activeBanner = i"
          />
        </div>
      </div>

      <!-- 一张轮播也没配时的兜底文案 -->
      <div v-else class="grid items-center gap-6 p-5 tab:grid-cols-[1.2fr_1fr] tab:p-8 desk:p-10">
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

        <!-- Illustration: product covers -->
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

      <!-- Stats strip：骨架 / 轮播 / 兜底文案三种状态共用，Hero 换掉时这一条不动 -->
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
          <NuxtLink to="/products" class="btn btn--ghost btn--sm gap-1 no-underline">
            {{ $t('home.shopAll') }}
            <UIcon name="i-lucide-chevron-right" class="size-4" />
          </NuxtLink>
        </SectionHeading>

        <div v-if="section.products?.length" class="grid grid-cols-2 gap-3 tab:grid-cols-3 desk:grid-cols-4">
          <ProductCard v-for="p in section.products" :key="p.productId" :product="p" major />
        </div>
        <div v-else class="card flex flex-col items-center justify-center py-10 text-center">
          <UIcon name="i-lucide-package-open" class="mb-2 size-7 text-n32" />
          <div class="text-sm font-semibold text-n56">{{ $t('home.noSectionProducts') }}</div>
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
let bannerTimer: ReturnType<typeof setInterval> | undefined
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
    banners.value = [...(home.value.banners ?? [])].sort((a, b) => a.sortOrder - b.sortOrder).slice(0, 3)
    productSections.value = [...(home.value.sections ?? [])].sort((a, b) => a.sortOrder - b.sortOrder)
  }
  if (faq.status === 'fulfilled') faqItems.value = (faq.value.items ?? []).slice(0, 5)

  // Fallback: no configured sections → show a "hot picks" block from the catalog
  if (!productSections.value?.length) {
    try {
      const res = await productApi.listProducts({ page: 1, pageSize: 8, sort: 'sales_desc' })
      if (res.items?.length) {
        productSections.value = [{
          sectionId: 'fallback', name: t('home.hotPicks'), sectionType: 'hot_game', sortOrder: 1,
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
 * 间隔取运营配的 displayDuration（秒），缺省 5 秒；只有一张时不起定时器 ——
 * 没什么可切的，白转一个 interval。组件卸载要清掉，否则离开首页后还在跑。
 */
function startBannerLoop() {
  stopBannerLoop()
  if ((banners.value?.length ?? 0) <= 1) return
  const sec = Number(banners.value[0]?.displayDuration) || 5
  bannerTimer = setInterval(() => {
    activeBanner.value = (activeBanner.value + 1) % banners.value.length
  }, Math.max(sec, 2) * 1000)
}

function stopBannerLoop() {
  if (bannerTimer) {
    clearInterval(bannerTimer)
    bannerTimer = undefined
  }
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
