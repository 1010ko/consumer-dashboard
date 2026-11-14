<template>
  <div class="w-full text-fg">
    <!-- PC/移动端统一顶部导航条（嵌入 iframe 时隐藏） -->
    <ArcadePageHead
      v-if="!isEmbedded"
      :title="activity?.name || $t('egg.tag', '砸金蛋抽奖')"
      :subtitle="$t('egg.centerSubtitle', '金蛋敲出大礼，惊喜连连不断')"
      back="/"
    />

    <!-- 加载中骨架屏 -->
    <div v-if="loading" class="grid grid-cols-1 gap-6 tab:grid-cols-12">
      <div class="card p-6 tab:col-span-7 desk:col-span-8">
        <div class="skeleton mx-auto h-6 w-32 rounded-full" />
        <div class="skeleton mx-auto mt-4 h-8 w-64 rounded" />
        <div class="skeleton mx-auto mt-8 h-64 w-full max-w-lg rounded-2xl" />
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
      <!-- 左列主舞台：金蛋陈列台 + 核心敲击操作 -->
      <section class="card relative overflow-hidden p-6 shadow-2xl tab:col-span-7 tab:p-8 desk:col-span-8">
        <!-- 舞台中心环境光效 -->
        <div
          class="pointer-events-none absolute -top-32 left-1/2 h-64 w-96 -translate-x-1/2 rounded-full bg-amber-400 blur-3xl opacity-15"
        />

        <!-- 活动头部标签与副标题 -->
        <div class="relative text-center">
          <div class="inline-flex items-center gap-1.5 rounded-full bg-accent-32 px-3.5 py-1 text-xs font-semibold text-[#d6ccff]">
            <UIcon name="i-lucide-sparkles" class="size-3.5" />
            <span>{{ $t('egg.tag', '砸金蛋抽奖') }}</span>
          </div>

          <h2 class="mt-3 text-2xl font-bold text-fg tab:text-3xl">
            {{ activity?.name || $t('egg.tag', '砸金蛋抽奖') }}
          </h2>

          <p class="mt-1.5 text-xs font-semibold text-n56 tab:text-sm">
            {{ $t('egg.centerSubtitle', '金蛋敲出大礼，惊喜连连不断 · 开启随机专属礼品') }}
          </p>

          <!-- 移动端额外展示的抽奖次数 -->
          <div class="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold tab:hidden">
            <template v-if="isGuest">
              <span class="text-n72">{{ $t('egg.dailyLimit', { n: activity?.dailyLimit || 3 }) }}</span>
            </template>
            <template v-else-if="remainingToday > 0">
              <span class="text-[#b4a5ff]">{{ $t('egg.remainingToday', { n: remainingToday }) }}</span>
            </template>
            <template v-else>
              <span class="text-n56">{{ $t('egg.noRemainingToday', '今日抽奖次数已用完') }}</span>
            </template>
          </div>
        </div>

        <!-- 金蛋陈列展台 -->
        <div class="relative my-8 tab:my-10">
          <!-- 展台暗红丝绒底座背景装饰 -->
          <div class="mx-auto grid max-w-xl grid-cols-3 gap-3.5 sm:gap-6 tab:grid-cols-3 desk:grid-cols-4">
            <div
              v-for="idx in displayEggs"
              :key="idx"
              class="group relative flex flex-col items-center"
            >
              <!-- 金蛋本体按钮容器 -->
              <button
                type="button"
                class="egg-pod relative flex aspect-[4/5] w-full max-w-[130px] flex-col items-center justify-end rounded-2xl border p-2.5 transition-all duration-300 focus:outline-none"
                :class="[
                  selectedEggIndex === idx
                    ? 'border-amber-400 bg-amber-400/10 shadow-[0_0_24px_rgba(245,228,74,0.25)] scale-105'
                    : 'border-white/10 bg-surface-card hover:border-white/25 hover:bg-n8',
                ]"
                :disabled="isSmashing"
                @click="selectEgg(idx)"
              >
                <!-- 正在敲击该蛋时的金锤动画 -->
                <div
                  v-if="isSmashing && selectedEggIndex === idx"
                  class="hammer-actor pointer-events-none absolute -right-3 -top-7 z-30 drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)]"
                >
                  <svg viewBox="0 0 64 64" class="size-14">
                    <!-- 锤柄 -->
                    <rect x="28" y="24" width="8" height="36" rx="3" fill="#854d0e" stroke="#713f12" stroke-width="1.5" />
                    <!-- 锤头金属体 -->
                    <rect x="14" y="10" width="36" height="18" rx="4" fill="url(#hammerGold)" stroke="#d97706" stroke-width="1.5" />
                    <!-- 金属高光 -->
                    <rect x="18" y="13" width="28" height="3" rx="1.5" fill="#fef08a" />
                  </svg>
                </div>

                <!-- 砸碎特效：金光四溢与礼品破壳 -->
                <div
                  v-if="brokenEggIndex === idx"
                  class="broken-explosion pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center animate-pulse"
                >
                  <div class="size-16 rounded-full bg-amber-400/30 blur-md" />
                  <span class="absolute text-xl font-black text-amber-300">💥</span>
                </div>

                <!-- 蛋体 SVG 矢量图 -->
                <div
                  class="egg-model relative flex w-full flex-1 items-center justify-center transition-all duration-300"
                  :class="{
                    'egg--smashing': isSmashing && selectedEggIndex === idx,
                    'egg--broken': brokenEggIndex === idx,
                  }"
                >
                  <svg viewBox="0 0 100 125" class="size-full max-h-24 select-none drop-shadow-md">
                    <defs>
                      <!-- 金蛋 3D 金属渐变 -->
                      <radialGradient :id="`eggGold-${idx}`" cx="35%" cy="30%" r="65%">
                        <stop offset="0%" stop-color="#fffbeb" />
                        <stop offset="25%" stop-color="#fde047" />
                        <stop offset="65%" stop-color="#d97706" />
                        <stop offset="100%" stop-color="#92400e" />
                      </radialGradient>

                      <!-- 蛋座阴影渐变 -->
                      <radialGradient id="eggBaseShadow" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stop-color="rgba(0,0,0,0.5)" />
                        <stop offset="100%" stop-color="transparent" />
                      </radialGradient>
                    </defs>

                    <!-- 蛋底投影 -->
                    <ellipse cx="50" cy="115" rx="36" ry="8" fill="url(#eggBaseShadow)" />

                    <!-- 破碎状态上壳与下壳 / 完整金蛋 -->
                    <template v-if="brokenEggIndex === idx">
                      <!-- 破裂下半部 -->
                      <path
                        d="M 16 75 L 30 65 L 42 75 L 56 62 L 70 75 L 84 75 C 84 96 70 108 50 108 C 30 108 16 96 16 75 Z"
                        :fill="`url(#eggGold-${idx})`"
                        stroke="#b45309"
                        stroke-width="1.5"
                      />
                      <!-- 破碎飞溅的光芒 -->
                      <circle cx="50" cy="55" r="16" fill="#fde047" opacity="0.6" class="animate-ping" />
                    </template>
                    <template v-else>
                      <!-- 完整立体金蛋 -->
                      <path
                        d="M 50 15 C 24 15, 12 55, 12 75 C 12 96, 28 108, 50 108 C 72 108, 88 96, 88 75 C 88 55, 76 15, 50 15 Z"
                        :fill="`url(#eggGold-${idx})`"
                        stroke="#b45309"
                        stroke-width="1.2"
                      />
                      <!-- 顶部高光月牙斑 -->
                      <ellipse cx="40" cy="38" rx="7" ry="15" fill="#ffffff" opacity="0.45" transform="rotate(-18 40 38)" />
                    </template>
                  </svg>
                </div>

                <!-- 蛋托底座 -->
                <div class="mt-1 flex w-full flex-col items-center">
                  <div class="h-2 w-12 rounded-full bg-amber-400/20 blur-[1px]" />
                  <span
                    class="mt-1.5 text-xs font-bold transition-colors"
                    :class="selectedEggIndex === idx ? 'text-[#b4a5ff]' : 'text-n56 group-hover:text-n72'"
                  >
                    {{ selectedEggIndex === idx ? $t('egg.selected', '已选此蛋') : `金蛋 ${idx + 1}` }}
                  </span>
                </div>
              </button>
            </div>
          </div>
        </div>

        <!-- 开启砸蛋核心按钮操作区 -->
        <div class="mx-auto mt-6 flex max-w-sm flex-col items-center">
          <button
            type="button"
            class="ac-btn ac-btn--primary h-12 w-full text-base"
            :disabled="!canDraw && !isGuest"
            @click="smash(selectedEggIndex)"
          >
            <UIcon
              v-if="isSmashing"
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
                isSmashing
                  ? $t('egg.drawing', '金锤敲击中…')
                  : isGuest
                    ? $t('egg.loginToDraw', '登录参与抽奖')
                    : isPaused
                      ? $t('egg.statusPaused', '活动已暂停')
                      : isEnded
                        ? $t('egg.statusEnded', '活动已结束')
                        : remainingToday <= 0
                          ? $t('egg.noRemainingToday', '今日抽奖次数已用完')
                          : $t('egg.drawBtn', '砸开金蛋')
              }}
            </span>
          </button>

          <!-- 辅助提示 -->
          <p class="mt-3 text-center text-xs font-medium text-n56">
            <template v-if="isGuest">
              {{ $t('activity.guestNotice', '请登录账号后参与活动，每日限量免费砸蛋。') }}
            </template>
            <template v-else-if="remainingToday > 0">
              {{ $t('egg.remainingToday', { n: remainingToday }) }}
            </template>
            <template v-else>
              {{ $t('egg.noRemainingToday', '今日抽奖次数已用完，明日零点刷新') }}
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
              <span>{{ $t('egg.recordsTitle', '中奖记录') }}</span>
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
              <p>{{ $t('egg.loginToViewRecords', '登录后查看中奖记录') }}</p>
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
              {{ $t('egg.noRecords', '暂无中奖记录') }}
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
                  {{ $t('egg.viewEntitlement', '查看') }}
                </NuxtLink>
              </div>
            </div>
          </div>
        </div>

        <!-- 卡片2：🎁 金蛋奖池一览 -->
        <div class="card p-5 shadow-lg">
          <div class="flex items-center justify-between border-b border-n8 pb-3">
            <div class="flex items-center gap-2 text-sm font-bold text-fg">
              <UIcon name="i-lucide-gift" class="size-4 text-[#b4a5ff]" />
              <span>{{ $t('egg.prizePool', '金蛋奖池') }}</span>
            </div>
            <span class="text-[11px] font-medium text-n56">
              {{ (activity?.eggs || []).length }} 种奖品
            </span>
          </div>

          <div class="mt-3 max-h-52 space-y-2.5 overflow-y-auto no-scrollbar tab:max-h-60">
            <div
              v-for="prize in activity?.eggs || []"
              :key="prize.id"
              class="flex items-center justify-between rounded-lg bg-white/5 p-3 text-xs"
            >
              <div class="min-w-0 flex-1">
                <p class="truncate font-bold text-fg">{{ prize.name }}</p>
                <p class="mt-0.5 text-[11px] font-medium text-n56">
                  {{ $t('egg.remainingStock', { n: prize.remaining }) }}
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
            <span>{{ $t('egg.rulesTitle', '活动规则') }}</span>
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
            {{ $t('egg.congrats', '恭喜您中奖啦！') }}
          </h3>

          <!-- 中奖奖品名称 -->
          <div class="mt-3 rounded-xl bg-n8 p-3.5">
            <p class="text-base font-bold text-[#b4a5ff]">
              {{ drawnRecord.prizeName }}
            </p>
            <p class="mt-1 text-xs font-medium text-n56">
              {{ $t('egg.prizeGrantedNotice', '中奖权益已直接存入您的账户') }}
            </p>
          </div>

          <!-- 操作按钮组 -->
          <div class="mt-6 flex flex-col gap-2.5">
            <NuxtLink
              :to="resultTarget"
              class="ac-btn ac-btn--primary w-full no-underline"
              @click="closePrizeModal"
            >
              {{ $t('egg.viewEntitlement', '查看我的权益') }}
            </NuxtLink>

            <button
              v-if="remainingToday > 0"
              type="button"
              class="ac-btn ac-btn--ghost w-full"
              @click="smashAgain"
            >
              {{ $t('egg.drawAgain', '再砸一次') }} ({{ remainingToday }})
            </button>

            <button
              type="button"
              class="ac-btn w-full bg-transparent text-secondary hover:text-fg"
              @click="closePrizeModal"
            >
              {{ $t('egg.close', '关闭') }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import ArcadePageHead from '../components/ArcadePageHead.vue'
import type { EggPageVM } from '~/composables/useEggPage'
import { formatMoney } from '~/utils/money'

const props = defineProps<{ vm: EggPageVM }>()
const {
  activity,
  loading,
  error,
  remainingToday,
  isSmashing,
  selectedEggIndex,
  brokenEggIndex,
  drawnRecord,
  myRecords,
  showPrizeModal,
  isGuest,
  eggCount,
  isPaused,
  isEnded,
  canDraw,
  rulesList,
  resultTarget,
  load,
  selectEgg,
  smash,
  smashAgain,
  closePrizeModal,
  login,
} = props.vm

const route = useRoute()
const storeContext = useStoreContext()
const isEmbedded = computed(() => route.query.embed === '1')

/**
 * 金蛋列表展示索引
 */
const displayEggs = computed(() => {
  const count = eggCount.value && eggCount.value > 0 ? eggCount.value : 6
  return Array.from({ length: count }, (_, i) => i)
})

function formatPrizePrice(price: string | number | undefined | null, currency = 'USD'): string {
  if (price == null || price === '' || Number(price) === 0) return ''
  const raw = String(price)
  const minor = raw.includes('.') ? Math.round(Number(raw) * 100) : Number(raw)
  return formatMoney(minor, currency || 'USD')
}
</script>

<style scoped>
/* 金锤敲击砸蛋动画 */
.hammer-actor {
  transform-origin: 32px 56px;
  animation: hammer-smash 0.8s ease-in-out infinite;
}

@keyframes hammer-smash {
  0% {
    transform: rotate(-15deg) translateY(-4px);
  }
  40% {
    transform: rotate(-60deg) translateY(-14px) scale(1.1);
  }
  75% {
    transform: rotate(20deg) translateY(4px) scale(1.05);
  }
  100% {
    transform: rotate(-15deg) translateY(-4px);
  }
}

/* 蛋体震颤动画 */
.egg--smashing {
  animation: egg-shake 0.3s ease-in-out infinite alternate;
}

@keyframes egg-shake {
  0% {
    transform: rotate(-3deg) scale(1.02);
  }
  100% {
    transform: rotate(3deg) scale(1.02);
  }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>

