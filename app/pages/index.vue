<template>
  <div class="pb-24">
    <AppHeader />
    <div class="max-w-300 mx-auto px-5 pt-5">

      <!-- ── Banner ──────────────────────────────────────────────────────── -->
      <!-- Skeleton -->
      <div
        v-if="bannersLoading"
        class="mb-7 rounded-[20px] overflow-hidden border border-gold-400/15 h-65 bg-white/3 animate-pulse"
      />
      <!-- Real banners -->
      <UCarousel
        v-else-if="banners.length"
        loop
        arrows
        dots
        :autoplay="{ delay: 4200 }"
        :items="banners"
        :prev="{ variant: 'solid' }"
        :next="{ variant: 'solid' }"
        :ui="{
          prev: 'sm:start-8',
          next: 'sm:end-8',
          dots: 'sm:bottom-4',
        }"
        class="relative mb-7 rounded-[20px] overflow-hidden border border-gold-400/15"
      >
        <template #default="{ item }">
          <section class="min-h-65 bg-linear-to-br from-dark-300 via-dark-400 to-blue-900 p-7 relative overflow-hidden">
            <!-- Background image -->
            <img
              v-if="item.imageUrl"
              :src="item.imageUrl"
              :alt="item.title"
              class="absolute inset-0 w-full h-full object-cover opacity-40"
            />
            <div
              class="absolute -top-1/2 -right-1/2 w-[200%] h-[200%] bg-[radial-gradient(circle,rgba(255,215,0,0.08)_0%,transparent_60%)] animate-pulse"
            />
            <div class="relative z-1 flex h-full flex-col justify-between gap-6">
              <div>
                <div v-if="item.badgeText" class="text-xs font-bold tracking-[3px] text-gold-400 mb-2 uppercase">
                  {{ item.badgeText }}
                </div>
                <div class="text-3xl font-black uppercase leading-tight mb-4">
                  {{ item.title }}
                </div>
              </div>
              <div class="flex items-center gap-3">
                <UButton
                  v-if="item.ctaUrl"
                  size="lg"
                  class="bg-linear-to-br from-gold-400 to-gold-500 text-dark-100 font-extrabold uppercase tracking-wider rounded-[14px] px-8 hover:scale-105 hover:shadow-[0_0_30px_rgba(255,215,0,0.4)] transition-all"
                  @click="() => { navigateTo(item.ctaUrl) }"
                >
                  立即查看
                </UButton>
              </div>
            </div>
          </section>
        </template>
      </UCarousel>
      <!-- Fallback: static slides when API unavailable -->
      <UCarousel
        v-else
        loop
        arrows
        dots
        :autoplay="{ delay: 4200 }"
        :items="fallbackSlides"
        :prev="{ variant: 'solid' }"
        :next="{ variant: 'solid' }"
        :ui="{
          prev: 'sm:start-8',
          next: 'sm:end-8',
          dots: 'sm:bottom-4',
        }"
        class="relative mb-7 rounded-[20px] overflow-hidden border border-gold-400/15"
      >
        <template #default="{ item }">
          <section
            class="min-h-65 bg-linear-to-br from-dark-300 via-dark-400 to-blue-900 p-7 relative overflow-hidden"
            :class="item.wrapperClass"
          >
            <div
              class="absolute -top-1/2 -right-1/2 w-[200%] h-[200%] bg-[radial-gradient(circle,rgba(255,215,0,0.08)_0%,transparent_60%)] animate-pulse"
            />
            <div class="relative z-1 flex h-full flex-col justify-between gap-6">
              <div>
                <div class="text-xs font-bold tracking-[3px] text-gold-400 mb-2 uppercase">{{ item.kicker }}</div>
                <div class="text-3xl font-black uppercase leading-tight mb-4" v-html="item.title"></div>
                <p class="max-w-[18rem] text-sm leading-6 text-white/72">{{ item.description }}</p>
              </div>
              <div class="flex items-center gap-3">
                <UButton
                  size="lg"
                  class="bg-linear-to-br from-gold-400 to-gold-500 text-dark-100 font-extrabold uppercase tracking-wider rounded-[14px] px-8 hover:scale-105 hover:shadow-[0_0_30px_rgba(255,215,0,0.4)] transition-all"
                  @click="() => { navigateTo(item.link) }"
                >
                  {{ item.buttonText }}
                </UButton>
                <span class="hidden sm:inline-flex items-center rounded-full border border-white/10 bg-white/5 px-4 py-2 text-[11px] font-bold tracking-[2px] text-white/70 uppercase">
                  {{ item.badge }}
                </span>
              </div>
            </div>
          </section>
        </template>
      </UCarousel>

      <!-- ── Product Sections ──────────────────────────────────────────── -->

      <!-- Skeleton sections while loading -->
      <template v-if="sectionsLoading">
        <section v-for="n in 2" :key="n" class="mb-8 animate-pulse">
          <div class="h-6 bg-white/5 rounded w-32 mb-4"></div>
          <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div v-for="m in 4" :key="m" class="bg-white/3 border border-white/6 rounded-2xl h-52"></div>
          </div>
        </section>
      </template>

      <!-- Dynamic sections from API -->
      <template v-else>
        <section
          v-for="section in productSections"
          :key="section.sectionId"
          class="mb-8"
        >
          <div class="flex justify-between items-center mb-4">
            <h2 class="text-lg font-extrabold text-white flex items-center gap-2">
              <span class="w-1 h-4.5 bg-gold-400 rounded-sm" />
              {{ localeName(section.name) }}
            </h2>
            <span
              class="text-xs text-gold-400 cursor-pointer hover:text-gold-300 transition-colors inline-flex items-center gap-0.5"
              @click="() => { navigateTo('/products') }"
            >
              查看更多
              <UIcon name="i-lucide-chevron-right" class="w-3.5 h-3.5" />
            </span>
          </div>

          <!-- Products for this section -->
          <div v-if="getSectionProducts(section.sectionId).length > 0" class="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div
              v-for="p in getSectionProducts(section.sectionId)"
              :key="p.productId"
              class="bg-white/3 border border-white/6 rounded-2xl overflow-hidden cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:border-gold-400/20 hover:shadow-xl"
              @click="() => { navigateTo(`/product-detail/${p.productId}`) }"
            >
              <div class="h-40 relative overflow-hidden flex items-center justify-center bg-dark-600">
                <img
                  v-if="p.coverImageUrl"
                  :src="p.coverImageUrl"
                  :alt="localeName(p.name)"
                  class="w-full h-full object-cover"
                />
                <UIcon v-else name="i-heroicons-sparkles" class="w-10 h-10 text-gold-400/50" />
                <UBadge
                  v-if="p.tags?.length"
                  color="primary"
                  size="xs"
                  class="absolute top-2.5 left-2.5 uppercase font-bold"
                >
                  {{ p.tags[0] }}
                </UBadge>
              </div>
              <div class="p-3.5">
                <div class="text-[13px] font-bold text-white leading-tight mb-1 truncate">
                  {{ localeName(p.name) }}
                </div>
                <div class="text-[11px] text-gray-500 leading-tight mb-2.5">{{ p.category }}</div>
                <div class="flex justify-between items-center">
                  <span class="text-lg font-black text-red-400">
                    <small class="text-[11px]">{{ p.priceCurrency }}</small>{{ p.priceAmount }}
                  </span>
                  <span v-if="p.soldOut" class="text-[10px] text-zinc-500">已售罄</span>
                </div>
              </div>
            </div>
          </div>
          <!-- Section Empty State -->
          <div v-else class="py-10 border border-dashed border-white/10 rounded-2xl bg-white/[0.01] text-center flex flex-col items-center justify-center">
            <div class="w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center mb-2.5 text-gold-400">
              <UIcon name="i-heroicons-shopping-bag" class="w-6 h-6" />
            </div>
            <div class="text-xs font-medium text-zinc-400">该板块暂无可用商品</div>
          </div>
        </section>

        <!-- Empty state when no sections returned -->
        <div v-if="productSections.length === 0" class="my-8 py-16 px-4 border border-dashed border-white/10 rounded-2xl bg-white/[0.01] text-center flex flex-col items-center justify-center">
          <div class="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-4 text-gold-400">
            <UIcon name="i-heroicons-sparkles" class="w-8 h-8" />
          </div>
          <h3 class="text-base font-bold text-white mb-1.5">暂无推荐商品</h3>
          <p class="text-xs text-zinc-400 max-w-sm mb-6">当前首页未配置活动板块，您可以前往全部商品页面浏览全量选购</p>
          <UButton
            to="/products"
            color="primary"
            size="md"
            class="rounded-xl font-bold px-6"
          >
            浏览全部商品
          </UButton>
        </div>
      </template>

      <!-- ── More Button ───────────────────────────────────────────────── -->
      <!-- <div class="text-center mt-3 mb-6">
        <UButton
          variant="outline"
          color="primary"
          size="lg"
          class="rounded-[10px] px-12 font-extrabold uppercase tracking-wider border-1 hover:bg-gold-400/15 hover:border-gold-400 hover:scale-105 transition-all"
          @click="() => { navigateTo('/products') }"
        >
          查看更多
        </UButton>
      </div> -->
    </div>
    <AppFooter />
  </div>
</template>

<script setup lang="ts">
import type { HomepageSection, HomeProduct } from '~/generated/api/consumer_bff.pb'

const homeApi = useHomeApi()
const { locale } = useI18n()

// ─── Banners ──────────────────────────────────────────────────────────────
const banners = ref<{ id: string; imageUrl: string; title: string; ctaUrl: string; badgeText: string }[]>([])
const bannersLoading = ref(true)

// ─── Sections ─────────────────────────────────────────────────────────────
const productSections = ref<HomepageSection[]>([])
const sectionsLoading = ref(true)

/** sectionId → products */
const sectionProducts = ref<Record<string, HomeProduct[]>>({})

/** 安全获取板块商品列表，防止 TS 对象未定义类型报错 */
function getSectionProducts(sectionId: string): HomeProduct[] {
  return sectionProducts.value[sectionId] || []
}

/** 后端已按请求语言投影为单语言串，直接返回 */
function localeName(name: string | { [k: string]: string } | undefined): string {
  if (!name) return ''
  if (typeof name === 'string') return name
  return name[locale.value] || name['zh-CN'] || name['en-US'] || Object.values(name)[0] || ''
}

/** 根据 sectionType 返回 badge 文案 */
function sectionBadge(type: string): string {
  const map: Record<string, string> = {
    new_arrival: 'NEW',
    hot_game: 'HOT',
    game: 'TOP-UP',
    giftcard: 'CARDS',
    voucher: 'VOUCHER',
    phone: 'PHONE',
  }
  return map[type] || type.toUpperCase()
}

// ─── Data fetching ─────────────────────────────────────────────────────────

/**
 * 单一聚合接口：一次返回 banner + 板块 + 板块内商品
 * GET /v1/consumer/homepage
 */
async function loadHomepage() {
  bannersLoading.value = true
  sectionsLoading.value = true
  try {
    const res = await homeApi.getHomepage()

    // 映射 BannerItem 字段（linkUrl → ctaUrl）
    banners.value = (res.banners ?? []).map(b => ({
      id: b.id,
      imageUrl: b.imageUrl,
      title: b.title,
      ctaUrl: b.linkUrl,
      badgeText: b.subtitle || b.ctaText || '',
    }))

    // sections 内已含 products（≤50 条），直接填入，无需二次请求
    const sortedSections = (res.sections ?? []).sort((a, b) => a.sortOrder - b.sortOrder)
    productSections.value = sortedSections
    for (const section of sortedSections) {
      sectionProducts.value[section.sectionId] = section.products ?? []
    }

    // 如果接口未配置或未返回任何板块，兜底查询商品列表展示“热门推荐”
    if (productSections.value.length === 0) {
      try {
        const productApi = useProductApi()
        const prodRes = await productApi.listProducts({ page: 1, pageSize: 8 })
        if (prodRes.items && prodRes.items.length > 0) {
          const fallbackSectionId = 'fallback-hot-products'
          const fallbackProducts: HomeProduct[] = prodRes.items.map(item => ({
            productId: item.productId,
            name: item.name,
            category: item.category,
            coverImageUrl: item.coverImageUrl,
            priceAmount: (Number(item.priceAmount || 0) / 100).toFixed(2),
            priceCurrency: item.priceCurrency || 'USD',
            tags: item.tags || [],
            soldOut: item.soldOut || false,
          }))

          const fallbackSection: HomepageSection = {
            sectionId: fallbackSectionId,
            name: '热门推荐',
            sectionType: 'hot_game',
            sortOrder: 1,
            activityUrl: '',
            customContent: '',
            productCount: fallbackProducts.length,
            products: fallbackProducts,
          }
          productSections.value = [fallbackSection]
          sectionProducts.value[fallbackSectionId] = fallbackProducts
        }
      } catch {}
    }
  } catch {
    banners.value = []
    productSections.value = []
  } finally {
    bannersLoading.value = false
    sectionsLoading.value = false
  }
}

// ─── Fallback static slides ────────────────────────────────────────────────
const fallbackSlides = [
  {
    kicker: '限时优惠',
    title: '限时<span class="text-gold-400">优惠</span><br />即时充值',
    description: '热门商品限时直降，支持快速到账，适合正在找高性价比充值入口的用户。',
    buttonText: '立即购买',
    badge: 'Best Deal',
    link: '/products',
    wrapperClass: 'sm:px-8',
  },
  {
    kicker: '精选推荐',
    title: '精选<span class="text-gold-400">推荐</span><br />快速到账',
    description: '同样保持高亮促销视觉，新增推荐场景，方便用户在首页快速进入热卖区。',
    buttonText: '查看推荐',
    badge: 'Hot Picks',
    link: '/products',
    wrapperClass: 'sm:px-8',
  },
]

// ─── Init ──────────────────────────────────────────────────────────────────
onMounted(() => {
  loadHomepage()
})
</script>
