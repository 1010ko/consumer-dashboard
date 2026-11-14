<template>
  <div class="mx-auto w-full max-w-md">
    <!-- 极简顶栏：企业 + 登录状态（不用 <header>：全局首屏样式把 header 固定定位） -->
    <div class="flex items-center gap-3 px-4 py-3">
      <!-- 活动不存在 / 加载失败：没有企业信息，不显示占位 -->
      <template v-if="state !== 'notFound' && state !== 'error' && state !== 'unavailable'">
        <img v-if="view?.enterpriseLogoUrl" :src="view.enterpriseLogoUrl" alt="" class="size-8 shrink-0 rounded-full object-contain">
        <span v-else class="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-white">
          {{ state === 'loading' ? '' : enterpriseInitial }}
        </span>
      </template>
      <span class="min-w-0 flex-1 truncate text-sm font-bold text-fg">{{ view ? enterpriseName : '' }}</span>
      <span v-if="authStore.token" class="max-w-[45%] truncate text-xs text-secondary">{{ accountText }}</span>
      <button v-else-if="state !== 'loading'" class="ac-btn ac-btn--primary ac-btn--sm shrink-0" @click="login">{{ $t('activity.login') }}</button>
    </div>

    <div class="px-4 pb-6">
      <div v-if="state === 'loading'" class="card p-6">
        <div class="skeleton mx-auto h-6 w-48" />
        <div class="skeleton mt-6 h-40 rounded-xl" />
        <div class="skeleton mt-6 h-12 rounded-xl" />
      </div>

      <div v-else-if="state === 'unavailable'" role="status" class="card flex flex-col items-center px-6 py-12 text-center">
        <span class="flex h-14 w-14 items-center justify-center rounded-full bg-white/10 text-secondary"><UIcon name="i-lucide-circle-pause" style="width: 28px; height: 28px" /></span>
        <h1 class="mt-4 text-xl font-bold leading-7 text-fg">{{ $t('apiErrors.ACTIVITY_UNAVAILABLE') }}</h1>
        <button class="ac-btn ac-btn--primary mt-6" @click="load()">{{ $t('common.retry') }}</button>
        <NuxtLink :to="storeContext.path('/')" :target="linkTarget" class="ac-btn ac-btn--ghost mt-3 no-underline">{{ $t('grantClaim.backHome') }}</NuxtLink>
      </div>

      <div v-else-if="state === 'notFound' || state === 'error'" class="card flex flex-col items-center px-6 py-12 text-center">
        <span class="ac-status ac-status--error h-14 w-14">
          <UIcon name="i-lucide-link-2-off" style="width: 26px; height: 26px" />
        </span>
        <h1 class="mt-4 text-xl font-bold leading-7 text-fg">
          {{ state === 'notFound' ? $t('activity.notFoundTitle') : $t('grantClaim.loadFailedTitle') }}
        </h1>
        <p class="mt-2 text-sm leading-[22px] text-secondary">{{ state === 'notFound' ? $t('activity.notFoundDesc') : loadErrorMessage }}</p>
        <button v-if="state === 'error'" class="ac-btn ac-btn--primary mt-6" @click="load()">{{ $t('common.retry') }}</button>
        <NuxtLink v-else :to="storeContext.path('/')" :target="linkTarget" class="ac-btn ac-btn--ghost mt-6 no-underline">{{ $t('grantClaim.backHome') }}</NuxtLink>
      </div>

      <div v-else class="card p-5">
        <!-- 封面 -->
        <div class="text-center">
          <h1 class="break-words text-xl font-bold leading-7 text-fg tab:text-2xl tab:leading-8">{{ view?.title || $t('grantClaim.title') }}</h1>
          <p v-if="view?.blessing" class="mt-3 whitespace-pre-line break-words text-sm leading-[22px] text-secondary">
            “{{ view.blessing }}”
          </p>
          <div v-if="expiresText" class="mt-3 flex items-center justify-center gap-1.5 text-xs text-secondary">
            <UIcon name="i-lucide-clock" class="size-3.5" />
            {{ $t('grantClaim.validUntil', { time: expiresText }) }}
          </div>
        </div>

        <!-- 刮刮卡：揭开前后都留在卡片里，结果画在涂层下 -->
        <div v-if="mode === 'scratch' && (state === 'claimable' || receipt)" class="mt-5">
          <ActivityScratchCard :revealed="scratchRevealed" :reset-key="scratchResetKey" @start="startScratch" @reveal="requestReveal">
            <ActivityItems v-if="receipt" :items="receipt.items" :grant-type="receipt.grantType" />
            <div v-else class="flex flex-col items-center gap-2 text-n56">
              <UIcon name="i-lucide-sparkles" class="!size-8" />
              <span class="text-sm font-bold">{{ $t('activity.placeholder') }}</span>
            </div>
          </ActivityScratchCard>
          <button v-if="!scratchRevealed" class="ac-btn ac-btn--primary mt-3 w-full" :disabled="revealRequested" @click="requestReveal">
            <UIcon v-if="revealRequested" name="i-lucide-loader-circle" class="size-4 animate-spin" />
            {{ revealRequested ? $t('activity.revealing') : $t('activity.revealNow') }}
          </button>
        </div>

        <!-- 盲盒 -->
        <div v-else-if="mode === 'blindbox' && state === 'claimable' && !boxOpened" class="mt-5">
          <button
            class="flex w-full flex-col items-center gap-3 rounded-xl bg-white/5 px-4 py-8 ring-1 ring-inset ring-white/10 transition-colors hover:bg-white/10"
            :disabled="boxOpening"
            :aria-label="$t('activity.boxHint')"
            @click="openBox"
          >
            <span class="activity-box flex size-24 items-center justify-center rounded-2xl text-white" style="background: linear-gradient(135deg, #6242fc, #ff5f86)" :class="{ 'activity-box--opening': boxOpening }">
              <UIcon name="i-lucide-gift" class="!size-14" />
            </span>
            <span class="text-sm font-bold text-n72">{{ boxOpening ? $t('activity.boxOpening') : $t('activity.boxHint') }}</span>
          </button>
        </div>

        <!-- 自选礼包 -->
        <div v-else-if="mode === 'giftPack' && state === 'claimable' && !receipt" class="mt-5">
          <div class="text-sm font-bold text-fg">{{ $t('activity.chooseTitle') }}</div>
          <p class="mt-1 text-xs text-secondary">{{ $t('activity.chooseDesc') }}</p>
          <div class="mt-3 grid grid-cols-2 gap-3">
            <button
              v-for="o in options"
              :key="o.optionId"
              class="flex flex-col overflow-hidden rounded-xl bg-white/5 text-left ring-1 ring-inset ring-white/10 transition-colors"
              :class="o.soldOut ? 'cursor-not-allowed opacity-40' : 'hover:ring-2 hover:ring-accent'"
              :disabled="o.soldOut || claiming"
              @click="chooseOption(o.optionId)"
            >
              <img v-if="o.coverUrl" :src="o.coverUrl" alt="" class="aspect-square w-full object-cover">
              <span v-else class="flex aspect-square w-full items-center justify-center bg-n12 text-n56">
                <UIcon name="i-lucide-gift" class="!size-10" />
              </span>
              <span class="flex flex-1 flex-col gap-0.5 p-2.5">
                <span class="line-clamp-2 text-sm font-bold text-fg">{{ o.productName }}</span>
                <span class="text-xs text-secondary">
                  {{ o.skuSpec }}<template v-if="o.qty > 1"> × {{ o.qty }}</template>
                </span>
                <span v-if="Number(o.displayPrice) > 0" class="text-xs text-secondary">
                  {{ $t('grantClaim.productValue', { value: formatMoney(o.displayPrice, o.currency || 'USD') }) }}
                </span>
                <span class="mt-1 text-xs font-bold" :class="o.soldOut ? 'text-red-hover' : 'text-[#b4a5ff]'">
                  {{ o.soldOut ? $t('activity.soldOut') : $t('activity.remaining', { n: o.remaining }) }}
                </span>
              </span>
            </button>
          </div>
        </div>

        <!-- 普通领取：内容 + 领取按钮 -->
        <div v-else-if="mode === 'plain' && state === 'claimable' && !receipt" class="mt-5">
          <div v-if="mine?.items?.length" class="rounded-xl bg-white/5 p-4 ring-1 ring-inset ring-white/10">
            <ActivityItems :items="mine.items" :grant-type="view?.grantType || ''" />
          </div>
          <button class="ac-btn ac-btn--primary mt-5 w-full" :disabled="claiming" @click="claim()">
            <UIcon v-if="claiming" name="i-lucide-loader-circle" class="size-4 animate-spin" />
            {{ claiming ? $t('common.submitting') : $t('grantClaim.claimBtn') }}
          </button>
        </div>

        <!-- 结果（已领取 / 本页领取成功；刮刮卡的内容已在卡片里） -->
        <div v-if="showResult" class="mt-5">
          <div v-if="mode !== 'scratch' || !receipt" class="rounded-xl bg-white/5 p-4 ring-1 ring-inset ring-white/10">
            <ActivityItems :items="resultItems" :grant-type="resultGrantType" />
          </div>
          <div class="ac-alert ac-alert--ok mt-4">
            <UIcon name="i-lucide-circle-check" />
            <span>{{ receipt ? $t('activity.claimedNow') : $t('grantClaim.claimedNotice') }}</span>
          </div>
          <NuxtLink :to="resultTarget" :target="linkTarget" class="ac-btn ac-btn--primary mt-4 w-full no-underline">{{ resultLinkText }}</NuxtLink>
        </div>

        <!-- 其余状态：提示 + 操作 -->
        <template v-if="noticeText">
          <div class="ac-alert mt-5" :class="state === 'notInList' || state === 'linkRequired' ? 'ac-alert--info' : 'ac-alert--warn'">
            <UIcon name="i-lucide-info" />
            <span>{{ noticeText }}</span>
          </div>
          <div class="mt-5 flex flex-col gap-2">
            <template v-if="state === 'guest'">
              <button class="ac-btn ac-btn--primary w-full" @click="login">{{ $t('grantClaim.loginToClaim') }}</button>
              <button class="ac-btn ac-btn--ghost w-full" @click="register">{{ $t('grantClaim.registerToClaim') }}</button>
            </template>
            <button
              v-else-if="state === 'accountIneligible' || state === 'emailMismatch'"
              class="ac-btn ac-btn--primary w-full"
              @click="switchAccount"
            >
              {{ $t('grantClaim.switchAccount') }}
            </button>
          </div>
        </template>

        <NuxtLink :to="storeContext.path('/')" :target="linkTarget" class="ac-btn ac-btn--ghost mt-2 w-full no-underline">{{ $t('grantClaim.backHome') }}</NuxtLink>
      </div>
    </div>

    <!-- 自选礼包二次确认 -->
    <UModal v-model:open="confirmOpen" :title="$t('activity.confirmTitle')" :description="$t('activity.confirmDesc')" :ui="{ content: 'max-w-sm' }">
      <template #body>
        <ActivityItems
          v-if="selectedOption"
          :items="[{ ...selectedOption, amount: '0' }]"
          grant-type="product"
        />
        <div class="mt-5 flex gap-2">
          <button class="ac-btn ac-btn--line flex-1" @click="confirmOpen = false">{{ $t('common.cancel') }}</button>
          <button class="ac-btn ac-btn--primary flex-1" :disabled="claiming" @click="confirmOption">{{ $t('activity.confirmBtn') }}</button>
        </div>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import type { ActivityPageVM } from '~/composables/useActivityPage'
import { formatMoney } from '~/utils/money'

const props = defineProps<{ vm: ActivityPageVM }>()
const {
  state, mode, view, mine, options, hasLinkToken, enterpriseName, enterpriseInitial, expiresText, accountText, loadErrorMessage,
  claiming, receipt, showResult, resultGrantType, resultItems, resultTarget, resultLinkText, linkTarget,
  scratchResetKey, scratchRevealed, revealRequested, boxOpening, boxOpened, selectedOption, confirmOpen,
  load, login, register, switchAccount, claim, startScratch, requestReveal, openBox, chooseOption, confirmOption,
} = toRefs(props.vm)

const { t } = useI18n()
const storeContext = useStoreContext()
const authStore = useAuthStore()

const noticeText = computed(() => {
  switch (state.value) {
    case 'guest': return hasLinkToken.value ? t('activity.guestLinkNotice') : t('activity.guestNotice')
    case 'notInList': return t('activity.notInListNotice')
    case 'linkRequired': return t('activity.linkRequiredNotice')
    case 'expired': return t('grantClaim.expiredNotice')
    case 'cancelled': return t('grantClaim.cancelledNotice')
    case 'emailMismatch': return t('grantClaim.emailMismatchNotice')
    case 'pendingResend': return t('grantClaim.pendingResendNotice')
    case 'accountIneligible': return t('grantClaim.accountIneligibleNotice')
    case 'notEligible': return t('grantClaim.notEligibleNotice')
    default: return ''
  }
})
</script>

<style scoped>
.activity-box--opening {
  animation: activity-box-open 0.9s ease-in-out;
}

@keyframes activity-box-open {
  0% { transform: rotate(0) scale(1); }
  15% { transform: rotate(-10deg) scale(1.05); }
  30% { transform: rotate(10deg) scale(1.05); }
  45% { transform: rotate(-8deg) scale(1.08); }
  60% { transform: rotate(8deg) scale(1.08); }
  100% { transform: rotate(0) scale(1.25); opacity: 0.2; }
}

@media (prefers-reduced-motion: reduce) {
  .activity-box--opening { animation: none; }
}
</style>
