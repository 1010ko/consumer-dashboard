<template>
  <div>
    <ArcadePageHead :title="$t('promote.title')" :subtitle="$t('promote.subtitle')" back="/profile" />

    <div class="grid gap-4 tab:grid-cols-3">
      <NuxtLink
        v-for="card in cards"
        :key="card.to"
        :to="storeContext.path(card.to)"
        class="ac-panel group flex items-start gap-4 p-5 no-underline transition-transform duration-150 hover:-translate-y-0.5 tab:flex-col tab:gap-3"
      >
        <span class="ac-status ac-status--brand h-12 w-12">
          <UIcon :name="card.icon" style="width: 24px; height: 24px" />
        </span>
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-base font-bold" style="color: var(--ac-step-ink)">{{ card.title }}</span>
            <div v-if="loading" class="skeleton h-5 w-16 rounded-full" />
            <ArcadePill v-else-if="card.status" :tone="card.status.tone">{{ card.status.label }}</ArcadePill>
          </div>
          <p class="ac-muted mt-1 text-sm leading-[22px]">{{ card.desc }}</p>
        </div>
        <!-- 箭头只在手机单列时显示；.iconify 尺寸规则会压过 tab:hidden，所以包一层 -->
        <span class="mt-3 shrink-0 tab:hidden"><UIcon name="i-lucide-chevron-right" class="ac-muted" style="width: 20px; height: 20px" /></span>
      </NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { PromotePageVM } from '~/composables/usePromotePage'
import ArcadePageHead from '../components/ArcadePageHead.vue'
import ArcadePill from '../components/ArcadePill.vue'

const props = defineProps<{ vm: PromotePageVM }>()
const { loading, invite, distribution, agent } = toRefs(props.vm)

const { t } = useI18n()
const storeContext = useStoreContext()

type Tone = 'ok' | 'warn' | 'error' | 'brand' | 'muted'
interface CardStatus { label: string, tone: Tone }

function campaignStatus(active: boolean): CardStatus {
  return active
    ? { label: t('promote.status.active'), tone: 'ok' }
    : { label: t('promote.status.inactive'), tone: 'muted' }
}

const inviteStatus = computed<CardStatus | null>(() => (invite.value ? campaignStatus(invite.value.activityActive) : null))

const distributionStatus = computed<CardStatus | null>(() => {
  const d = distribution.value
  if (!d) return null
  // 代理与分销互斥：代理按代理计佣，分销活动对其不适用
  if (!d.eligible) return { label: t('promote.status.agentProgram'), tone: 'muted' }
  return campaignStatus(d.activityActive)
})

const agentStatus = computed<CardStatus | null>(() => {
  const a = agent.value
  if (!a) return null
  if (a.isAgent) {
    const tier = a.tier === 1 ? t('agent.tier1') : t('agent.tier2')
    return { label: `${tier} · ${t(`agent.status.${a.status}`)}`, tone: a.status === 'active' ? 'ok' : 'warn' }
  }
  if (a.latestApplication?.status === 'pending') return { label: t('agent.pendingTitle'), tone: 'warn' }
  if (a.latestApplication?.status === 'rejected') return { label: t('agent.rejectedTitle'), tone: 'muted' }
  return null
})

const cards = computed(() => [
  { to: '/invite', icon: 'i-lucide-gift', title: t('invite.title'), desc: t('promote.inviteDesc'), status: inviteStatus.value },
  { to: '/distribution', icon: 'i-lucide-share-2', title: t('distribution.title'), desc: t('promote.distributionDesc'), status: distributionStatus.value },
  {
    to: '/agent',
    icon: 'i-lucide-users',
    title: agent.value?.isAgent ? t('agent.centerTitle') : t('agent.applyTitle'),
    desc: t('promote.agentDesc'),
    status: agentStatus.value,
  },
])
</script>
