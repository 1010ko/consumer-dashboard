<template>
  <div class="w-full text-fg">
    <MarketPageHead
      v-if="!isEmbedded"
      :title="activity?.name || $t('blindbox.tag', '盲盒抽奖')"
      :subtitle="$t('blindbox.centerSubtitle', '更多惊喜，安心娱乐')"
      parent="/"
    />

    <!-- 加载中骨架屏 -->
    <div v-if="loading" class="grid grid-cols-1 gap-5 tab:grid-cols-12">
      <div class="skeleton h-[440px] rounded-xl tab:col-span-7 desk:col-span-8" />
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
        icon="i-lucide-gift"
        :tag="$t('blindbox.tag', '盲盒抽奖')"
        :title="isEmbedded ? (activity?.name || $t('blindbox.tag', '盲盒抽奖')) : undefined"
        :subtitle="isEmbedded ? $t('blindbox.centerSubtitle', '更多惊喜，安心娱乐 · 开启随机专属礼品') : undefined"
        :status="isGuest
          ? $t('blindbox.dailyLimit', { n: activity?.dailyLimit || 3 })
          : remainingToday > 0
            ? $t('blindbox.remainingToday', { n: remainingToday })
            : $t('blindbox.noRemainingToday', '今日抽奖次数已用完')"
        :status-tone="!isGuest && remainingToday > 0 ? 'highlight' : 'muted'"
        :hint="isGuest
          ? $t('activity.guestNotice', '请登录账号后参与活动，每日限量免费开盒。')
          : remainingToday > 0
            ? $t('blindbox.remainingToday', { n: remainingToday })
            : $t('blindbox.noRemainingToday', '今日抽奖次数已用完，明日零点刷新')"
      >
        <!-- 盲盒陈列台 -->
        <div class="my-8 flex items-end justify-center gap-3 tab:my-10 tab:gap-6">
          <button
            v-for="index in boxes"
            :key="index"
            type="button"
            class="group relative flex max-w-[140px] flex-1 flex-col items-center focus:outline-none"
            :aria-pressed="selectedBoxIndex === index"
            :disabled="boxOpening"
            @click="selectBox(index)"
          >
            <div
              class="box-wrapper relative flex w-full flex-col items-center justify-center"
              :class="{
                'box--opening': boxOpening && selectedBoxIndex === index,
                'box--selected': selectedBoxIndex === index,
              }"
            >
              <div class="box-pedestal relative flex aspect-square w-full flex-col items-center justify-center rounded-xl">
                <div class="relative flex size-16 items-center justify-center drop-shadow-lg tab:size-20">
                  <svg viewBox="0 0 64 64" class="size-full fill-none">
                    <!-- 盒身 -->
                    <rect x="10" y="24" width="44" height="34" rx="6" :fill="boxColors.body" />
                    <rect x="10" y="52" width="44" height="6" rx="2" fill="rgba(0,0,0,0.25)" />
                    <!-- 丝带 -->
                    <rect x="28" y="24" width="8" height="34" fill="#fde68a" />
                    <!-- 盒盖 -->
                    <rect x="7" y="18" width="50" height="9" rx="3" :fill="boxColors.lid" />
                    <rect x="28" y="18" width="8" height="9" fill="#fef3c7" />
                    <!-- 蝴蝶结 -->
                    <path d="M30 18 C22 10, 16 16, 28 18 Z" fill="#fde68a" />
                    <path d="M34 18 C42 10, 48 16, 36 18 Z" fill="#fde68a" />
                    <circle cx="32" cy="18" r="3.2" fill="#f59e0b" />
                  </svg>
                </div>
              </div>

              <span class="mt-2.5 text-xs font-medium tab:text-sm" :style="{ color: selectedBoxIndex === index ? '#fde68a' : 'rgb(255 255 255 / 0.72)' }">
                {{ selectedBoxIndex === index ? $t('blindbox.selected', '已选此盒') : `盲盒 ${index + 1}` }}
              </span>
            </div>
          </button>
        </div>

        <template #action>
          <button
            type="button"
            class="btn btn--filled btn--md h-12 w-full rounded-lg text-base font-semibold"
            :disabled="!canDraw && !isGuest"
            @click="draw"
          >
            <UIcon v-if="boxOpening" name="i-lucide-loader-circle" class="size-5 animate-spin" />
            <UIcon v-else-if="isGuest" name="i-lucide-log-in" class="size-5" />
            <UIcon v-else name="i-lucide-sparkles" class="size-5" />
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
        </template>
      </MarketGameStage>

      <MarketGamePanels
        class="tab:col-span-5 desk:col-span-4"
        :is-guest="isGuest"
        :records="myRecords"
        :prizes="poolItems"
        :rules="rulesList"
        :labels="{
          records: $t('blindbox.recordsTitle', '中奖记录'),
          recordsCount: `${myRecords.length} 条记录`,
          loginToView: $t('blindbox.loginToViewRecords', '登录后查看中奖记录'),
          login: $t('activity.login', '登录'),
          noRecords: $t('blindbox.noRecords', '暂无中奖记录'),
          view: $t('blindbox.viewEntitlement', '查看'),
          pool: $t('blindbox.prizePool', '盲盒奖池'),
          poolCount: `${(activity?.prizes || []).length} 种奖品`,
          rules: $t('blindbox.rulesTitle', '活动规则'),
        }"
        @login="login"
      />
    </div>

    <!-- 弹窗1：中奖 -->
    <MarketPrizeModal
      :open="!!(showPrizeModal && drawnRecord)"
      :title="$t('blindbox.congrats', '恭喜您中奖啦！')"
      :prize-name="drawnRecord?.prizeName || ''"
      :notice="$t('blindbox.prizeGrantedNotice', '中奖权益已直接存入您的账户')"
      :to="resultTarget"
      :view-label="$t('blindbox.viewEntitlement', '查看我的权益')"
      :again-label="remainingToday > 0 ? `${$t('blindbox.drawAgain', '再抽一次')} (${remainingToday})` : undefined"
      :close-label="$t('blindbox.close', '关闭')"
      @again="drawAgain"
      @close="closePrizeModal"
    />

    <!-- 弹窗2：我的中奖记录 -->
    <Transition name="fade">
      <div
        v-if="showMyRecordsModal"
        class="fixed inset-0 z-50 flex items-center justify-center p-4"
        style="background: rgb(22 24 29 / 0.5)"
      >
        <div role="dialog" aria-modal="true" :aria-label="$t('blindbox.myRecordsTitle', '我的中奖记录')" class="relative w-full max-w-md rounded-xl bg-white p-6 shadow-2xl">
          <div class="flex items-center justify-between border-b border-n8 pb-3">
            <h3 class="text-base font-semibold text-fg">
              {{ $t('blindbox.myRecordsTitle', '我的中奖记录') }}
            </h3>
            <button
              type="button"
              class="btn btn--ghost btn--icon size-8 rounded-full"
              :aria-label="$t('blindbox.close', '关闭')"
              @click="closeMyRecordsModal"
            >
              <UIcon name="i-lucide-x" class="size-4" />
            </button>
          </div>

          <div class="no-scrollbar mt-4 flex max-h-80 flex-col gap-2 overflow-y-auto">
            <div v-if="myRecords.length === 0" class="py-12 text-center text-[13px] text-n56">
              {{ $t('blindbox.noRecords', '暂无中奖记录') }}
            </div>
            <div
              v-for="rec in myRecords"
              :key="rec.id"
              class="flex items-center justify-between gap-3 rounded-lg bg-n2 px-3.5 py-3 ring-1 ring-inset ring-n8"
            >
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-medium text-fg">{{ rec.prizeName }}</p>
                <p class="mt-0.5 text-xs tabular-nums text-n56">{{ rec.createdAt }}</p>
              </div>
              <NuxtLink
                v-if="rec.entitlementId"
                :to="storeContext.path(`/entitlements/${rec.entitlementId}`)"
                class="btn btn--outline btn--sm h-8 shrink-0 rounded-md no-underline"
                @click="closeMyRecordsModal"
              >
                {{ $t('blindbox.viewEntitlement', '查看') }}
              </NuxtLink>
            </div>
          </div>

          <div class="mt-5">
            <button type="button" class="btn btn--outline btn--md h-11 w-full rounded-lg" @click="closeMyRecordsModal">
              {{ $t('blindbox.close', '关闭') }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import type { BlindboxPageVM } from '~/composables/useBlindboxPage'
import { formatMoney } from '~/utils/money'
import MarketGamePanels from '../components/MarketGamePanels.vue'
import MarketGameStage from '../components/MarketGameStage.vue'
import MarketPageHead from '../components/MarketPageHead.vue'
import MarketPrizeModal from '../components/MarketPrizeModal.vue'
import { useMarketAccent } from '../useMarketAccent'

const props = defineProps<{ vm: BlindboxPageVM }>()
const {
  activity,
  loading,
  error,
  remainingToday,
  selectedBoxIndex,
  boxOpening,
  drawnRecord,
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
  closePrizeModal,
  closeMyRecordsModal,
  login,
} = props.vm

const { t } = useI18n()
const route = useRoute()
const storeContext = useStoreContext()
const isEmbedded = computed(() => route.query.embed === '1')
// 嵌入 iframe 时走 activity 布局，不经过 default 布局，主题色要自己注入
useMarketAccent()

// 盒子配色随活动风格：金 / 钻石 / 默认红
const boxColors = computed(() => {
  if (style.value === 'gold') return { body: '#f59e0b', lid: '#d97706' }
  if (style.value === 'diamond') return { body: '#0ea5e9', lid: '#0284c7' }
  return { body: '#dc2626', lid: '#b91c1c' }
})

const poolItems = computed(() => (activity.value?.prizes || []).map(prize => ({
  id: prize.id,
  name: prize.name,
  sub: t('blindbox.remainingStock', { n: prize.remaining }),
  price: formatPrizePrice(prize.displayPrice, prize.currency),
  probability: prize.probability,
})))

function formatPrizePrice(price: string | number | undefined | null, currency = 'USD') {
  if (price == null || price === '') return ''
  const raw = String(price)
  const minor = raw.includes('.') ? Math.round(Number(raw) * 100) : Number(raw)
  return formatMoney(minor, currency || 'USD')
}
</script>

<style scoped>
/* 盒座：深色舞台上的半透明格，选中 = 金色描边 + 微亮底 */
.box-pedestal {
  background: rgb(255 255 255 / 0.06);
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.12);
  transition: background-color 200ms ease, box-shadow 200ms ease, transform 200ms var(--mk-ease-out);
}
@media (hover: hover) and (pointer: fine) {
  .group:hover:not(:disabled) .box-pedestal { background: rgb(255 255 255 / 0.1); box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.24); }
}
.box--selected .box-pedestal {
  background: rgb(253 230 138 / 0.12);
  box-shadow: inset 0 0 0 2px #fcd34d, 0 0 24px rgb(252 211 77 / 0.25);
  transform: scale(1.04);
}

/* 盲盒震颤开盒动画 */
.box--opening {
  animation: box-shake 1.1s ease-in-out infinite;
}

@keyframes box-shake {
  0%, 100% { transform: translateY(0) rotate(0); }
  15% { transform: translateY(-8px) rotate(-6deg) scale(1.05); }
  30% { transform: translateY(-4px) rotate(6deg) scale(1.08); }
  45% { transform: translateY(-10px) rotate(-6deg) scale(1.1); }
  60% { transform: translateY(-4px) rotate(6deg) scale(1.1); }
  75% { transform: translateY(-6px) rotate(-3deg) scale(1.08); }
  90% { transform: translateY(-2px) rotate(2deg) scale(1.04); }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .box--opening { animation: none; }
  .box--selected .box-pedestal { transform: none; }
}
</style>
