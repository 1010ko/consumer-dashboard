<template>
  <div>
    <ArcadePageHead :title="$t('member.title')" back="/profile" />

    <!-- 加载中 -->
    <div v-if="loading" class="flex flex-col gap-4">
      <div class="skeleton h-44 rounded-xl" />
      <div class="skeleton h-56 rounded-xl" />
    </div>

    <!-- 出错 -->
    <div v-else-if="error" class="ac-panel flex flex-col items-center px-4 py-12 text-center">
      <span class="ac-status ac-status--error mb-3 h-12 w-12"><UIcon name="i-lucide-circle-alert" style="width: 24px; height: 24px" /></span>
      <div class="ac-muted text-sm">{{ error }}</div>
      <button type="button" class="ac-btn ac-btn--primary ac-btn--sm mt-5" @click="fetchMember">{{ $t('common.retry') }}</button>
    </div>

    <template v-else-if="member">
      <!-- 当前等级：紫色渐变卡 + 进度条 -->
      <section class="ac-panel mb-5 overflow-hidden">
        <div class="px-5 py-5 tab:px-6" style="background: linear-gradient(120deg, #6242fc 0%, #8b3dd9 100%); color: #fff">
          <div class="flex items-center gap-4">
            <div class="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white" style="color: #6242fc">
              <img v-if="member.level?.iconUrl" :src="member.level.iconUrl" alt="" class="size-full object-cover">
              <UIcon v-else name="i-lucide-crown" style="width: 28px; height: 28px" />
            </div>
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <span class="truncate text-xl font-bold">{{ levelName(member.level) || $t('member.noLevel') }}</span>
                <span v-if="member.level" class="rounded-full px-2.5 py-0.5 text-xs font-semibold" style="background: rgb(255 255 255 / 0.2)">{{ benefitTexts(member.level).join(' · ') }}</span>
              </div>
              <div class="mt-0.5 text-sm" style="color: rgb(255 255 255 / 0.82)">
                {{ $t('member.rollingSpend') }}
                <span class="font-bold tabular-nums" style="color: #fff">{{ formatMoney(member.rollingSpendAmount, 'USD') }}</span>
              </div>
            </div>
          </div>

          <div class="mt-5">
            <div class="h-2 overflow-hidden rounded-full" style="background: rgb(255 255 255 / 0.25)">
              <div class="h-full rounded-full bg-white transition-[width] duration-500" :style="{ width: `${progress}%` }" />
            </div>
            <div class="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs" style="color: rgb(255 255 255 / 0.85)">
              <span>
                <template v-if="member.nextLevel">
                  {{ $t('member.nextGap', { amount: formatMoney(member.nextLevelGapAmount, 'USD'), name: levelName(member.nextLevel) }) }}
                </template>
                <template v-else>{{ $t('member.topLevel') }}</template>
              </span>
              <span v-if="member.nextReviewAt" class="inline-flex items-center gap-1">
                <UIcon name="i-lucide-calendar-clock" style="width: 14px; height: 14px" />
                {{ $t('member.nextReview', { date: formatDateTime(member.nextReviewAt, false) }) }}
              </span>
            </div>
          </div>
        </div>
      </section>

      <div class="grid gap-5 desk:grid-cols-[1fr_360px] desk:items-start">
        <div class="flex flex-col gap-5">
          <!-- 全部等级 -->
          <section v-if="member.levels?.length">
            <h2 class="mb-3 text-lg font-bold text-fg">{{ $t('member.levelsTitle') }}</h2>
            <ul class="ac-panel divide-y divide-[color:var(--ac-step-line)] overflow-hidden">
              <li
                v-for="lv in member.levels"
                :key="lv.id"
                class="flex items-start gap-3 px-4 py-3.5 tab:px-5"
                :style="isCurrent(lv) ? 'background: #f6f3ff; box-shadow: inset 3px 0 0 #6242fc' : ''"
              >
                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="text-sm font-bold">{{ levelName(lv) }}</span>
                    <span v-if="isCurrent(lv)" class="rounded-full px-2 py-0.5 text-[11px] font-semibold text-white" style="background: #6242fc">{{ $t('member.current') }}</span>
                  </div>
                  <div class="ac-muted mt-0.5 text-xs">
                    {{
                      Number(lv.spendThresholdAmount || 0) > 0
                        ? $t('member.threshold', { amount: formatMoney(lv.spendThresholdAmount, 'USD') })
                        : $t('member.thresholdZero')
                    }}
                  </div>
                  <div v-if="lv.benefitDesc" class="ac-muted mt-1 whitespace-pre-line text-xs">{{ lv.benefitDesc }}</div>
                </div>
                <div class="shrink-0 text-sm font-bold" style="color: #6242fc">{{ benefitTexts(lv).join(' · ') }}</div>
              </li>
            </ul>
          </section>

          <!-- 等级变动记录 -->
          <section>
            <h2 class="mb-3 text-lg font-bold text-fg">{{ $t('member.logsTitle') }}</h2>
            <ul v-if="logs.length" class="ac-panel divide-y divide-[color:var(--ac-step-line)]">
              <li v-for="(it, i) in logs" :key="i" class="flex items-center gap-3 px-4 py-3.5 tab:px-5">
                <div class="min-w-0 flex-1">
                  <div class="truncate text-sm font-semibold"><template v-if="it.fromLevelName">{{ it.fromLevelName }} → </template>{{ it.toLevelName || '—' }}</div>
                  <div class="ac-muted mt-0.5 text-xs">{{ formatDateTime(it.createdAt) }}</div>
                </div>
                <span class="shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold" style="background: #f1edf5; color: #6f5b7b">{{ reasonText(it.reason, it.fromLevelName) }}</span>
              </li>
            </ul>
            <div v-else-if="!logsLoading" class="ac-panel ac-muted px-4 py-10 text-center text-sm">
              {{ $t('member.logsEmpty') }}
            </div>
            <div v-if="hasMoreLogs" class="mt-4 flex justify-center">
              <button type="button" class="ac-btn ac-btn--ghost ac-btn--sm" :disabled="logsLoading" @click="loadMoreLogs">
                {{ $t('common.viewMore') }}
              </button>
            </div>
          </section>
        </div>

        <!-- 规则 -->
        <section>
          <h2 class="mb-3 text-lg font-bold text-fg">{{ $t('member.rulesTitle') }}</h2>
          <!-- 首屏内联 CSS 把 ol 的 padding 清零，内边距放在外层 div -->
          <div class="ac-panel p-4 tab:p-5">
            <ol class="flex flex-col gap-3">
              <li v-for="(rule, idx) in rules" :key="idx" class="flex items-start gap-3 text-[13px] leading-5">
                <span class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white" style="background: #6242fc">{{ idx + 1 }}</span>
                <span class="ac-muted">{{ rule }}</span>
              </li>
            </ol>
          </div>
        </section>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { MemberPageVM } from '~/composables/useMemberPage'
import { formatDateTime, formatMoney } from '~/utils/money'
import ArcadePageHead from '../components/ArcadePageHead.vue'

const props = defineProps<{ vm: MemberPageVM }>()
const {
  loading, error, member, logs, logsLoading, hasMoreLogs, progress,
  benefitTexts, reasonText, levelName, isCurrent, fetchMember, loadMoreLogs,
} = toRefs(props.vm)

const { t } = useI18n()
// key 保持静态字符串，便于文案引用扫描
const rules = computed(() => [
  t('member.rules.rolling'),
  t('member.rules.upgrade'),
  t('member.rules.review'),
  t('member.rules.refund'),
  t('member.rules.scope'),
])
</script>
