<template>
  <div class="mx-auto w-full max-w-md">
    <!-- 极简顶栏：企业 + 登录状态（不用 <header>：全局首屏样式把 header 固定定位） -->
    <div class="flex items-center gap-3 px-4 py-3">
      <!-- 活动不存在 / 加载失败：没有企业信息，不显示占位 -->
      <template v-if="state !== 'notFound' && state !== 'error' && state !== 'unavailable'">
        <img v-if="view?.enterpriseLogoUrl" :src="view.enterpriseLogoUrl" alt="" class="size-8 shrink-0 rounded-full object-contain">
        <span v-else class="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-16 text-sm font-extrabold text-accent">
          {{ state === 'loading' ? '' : enterpriseInitial }}
        </span>
      </template>
      <span class="min-w-0 flex-1 truncate text-sm font-bold text-fg">{{ view ? enterpriseName : '' }}</span>
      <span v-if="authStore.token" class="max-w-[45%] truncate text-xs font-semibold text-n56">{{ accountText }}</span>
      <button v-else-if="state !== 'loading'" class="btn btn--tonal btn--sm shrink-0" @click="login">{{ $t('activity.login') }}</button>
    </div>

    <div class="px-4 pb-6">
      <div v-if="state === 'loading'" class="card p-6">
        <div class="skeleton mx-auto h-6 w-48" />
        <div class="skeleton mt-6 h-40 rounded-xl" />
        <div class="skeleton mt-6 h-12 rounded-xl" />
      </div>

      <div v-else-if="state === 'unavailable'" role="status" class="card flex flex-col items-center px-6 py-12 text-center">
        <UIcon name="i-lucide-circle-pause" class="size-10 text-n56" />
        <h1 class="h-section mt-4 text-fg">{{ $t('apiErrors.ACTIVITY_UNAVAILABLE') }}</h1>
        <button class="btn btn--tonal btn--md mt-6" @click="load()">{{ $t('common.retry') }}</button>
        <NuxtLink :to="storeContext.path('/')" :target="linkTarget" class="btn btn--tonal btn--md mt-3 no-underline">{{ $t('grantClaim.backHome') }}</NuxtLink>
      </div>

      <div v-else-if="state === 'notFound' || state === 'error'" class="card flex flex-col items-center px-6 py-12 text-center">
        <span class="flex h-14 w-14 items-center justify-center rounded-full bg-red-16 text-red-hover">
          <UIcon name="i-lucide-link-2-off" class="size-7" />
        </span>
        <h1 class="h-section mt-4 text-fg">
          {{ state === 'notFound' ? $t('activity.notFoundTitle') : $t('grantClaim.loadFailedTitle') }}
        </h1>
        <p class="sub mt-2">{{ state === 'notFound' ? $t('activity.notFoundDesc') : loadErrorMessage }}</p>
        <button v-if="state === 'error'" class="btn btn--tonal btn--md mt-6" @click="load()">{{ $t('common.retry') }}</button>
        <NuxtLink v-else :to="storeContext.path('/')" :target="linkTarget" class="btn btn--tonal btn--md mt-6 no-underline">{{ $t('grantClaim.backHome') }}</NuxtLink>
      </div>

      <div v-else class="card p-5">
        <!-- 封面 -->
        <div class="text-center">
          <h1 class="h-section break-words text-fg">{{ view?.title || $t('grantClaim.title') }}</h1>
          <p v-if="view?.blessing" class="mt-3 whitespace-pre-line break-words text-sm font-semibold leading-5 text-n72">
            “{{ view.blessing }}”
          </p>
          <div v-if="expiresText" class="mt-3 flex items-center justify-center gap-1.5 text-xs font-semibold text-n56">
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
          <button v-if="!scratchRevealed" class="btn btn--tonal btn--lg mt-3 w-full" :disabled="revealRequested" @click="requestReveal">
            <UIcon v-if="revealRequested" name="i-lucide-loader-circle" class="size-4 animate-spin" />
            {{ revealRequested ? $t('activity.revealing') : $t('activity.revealNow') }}
          </button>
        </div>

        <!-- 盲盒 -->
        <div v-else-if="mode === 'blindbox' && state === 'claimable' && !boxOpened" class="mt-5">
          <button
            class="surface flex w-full flex-col items-center gap-3 px-4 py-8"
            :disabled="boxOpening"
            :aria-label="$t('activity.boxHint')"
            @click="openBox"
          >
            <span class="activity-box flex size-24 items-center justify-center rounded-2xl bg-accent-16 text-accent" :class="{ 'activity-box--opening': boxOpening }">
              <UIcon name="i-lucide-gift" class="!size-14" />
            </span>
            <span class="text-sm font-bold text-n72">{{ boxOpening ? $t('activity.boxOpening') : $t('activity.boxHint') }}</span>
          </button>
        </div>

        <!-- 自选礼包 -->
        <div v-else-if="mode === 'giftPack' && state === 'claimable' && !receipt" class="mt-5">
          <div class="text-sm font-extrabold text-fg">{{ $t('activity.chooseTitle') }}</div>
          <p class="mt-1 text-xs font-semibold text-n56">{{ $t('activity.chooseDesc') }}</p>
          <div class="mt-3 grid grid-cols-2 gap-3">
            <button
              v-for="o in options"
              :key="o.optionId"
              class="flex flex-col overflow-hidden rounded-xl bg-n8 text-left ring-1 ring-inset ring-n8 transition-colors"
              :class="o.soldOut ? 'cursor-not-allowed opacity-40' : 'hover:ring-accent-56'"
              :disabled="o.soldOut || claiming"
              @click="chooseOption(o.optionId)"
            >
              <img v-if="o.coverUrl" :src="o.coverUrl" alt="" class="aspect-square w-full object-cover">
              <span v-else class="flex aspect-square w-full items-center justify-center bg-n12 text-n56">
                <UIcon name="i-lucide-gift" class="!size-10" />
              </span>
              <span class="flex flex-1 flex-col gap-0.5 p-2.5">
                <span class="line-clamp-2 text-sm font-extrabold text-fg">{{ o.productName }}</span>
                <span class="text-xs font-semibold text-n56">
                  {{ o.skuSpec }}<template v-if="o.qty > 1"> × {{ o.qty }}</template>
                </span>
                <span v-if="Number(o.displayPrice) > 0" class="text-xs font-semibold text-n56">
                  {{ $t('grantClaim.productValue', { value: formatMoney(o.displayPrice, o.currency || 'USD') }) }}
                </span>
                <span class="mt-1 text-xs font-bold" :class="o.soldOut ? 'text-red-hover' : 'text-accent'">
                  {{ o.soldOut ? $t('activity.soldOut') : $t('activity.remaining', { n: o.remaining }) }}
                </span>
              </span>
            </button>
          </div>
        </div>

        <!-- 普通领取：内容 + 领取按钮 -->
        <div v-else-if="mode === 'plain' && state === 'claimable' && !receipt" class="mt-5">
          <div v-if="mine?.items?.length" class="surface p-4">
            <ActivityItems :items="mine.items" :grant-type="view?.grantType || ''" />
          </div>
          <button class="btn btn--filled btn--lg mt-5 w-full" :disabled="claiming" @click="claim()">
            <UIcon v-if="claiming" name="i-lucide-loader-circle" class="size-4 animate-spin" />
            {{ claiming ? $t('common.submitting') : $t('grantClaim.claimBtn') }}
          </button>
        </div>

        <!-- 结果（已领取 / 本页领取成功；刮刮卡的内容已在卡片里） -->
        <div v-if="showResult" class="mt-5">
          <div v-if="mode !== 'scratch' || !receipt" class="surface p-4">
            <ActivityItems :items="resultItems" :grant-type="resultGrantType" />
          </div>
          <div class="mt-4 flex items-start gap-2 rounded-xl bg-green-16 p-3 text-xs font-semibold leading-4 text-green">
            <UIcon name="i-lucide-circle-check" class="mt-0.5 size-4 shrink-0" />
            <span>{{ receipt ? $t('activity.claimedNow') : $t('grantClaim.claimedNotice') }}</span>
          </div>
          <NuxtLink :to="resultTarget" :target="linkTarget" class="btn btn--filled btn--lg mt-4 w-full no-underline">{{ resultLinkText }}</NuxtLink>
        </div>

        <!-- 其余状态：提示 + 操作 -->
        <template v-if="noticeText">
          <div class="mt-5 flex items-start gap-2 rounded-xl p-3 text-xs font-semibold leading-4" :class="state === 'notInList' || state === 'linkRequired' ? 'bg-n8 text-n72' : 'bg-yellow-16 text-yellow'">
            <UIcon name="i-lucide-info" class="mt-0.5 size-4 shrink-0" />
            <span>{{ noticeText }}</span>
          </div>
          <div class="mt-5 flex flex-col gap-2">
            <template v-if="state === 'guest'">
              <button class="btn btn--filled btn--lg w-full" @click="login">{{ $t('grantClaim.loginToClaim') }}</button>
              <button class="btn btn--tonal btn--lg w-full" @click="register">{{ $t('grantClaim.registerToClaim') }}</button>
            </template>
            <button
              v-else-if="state === 'accountIneligible' || state === 'emailMismatch'"
              class="btn btn--filled btn--lg w-full"
              @click="switchAccount"
            >
              {{ $t('grantClaim.switchAccount') }}
            </button>
          </div>
        </template>

        <NuxtLink :to="storeContext.path('/')" :target="linkTarget" class="btn btn--tonal btn--lg mt-2 w-full no-underline">{{ $t('grantClaim.backHome') }}</NuxtLink>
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
          <button class="btn btn--tonal btn--lg flex-1" @click="confirmOpen = false">{{ $t('common.cancel') }}</button>
          <button class="btn btn--filled btn--lg flex-1" :disabled="claiming" @click="confirmOption">{{ $t('activity.confirmBtn') }}</button>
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
