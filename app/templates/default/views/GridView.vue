<template>
  <div class="w-full text-fg">
    <MarketPageHead
      v-if="!isEmbedded"
      :title="activity?.name || $t('grid.tag', '九宫格抽奖')"
      :subtitle="$t('grid.centerSubtitle', '九宫格大转运，连环好礼送不停')"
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

    <div v-else class="grid grid-cols-1 items-start gap-5 tab:grid-cols-12">
      <MarketGameStage
        class="tab:col-span-7 desk:col-span-8"
        icon="i-lucide-sparkles"
        :tag="$t('grid.tag', '九宫格抽奖')"
        :title="isEmbedded ? (activity?.name || $t('grid.tag', '九宫格抽奖')) : undefined"
        :subtitle="isEmbedded ? $t('grid.centerSubtitle', '九宫格大转运，连环好礼送不停 · 开启随机专属礼品') : undefined"
        :status="isGuest
          ? $t('grid.dailyLimit', { n: activity?.dailyLimit || 3 })
          : remainingToday > 0
            ? $t('grid.remainingToday', { n: remainingToday })
            : $t('grid.noRemainingToday', '今日抽奖次数已用完')"
        :status-tone="!isGuest && remainingToday > 0 ? 'highlight' : 'muted'"
        :hint="isGuest
          ? $t('activity.guestNotice', '请登录账号后参与活动，每日限量免费抽奖。')
          : remainingToday > 0
            ? $t('grid.remainingToday', { n: remainingToday })
            : $t('grid.noRemainingToday', '今日抽奖次数已用完，明日零点刷新')"
      >
        <!-- 九宫格 3×3 -->
        <div class="my-6 flex items-center justify-center tab:my-8">
          <div class="grid-board relative w-full max-w-sm rounded-2xl p-3 tab:max-w-md tab:p-4">
            <div class="grid grid-cols-3 gap-2.5 tab:gap-3">
              <div
                v-for="pos in 9"
                :key="pos - 1"
                class="grid-cell relative flex aspect-square flex-col items-center justify-between rounded-xl p-2 text-center tab:p-3"
                :class="winningPosition === (pos - 1) ? 'grid-cell--win' : activePosition === (pos - 1) ? 'grid-cell--active' : ''"
              >
                <div class="flex w-full items-center justify-between">
                  <span class="font-mono text-[10px] font-medium" style="color: rgb(255 255 255 / 0.5)">0{{ pos }}</span>
                  <UIcon
                    :name="cellsMap[pos - 1] ? 'i-lucide-gift' : 'i-lucide-sparkles'"
                    :style="{ width: '14px', height: '14px', color: activePosition === (pos - 1) || winningPosition === (pos - 1) ? '#fde68a' : 'rgb(255 255 255 / 0.5)' }"
                  />
                </div>

                <div class="flex flex-1 flex-col items-center justify-center px-1">
                  <template v-if="cellsMap[pos - 1]">
                    <p class="line-clamp-2 text-xs font-semibold leading-4 text-white tab:text-sm tab:leading-5">
                      {{ cellsMap[pos - 1]?.name }}
                    </p>
                    <p
                      v-if="formatPrizePrice(cellsMap[pos - 1]?.displayPrice, cellsMap[pos - 1]?.currency)"
                      class="mt-1 text-[11px] font-medium tabular-nums"
                      style="color: #fde68a"
                    >
                      {{ formatPrizePrice(cellsMap[pos - 1]?.displayPrice, cellsMap[pos - 1]?.currency) }}
                    </p>
                  </template>
                  <p v-else class="text-xs font-medium" style="color: rgb(255 255 255 / 0.72)">
                    {{ $t('grid.luckyEmpty', '幸运彩蛋') }}
                  </p>
                </div>

                <div
                  class="h-1 w-8 rounded-full"
                  :style="{ background: activePosition === (pos - 1) ? 'var(--mk-grad)' : 'transparent' }"
                />
              </div>
            </div>
          </div>
        </div>

        <template #action>
          <button
            type="button"
            class="btn btn--filled btn--md h-12 w-full rounded-lg text-base font-semibold"
            :disabled="!canDraw && !isGuest"
            @click="roll"
          >
            <UIcon v-if="isRolling" name="i-lucide-loader-circle" class="size-5 animate-spin" />
            <UIcon v-else-if="isGuest" name="i-lucide-log-in" class="size-5" />
            <UIcon v-else name="i-lucide-sparkles" class="size-5" />
            <span>
              {{
                isRolling
                  ? $t('grid.drawing', '九宫格旋转中…')
                  : isGuest
                    ? $t('grid.loginToDraw', '登录参与抽奖')
                    : isPaused
                      ? $t('grid.statusPaused', '活动已暂停')
                      : isEnded
                        ? $t('grid.statusEnded', '活动已结束')
                        : remainingToday <= 0
                          ? $t('grid.noRemainingToday', '今日抽奖次数已用完')
                          : $t('grid.drawBtn', '立即抽奖')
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
          records: $t('grid.recordsTitle', '中奖记录'),
          recordsCount: `${myRecords.length} 条记录`,
          loginToView: $t('grid.loginToViewRecords', '登录后查看中奖记录'),
          login: $t('activity.login', '登录'),
          noRecords: $t('grid.noRecords', '暂无中奖记录'),
          view: $t('grid.viewEntitlement', '查看'),
          pool: $t('grid.prizePool', '九宫格奖池'),
          poolCount: `${cellsList.length} 种奖品`,
          rules: $t('grid.rulesTitle', '活动规则'),
        }"
        @login="login"
      />
    </div>

    <MarketPrizeModal
      :open="!!(showPrizeModal && drawnRecord)"
      :title="$t('grid.congrats', '恭喜您中奖啦！')"
      :prize-name="drawnRecord?.prizeName || ''"
      :notice="$t('grid.prizeGrantedNotice', '中奖权益已直接存入您的账户')"
      :to="resultTarget"
      :view-label="$t('grid.viewEntitlement', '查看我的权益')"
      :again-label="remainingToday > 0 ? `${$t('grid.drawAgain', '再抽一次')} (${remainingToday})` : undefined"
      :close-label="$t('grid.close', '关闭')"
      @again="rollAgain"
      @close="closePrizeModal"
    />
  </div>
</template>

<script setup lang="ts">
import type { GridPageVM } from '~/composables/useGridPage'
import { formatMoney } from '~/utils/money'
import MarketGamePanels from '../components/MarketGamePanels.vue'
import MarketGameStage from '../components/MarketGameStage.vue'
import MarketPageHead from '../components/MarketPageHead.vue'
import MarketPrizeModal from '../components/MarketPrizeModal.vue'
import { useMarketAccent } from '../useMarketAccent'

const props = defineProps<{ vm: GridPageVM }>()
const {
  activity,
  loading,
  error,
  remainingToday,
  isRolling,
  activePosition,
  winningPosition,
  drawnRecord,
  myRecords,
  showPrizeModal,
  isGuest,
  cellsMap,
  cellsList,
  isPaused,
  isEnded,
  canDraw,
  rulesList,
  resultTarget,
  load,
  roll,
  rollAgain,
  closePrizeModal,
  login,
} = props.vm

const { t } = useI18n()
const route = useRoute()
const isEmbedded = computed(() => route.query.embed === '1')
// 嵌入 iframe 时走 activity 布局，不经过 default 布局，主题色要自己注入
useMarketAccent()

const poolItems = computed(() => cellsList.value.map(cell => ({
  id: cell.id,
  name: cell.name,
  sub: t('grid.remainingStock', { n: cell.remaining }),
  price: formatPrizePrice(cell.displayPrice, cell.currency),
  probability: cell.probability,
})))

function formatPrizePrice(price: string | number | undefined | null, currency = 'USD'): string {
  if (price == null || price === '' || Number(price) === 0) return ''
  const raw = String(price)
  const minor = raw.includes('.') ? Math.round(Number(raw) * 100) : Number(raw)
  return formatMoney(minor, currency || 'USD')
}
</script>

<style scoped>
/* 棋盘：深色舞台上再压一层半透明底 + 金色细边 */
.grid-board {
  background: rgb(0 0 0 / 0.18);
  box-shadow: inset 0 0 0 1px rgb(253 230 138 / 0.28), 0 12px 32px rgb(0 0 0 / 0.25);
}
/* 跑马灯格：高亮跟随 activePosition 逐格移动，过渡要短，否则跟不上节奏 */
.grid-cell {
  background: rgb(255 255 255 / 0.06);
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.1);
  transition: background-color 120ms ease, box-shadow 120ms ease, transform 160ms var(--mk-ease-out);
}
.grid-cell--active {
  z-index: 10;
  background: color-mix(in oklab, var(--color-accent) 30%, transparent);
  box-shadow: inset 0 0 0 2px var(--color-accent), 0 0 18px var(--color-accent-32);
  transform: scale(1.02);
}
.grid-cell--win {
  z-index: 10;
  background: rgb(253 230 138 / 0.2);
  box-shadow: inset 0 0 0 2px #fcd34d, 0 0 24px rgb(252 211 77 / 0.4);
  transform: scale(1.05);
}
@media (prefers-reduced-motion: reduce) {
  .grid-cell--active, .grid-cell--win { transform: none; }
}
</style>
