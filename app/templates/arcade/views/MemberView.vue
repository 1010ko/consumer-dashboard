<template>
  <div>
    <PageHeader :title="$t('member.title')" back="/profile" />

    <!-- Loading -->
    <div v-if="loading" class="flex flex-col gap-4">
      <div class="skeleton h-44 rounded-md" />
      <div class="skeleton h-56 rounded-md" />
    </div>

    <!-- Error -->
    <div v-else-if="error" class="card px-4 py-10 text-center text-sm font-medium text-n56">
      {{ error }}
      <button type="button" class="btn btn--sm ml-2" @click="fetchMember">{{ $t('common.retry') }}</button>
    </div>

    <template v-else-if="member">
      <!-- Current level -->
      <section class="card mb-5 p-5">
        <div class="flex items-center gap-4">
          <div class="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent/15 text-accent">
            <img v-if="member.level?.iconUrl" :src="member.level.iconUrl" alt="" class="size-full object-cover">
            <UIcon v-else name="i-lucide-crown" class="size-6" />
          </div>
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <span class="h-card truncate text-fg">{{ levelName(member.level) || $t('member.noLevel') }}</span>
              <span v-if="member.level" class="badge badge--accent">{{ discountText(member.level.discountBps) }}</span>
            </div>
            <div class="mt-0.5 text-sm text-n56">
              {{ $t('member.rollingSpend') }}
              <span class="font-bold tabular-nums text-fg">{{ formatMoney(member.rollingSpendAmount, 'USD') }}</span>
            </div>
          </div>
        </div>

        <!-- Progress to next level -->
        <div class="mt-5">
          <div class="h-2 overflow-hidden rounded-full bg-n8">
            <div class="h-full rounded-full bg-accent transition-[width] duration-500" :style="{ width: `${progress}%` }" />
          </div>
          <div class="mt-2 text-xs font-medium text-n56">
            <template v-if="member.nextLevel">
              {{ $t('member.nextGap', { amount: formatMoney(member.nextLevelGapAmount, 'USD'), name: levelName(member.nextLevel) }) }}
            </template>
            <template v-else>{{ $t('member.topLevel') }}</template>
          </div>
        </div>

        <div v-if="member.nextReviewAt" class="mt-3 flex items-center gap-1.5 text-xs font-medium text-n56">
          <UIcon name="i-lucide-calendar-clock" class="size-3.5 shrink-0" />
          {{ $t('member.nextReview', { date: formatDateTime(member.nextReviewAt, false) }) }}
        </div>
      </section>

      <!-- All levels -->
      <section v-if="member.levels?.length" class="mb-5">
        <SectionHeading :title="$t('member.levelsTitle')" />
        <ul class="card divide-y divide-n8">
          <li
            v-for="lv in member.levels"
            :key="lv.id"
            class="flex items-start gap-3 px-4 py-3"
            :class="isCurrent(lv) ? 'bg-accent/[0.06]' : ''"
          >
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-sm font-bold text-fg">{{ levelName(lv) }}</span>
                <span v-if="isCurrent(lv)" class="badge badge--accent">{{ $t('member.current') }}</span>
              </div>
              <div class="mt-0.5 text-xs font-medium text-n56">
                {{
                  Number(lv.spendThresholdAmount || 0) > 0
                    ? $t('member.threshold', { amount: formatMoney(lv.spendThresholdAmount, 'USD') })
                    : $t('member.thresholdZero')
                }}
              </div>
              <div v-if="lv.benefitDesc" class="mt-1 whitespace-pre-line text-xs text-n56">{{ lv.benefitDesc }}</div>
            </div>
            <div class="shrink-0 text-sm font-black text-accent">{{ discountText(lv.discountBps) }}</div>
          </li>
        </ul>
      </section>

      <!-- Rules -->
      <section class="mb-5">
        <SectionHeading :title="$t('member.rulesTitle')" />
        <ul class="card list-disc space-y-1.5 py-4 pl-9 pr-4 text-xs font-medium leading-5 text-n56">
          <li>{{ $t('member.rules.rolling') }}</li>
          <li>{{ $t('member.rules.upgrade') }}</li>
          <li>{{ $t('member.rules.review') }}</li>
          <li>{{ $t('member.rules.refund') }}</li>
          <li>{{ $t('member.rules.scope') }}</li>
        </ul>
      </section>

      <!-- Level changes -->
      <section>
        <SectionHeading :title="$t('member.logsTitle')" />
        <ul v-if="logs.length" class="card divide-y divide-n8">
          <li v-for="(it, i) in logs" :key="i" class="flex items-center gap-3 px-4 py-3">
            <div class="min-w-0 flex-1">
              <div class="truncate text-sm font-bold text-fg"><template v-if="it.fromLevelName">{{ it.fromLevelName }} → </template>{{ it.toLevelName || '—' }}</div>
              <div class="mt-0.5 text-xs font-medium text-n56">{{ formatDateTime(it.createdAt) }}</div>
            </div>
            <span class="badge badge--neutral shrink-0">{{ reasonText(it.reason, it.fromLevelName) }}</span>
          </li>
        </ul>
        <div v-else-if="!logsLoading" class="card px-4 py-10 text-center text-sm font-medium text-n56">
          {{ $t('member.logsEmpty') }}
        </div>
        <div v-if="hasMoreLogs" class="mt-4 flex justify-center">
          <button type="button" class="btn btn--sm" :disabled="logsLoading" @click="loadMoreLogs">
            {{ $t('common.viewMore') }}
          </button>
        </div>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { MemberPageVM } from '~/composables/useMemberPage'
import { formatDateTime, formatMoney } from '~/utils/money'

const props = defineProps<{ vm: MemberPageVM }>()
const {
  loading, error, member, logs, logsLoading, hasMoreLogs, progress,
  discountText, reasonText, levelName, isCurrent, fetchMember, loadMoreLogs,
} = toRefs(props.vm)
</script>
