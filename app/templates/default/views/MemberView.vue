<template>
  <div>
    <MarketPageHead :title="$t('member.title')" />

    <!-- Loading -->
    <div v-if="loading" class="flex flex-col gap-4">
      <div class="skeleton h-48 rounded-lg" />
      <div class="skeleton h-56 rounded-lg" />
    </div>

    <!-- Error -->
    <div v-else-if="error" class="card flex flex-col items-center justify-center px-4 py-16 text-center">
      <span class="mk-status mk-status--error mb-4 h-14 w-14"><UIcon name="i-lucide-circle-alert" style="width: 26px; height: 26px" /></span>
      <div class="text-sm text-n72">{{ error }}</div>
      <button type="button" class="btn btn--outline btn--sm mt-5 h-10 rounded-lg px-5 desk:h-8" @click="fetchMember">{{ $t('common.retry') }}</button>
    </div>

    <div v-else-if="member" class="mk-stagger flex flex-col gap-6">
      <!-- 当前等级：柔光头 + 进度 -->
      <section class="card overflow-hidden">
        <div class="flex items-center gap-4 p-5 desk:p-6" style="background: var(--mk-grad-soft)">
          <span class="mk-grad-badge h-14 w-14 overflow-hidden">
            <img v-if="member.level?.iconUrl" :src="member.level.iconUrl" alt="" class="size-full object-cover">
            <UIcon v-else name="i-lucide-crown" style="width: 26px; height: 26px" />
          </span>
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <span class="truncate text-xl font-semibold leading-7 text-fg">{{ levelName(member.level) || $t('member.noLevel') }}</span>
              <span v-if="member.level" class="badge badge--accent">{{ benefitTexts(member.level).join(' · ') }}</span>
            </div>
            <div class="mt-0.5 text-sm text-n72">
              {{ $t('member.rollingSpend') }}
              <span class="mk-price">{{ formatMoney(member.rollingSpendAmount, 'USD') }}</span>
            </div>
          </div>
        </div>

        <div class="p-5 desk:px-6">
          <div class="h-2 overflow-hidden rounded-full bg-n8">
            <div class="h-full rounded-full transition-[width] duration-500" :style="{ width: `${progress}%`, background: 'var(--mk-grad)' }" />
          </div>
          <div class="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[13px] text-n56">
            <span>
              <template v-if="member.nextLevel">
                {{ $t('member.nextGap', { amount: formatMoney(member.nextLevelGapAmount, 'USD'), name: levelName(member.nextLevel) }) }}
              </template>
              <template v-else>{{ $t('member.topLevel') }}</template>
            </span>
            <span v-if="member.nextReviewAt" class="flex items-center gap-1.5">
              <UIcon name="i-lucide-calendar-clock" class="shrink-0" style="width: 14px; height: 14px" />
              {{ $t('member.nextReview', { date: formatDateTime(member.nextReviewAt, false) }) }}
            </span>
          </div>
        </div>
      </section>

      <div class="grid items-start gap-6 desk:grid-cols-[1fr_360px]">
        <div class="flex flex-col gap-6">
          <!-- 全部等级 -->
          <section v-if="member.levels?.length">
            <h2 class="mk-title mb-3">{{ $t('member.levelsTitle') }}</h2>
            <div class="card divide-y divide-n8">
              <div
                v-for="lv in member.levels"
                :key="lv.id"
                class="relative flex items-start gap-3 px-4 py-3.5"
                :style="isCurrent(lv) ? 'background: color-mix(in oklab, var(--color-accent) 6%, #ffffff)' : ''"
              >
                <span v-if="isCurrent(lv)" class="absolute inset-y-0 left-0 w-0.5" style="background: var(--mk-grad)" />
                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="text-sm font-semibold text-fg">{{ levelName(lv) }}</span>
                    <span v-if="isCurrent(lv)" class="badge badge--accent">{{ $t('member.current') }}</span>
                  </div>
                  <div class="mt-0.5 text-xs text-n56">
                    {{
                      Number(lv.spendThresholdAmount || 0) > 0
                        ? $t('member.threshold', { amount: formatMoney(lv.spendThresholdAmount, 'USD') })
                        : $t('member.thresholdZero')
                    }}
                  </div>
                  <div v-if="lv.benefitDesc" class="mt-1 whitespace-pre-line text-xs leading-5 text-n72">{{ lv.benefitDesc }}</div>
                </div>
                <div class="shrink-0 text-base font-bold text-accent-pressed">{{ benefitTexts(lv).join(' · ') }}</div>
              </div>
            </div>
          </section>

          <!-- 等级变动 -->
          <section>
            <h2 class="mk-title mb-3">{{ $t('member.logsTitle') }}</h2>
            <div v-if="logs.length" class="card divide-y divide-n8">
              <div v-for="(it, i) in logs" :key="i" class="flex items-center gap-3 px-4 py-3">
                <div class="min-w-0 flex-1">
                  <div class="truncate text-sm font-medium text-fg"><template v-if="it.fromLevelName">{{ it.fromLevelName }} → </template>{{ it.toLevelName || '—' }}</div>
                  <div class="mt-0.5 text-xs tabular-nums text-n56">{{ formatDateTime(it.createdAt) }}</div>
                </div>
                <span class="badge badge--neutral shrink-0">{{ reasonText(it.reason, it.fromLevelName) }}</span>
              </div>
            </div>
            <div v-else-if="!logsLoading" class="card px-4 py-10 text-center text-sm text-n56">
              {{ $t('member.logsEmpty') }}
            </div>
            <div v-if="hasMoreLogs" class="mt-4 flex justify-center">
              <button type="button" class="btn btn--outline btn--sm h-10 rounded-lg px-5 desk:h-8" :disabled="logsLoading" @click="loadMoreLogs">
                {{ $t('common.viewMore') }}
              </button>
            </div>
          </section>
        </div>

        <!-- 规则 -->
        <section class="card p-5">
          <h2 class="mk-title">{{ $t('member.rulesTitle') }}</h2>
          <ol class="mt-3 flex flex-col gap-2 text-[13px] leading-5 text-n72">
            <li v-for="(rule, i) in rules" :key="rule" class="flex gap-2">
              <span class="flex size-5 shrink-0 items-center justify-center rounded-full bg-n8 text-[11px] font-medium text-n72">{{ i + 1 }}</span>
              <span>{{ rule }}</span>
            </li>
          </ol>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { MemberPageVM } from '~/composables/useMemberPage'
import { formatDateTime, formatMoney } from '~/utils/money'
import MarketPageHead from '../components/MarketPageHead.vue'

const props = defineProps<{ vm: MemberPageVM }>()
const {
  loading, error, member, logs, logsLoading, hasMoreLogs, progress,
  benefitTexts, reasonText, levelName, isCurrent, fetchMember, loadMoreLogs,
} = toRefs(props.vm)

const { t } = useI18n()
const rules = computed(() => [t('member.rules.rolling'), t('member.rules.upgrade'), t('member.rules.review'), t('member.rules.refund'), t('member.rules.scope')])
</script>
