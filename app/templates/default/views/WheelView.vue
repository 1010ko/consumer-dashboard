<template>
  <div class="w-full text-fg">
    <MarketPageHead
      v-if="!isEmbedded"
      :title="activity?.name || $t('wheel.tag', '幸运大转盘')"
      :subtitle="$t('wheel.centerSubtitle', '幸运大转盘，好运转不停')"
      parent="/"
    />

    <!-- 加载中骨架屏 -->
    <div v-if="loading" class="grid grid-cols-1 gap-5 tab:grid-cols-12">
      <div class="skeleton h-[560px] rounded-xl tab:col-span-7 desk:col-span-8" />
      <div class="flex flex-col gap-4 tab:col-span-5 desk:col-span-4">
        <div class="skeleton h-40 rounded-lg" />
        <div class="skeleton h-48 rounded-lg" />
      </div>
    </div>

    <!-- 错误状态 -->
    <div v-else-if="error" class="card flex flex-col items-center justify-center px-6 py-16 text-center">
      <span class="mk-status mk-status--error h-14 w-14">
        <UIcon name="i-lucide-circle-alert" style="width: 28px; height: 28px" />
      </span>
      <h2 class="mt-4 text-base font-semibold text-fg">{{ error }}</h2>
      <button type="button" class="btn btn--outline btn--md mt-5 h-10 rounded-lg px-6" @click="load">
        {{ $t('common.retry', '重试') }}
      </button>
    </div>

    <!-- 主体：PC 端舞台 + 右栏，移动端单列 -->
    <div v-else class="grid grid-cols-1 items-start gap-5 tab:grid-cols-12">
      <MarketGameStage
        class="tab:col-span-7 desk:col-span-8"
        icon="i-lucide-sparkles"
        :tag="$t('wheel.tag', '幸运大转盘')"
        :title="isEmbedded ? (activity?.name || $t('wheel.tag', '幸运大转盘')) : undefined"
        :subtitle="isEmbedded ? $t('wheel.centerSubtitle', '幸运大转盘，好运转不停 · 开启随机专属礼品') : undefined"
        :status="isGuest
          ? $t('wheel.dailyLimit', { n: activity?.dailyLimit || 3 })
          : remainingToday > 0
            ? $t('wheel.remainingToday', { n: remainingToday })
            : $t('wheel.noRemainingToday', '今日抽奖次数已用完')"
        :status-tone="!isGuest && remainingToday > 0 ? 'highlight' : 'muted'"
        :hint="isGuest
          ? $t('activity.guestNotice', '请登录账号后参与活动，每日限量免费抽奖。')
          : remainingToday > 0
            ? $t('wheel.remainingToday', { n: remainingToday })
            : $t('wheel.noRemainingToday', '今日抽奖次数已用完，明日零点刷新')"
      >
        <!-- 转盘舞台 -->
        <div class="my-6 flex items-center justify-center tab:my-8">
          <div class="relative flex size-72 items-center justify-center tab:size-96 desk:size-[410px]">
            <!-- 外围光圈 -->
            <div
              class="pointer-events-none absolute -inset-2 rounded-full"
              style="box-shadow: 0 0 0 1px rgb(253 230 138 / 0.18), 0 0 48px rgb(253 230 138 / 0.16)"
            />

            <!-- 转盘本体（绑定旋转 transform） -->
            <div class="wheel-disc relative size-full transition-transform" :style="discStyle">
              <svg viewBox="0 0 400 400" class="size-full select-none">
                <defs>
                  <!-- 外边框金属渐变 -->
                  <linearGradient id="wheelRim" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#fde68a" />
                    <stop offset="50%" stop-color="#d97706" />
                    <stop offset="100%" stop-color="#fcd34d" />
                  </linearGradient>
                  <!-- 内阴影渐变 -->
                  <radialGradient id="discInnerGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="70%" stop-color="transparent" />
                    <stop offset="100%" stop-color="rgba(0,0,0,0.28)" />
                  </radialGradient>
                </defs>

                <!-- 外圈金属装饰环 -->
                <circle cx="200" cy="200" r="196" fill="#1b1531" stroke="url(#wheelRim)" stroke-width="6" />

                <!-- 外圈跑马灯圆点 -->
                <g>
                  <circle
                    v-for="lampIdx in 24"
                    :key="lampIdx"
                    :cx="200 + 191 * Math.cos(((lampIdx * 15 - 90) * Math.PI) / 180)"
                    :cy="200 + 191 * Math.sin(((lampIdx * 15 - 90) * Math.PI) / 180)"
                    r="2.8"
                    :fill="lampIdx % 2 === 0 ? '#fde68a' : '#ffffff'"
                    :opacity="lampIdx % 2 === 0 ? 0.95 : 0.5"
                  />
                </g>

                <!-- 各扇区切片 -->
                <g id="wheelSectors">
                  <path
                    v-for="(sector, idx) in normalizedSectors"
                    :key="sector.id || idx"
                    :d="getSectorPath(idx, normalizedSectors.length)"
                    :style="{ fill: getSectorColor(sector, idx) }"
                    stroke="rgba(255,255,255,0.18)"
                    stroke-width="1"
                  />
                </g>

                <!-- 内边缘微暗阴影 -->
                <circle cx="200" cy="200" r="185" fill="url(#discInnerGlow)" />

                <!-- 扇区文字（奖品名称 / 价值） -->
                <g
                  v-for="(sector, idx) in normalizedSectors"
                  :key="`content-${sector.id || idx}`"
                  :transform="`rotate(${(idx * (360 / normalizedSectors.length))} 200 200)`"
                >
                  <text x="200" y="55" text-anchor="middle" fill="#ffffff" font-size="12" font-weight="600">
                    {{ truncateText(sector.name, 7) }}
                  </text>
                  <text x="200" y="72" text-anchor="middle" fill="#fde68a" font-size="10" font-weight="600">
                    {{ formatPrizePrice(sector.displayPrice, sector.currency) }}
                  </text>
                </g>
              </svg>
            </div>

            <!-- 指针与中心按钮（固定不转） -->
            <div class="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
              <div class="pointer-events-auto absolute -top-3 flex flex-col items-center drop-shadow-xl">
                <svg viewBox="0 0 32 42" class="h-10 w-8" style="fill: #fbbf24">
                  <path d="M16 42 L3 10 C0 4 5 0 11 0 L21 0 C27 0 32 4 29 10 Z" />
                </svg>
              </div>

              <button
                type="button"
                class="wheel-hub pointer-events-auto relative flex size-18 items-center justify-center rounded-full bg-white text-fg tab:size-22"
                :disabled="!canDraw && !isGuest"
                @click="spin"
              >
                <span class="flex flex-col items-center justify-center text-center">
                  <UIcon v-if="isSpinning" name="i-lucide-loader-circle" class="animate-spin text-accent" style="width: 24px; height: 24px" />
                  <template v-else>
                    <span class="text-sm font-semibold text-accent-pressed">
                      {{ isGuest ? $t('activity.login', '登录') : $t('wheel.drawBtn', '抽奖') }}
                    </span>
                    <span class="text-[10px] font-semibold text-n56">GO!</span>
                  </template>
                </span>
              </button>
            </div>
          </div>
        </div>

        <template #action>
          <button
            type="button"
            class="btn btn--filled btn--md h-12 w-full rounded-lg text-base font-semibold"
            :disabled="!canDraw && !isGuest"
            @click="spin"
          >
            <UIcon v-if="isSpinning" name="i-lucide-loader-circle" class="size-5 animate-spin" />
            <UIcon v-else-if="isGuest" name="i-lucide-log-in" class="size-5" />
            <UIcon v-else name="i-lucide-sparkles" class="size-5" />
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
        </template>
      </MarketGameStage>

      <MarketGamePanels
        class="tab:col-span-5 desk:col-span-4"
        :is-guest="isGuest"
        :records="myRecords"
        :prizes="poolItems"
        :rules="rulesList"
        :labels="{
          records: $t('wheel.recordsTitle', '中奖记录'),
          recordsCount: `${myRecords.length} 条记录`,
          loginToView: $t('wheel.loginToViewRecords', '登录后查看中奖记录'),
          login: $t('activity.login', '登录'),
          noRecords: $t('wheel.noRecords', '暂无中奖记录'),
          view: $t('wheel.viewEntitlement', '查看'),
          pool: $t('wheel.prizePool', '转盘奖池'),
          poolCount: `${normalizedSectors.length} 种奖品`,
          rules: $t('wheel.rulesTitle', '活动规则'),
        }"
        @login="login"
      />
    </div>

    <!-- 中奖弹窗 -->
    <MarketPrizeModal
      :open="!!(showPrizeModal && drawnRecord)"
      :title="$t('wheel.congrats', '恭喜您中奖啦！')"
      :prize-name="drawnRecord?.prizeName || ''"
      :notice="$t('wheel.prizeGrantedNotice', '中奖权益已直接存入您的账户')"
      :to="resultTarget"
      :view-label="$t('wheel.viewEntitlement', '查看我的权益')"
      :again-label="remainingToday > 0 ? `${$t('wheel.drawAgain', '再抽一次')} (${remainingToday})` : undefined"
      :close-label="$t('wheel.close', '关闭')"
      @again="spinAgain"
      @close="closePrizeModal"
    />
  </div>
</template>

<script setup lang="ts">
import type { WheelPageVM } from '~/composables/useWheelPage'
import type { WheelSector } from '~/generated/v1/consumer_wheel.pb'
import { formatMoney } from '~/utils/money'
import MarketGamePanels from '../components/MarketGamePanels.vue'
import MarketGameStage from '../components/MarketGameStage.vue'
import MarketPageHead from '../components/MarketPageHead.vue'
import MarketPrizeModal from '../components/MarketPrizeModal.vue'
import { useMarketAccent } from '../useMarketAccent'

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

const { t } = useI18n()
const route = useRoute()
const isEmbedded = computed(() => route.query.embed === '1')
// 嵌入 iframe 时走 activity 布局，不经过 default 布局，主题色要自己注入
useMarketAccent()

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

const poolItems = computed(() => normalizedSectors.value.map(sec => ({
  id: sec.id,
  name: sec.name,
  sub: t('wheel.remainingStock', { n: sec.remaining }),
  price: formatPrizePrice(sec.displayPrice, sec.currency),
  probability: sec.probability,
})))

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
 * 扇区颜色：优先后台配置；无配置时主色（压暗一档，白字够清楚）与深紫交替
 */
const DEFAULT_COLORS = ['var(--color-accent-pressed)', '#2e2150']
function getSectorColor(sector: WheelSector, index: number): string {
  if (sector.color && sector.color.startsWith('#')) return sector.color
  return DEFAULT_COLORS[index % DEFAULT_COLORS.length]!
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
/* 中心按钮：白底 + 金色描边；按压收缩（只在可点时） */
.wheel-hub {
  box-shadow: 0 0 0 4px #fcd34d, 0 6px 20px rgb(0 0 0 / 0.35);
  transition: transform 160ms var(--mk-ease-out);
}
.wheel-hub:active:not(:disabled) { transform: scale(0.95); }
.wheel-hub:disabled { opacity: 0.9; cursor: not-allowed; }
@media (hover: hover) and (pointer: fine) {
  .wheel-hub:hover:not(:disabled) { transform: scale(1.04); }
}
@media (prefers-reduced-motion: reduce) {
  .wheel-hub:hover:not(:disabled), .wheel-hub:active:not(:disabled) { transform: none; }
}
</style>
