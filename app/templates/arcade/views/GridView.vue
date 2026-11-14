<template>
  <div class="w-full text-fg">
    <!-- PC/移动端统一顶部导航条（嵌入 iframe 时隐藏） -->
    <ArcadePageHead
      v-if="!isEmbedded"
      :title="activity?.name || $t('grid.tag', '九宫格抽奖')"
      :subtitle="$t('grid.centerSubtitle', '九宫格大转运，连环好礼送不停')"
      back="/"
    />

    <!-- 加载中骨架屏 -->
    <div v-if="loading" class="grid grid-cols-1 gap-6 tab:grid-cols-12">
      <div class="card p-6 tab:col-span-7 desk:col-span-8">
        <div class="skeleton mx-auto h-6 w-32 rounded-full" />
        <div class="skeleton mx-auto mt-4 h-8 w-64 rounded" />
        <div class="skeleton mx-auto mt-8 size-72 rounded-2xl tab:size-96" />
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
      <!-- 左列主舞台：九宫格陈列台 + 核心跑马灯操作 -->
      <section class="card relative overflow-hidden p-6 shadow-2xl tab:col-span-7 tab:p-8 desk:col-span-8">
        <!-- 舞台中心环境光效 -->
        <div
          class="pointer-events-none absolute -top-32 left-1/2 h-64 w-96 -translate-x-1/2 rounded-full bg-accent blur-3xl opacity-15"
        />

        <!-- 活动头部标签与副标题 -->
        <div class="relative text-center">
          <div class="inline-flex items-center gap-1.5 rounded-full bg-accent-32 px-3.5 py-1 text-xs font-semibold text-[#d6ccff]">
            <UIcon name="i-lucide-sparkles" class="size-3.5" />
            <span>{{ $t('grid.tag', '九宫格抽奖') }}</span>
          </div>

          <h2 class="mt-3 text-2xl font-bold text-fg tab:text-3xl">
            {{ activity?.name || $t('grid.tag', '九宫格抽奖') }}
          </h2>

          <p class="mt-1.5 text-xs font-semibold text-n56 tab:text-sm">
            {{ $t('grid.centerSubtitle', '九宫格大转运，连环好礼送不停 · 开启随机专属礼品') }}
          </p>

          <!-- 移动端额外展示的抽奖次数 -->
          <div class="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold tab:hidden">
            <template v-if="isGuest">
              <span class="text-n72">{{ $t('grid.dailyLimit', { n: activity?.dailyLimit || 3 }) }}</span>
            </template>
            <template v-else-if="remainingToday > 0">
              <span class="text-[#b4a5ff]">{{ $t('grid.remainingToday', { n: remainingToday }) }}</span>
            </template>
            <template v-else>
              <span class="text-n56">{{ $t('grid.noRemainingToday', '今日抽奖次数已用完') }}</span>
            </template>
          </div>
        </div>

        <!-- 九宫格 3×3 矩阵主体 -->
        <div class="relative my-8 flex items-center justify-center">
          <div class="relative w-full max-w-sm rounded-3xl border-2 border-amber-400/30 bg-surface-card/80 p-3 shadow-2xl backdrop-blur-md tab:max-w-md tab:p-4">
            <!-- 跑马灯外围装饰灯带 -->
            <div class="pointer-events-none absolute inset-0 rounded-3xl border border-white/10" />

            <!-- 3×3 格子布局（按行 0~8 排列） -->
            <div class="grid grid-cols-3 gap-2.5 tab:gap-3.5">
              <div
                v-for="pos in 9"
                :key="pos - 1"
                class="group relative flex aspect-square flex-col items-center justify-between rounded-2xl border p-2 text-center transition-all duration-200 tab:p-3"
                :class="[
                  winningPosition === (pos - 1)
                    ? 'border-amber-400 bg-amber-400/25 shadow-[0_0_24px_rgba(245,228,74,0.45)] scale-105 z-10'
                    : activePosition === (pos - 1)
                      ? 'border-accent bg-accent-16/40 shadow-[0_0_18px_rgba(98,66,252,0.5)] scale-[1.02] z-10'
                      : 'border-white/10 bg-n8 hover:border-white/20',
                ]"
              >
                <!-- 格子顶部小标号或图标 -->
                <div class="flex w-full items-center justify-between">
                  <span class="text-[10px] font-bold text-n56 font-mono">0{{ pos }}</span>
                  <UIcon
                    :name="cellsMap[pos - 1] ? 'i-lucide-gift' : 'i-lucide-sparkles'"
                    class="size-3.5"
                    :class="activePosition === (pos - 1) ? 'text-[#b4a5ff]' : 'text-n56'"
                  />
                </div>

                <!-- 奖品主体内容 -->
                <div class="flex flex-1 flex-col items-center justify-center px-1">
                  <template v-if="cellsMap[pos - 1]">
                    <p class="line-clamp-2 text-xs font-black text-fg tab:text-sm">
                      {{ cellsMap[pos - 1]?.name }}
                    </p>
                    <p
                      v-if="formatPrizePrice(cellsMap[pos - 1]?.displayPrice, cellsMap[pos - 1]?.currency)"
                      class="mt-1 text-[11px] font-bold text-[#b4a5ff]"
                    >
                      {{ formatPrizePrice(cellsMap[pos - 1]?.displayPrice, cellsMap[pos - 1]?.currency) }}
                    </p>
                  </template>
                  <template v-else>
                    <p class="text-xs font-bold text-n56">
                      {{ $t('grid.luckyEmpty', '幸运彩蛋') }}
                    </p>
                  </template>
                </div>

                <!-- 底部指示条 -->
                <div
                  class="h-1 w-8 rounded-full transition-colors"
                  :class="activePosition === (pos - 1) ? 'bg-accent' : 'bg-transparent'"
                />
              </div>
            </div>
          </div>
        </div>

        <!-- 开启抽奖主操作区（格外开始按钮） -->
        <div class="mx-auto mt-6 flex max-w-sm flex-col items-center">
          <button
            type="button"
            class="ac-btn ac-btn--primary h-12 w-full text-base"
            :disabled="!canDraw && !isGuest"
            @click="roll"
          >
            <UIcon
              v-if="isRolling"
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

          <!-- 辅助提示 -->
          <p class="mt-3 text-center text-xs font-medium text-n56">
            <template v-if="isGuest">
              {{ $t('activity.guestNotice', '请登录账号后参与活动，每日限量免费抽奖。') }}
            </template>
            <template v-else-if="remainingToday > 0">
              {{ $t('grid.remainingToday', { n: remainingToday }) }}
            </template>
            <template v-else>
              {{ $t('grid.noRemainingToday', '今日抽奖次数已用完，明日零点刷新') }}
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
              <span>{{ $t('grid.recordsTitle', '中奖记录') }}</span>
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
              <p>{{ $t('grid.loginToViewRecords', '登录后查看中奖记录') }}</p>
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
              {{ $t('grid.noRecords', '暂无中奖记录') }}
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
                  {{ $t('grid.viewEntitlement', '查看') }}
                </NuxtLink>
              </div>
            </div>
          </div>
        </div>

        <!-- 卡片2：🎁 九宫格奖池一览 -->
        <div class="card p-5 shadow-lg">
          <div class="flex items-center justify-between border-b border-n8 pb-3">
            <div class="flex items-center gap-2 text-sm font-bold text-fg">
              <UIcon name="i-lucide-gift" class="size-4 text-[#b4a5ff]" />
              <span>{{ $t('grid.prizePool', '九宫格奖池') }}</span>
            </div>
            <span class="text-[11px] font-medium text-n56">
              {{ cellsList.length }} 种奖品
            </span>
          </div>

          <div class="mt-3 max-h-52 space-y-2.5 overflow-y-auto no-scrollbar tab:max-h-60">
            <div
              v-for="cell in cellsList"
              :key="cell.id"
              class="flex items-center justify-between rounded-lg bg-white/5 p-3 text-xs"
            >
              <div class="min-w-0 flex-1">
                <p class="truncate font-bold text-fg">{{ cell.name }}</p>
                <p class="mt-0.5 text-[11px] font-medium text-n56">
                  {{ $t('grid.remainingStock', { n: cell.remaining }) }}
                </p>
              </div>

              <div class="text-right shrink-0 ml-2">
                <span class="font-bold text-[#b4a5ff]">
                  {{ formatPrizePrice(cell.displayPrice, cell.currency) }}
                </span>
                <p v-if="cell.probability" class="text-[10px] text-n56 font-mono">
                  {{ (cell.probability / 10).toFixed(1) }}%
                </p>
              </div>
            </div>
          </div>
        </div>

        <!-- 卡片3：📜 活动规则 -->
        <div class="card p-5 shadow-lg">
          <div class="flex items-center gap-2 border-b border-n8 pb-3 text-sm font-bold text-fg">
            <UIcon name="i-lucide-scroll-text" class="size-4 text-[#b4a5ff]" />
            <span>{{ $t('grid.rulesTitle', '活动规则') }}</span>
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
            {{ $t('grid.congrats', '恭喜您中奖啦！') }}
          </h3>

          <!-- 中奖奖品名称 -->
          <div class="mt-3 rounded-xl bg-n8 p-3.5">
            <p class="text-base font-bold text-[#b4a5ff]">
              {{ drawnRecord.prizeName }}
            </p>
            <p class="mt-1 text-xs font-medium text-n56">
              {{ $t('grid.prizeGrantedNotice', '中奖权益已直接存入您的账户') }}
            </p>
          </div>

          <!-- 操作按钮组 -->
          <div class="mt-6 flex flex-col gap-2.5">
            <NuxtLink
              :to="resultTarget"
              class="ac-btn ac-btn--primary w-full no-underline"
              @click="closePrizeModal"
            >
              {{ $t('grid.viewEntitlement', '查看我的权益') }}
            </NuxtLink>

            <button
              v-if="remainingToday > 0"
              type="button"
              class="ac-btn ac-btn--ghost w-full"
              @click="rollAgain"
            >
              {{ $t('grid.drawAgain', '再抽一次') }} ({{ remainingToday }})
            </button>

            <button
              type="button"
              class="ac-btn w-full bg-transparent text-secondary hover:text-fg"
              @click="closePrizeModal"
            >
              {{ $t('grid.close', '关闭') }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import ArcadePageHead from '../components/ArcadePageHead.vue'
import type { GridPageVM } from '~/composables/useGridPage'
import { formatMoney } from '~/utils/money'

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

const route = useRoute()
const storeContext = useStoreContext()
const isEmbedded = computed(() => route.query.embed === '1')

function formatPrizePrice(price: string | number | undefined | null, currency = 'USD'): string {
  if (price == null || price === '' || Number(price) === 0) return ''
  const raw = String(price)
  const minor = raw.includes('.') ? Math.round(Number(raw) * 100) : Number(raw)
  return formatMoney(minor, currency || 'USD')
}
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>

