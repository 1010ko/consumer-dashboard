<template>
  <div class="w-full text-fg">
    <!-- PC/移动端统一顶部导航条（嵌入 iframe 时隐藏） -->
    <ArcadePageHead
      v-if="!isEmbedded"
      :title="activity?.name || $t('wheel.tag', '幸运大转盘')"
      :subtitle="$t('wheel.centerSubtitle', '幸运大转盘，好运转不停')"
      back="/"
    />

    <!-- 加载中骨架屏 -->
    <div v-if="loading" class="grid grid-cols-1 gap-6 tab:grid-cols-12">
      <div class="card p-6 tab:col-span-7 desk:col-span-8">
        <div class="skeleton mx-auto h-6 w-32 rounded-full" />
        <div class="skeleton mx-auto mt-4 h-8 w-64 rounded" />
        <div class="skeleton mx-auto mt-8 size-72 rounded-full tab:size-88" />
        <div class="skeleton mx-auto mt-8 h-12 w-full max-w-sm rounded-xl" />
      </div>
      <div class="space-y-4 tab:col-span-5 desk:col-span-4">
        <div class="card p-5">
          <div class="skeleton h-5 w-24 rounded" />
          <div class="skeleton mt-4 h-24 w-full rounded" />
        </div>
        <div class="card p-5">
          <div class="skeleton h-5 w-24 rounded" />
          <div class="skeleton mt-4 h-28 w-full rounded" />
        </div>
      </div>
    </div>

    <!-- 错误状态 -->
    <div v-else-if="error" class="card flex flex-col items-center justify-center px-6 py-16 text-center">
      <div class="flex size-14 items-center justify-center rounded-2xl bg-red-16 text-red">
        <UIcon name="i-lucide-circle-alert" class="size-7" />
      </div>
      <h2 class="mt-4 text-base font-bold text-fg">{{ error }}</h2>
      <button class="ac-btn ac-btn--ghost mt-5" @click="load">
        {{ $t('common.retry', '重试') }}
      </button>
    </div>

    <!-- 响应式主体内容区：PC 端双列网格，移动端单列堆叠 -->
    <div v-else class="grid grid-cols-1 items-start gap-6 tab:grid-cols-12">
      <!-- 左列主舞台：转盘陈列台 + 核心抽奖操作 -->
      <section class="card relative overflow-hidden p-6 shadow-2xl tab:col-span-7 tab:p-8 desk:col-span-8">
        <!-- 舞台中心环境光效 -->
        <div
          class="pointer-events-none absolute -top-32 left-1/2 h-64 w-96 -translate-x-1/2 rounded-full bg-accent blur-3xl opacity-15"
        />

        <!-- 活动头部标签与副标题 -->
        <div class="relative text-center">
          <div class="inline-flex items-center gap-1.5 rounded-full bg-accent-32 px-3.5 py-1 text-xs font-semibold text-[#d6ccff]">
            <UIcon name="i-lucide-sparkles" class="size-3.5" />
            <span>{{ $t('wheel.tag', '幸运大转盘') }}</span>
          </div>

          <h2 class="mt-3 text-2xl font-bold text-fg tab:text-3xl">
            {{ activity?.name || $t('wheel.tag', '幸运大转盘') }}
          </h2>

          <p class="mt-1.5 text-xs font-semibold text-n56 tab:text-sm">
            {{ $t('wheel.centerSubtitle', '幸运大转盘，好运转不停 · 开启随机专属礼品') }}
          </p>

          <!-- 移动端额外展示的抽奖次数 -->
          <div class="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold tab:hidden">
            <template v-if="isGuest">
              <span class="text-n72">{{ $t('wheel.dailyLimit', { n: activity?.dailyLimit || 3 }) }}</span>
            </template>
            <template v-else-if="remainingToday > 0">
              <span class="text-[#b4a5ff]">{{ $t('wheel.remainingToday', { n: remainingToday }) }}</span>
            </template>
            <template v-else>
              <span class="text-n56">{{ $t('wheel.noRemainingToday', '今日抽奖次数已用完') }}</span>
            </template>
          </div>
        </div>

        <!-- 大转盘舞台区域 -->
        <div class="relative my-8 flex items-center justify-center">
          <div class="relative flex size-72 items-center justify-center tab:size-96 desk:size-[410px]">
            <!-- 转盘外围环形装饰光圈 -->
            <div
              class="pointer-events-none absolute inset-0 rounded-full border-4 border-amber-400/20 shadow-[0_0_40px_rgba(245,228,74,0.18)]"
            />

            <!-- 转盘本体（绑定旋转 transform） -->
            <div
              class="wheel-disc relative size-full transition-transform"
              :style="discStyle"
            >
              <svg viewBox="0 0 400 400" class="size-full select-none">
                <defs>
                  <!-- 外边框高光渐变 -->
                  <linearGradient id="wheelRim" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#ffd700" />
                    <stop offset="50%" stop-color="#b8860b" />
                    <stop offset="100%" stop-color="#daa520" />
                  </linearGradient>

                  <!-- 内阴影渐变 -->
                  <radialGradient id="discInnerGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="70%" stop-color="transparent" />
                    <stop offset="100%" stop-color="rgba(0,0,0,0.4)" />
                  </radialGradient>
                </defs>

                <!-- 外圈物理金属装饰环 -->
                <circle cx="200" cy="200" r="196" fill="#18181b" stroke="url(#wheelRim)" stroke-width="6" />
                <circle cx="200" cy="200" r="190" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1.5" />

                <!-- 轮盘外圈跑马灯装饰圆点 -->
                <g>
                  <circle
                    v-for="lampIdx in 24"
                    :key="lampIdx"
                    :cx="200 + 191 * Math.cos(((lampIdx * 15 - 90) * Math.PI) / 180)"
                    :cy="200 + 191 * Math.sin(((lampIdx * 15 - 90) * Math.PI) / 180)"
                    r="2.8"
                    :fill="lampIdx % 2 === 0 ? '#fde047' : '#ffffff'"
                    :opacity="lampIdx % 2 === 0 ? 0.9 : 0.4"
                  />
                </g>

                <!-- 各扇区切片与文字 -->
                <g id="wheelSectors">
                  <path
                    v-for="(sector, idx) in normalizedSectors"
                    :key="sector.id || idx"
                    :d="getSectorPath(idx, normalizedSectors.length)"
                    :fill="getSectorColor(sector, idx)"
                    stroke="rgba(255,255,255,0.12)"
                    stroke-width="1"
                  />
                </g>

                <!-- 内边缘微暗阴影 -->
                <circle cx="200" cy="200" r="185" fill="url(#discInnerGlow)" />

                <!-- 扇区内容（奖品名称及小图标/金额） -->
                <g
                  v-for="(sector, idx) in normalizedSectors"
                  :key="`content-${sector.id || idx}`"
                  :transform="`rotate(${(idx * (360 / normalizedSectors.length))} 200 200)`"
                >
                  <!-- 奖品名称 -->
                  <text
                    x="200"
                    y="55"
                    text-anchor="middle"
                    fill="#ffffff"
                    font-size="12"
                    font-weight="800"
                    class="drop-shadow-sm"
                  >
                    {{ truncateText(sector.name, 7) }}
                  </text>

                  <!-- 奖品价值或副标 -->
                  <text
                    x="200"
                    y="72"
                    text-anchor="middle"
                    fill="#fde047"
                    font-size="10"
                    font-weight="700"
                  >
                    {{ formatPrizePrice(sector.displayPrice, sector.currency) }}
                  </text>
                </g>
              </svg>
            </div>

            <!-- 中心抽奖指针与操控轴心（固定不转动） -->
            <div class="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
              <!-- 指向 12 点钟方向的顶部三角指针 -->
              <div class="pointer-events-auto absolute -top-3 flex flex-col items-center drop-shadow-xl">
                <svg viewBox="0 0 32 42" class="h-10 w-8 fill-current text-amber-400">
                  <path d="M16 42 L3 10 C0 4 5 0 11 0 L21 0 C27 0 32 4 29 10 Z" />
                </svg>
              </div>

              <!-- 中心圆形按钮 -->
              <button
                type="button"
                class="pointer-events-auto relative flex size-18 items-center justify-center rounded-full border-4 border-amber-300 bg-gradient-to-b from-amber-400 via-amber-500 to-amber-600 text-ink shadow-[0_4px_24px_rgba(245,228,74,0.45)] transition-all hover:scale-105 active:scale-95 focus:outline-none disabled:opacity-85 disabled:hover:scale-100 tab:size-22"
                :disabled="!canDraw && !isGuest"
                @click="spin"
              >
                <div class="flex flex-col items-center justify-center text-center">
                  <UIcon
                    v-if="isSpinning"
                    name="i-lucide-loader-circle"
                    class="size-6 animate-spin text-ink"
                  />
                  <template v-else>
                    <span class="text-xs font-black tracking-tight tab:text-sm">
                      {{ isGuest ? $t('activity.login', '登录') : $t('wheel.drawBtn', '抽奖') }}
                    </span>
                    <span class="text-[9px] font-bold opacity-85">GO!</span>
                  </template>
                </div>
              </button>
            </div>
          </div>
        </div>

        <!-- 开启抽奖主操作区（配合移动端及无障碍点击） -->
        <div class="mx-auto mt-6 flex max-w-sm flex-col items-center">
          <button
            type="button"
            class="ac-btn ac-btn--primary h-12 w-full text-base"
            :disabled="!canDraw && !isGuest"
            @click="spin"
          >
            <UIcon
              v-if="isSpinning"
              name="i-lucide-loader-circle"
              class="size-5 animate-spin"
            />
            <UIcon
              v-else-if="isGuest"
              name="i-lucide-log-in"
              class="size-5"
            />
            <UIcon
              v-else
              name="i-lucide-sparkles"
              class="size-5"
            />

            <span>
              {{
                isSpinning
                  ? $t('wheel.drawing', '转盘旋转中…')
                  : isGuest
                    ? $t('wheel.loginToDraw', '登录参与抽奖')
                    : isPaused
                      ? $t('wheel.statusPaused', '活动已暂停')
                      : isEnded
                        ? $t('wheel.statusEnded', '活动已结束')
                        : remainingToday <= 0
                          ? $t('wheel.noRemainingToday', '今日抽奖次数已用完')
                          : $t('wheel.drawBtn', '立即抽奖')
              }}
            </span>
          </button>

          <!-- 辅助提示 -->
          <p class="mt-3 text-center text-xs font-medium text-n56">
            <template v-if="isGuest">
              {{ $t('activity.guestNotice', '请登录账号后参与活动，每日限量免费抽奖。') }}
            </template>
            <template v-else-if="remainingToday > 0">
              {{ $t('wheel.remainingToday', { n: remainingToday }) }}
            </template>
            <template v-else>
              {{ $t('wheel.noRemainingToday', '今日抽奖次数已用完，明日零点刷新') }}
            </template>
          </p>
        </div>
      </section>

      <!-- 右列边栏：中奖记录榜 + 奖池一览 + 规则说明 -->
      <aside class="space-y-5 tab:col-span-5 desk:col-span-4">
        <!-- 卡片1：🏆 中奖记录（直接展示当前用户的中奖记录） -->
        <div class="card p-5 shadow-lg">
          <div class="flex items-center justify-between border-b border-n8 pb-3">
            <div class="flex items-center gap-2 text-sm font-bold text-fg">
              <span class="text-base">🏆</span>
              <span>{{ $t('wheel.recordsTitle', '中奖记录') }}</span>
            </div>
            <span v-if="!isGuest && myRecords.length > 0" class="text-[11px] font-medium text-n56">
              {{ myRecords.length }} 条记录
            </span>
          </div>

          <div class="mt-3 max-h-52 space-y-2.5 overflow-y-auto no-scrollbar tab:max-h-60">
            <div
              v-if="isGuest"
              class="py-6 text-center text-xs font-medium text-n56"
            >
              <p>{{ $t('wheel.loginToViewRecords', '登录后查看中奖记录') }}</p>
              <button
                type="button"
                class="ac-btn ac-btn--ghost ac-btn--sm mt-2.5"
                @click="login"
              >
                {{ $t('activity.login', '登录') }}
              </button>
            </div>

            <div
              v-else-if="myRecords.length === 0"
              class="py-6 text-center text-xs font-medium text-n56"
            >
              {{ $t('wheel.noRecords', '暂无中奖记录') }}
            </div>

            <div
              v-for="rec in myRecords"
              :key="rec.id"
              class="flex items-center justify-between rounded-lg bg-white/5 p-3 text-xs transition-colors hover:bg-white/10"
            >
              <div class="min-w-0 flex-1">
                <p class="truncate font-bold text-fg">{{ rec.prizeName }}</p>
                <p v-if="rec.createdAt" class="mt-0.5 text-[11px] font-medium text-n56">
                  {{ rec.createdAt }}
                </p>
              </div>

              <div class="shrink-0 ml-2">
                <NuxtLink
                  v-if="rec.entitlementId"
                  :to="storeContext.path(`/entitlements/${rec.entitlementId}`)"
                  class="rounded-full bg-accent px-3 py-1 text-xs font-semibold no-underline hover:bg-accent-hover"
                >
                  {{ $t('wheel.viewEntitlement', '查看') }}
                </NuxtLink>
              </div>
            </div>
          </div>
        </div>

        <!-- 卡片2：🎁 转盘奖池一览 -->
        <div class="card p-5 shadow-lg">
          <div class="flex items-center justify-between border-b border-n8 pb-3">
            <div class="flex items-center gap-2 text-sm font-bold text-fg">
              <UIcon name="i-lucide-gift" class="size-4 text-[#b4a5ff]" />
              <span>{{ $t('wheel.prizePool', '转盘奖池') }}</span>
            </div>
            <span class="text-[11px] font-medium text-n56">
              {{ normalizedSectors.length }} 种奖品
            </span>
          </div>

          <div class="mt-3 max-h-52 space-y-2.5 overflow-y-auto no-scrollbar tab:max-h-60">
            <div
              v-for="sec in normalizedSectors"
              :key="sec.id"
              class="flex items-center justify-between rounded-lg bg-white/5 p-3 text-xs"
            >
              <div class="min-w-0 flex-1">
                <p class="truncate font-bold text-fg">{{ sec.name }}</p>
                <p class="mt-0.5 text-[11px] font-medium text-n56">
                  {{ $t('wheel.remainingStock', { n: sec.remaining }) }}
                </p>
              </div>

              <div class="text-right shrink-0 ml-2">
                <span class="font-bold text-[#b4a5ff]">
                  {{ formatPrizePrice(sec.displayPrice, sec.currency) }}
                </span>
                <p v-if="sec.probability" class="text-[10px] text-n56 font-mono">
                  {{ (sec.probability / 10).toFixed(1) }}%
                </p>
              </div>
            </div>
          </div>
        </div>

        <!-- 卡片3：📜 活动规则 -->
        <div class="card p-5 shadow-lg">
          <div class="flex items-center gap-2 border-b border-n8 pb-3 text-sm font-bold text-fg">
            <UIcon name="i-lucide-scroll-text" class="size-4 text-[#b4a5ff]" />
            <span>{{ $t('wheel.rulesTitle', '活动规则') }}</span>
          </div>

          <div class="mt-3 space-y-2 text-xs leading-relaxed font-normal text-n72">
            <p v-for="(rule, idx) in rulesList" :key="idx">
              {{ rule }}
            </p>
          </div>
        </div>
      </aside>
    </div>

    <!-- 弹窗：恭喜中奖祝贺弹窗 -->
    <Transition name="fade">
      <div
        v-if="showPrizeModal && drawnRecord"
        class="fixed inset-0 z-50 flex items-center justify-center bg-ink/80 p-4 backdrop-blur-sm"
      >
        <div class="relative w-full max-w-sm overflow-hidden rounded-3xl bg-surface-card p-6 text-center shadow-2xl ring-1 ring-inset ring-n16">
          <!-- 庆祝光晕 -->
          <div class="pointer-events-none absolute -top-20 left-1/2 size-40 -translate-x-1/2 rounded-full bg-accent/25 blur-2xl" />

          <!-- 奖品图标 -->
          <div class="relative mx-auto mt-2 flex size-20 items-center justify-center rounded-2xl bg-gradient-to-tr from-accent to-yellow shadow-lg shadow-accent/20 text-ink">
            <UIcon name="i-lucide-gift" class="size-11" />
          </div>

          <!-- 恭喜文案 -->
          <h3 class="mt-4 text-xl font-bold text-fg">
            {{ $t('wheel.congrats', '恭喜您中奖啦！') }}
          </h3>

          <!-- 中奖奖品名称 -->
          <div class="mt-3 rounded-xl bg-n8 p-3.5">
            <p class="text-base font-bold text-[#b4a5ff]">
              {{ drawnRecord.prizeName }}
            </p>
            <p class="mt-1 text-xs font-medium text-n56">
              {{ $t('wheel.prizeGrantedNotice', '中奖权益已直接存入您的账户') }}
            </p>
          </div>

          <!-- 操作按钮组 -->
          <div class="mt-6 flex flex-col gap-2.5">
            <NuxtLink
              :to="resultTarget"
              class="ac-btn ac-btn--primary w-full no-underline"
              @click="closePrizeModal"
            >
              {{ $t('wheel.viewEntitlement', '查看我的权益') }}
            </NuxtLink>

            <button
              v-if="remainingToday > 0"
              type="button"
              class="ac-btn ac-btn--ghost w-full"
              @click="spinAgain"
            >
              {{ $t('wheel.drawAgain', '再抽一次') }} ({{ remainingToday }})
            </button>

            <button
              type="button"
              class="ac-btn w-full bg-transparent text-secondary hover:text-fg"
              @click="closePrizeModal"
            >
              {{ $t('wheel.close', '关闭') }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import ArcadePageHead from '../components/ArcadePageHead.vue'
import type { WheelPageVM } from '~/composables/useWheelPage'
import type { WheelSector } from '~/generated/v1/consumer_wheel.pb'
import { formatMoney } from '~/utils/money'

const props = defineProps<{ vm: WheelPageVM }>()
const {
  activity,
  loading,
  error,
  remainingToday,
  isSpinning,
  currentRotation,
  drawnRecord,
  myRecords,
  showPrizeModal,
  isGuest,
  sectors,
  isPaused,
  isEnded,
  canDraw,
  rulesList,
  resultTarget,
  load,
  spin,
  spinAgain,
  closePrizeModal,
  login,
} = props.vm

const route = useRoute()
const storeContext = useStoreContext()
const isEmbedded = computed(() => route.query.embed === '1')

/**
 * 确保至少有扇区数据展示，若接口尚未配置扇区，提供一组默认兜底扇区保持盘面完整
 */
const normalizedSectors = computed<WheelSector[]>(() => {
  if (sectors.value.length > 0) return sectors.value
  return Array.from({ length: 8 }, (_, i) => ({
    id: `placeholder-${i}`,
    position: i,
    color: '',
    skuId: '',
    productId: '',
    name: `礼品 ${i + 1}`,
    currency: 'CNY',
    displayPrice: '0',
    quantity: 1,
    grantedCount: 0,
    remaining: 1,
    probability: 125,
  }))
})

/**
 * 转盘旋转样式
 */
const discStyle = computed(() => ({
  transform: `rotate(${currentRotation.value}deg)`,
  transition: isSpinning.value
    ? 'transform 4.5s cubic-bezier(0.2, 0.8, 0.15, 1)'
    : 'none',
}))

/**
 * 计算扇区 SVG Path（0 号扇区居顶部 12 点钟中心）
 */
function getSectorPath(index: number, total: number): string {
  const cx = 200
  const cy = 200
  const r = 186
  const delta = 360 / total
  const startAngle = index * delta - 90 - delta / 2
  const endAngle = startAngle + delta

  const radStart = (startAngle * Math.PI) / 180
  const radEnd = (endAngle * Math.PI) / 180

  const x1 = cx + r * Math.cos(radStart)
  const y1 = cy + r * Math.sin(radStart)
  const x2 = cx + r * Math.cos(radEnd)
  const y2 = cy + r * Math.sin(radEnd)

  return `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`
}

/**
 * 扇区颜色：优先后台配置，无配置则采用轻奢交替色系
 */
// 未配置颜色的扇区：arcade 紫与深紫交替（白字在两色上对比度都 ≥ 4.5）
const DEFAULT_COLORS = ['#5236e0', '#3c1f42']
function getSectorColor(sector: WheelSector, index: number): string {
  if (sector.color && sector.color.startsWith('#')) return sector.color
  return DEFAULT_COLORS[index % DEFAULT_COLORS.length] ?? '#3c1f42'
}

function truncateText(text: string, maxLen = 6): string {
  if (!text) return ''
  return text.length > maxLen ? `${text.slice(0, maxLen)}…` : text
}

function formatPrizePrice(price: string | number | undefined | null, currency = 'USD'): string {
  if (price == null || price === '' || Number(price) === 0) return ''
  const raw = String(price)
  const minor = raw.includes('.') ? Math.round(Number(raw) * 100) : Number(raw)
  return formatMoney(minor, currency || 'USD')
}
</script>

<style scoped>
/* 转盘平滑过渡与渐变遮罩 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>

