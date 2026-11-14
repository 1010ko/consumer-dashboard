<template>
  <aside class="flex flex-col gap-4">
    <!-- 中奖记录 -->
    <div class="card p-5">
      <div class="flex items-center justify-between gap-3 border-b border-n8 pb-3">
        <h3 class="flex items-center gap-2 text-base font-semibold text-fg">
          <UIcon name="i-lucide-trophy" class="text-accent" style="width: 18px; height: 18px" />
          <span>{{ labels.records }}</span>
        </h3>
        <span v-if="!isGuest && records.length > 0" class="text-xs text-n56">{{ labels.recordsCount }}</span>
      </div>

      <div class="no-scrollbar mt-3 flex max-h-60 flex-col gap-2 overflow-y-auto">
        <div v-if="isGuest" class="flex flex-col items-center py-6 text-center text-[13px] text-n56">
          <p>{{ labels.loginToView }}</p>
          <button type="button" class="btn btn--outline btn--sm mt-3 h-8 rounded-md px-4" @click="$emit('login')">
            {{ labels.login }}
          </button>
        </div>
        <div v-else-if="records.length === 0" class="py-6 text-center text-[13px] text-n56">
          {{ labels.noRecords }}
        </div>
        <div
          v-for="rec in records"
          :key="rec.id"
          class="flex items-center justify-between gap-3 rounded-lg bg-n2 px-3 py-2.5 ring-1 ring-inset ring-n8"
        >
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-medium text-fg">{{ rec.prizeName }}</p>
            <p v-if="rec.createdAt" class="mt-0.5 text-xs tabular-nums text-n56">{{ rec.createdAt }}</p>
          </div>
          <NuxtLink
            v-if="rec.entitlementId"
            :to="storeContext.path(`/entitlements/${rec.entitlementId}`)"
            class="btn btn--outline btn--sm h-8 shrink-0 rounded-md no-underline"
          >
            {{ labels.view }}
          </NuxtLink>
        </div>
      </div>
    </div>

    <!-- 奖池一览 -->
    <div class="card p-5">
      <div class="flex items-center justify-between gap-3 border-b border-n8 pb-3">
        <h3 class="flex items-center gap-2 text-base font-semibold text-fg">
          <UIcon name="i-lucide-gift" class="text-accent" style="width: 18px; height: 18px" />
          <span>{{ labels.pool }}</span>
        </h3>
        <span class="text-xs text-n56">{{ labels.poolCount }}</span>
      </div>

      <div class="no-scrollbar mt-3 flex max-h-60 flex-col gap-2 overflow-y-auto">
        <div
          v-for="prize in prizes"
          :key="prize.id"
          class="flex items-center justify-between gap-3 rounded-lg bg-n2 px-3 py-2.5 ring-1 ring-inset ring-n8"
        >
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-medium text-fg">{{ prize.name }}</p>
            <p class="mt-0.5 text-xs text-n56">{{ prize.sub }}</p>
          </div>
          <div class="shrink-0 text-right">
            <div v-if="prize.price" class="mk-price text-sm">{{ prize.price }}</div>
            <div v-if="prize.probability" class="text-xs tabular-nums text-n56">{{ (prize.probability / 10).toFixed(1) }}%</div>
          </div>
        </div>
      </div>
    </div>

    <!-- 活动规则 -->
    <div class="card p-5">
      <h3 class="flex items-center gap-2 border-b border-n8 pb-3 text-base font-semibold text-fg">
        <UIcon name="i-lucide-scroll-text" class="text-accent" style="width: 18px; height: 18px" />
        <span>{{ labels.rules }}</span>
      </h3>
      <!-- 规则文案（默认规则与商户配置）自带序号，这里不再加编号 -->
      <div class="mt-3 flex flex-col gap-2 text-[13px] leading-[22px] text-n72">
        <p v-for="(rule, idx) in rules" :key="idx">{{ rule }}</p>
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
/** 抽奖类活动右栏：中奖记录 / 奖池 / 规则。文案由视图翻译好传入。 */
defineProps<{
  isGuest: boolean
  records: { id: string, prizeName: string, createdAt?: string, entitlementId?: string }[]
  prizes: { id: string, name: string, sub: string, price: string, probability?: number }[]
  rules: string[]
  labels: {
    records: string
    recordsCount: string
    loginToView: string
    login: string
    noRecords: string
    view: string
    pool: string
    poolCount: string
    rules: string
  }
}>()
defineEmits<{ login: [] }>()

const storeContext = useStoreContext()
</script>
