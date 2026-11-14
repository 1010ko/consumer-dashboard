<template>
  <div class="w-full text-fg">
    <MarketPageHead
      v-if="!isEmbedded"
      :title="activity?.name || $t('egg.tag', '砸金蛋抽奖')"
      :subtitle="$t('egg.centerSubtitle', '金蛋敲出大礼，惊喜连连不断')"
      parent="/"
    />

    <!-- 加载中骨架屏 -->
    <div v-if="loading" class="grid grid-cols-1 gap-5 tab:grid-cols-12">
      <div class="skeleton h-[520px] rounded-xl tab:col-span-7 desk:col-span-8" />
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

    <div v-else class="grid grid-cols-1 items-start gap-5 tab:grid-cols-12">
      <MarketGameStage
        class="tab:col-span-7 desk:col-span-8"
        icon="i-lucide-sparkles"
        :tag="$t('egg.tag', '砸金蛋抽奖')"
        :title="isEmbedded ? (activity?.name || $t('egg.tag', '砸金蛋抽奖')) : undefined"
        :subtitle="isEmbedded ? $t('egg.centerSubtitle', '金蛋敲出大礼，惊喜连连不断 · 开启随机专属礼品') : undefined"
        :status="isGuest
          ? $t('egg.dailyLimit', { n: activity?.dailyLimit || 3 })
          : remainingToday > 0
            ? $t('egg.remainingToday', { n: remainingToday })
            : $t('egg.noRemainingToday', '今日抽奖次数已用完')"
        :status-tone="!isGuest && remainingToday > 0 ? 'highlight' : 'muted'"
        :hint="isGuest
          ? $t('activity.guestNotice', '请登录账号后参与活动，每日限量免费砸蛋。')
          : remainingToday > 0
            ? $t('egg.remainingToday', { n: remainingToday })
            : $t('egg.noRemainingToday', '今日抽奖次数已用完，明日零点刷新')"
      >
        <!-- 金蛋陈列 -->
        <div class="my-6 tab:my-8">
          <div class="mx-auto grid max-w-xl grid-cols-3 gap-3 tab:gap-5 desk:grid-cols-4">
            <div v-for="idx in displayEggs" :key="idx" class="relative flex flex-col items-center">
              <button
                type="button"
                class="egg-pod relative flex aspect-[4/5] w-full max-w-[130px] flex-col items-center justify-end rounded-xl p-2.5 focus:outline-none"
                :class="selectedEggIndex === idx ? 'egg-pod--on' : ''"
                :aria-pressed="selectedEggIndex === idx"
                :disabled="isSmashing"
                @click="selectEgg(idx)"
              >
                <!-- 正在敲击该蛋时的金锤动画 -->
                <div
                  v-if="isSmashing && selectedEggIndex === idx"
                  class="hammer-actor pointer-events-none absolute -right-3 -top-7 z-30 drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)]"
                >
                  <svg viewBox="0 0 64 64" class="size-14">
                    <rect x="28" y="24" width="8" height="36" rx="3" fill="#854d0e" stroke="#713f12" stroke-width="1.5" />
                    <rect x="14" y="10" width="36" height="18" rx="4" fill="#f59e0b" stroke="#d97706" stroke-width="1.5" />
                    <rect x="18" y="13" width="28" height="3" rx="1.5" fill="#fef08a" />
                  </svg>
                </div>

                <!-- 砸碎特效 -->
                <div
                  v-if="brokenEggIndex === idx"
                  class="broken-explosion pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center animate-pulse"
                >
                  <div class="size-16 rounded-full bg-amber-400/30 blur-md" />
                  <span class="absolute text-xl">💥</span>
                </div>

                <!-- 蛋体 -->
                <div
                  class="egg-model relative flex w-full flex-1 items-center justify-center transition-all duration-300"
                  :class="{
                    'egg--smashing': isSmashing && selectedEggIndex === idx,
                    'egg--broken': brokenEggIndex === idx,
                  }"
                >
                  <svg viewBox="0 0 100 125" class="size-full max-h-24 select-none drop-shadow-md">
                    <defs>
                      <radialGradient :id="`eggGold-${idx}`" cx="35%" cy="30%" r="65%">
                        <stop offset="0%" stop-color="#fffbeb" />
                        <stop offset="25%" stop-color="#fde047" />
                        <stop offset="65%" stop-color="#d97706" />
                        <stop offset="100%" stop-color="#92400e" />
                      </radialGradient>
                      <radialGradient id="eggBaseShadow" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stop-color="rgba(0,0,0,0.5)" />
                        <stop offset="100%" stop-color="transparent" />
                      </radialGradient>
                    </defs>

                    <ellipse cx="50" cy="115" rx="36" ry="8" fill="url(#eggBaseShadow)" />

                    <template v-if="brokenEggIndex === idx">
                      <path
                        d="M 16 75 L 30 65 L 42 75 L 56 62 L 70 75 L 84 75 C 84 96 70 108 50 108 C 30 108 16 96 16 75 Z"
                        :fill="`url(#eggGold-${idx})`"
                        stroke="#b45309"
                        stroke-width="1.5"
                      />
                      <circle cx="50" cy="55" r="16" fill="#fde047" opacity="0.6" class="animate-ping" />
                    </template>
                    <template v-else>
                      <path
                        d="M 50 15 C 24 15, 12 55, 12 75 C 12 96, 28 108, 50 108 C 72 108, 88 96, 88 75 C 88 55, 76 15, 50 15 Z"
                        :fill="`url(#eggGold-${idx})`"
                        stroke="#b45309"
                        stroke-width="1.2"
                      />
                      <ellipse cx="40" cy="38" rx="7" ry="15" fill="#ffffff" opacity="0.45" transform="rotate(-18 40 38)" />
                    </template>
                  </svg>
                </div>

                <!-- 蛋托 + 标签 -->
                <div class="mt-1 flex w-full flex-col items-center">
                  <div class="h-1.5 w-12 rounded-full" style="background: rgb(253 230 138 / 0.25)" />
                  <span class="mt-1.5 text-xs font-medium" :style="{ color: selectedEggIndex === idx ? '#fde68a' : 'rgb(255 255 255 / 0.72)' }">
                    {{ selectedEggIndex === idx ? $t('egg.selected', '已选此蛋') : `金蛋 ${idx + 1}` }}
                  </span>
                </div>
              </button>
            </div>
          </div>
        </div>

        <template #action>
          <button
            type="button"
            class="btn btn--filled btn--md h-12 w-full rounded-lg text-base font-semibold"
            :disabled="!canDraw && !isGuest"
            @click="smash(selectedEggIndex)"
          >
            <UIcon v-if="isSmashing" name="i-lucide-loader-circle" class="size-5 animate-spin" />
            <UIcon v-else-if="isGuest" name="i-lucide-log-in" class="size-5" />
            <UIcon v-else name="i-lucide-sparkles" class="size-5" />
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
        </template>
      </MarketGameStage>

      <MarketGamePanels
        class="tab:col-span-5 desk:col-span-4"
        :is-guest="isGuest"
        :records="myRecords"
        :prizes="poolItems"
        :rules="rulesList"
        :labels="{
          records: $t('egg.recordsTitle', '中奖记录'),
          recordsCount: `${myRecords.length} 条记录`,
          loginToView: $t('egg.loginToViewRecords', '登录后查看中奖记录'),
          login: $t('activity.login', '登录'),
          noRecords: $t('egg.noRecords', '暂无中奖记录'),
          view: $t('egg.viewEntitlement', '查看'),
          pool: $t('egg.prizePool', '金蛋奖池'),
          poolCount: `${(activity?.eggs || []).length} 种奖品`,
          rules: $t('egg.rulesTitle', '活动规则'),
        }"
        @login="login"
      />
    </div>

    <MarketPrizeModal
      :open="!!(showPrizeModal && drawnRecord)"
      :title="$t('egg.congrats', '恭喜您中奖啦！')"
      :prize-name="drawnRecord?.prizeName || ''"
      :notice="$t('egg.prizeGrantedNotice', '中奖权益已直接存入您的账户')"
      :to="resultTarget"
      :view-label="$t('egg.viewEntitlement', '查看我的权益')"
      :again-label="remainingToday > 0 ? `${$t('egg.drawAgain', '再砸一次')} (${remainingToday})` : undefined"
      :close-label="$t('egg.close', '关闭')"
      @again="smashAgain"
      @close="closePrizeModal"
    />
  </div>
</template>

<script setup lang="ts">
import type { EggPageVM } from '~/composables/useEggPage'
import { formatMoney } from '~/utils/money'
import MarketGamePanels from '../components/MarketGamePanels.vue'
import MarketGameStage from '../components/MarketGameStage.vue'
import MarketPageHead from '../components/MarketPageHead.vue'
import MarketPrizeModal from '../components/MarketPrizeModal.vue'
import { useMarketAccent } from '../useMarketAccent'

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

const { t } = useI18n()
const route = useRoute()
const isEmbedded = computed(() => route.query.embed === '1')
// 嵌入 iframe 时走 activity 布局，不经过 default 布局，主题色要自己注入
useMarketAccent()

/**
 * 金蛋列表展示索引
 */
const displayEggs = computed(() => {
  const count = eggCount.value && eggCount.value > 0 ? eggCount.value : 6
  return Array.from({ length: count }, (_, i) => i)
})

const poolItems = computed(() => (activity.value?.eggs || []).map(prize => ({
  id: prize.id,
  name: prize.name,
  sub: t('egg.remainingStock', { n: prize.remaining }),
  price: formatPrizePrice(prize.displayPrice, prize.currency),
  probability: prize.probability,
})))

function formatPrizePrice(price: string | number | undefined | null, currency = 'USD'): string {
  if (price == null || price === '' || Number(price) === 0) return ''
  const raw = String(price)
  const minor = raw.includes('.') ? Math.round(Number(raw) * 100) : Number(raw)
  return formatMoney(minor, currency || 'USD')
}
</script>

<style scoped>
/* 蛋位：深色舞台上的半透明格，选中 = 金色描边 + 微亮底 */
.egg-pod {
  background: rgb(255 255 255 / 0.06);
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.12);
  transition: background-color 200ms ease, box-shadow 200ms ease, transform 200ms var(--mk-ease-out);
}
@media (hover: hover) and (pointer: fine) {
  .egg-pod:hover:not(:disabled) { background: rgb(255 255 255 / 0.1); box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.24); }
}
.egg-pod--on {
  background: rgb(253 230 138 / 0.12);
  box-shadow: inset 0 0 0 2px #fcd34d, 0 0 24px rgb(252 211 77 / 0.25);
  transform: scale(1.04);
}
.egg-pod:disabled { cursor: not-allowed; }

/* 金锤敲击砸蛋动画 */
.hammer-actor {
  transform-origin: 32px 56px;
  animation: hammer-smash 0.8s ease-in-out infinite;
}

@keyframes hammer-smash {
  0% { transform: rotate(-15deg) translateY(-4px); }
  40% { transform: rotate(-60deg) translateY(-14px) scale(1.1); }
  75% { transform: rotate(20deg) translateY(4px) scale(1.05); }
  100% { transform: rotate(-15deg) translateY(-4px); }
}

/* 蛋体震颤动画 */
.egg--smashing {
  animation: egg-shake 0.3s ease-in-out infinite alternate;
}

@keyframes egg-shake {
  0% { transform: rotate(-3deg) scale(1.02); }
  100% { transform: rotate(3deg) scale(1.02); }
}

@media (prefers-reduced-motion: reduce) {
  .egg-pod--on { transform: none; }
  .hammer-actor, .egg--smashing { animation: none; }
}
</style>
