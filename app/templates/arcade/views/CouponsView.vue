<template>
  <div>
    <ArcadePageHead :title="$t('coupons.title')" back="/profile" />

    <!-- 胶囊标签：选中紫色实心，带数量 -->
    <div class="no-scrollbar -mx-4 mb-4 overflow-x-auto px-4 tab:mx-0 tab:px-0">
      <div class="flex gap-2">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          type="button"
          class="flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-colors duration-150"
          :class="activeTab === tab.key ? 'bg-accent text-white' : 'bg-white/10 text-fg hover:bg-white/15'"
          :aria-pressed="activeTab === tab.key"
          @click="activeTab = tab.key"
        >
          {{ tab.label }}
          <span class="text-xs tabular-nums opacity-80">{{ tab.count }}</span>
        </button>
      </div>
    </div>

    <!-- 加载中 -->
    <div v-if="loading" class="grid grid-cols-1 gap-3 desk:grid-cols-2">
      <div v-for="i in 4" :key="i" class="skeleton h-32 rounded-xl" />
    </div>

    <template v-else>
      <section class="mb-10">
        <div v-if="currentTabCoupons.length" class="grid grid-cols-1 gap-3 desk:grid-cols-2">
          <!-- 券面：左侧紫色面额存根（齿孔 + 虚线），右侧白底信息 -->
          <div
            v-for="c in currentTabCoupons"
            :key="c.userCouponId || c.couponId || c.code"
            class="ac-panel relative flex overflow-hidden"
            :class="isAvailable(c) ? '' : 'opacity-60 grayscale'"
          >
            <div
              class="relative flex w-28 shrink-0 flex-col items-center justify-center px-2 py-4 text-center tab:w-36"
              :style="isAvailable(c) ? 'background: linear-gradient(150deg, #6242fc 0%, #8b3dd9 100%); color: #fff' : 'background: #e9e2ef; color: #6f5b7b'"
            >
              <span class="absolute -right-2 -top-2 h-4 w-4 rounded-full" style="background: var(--color-bg)" />
              <span class="absolute -bottom-2 -right-2 h-4 w-4 rounded-full" style="background: var(--color-bg)" />
              <div class="flex items-baseline justify-center">
                <template v-if="getValueInfo(c).isPercent">
                  <span class="text-[28px] font-bold leading-none tabular-nums tab:text-[32px]">{{ getValueInfo(c).val }}</span>
                  <span class="ml-0.5 text-xs font-semibold">{{ getValueInfo(c).unit }}</span>
                </template>
                <template v-else>
                  <span class="mr-0.5 text-sm font-semibold leading-none">{{ getValueInfo(c).symbol }}</span>
                  <span class="text-[28px] font-bold leading-none tabular-nums tab:text-[32px]">{{ getValueInfo(c).val }}</span>
                </template>
              </div>
              <div class="mt-1.5 text-[11px] leading-tight opacity-85">{{ getThresholdText(c) }}</div>
            </div>

            <div class="flex min-w-0 flex-1 flex-col justify-between gap-2 border-l-2 border-dashed p-3.5" style="border-color: var(--ac-step-line)">
              <div class="min-w-0">
                <div class="flex items-baseline gap-1.5">
                  <h3 class="truncate text-sm font-bold">{{ c.name || getCouponTag(c) }}</h3>
                  <span v-if="(c as any).description" class="ac-muted shrink-0 truncate text-xs">({{ (c as any).description }})</span>
                </div>
                <div class="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span class="rounded-full px-2 py-0.5 text-[11px] font-semibold" style="background: #f1edff; color: #6242fc">{{ getCouponTag(c) }}</span>
                  <span class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold" style="background: #e0f2fe; color: #0369a1">
                    <UIcon name="i-lucide-badge-percent" style="width: 11px; height: 11px" />
                    {{ getScopeLabel(c) }}
                  </span>
                  <span v-if="c.source === 'merchant_grant'" class="rounded-full px-2 py-0.5 text-[11px] font-semibold" style="background: #f1edf5; color: #6f5b7b">
                    {{ $t('coupons.sourceMerchantGrant') }}
                  </span>
                </div>
              </div>

              <div class="flex items-center justify-between gap-2">
                <div class="ac-muted flex min-w-0 items-center gap-1 text-xs">
                  <UIcon name="i-lucide-clock" class="shrink-0" style="width: 12px; height: 12px" />
                  <span v-if="c.expiresAt" class="truncate">{{ $t('coupons.validUntil') }} {{ formatDateTime(c.expiresAt, false) }}</span>
                  <span v-else class="truncate">{{ $t('coupons.validAfterClaim') }}</span>
                </div>
                <div class="shrink-0">
                  <NuxtLink v-if="isAvailable(c)" :to="storeContext.path('/products')" class="ac-btn ac-btn--primary ac-btn--sm no-underline" style="height: 32px">
                    {{ $t('coupons.useNow') }}
                  </NuxtLink>
                  <span v-else-if="getStatus(c) === 'used'" class="ac-muted inline-flex items-center gap-1 text-xs font-semibold">
                    <UIcon name="i-lucide-check-circle-2" style="width: 12px; height: 12px" />
                    {{ $t('coupons.statusUsed') }}
                  </span>
                  <span v-else class="ac-muted inline-flex items-center gap-1 text-xs font-semibold">
                    <UIcon name="i-lucide-alert-circle" style="width: 12px; height: 12px" />
                    {{ $t('coupons.statusExpired') }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 空状态 -->
        <div v-else class="ac-panel flex flex-col items-center justify-center px-4 py-16 text-center">
          <span class="mb-3 flex h-14 w-14 items-center justify-center rounded-full" style="background: #f1edff; color: #6242fc">
            <UIcon name="i-lucide-ticket-percent" style="width: 26px; height: 26px" />
          </span>
          <div class="text-base font-bold">
            {{ activeTab === 'available' ? $t('coupons.emptyAvailable') : activeTab === 'used' ? $t('coupons.emptyUsed') : $t('coupons.emptyExpired') }}
          </div>
          <div class="ac-muted mt-1 text-sm">
            {{ activeTab === 'available' ? $t('coupons.emptyAvailableDesc') : $t('coupons.emptyHistoryDesc') }}
          </div>
          <NuxtLink v-if="activeTab === 'available'" :to="storeContext.path('/products')" class="ac-btn ac-btn--primary mt-5 no-underline">
            {{ $t('coupons.useNow') }}
          </NuxtLink>
        </div>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { CouponsPageVM } from '~/composables/useCouponsPage'
import { formatDateTime } from '~/utils/money'
import ArcadePageHead from '../components/ArcadePageHead.vue'

const props = defineProps<{ vm: CouponsPageVM }>()
const {
  activeTab, loading, tabs, currentTabCoupons,
  getStatus, isAvailable, getCouponTag, getValueInfo, getThresholdText, getScopeLabel,
} = toRefs(props.vm)

const storeContext = useStoreContext()
</script>
