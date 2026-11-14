<template>
  <div class="w-full text-fg">
    <!-- PC/移动端统一顶部导航条（嵌入 iframe 时隐藏） -->
    <ArcadePageHead
      v-if="!isEmbedded"
      :title="activity?.name || $t('blindbox.tag', '盲盒抽奖')"
      :subtitle="$t('blindbox.centerSubtitle', '更多惊喜，安心娱乐')"
      back="/"
    />

    <!-- 加载中骨架屏 -->
    <div v-if="loading" class="grid grid-cols-1 gap-6 tab:grid-cols-12">
      <div class="card p-6 tab:col-span-7 desk:col-span-8">
        <div class="skeleton mx-auto h-6 w-32 rounded-full" />
        <div class="skeleton mx-auto mt-4 h-8 w-64 rounded" />
        <div class="skeleton mx-auto mt-8 h-48 w-full max-w-md rounded-2xl" />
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
      <!-- 左列主舞台：盲盒陈列台 + 核心开启操作 -->
      <section class="card relative overflow-hidden p-6 shadow-2xl tab:col-span-7 tab:p-8 desk:col-span-8">
        <!-- 舞台中心环境光效（与项目品牌黄金/青柠色调统一） -->
        <div
          class="pointer-events-none absolute -top-32 left-1/2 h-64 w-96 -translate-x-1/2 rounded-full blur-3xl opacity-15"
          :class="style === 'gold' ? 'bg-amber-400' : style === 'diamond' ? 'bg-cyan-400' : 'bg-accent'"
        />

        <!-- 活动头部标签与副标题 -->
        <div class="relative text-center">
          <div class="inline-flex items-center gap-1.5 rounded-full bg-accent-32 px-3.5 py-1 text-xs font-semibold text-[#d6ccff]">
            <UIcon name="i-lucide-gift" class="size-3.5" />
            <span>{{ $t('blindbox.tag', '盲盒抽奖') }}</span>
          </div>

          <h2 class="mt-3 text-2xl font-bold text-fg tab:text-3xl">
            {{ activity?.name || $t('blindbox.tag', '盲盒抽奖') }}
          </h2>

          <p class="mt-1.5 text-xs font-semibold text-n56 tab:text-sm">
            {{ $t('blindbox.centerSubtitle', '更多惊喜，安心娱乐 · 开启随机专属礼品') }}
          </p>

          <!-- 移动端额外展示的抽奖次数 -->
          <div class="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold tab:hidden">
            <template v-if="isGuest">
              <span class="text-n72">{{ $t('blindbox.dailyLimit', { n: activity?.dailyLimit || 3 }) }}</span>
            </template>
            <template v-else-if="remainingToday > 0">
              <span class="text-[#b4a5ff]">{{ $t('blindbox.remainingToday', { n: remainingToday }) }}</span>
            </template>
            <template v-else>
              <span class="text-n56">{{ $t('blindbox.noRemainingToday', '今日抽奖次数已用完') }}</span>
            </template>
          </div>
        </div>

        <!-- 盲盒陈列台：支持 3 个或配置个盲盒横向排布 -->
        <div class="relative my-8 flex items-end justify-center gap-4 tab:my-10 tab:gap-8">
          <button
            v-for="index in boxes"
            :key="index"
            type="button"
            class="group relative flex flex-1 max-w-[140px] flex-col items-center focus:outline-none"
            :disabled="boxOpening"
            @click="selectBox(index)"
          >
            <!-- 盲盒本体与底座 -->
            <div
              class="box-wrapper relative flex w-full flex-col items-center justify-center transition-all duration-300"
              :class="{
                'box--opening': boxOpening && selectedBoxIndex === index,
                'box--selected': selectedBoxIndex === index,
              }"
            >
              <!-- 沉浸式暗黑质感底座 -->
              <div
                class="box-pedestal relative flex aspect-square w-full flex-col items-center justify-center rounded-2xl border transition-all duration-300"
                :class="[
                  selectedBoxIndex === index
                    ? 'border-accent bg-accent-16/30 shadow-[0_0_24px_rgba(98,66,252,0.5)] scale-105'
                    : 'border-white/10 bg-surface-card hover:border-white/20 hover:bg-n8',
                ]"
              >
                <!-- 精雕 3D 礼品盒矢量图 -->
                <div class="gift-icon relative flex size-16 items-center justify-center drop-shadow-lg tab:size-20">
                  <svg viewBox="0 0 64 64" class="size-full fill-none">
                    <!-- 盒子主体 -->
                    <rect
                      x="10"
                      y="24"
                      width="44"
                      height="34"
                      rx="6"
                      :fill="style === 'gold' ? '#f59e0b' : style === 'diamond' ? '#0ea5e9' : '#dc2626'"
                    />
                    <!-- 底部渐变阴影 -->
                    <rect x="10" y="52" width="44" height="6" rx="2" fill="rgba(0,0,0,0.25)" />
                    <!-- 纵向主丝带（与品牌黄金色调契合） -->
                    <rect x="28" y="24" width="8" height="34" fill="#f5e44a" />
                    <!-- 盒盖 -->
                    <rect
                      x="7"
                      y="18"
                      width="50"
                      height="9"
                      rx="3"
                      :fill="style === 'gold' ? '#d97706' : style === 'diamond' ? '#0284c7' : '#b91c1c'"
                    />
                    <!-- 盒盖丝带 -->
                    <rect x="28" y="18" width="8" height="9" fill="#fcff65" />
                    <!-- 蝴蝶结左翼 -->
                    <path d="M30 18 C22 10, 16 16, 28 18 Z" fill="#f5e44a" />
                    <!-- 蝴蝶结右翼 -->
                    <path d="M34 18 C42 10, 48 16, 36 18 Z" fill="#f5e44a" />
                    <!-- 蝴蝶结中心宝石扣 -->
                    <circle cx="32" cy="18" r="3.2" fill="#f6b535" />
                  </svg>
                </div>

                <!-- 选定角标或高光 -->
                <div class="pointer-events-none absolute inset-x-2 top-1 h-3 rounded-t-xl bg-white/10 blur-[1px]" />
              </div>

              <!-- 选框文字标签 -->
              <span
                class="mt-2.5 text-xs font-bold transition-colors tab:text-sm"
                :class="selectedBoxIndex === index ? 'text-[#b4a5ff]' : 'text-n56 group-hover:text-n72'"
              >
                {{ selectedBoxIndex === index ? $t('blindbox.selected', '已选此盒') : `盲盒 ${index + 1}` }}
              </span>
            </div>
          </button>
        </div>

        <!-- 开启盲盒操作区（使用项目规范的核心主按钮样式） -->
        <div class="mx-auto mt-6 flex max-w-sm flex-col items-center">
          <button
            type="button"
            class="ac-btn ac-btn--primary h-12 w-full text-base"
            :disabled="!canDraw && !isGuest"
            @click="draw"
          >
            <UIcon
              v-if="boxOpening"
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
                boxOpening
                  ? $t('blindbox.drawing', '正在开启盲盒…')
                  : isGuest
                    ? $t('blindbox.loginToDraw', '登录参与抽奖')
                    : isPaused
                      ? $t('blindbox.statusPaused', '活动已暂停')
                      : isEnded
                        ? $t('blindbox.statusEnded', '活动已结束')
                        : remainingToday <= 0
                          ? $t('blindbox.noRemainingToday', '今日抽奖次数已用完')
                          : $t('blindbox.drawBtn', '开启盲盒')
              }}
            </span>
          </button>

          <!-- 辅助提示 -->
          <p class="mt-3 text-center text-xs font-medium text-n56">
            <template v-if="isGuest">
              {{ $t('activity.guestNotice', '请登录账号后参与活动，每日限量免费开盒。') }}
            </template>
            <template v-else-if="remainingToday > 0">
              {{ $t('blindbox.remainingToday', { n: remainingToday }) }}
            </template>
            <template v-else>
              {{ $t('blindbox.noRemainingToday', '今日抽奖次数已用完，明日零点刷新') }}
            </template>
          </p>
        </div>
      </section>

      <!-- 右列边栏：中奖记录榜 + 奖池一览 + 规则说明 -->
      <aside class="space-y-5 tab:col-span-5 desk:col-span-4">
        <!-- 卡片1：🏆 中奖记录 -->
        <div class="card p-5 shadow-lg">
          <div class="flex items-center justify-between border-b border-n8 pb-3">
            <div class="flex items-center gap-2 text-sm font-bold text-fg">
              <span class="text-base">🏆</span>
              <span>{{ $t('blindbox.recordsTitle', '中奖记录') }}</span>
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
              <p>{{ $t('blindbox.loginToViewRecords', '登录后查看中奖记录') }}</p>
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
              {{ $t('blindbox.noRecords', '暂无中奖记录') }}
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
                  {{ $t('blindbox.viewEntitlement', '查看') }}
                </NuxtLink>
              </div>
            </div>
          </div>
        </div>

        <!-- 卡片2：🎁 盲盒奖池一览 -->
        <div class="card p-5 shadow-lg">
          <div class="flex items-center justify-between border-b border-n8 pb-3">
            <div class="flex items-center gap-2 text-sm font-bold text-fg">
              <UIcon name="i-lucide-gift" class="size-4 text-[#b4a5ff]" />
              <span>{{ $t('blindbox.prizePool', '盲盒奖池') }}</span>
            </div>
            <span class="text-[11px] font-medium text-n56">
              {{ (activity?.prizes || []).length }} 种奖品
            </span>
          </div>

          <div class="mt-3 max-h-52 space-y-2.5 overflow-y-auto no-scrollbar tab:max-h-60">
            <div
              v-for="prize in activity?.prizes || []"
              :key="prize.id"
              class="flex items-center justify-between rounded-lg bg-white/5 p-3 text-xs"
            >
              <div class="min-w-0 flex-1">
                <p class="truncate font-bold text-fg">{{ prize.name }}</p>
                <p class="mt-0.5 text-[11px] font-medium text-n56">
                  {{ $t('blindbox.remainingStock', { n: prize.remaining }) }}
                </p>
              </div>

              <div class="text-right shrink-0 ml-2">
                <span class="font-bold text-[#b4a5ff]">
                  {{ formatPrizePrice(prize.displayPrice, prize.currency) }}
                </span>
                <p v-if="prize.probability" class="text-[10px] text-n56 font-mono">
                  {{ (prize.probability / 10).toFixed(1) }}%
                </p>
              </div>
            </div>
          </div>
        </div>

        <!-- 卡片3：📜 活动规则 -->
        <div class="card p-5 shadow-lg">
          <div class="flex items-center gap-2 border-b border-n8 pb-3 text-sm font-bold text-fg">
            <UIcon name="i-lucide-scroll-text" class="size-4 text-[#b4a5ff]" />
            <span>{{ $t('blindbox.rulesTitle', '活动规则') }}</span>
          </div>

          <div class="mt-3 space-y-2 text-xs leading-relaxed font-normal text-n72">
            <p v-for="(rule, idx) in rulesList" :key="idx">
              {{ rule }}
            </p>
          </div>
        </div>
      </aside>
    </div>

    <!-- 弹窗1：恭喜中奖祝贺弹窗 -->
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
            {{ $t('blindbox.congrats', '恭喜您中奖啦！') }}
          </h3>

          <!-- 中奖奖品名称 -->
          <div class="mt-3 rounded-xl bg-n8 p-3.5">
            <p class="text-base font-bold text-[#b4a5ff]">
              {{ drawnRecord.prizeName }}
            </p>
            <p class="mt-1 text-xs font-medium text-n56">
              {{ $t('blindbox.prizeGrantedNotice', '中奖权益已直接存入您的账户') }}
            </p>
          </div>

          <!-- 操作按钮组 -->
          <div class="mt-6 flex flex-col gap-2.5">
            <NuxtLink
              :to="resultTarget"
              class="ac-btn ac-btn--primary w-full no-underline"
              @click="closePrizeModal"
            >
              {{ $t('blindbox.viewEntitlement', '查看我的权益') }}
            </NuxtLink>

            <button
              v-if="remainingToday > 0"
              type="button"
              class="ac-btn ac-btn--ghost w-full"
              @click="drawAgain"
            >
              {{ $t('blindbox.drawAgain', '再抽一次') }} ({{ remainingToday }})
            </button>

            <button
              type="button"
              class="ac-btn w-full bg-transparent text-secondary hover:text-fg"
              @click="closePrizeModal"
            >
              {{ $t('blindbox.close', '关闭') }}
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- 弹窗2：我的中奖记录弹窗 -->
    <Transition name="fade">
      <div
        v-if="showMyRecordsModal"
        class="fixed inset-0 z-50 flex items-center justify-center bg-ink/80 p-4 backdrop-blur-sm"
      >
        <div class="relative w-full max-w-md rounded-3xl bg-surface-card p-6 shadow-2xl ring-1 ring-inset ring-n16">
          <div class="flex items-center justify-between border-b border-n8 pb-3">
            <h3 class="text-base font-bold text-fg">
              {{ $t('blindbox.myRecordsTitle', '我的中奖记录') }}
            </h3>
            <button
              type="button"
              class="btn btn--ghost btn--icon size-7 rounded-full text-n56 hover:text-fg"
              @click="closeMyRecordsModal"
            >
              <UIcon name="i-lucide-x" class="size-4" />
            </button>
          </div>

          <div class="mt-4 max-h-80 overflow-y-auto no-scrollbar space-y-2.5">
            <div
              v-if="myRecords.length === 0"
              class="py-12 text-center text-xs font-medium text-n56"
            >
              {{ $t('blindbox.noRecords', '暂无中奖记录') }}
            </div>

            <div
              v-for="rec in myRecords"
              :key="rec.id"
              class="flex items-center justify-between rounded-xl bg-n8 p-3.5 text-xs"
            >
              <div class="min-w-0 flex-1">
                <p class="truncate font-bold text-fg text-sm">{{ rec.prizeName }}</p>
                <p class="mt-1 text-[11px] font-medium text-n56">{{ rec.createdAt }}</p>
              </div>

              <NuxtLink
                v-if="rec.entitlementId"
                :to="storeContext.path(`/entitlements/${rec.entitlementId}`)"
                class="ml-3 shrink-0 rounded-lg bg-accent-16 px-3 py-1.5 text-xs font-bold text-[#b4a5ff] hover:bg-accent-32 no-underline"
                @click="closeMyRecordsModal"
              >
                {{ $t('blindbox.viewEntitlement', '查看') }}
              </NuxtLink>
            </div>
          </div>

          <div class="mt-5">
            <button
              type="button"
              class="ac-btn ac-btn--ghost w-full"
              @click="closeMyRecordsModal"
            >
              {{ $t('blindbox.close', '关闭') }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import ArcadePageHead from '../components/ArcadePageHead.vue'
import type { BlindboxPageVM } from '~/composables/useBlindboxPage'
import { formatMoney } from '~/utils/money'

const props = defineProps<{ vm: BlindboxPageVM }>()
const {
  activity,
  loading,
  error,
  remainingToday,
  selectedBoxIndex,
  boxOpening,
  drawnRecord,
  recentRecords,
  myRecords,
  showPrizeModal,
  showMyRecordsModal,
  isGuest,
  boxes,
  style,
  isPaused,
  isEnded,
  canDraw,
  rulesList,
  resultTarget,
  load,
  selectBox,
  draw,
  drawAgain,
  openMyRecords,
  closePrizeModal,
  closeMyRecordsModal,
  login,
} = props.vm

const route = useRoute()
const storeContext = useStoreContext()
const isEmbedded = computed(() => route.query.embed === '1')

function formatPrizePrice(price: string | number | undefined | null, currency = 'USD') {
  if (price == null || price === '') return ''
  const raw = String(price)
  const minor = raw.includes('.') ? Math.round(Number(raw) * 100) : Number(raw)
  return formatMoney(minor, currency || 'USD')
}
</script>

<style scoped>
/* 盲盒震颤开盒动画 */
.box--opening {
  animation: box-shake 1.1s ease-in-out infinite;
}

@keyframes box-shake {
  0%, 100% {
    transform: translateY(0) rotate(0);
  }
  15% {
    transform: translateY(-8px) rotate(-6deg) scale(1.05);
  }
  30% {
    transform: translateY(-4px) rotate(6deg) scale(1.08);
  }
  45% {
    transform: translateY(-10px) rotate(-6deg) scale(1.1);
  }
  60% {
    transform: translateY(-4px) rotate(6deg) scale(1.1);
  }
  75% {
    transform: translateY(-6px) rotate(-3deg) scale(1.08);
  }
  90% {
    transform: translateY(-2px) rotate(2deg) scale(1.04);
  }
}

/* 渐变遮罩动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .box--opening {
    animation: none;
  }
}
</style>
