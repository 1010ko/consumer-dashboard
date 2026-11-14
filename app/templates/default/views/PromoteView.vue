<template>
  <div>
    <MarketPageHead :title="$t('promote.title')" :subtitle="$t('promote.subtitle')" parent="/profile" />

    <div class="mk-stagger grid gap-3 tab:grid-cols-3 tab:gap-4">
      <NuxtLink
        v-for="card in cards"
        :key="card.to"
        :to="storeContext.path(card.to)"
        class="card card--hover flex items-start gap-4 p-5 text-fg no-underline tab:flex-col tab:gap-3"
      >
        <span class="mk-grad-badge h-12 w-12"><UIcon :name="card.icon" style="width: 22px; height: 22px" /></span>
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-base font-semibold leading-6 text-fg">{{ card.title }}</span>
            <div v-if="loading" class="skeleton h-5 w-20 rounded-full" />
            <span v-else-if="card.status" class="badge" :class="card.status.tone">{{ card.status.label }}</span>
          </div>
          <p class="mt-1 text-sm leading-[22px] text-n56">{{ card.desc }}</p>
        </div>
        <span class="mt-3 shrink-0 text-n32 tab:hidden"><UIcon name="i-lucide-chevron-right" style="width: 20px; height: 20px" /></span>
      </NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { PromotePageVM } from '~/composables/usePromotePage'
import MarketPageHead from '../components/MarketPageHead.vue'

const props = defineProps<{ vm: PromotePageVM }>()
const { loading, invite, distribution, agent } = toRefs(props.vm)

const { t } = useI18n()
const storeContext = useStoreContext()

interface CardStatus { label: string, tone: string }

function campaignStatus(active: boolean): CardStatus {
  return active
    ? { label: t('promote.status.active'), tone: 'badge--green' }
    : { label: t('promote.status.inactive'), tone: 'badge--neutral' }
}

const inviteStatus = computed<CardStatus | null>(() => (invite.value ? campaignStatus(invite.value.activityActive) : null))

const distributionStatus = computed<CardStatus | null>(() => {
  const d = distribution.value
  if (!d) return null
  // 代理与分销互斥：代理按代理计佣，分销活动对其不适用
  if (!d.eligible) return { label: t('promote.status.agentProgram'), tone: 'badge--neutral' }
  return campaignStatus(d.activityActive)
})

const agentStatus = computed<CardStatus | null>(() => {
  const a = agent.value
  if (!a) return null
  if (a.isAgent) {
    const tier = a.tier === 1 ? t('agent.tier1') : t('agent.tier2')
    const tone = a.status === 'active' ? 'badge--green' : 'badge--yellow'
    return { label: `${tier} · ${t(`agent.status.${a.status}`)}`, tone }
  }
  if (a.latestApplication?.status === 'pending') return { label: t('agent.pendingTitle'), tone: 'badge--yellow' }
  if (a.latestApplication?.status === 'rejected') return { label: t('agent.rejectedTitle'), tone: 'badge--neutral' }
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
