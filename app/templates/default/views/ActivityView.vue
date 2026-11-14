<template>
  <div class="mx-auto w-full max-w-[480px]">
    <!-- 极简顶栏：企业 + 登录状态（不用 <header>：全局首屏样式把 header 固定定位） -->
    <div class="flex items-center gap-3 px-4 py-3">
      <!-- 活动不存在 / 加载失败：没有企业信息，不显示占位 -->
      <template v-if="state !== 'notFound' && state !== 'error' && state !== 'unavailable'">
        <img v-if="view?.enterpriseLogoUrl" :src="view.enterpriseLogoUrl" alt="" class="size-8 shrink-0 rounded-full object-contain">
        <span v-else class="mk-grad-badge size-8 text-sm font-semibold">
          {{ state === 'loading' ? '' : enterpriseInitial }}
        </span>
      </template>
      <span class="min-w-0 flex-1 truncate text-sm font-semibold text-fg">{{ view ? enterpriseName : '' }}</span>
      <span v-if="authStore.token" class="max-w-[45%] truncate text-xs text-n56">{{ accountText }}</span>
      <button v-else-if="state !== 'loading'" type="button" class="btn btn--outline btn--sm h-8 shrink-0 rounded-md px-3" @click="login">{{ $t('activity.login') }}</button>
    </div>

    <div class="px-4 pb-6">
      <div v-if="state === 'loading'" class="card p-6">
        <div class="skeleton mx-auto h-6 w-48 rounded-md" />
        <div class="skeleton mt-6 h-40 rounded-lg" />
        <div class="skeleton mt-6 h-11 rounded-lg" />
      </div>

      <div v-else-if="state === 'unavailable'" role="status" class="card flex flex-col items-center px-6 py-12 text-center">
        <span class="mk-status mk-status--muted h-14 w-14"><UIcon name="i-lucide-circle-pause" style="width: 28px; height: 28px" /></span>
        <h1 class="mt-4 text-xl font-semibold leading-7 text-fg">{{ $t('apiErrors.ACTIVITY_UNAVAILABLE') }}</h1>
        <div class="mt-6 flex w-full flex-col gap-2">
          <button type="button" class="btn btn--filled btn--md h-11 w-full rounded-lg" @click="load()">{{ $t('common.retry') }}</button>
          <NuxtLink :to="storeContext.path('/')" :target="linkTarget" class="btn btn--outline btn--md h-11 w-full rounded-lg no-underline">{{ $t('grantClaim.backHome') }}</NuxtLink>
        </div>
      </div>

      <div v-else-if="state === 'notFound' || state === 'error'" class="card flex flex-col items-center px-6 py-12 text-center">
        <span class="mk-status mk-status--error h-14 w-14"><UIcon name="i-lucide-link-2-off" style="width: 26px; height: 26px" /></span>
        <h1 class="mt-4 text-xl font-semibold leading-7 text-fg">
          {{ state === 'notFound' ? $t('activity.notFoundTitle') : $t('grantClaim.loadFailedTitle') }}
        </h1>
        <p class="mt-2 text-sm leading-[22px] text-n56">{{ state === 'notFound' ? $t('activity.notFoundDesc') : loadErrorMessage }}</p>
        <button v-if="state === 'error'" type="button" class="btn btn--filled btn--md mt-6 h-11 w-full rounded-lg" @click="load()">{{ $t('common.retry') }}</button>
        <NuxtLink v-else :to="storeContext.path('/')" :target="linkTarget" class="btn btn--outline btn--md mt-6 h-11 w-full rounded-lg no-underline">{{ $t('grantClaim.backHome') }}</NuxtLink>
      </div>

      <div v-else class="card mk-rise overflow-hidden">
        <!-- 封面：主色柔光头图 -->
        <div class="px-5 pb-5 pt-6 text-center" style="background: var(--mk-grad-soft)">
          <h1 class="break-words text-xl font-semibold leading-7 text-fg">{{ view?.title || $t('grantClaim.title') }}</h1>
          <p v-if="view?.blessing" class="mt-3 whitespace-pre-line break-words text-sm leading-[22px] text-n72">
            “{{ view.blessing }}”
          </p>
          <div v-if="expiresText" class="mt-3 flex items-center justify-center gap-1.5 text-xs text-n56">
            <UIcon name="i-lucide-clock" style="width: 14px; height: 14px" />
            {{ $t('grantClaim.validUntil', { time: expiresText }) }}
          </div>
        </div>

        <div class="p-5 pt-0">
          <!-- 刮刮卡：揭开前后都留在卡片里，结果画在涂层下 -->
          <div v-if="mode === 'scratch' && (state === 'claimable' || receipt)" class="mt-5">
            <ActivityScratchCard :revealed="scratchRevealed" :reset-key="scratchResetKey" @start="startScratch" @reveal="requestReveal">
              <ActivityItems v-if="receipt" :items="receipt.items" :grant-type="receipt.grantType" />
              <div v-else class="flex flex-col items-center gap-2 text-n56">
                <UIcon name="i-lucide-sparkles" class="!size-8" />
                <span class="text-sm font-medium">{{ $t('activity.placeholder') }}</span>
              </div>
            </ActivityScratchCard>
            <button v-if="!scratchRevealed" type="button" class="btn btn--outline btn--md mt-3 h-11 w-full rounded-lg" :disabled="revealRequested" @click="requestReveal">
              <UIcon v-if="revealRequested" name="i-lucide-loader-circle" class="size-4 animate-spin" />
              {{ revealRequested ? $t('activity.revealing') : $t('activity.revealNow') }}
            </button>
          </div>

          <!-- 盲盒 -->
          <div v-else-if="mode === 'blindbox' && state === 'claimable' && !boxOpened" class="mt-5">
            <button
              type="button"
              class="activity-box-btn flex w-full flex-col items-center gap-3 rounded-lg px-4 py-8"
              :disabled="boxOpening"
              :aria-label="$t('activity.boxHint')"
              @click="openBox"
            >
              <span class="activity-box mk-grad-badge size-24 rounded-2xl" :class="{ 'activity-box--opening': boxOpening }">
                <UIcon name="i-lucide-gift" class="!size-12" />
              </span>
              <span class="text-sm font-medium text-n72">{{ boxOpening ? $t('activity.boxOpening') : $t('activity.boxHint') }}</span>
            </button>
          </div>

          <!-- 自选礼包 -->
          <div v-else-if="mode === 'giftPack' && state === 'claimable' && !receipt" class="mt-5">
            <div class="text-base font-semibold text-fg">{{ $t('activity.chooseTitle') }}</div>
            <p class="mt-1 text-[13px] text-n56">{{ $t('activity.chooseDesc') }}</p>
            <div class="mt-3 grid grid-cols-2 gap-3">
              <button
                v-for="o in options"
                :key="o.optionId"
                type="button"
                class="activity-option flex flex-col overflow-hidden rounded-lg bg-white text-left"
                :class="o.soldOut ? 'cursor-not-allowed opacity-45' : ''"
                :disabled="o.soldOut || claiming"
                @click="chooseOption(o.optionId)"
              >
                <img v-if="o.coverUrl" :src="o.coverUrl" alt="" class="aspect-square w-full object-cover">
                <span v-else class="flex aspect-square w-full items-center justify-center bg-n4 text-n56">
                  <UIcon name="i-lucide-gift" class="!size-10" />
                </span>
                <span class="flex flex-1 flex-col gap-0.5 p-2.5">
                  <span class="line-clamp-2 text-sm font-medium leading-5 text-fg">{{ o.productName }}</span>
                  <span class="text-xs text-n56">
                    {{ o.skuSpec }}<template v-if="o.qty > 1"> × {{ o.qty }}</template>
                  </span>
                  <span v-if="Number(o.displayPrice) > 0" class="text-xs text-n56">
                    {{ $t('grantClaim.productValue', { value: formatMoney(o.displayPrice, o.currency || 'USD') }) }}
                  </span>
                  <span class="mt-1 text-xs font-medium" :class="o.soldOut ? 'text-red' : 'text-accent-pressed'">
                    {{ o.soldOut ? $t('activity.soldOut') : $t('activity.remaining', { n: o.remaining }) }}
                  </span>
                </span>
              </button>
            </div>
          </div>

          <!-- 普通领取：内容 + 领取按钮 -->
          <div v-else-if="mode === 'plain' && state === 'claimable' && !receipt" class="mt-5">
            <div v-if="mine?.items?.length" class="rounded-lg bg-n2 p-4 ring-1 ring-inset ring-n8">
              <ActivityItems :items="mine.items" :grant-type="view?.grantType || ''" />
            </div>
            <button type="button" class="btn btn--filled btn--md mt-5 h-11 w-full rounded-lg" :disabled="claiming" @click="claim()">
              <UIcon v-if="claiming" name="i-lucide-loader-circle" class="size-4 animate-spin" />
              {{ claiming ? $t('common.submitting') : $t('grantClaim.claimBtn') }}
            </button>
          </div>

          <!-- 结果（已领取 / 本页领取成功；刮刮卡的内容已在卡片里） -->
          <div v-if="showResult" class="mt-5">
            <div v-if="mode !== 'scratch' || !receipt" class="rounded-lg bg-n2 p-4 ring-1 ring-inset ring-n8">
              <ActivityItems :items="resultItems" :grant-type="resultGrantType" />
            </div>
            <div class="mk-alert mk-alert--ok mt-4">
              <UIcon name="i-lucide-circle-check" />
              <span>{{ receipt ? $t('activity.claimedNow') : $t('grantClaim.claimedNotice') }}</span>
            </div>
            <NuxtLink :to="resultTarget" :target="linkTarget" class="btn btn--filled btn--md mt-4 h-11 w-full rounded-lg no-underline">{{ resultLinkText }}</NuxtLink>
          </div>

          <!-- 其余状态：提示 + 操作 -->
          <template v-if="noticeText">
            <div class="mk-alert mt-5" :class="state === 'notInList' || state === 'linkRequired' ? 'mk-alert--info' : 'mk-alert--warn'">
              <UIcon name="i-lucide-info" />
              <span>{{ noticeText }}</span>
            </div>
            <div class="mt-5 flex flex-col gap-2">
              <template v-if="state === 'guest'">
                <button type="button" class="btn btn--filled btn--md h-11 w-full rounded-lg" @click="login">{{ $t('grantClaim.loginToClaim') }}</button>
                <button type="button" class="btn btn--outline btn--md h-11 w-full rounded-lg" @click="register">{{ $t('grantClaim.registerToClaim') }}</button>
              </template>
              <button
                v-else-if="state === 'accountIneligible' || state === 'emailMismatch'"
                type="button"
                class="btn btn--filled btn--md h-11 w-full rounded-lg"
                @click="switchAccount"
              >
                {{ $t('grantClaim.switchAccount') }}
              </button>
            </div>
          </template>

          <NuxtLink :to="storeContext.path('/')" :target="linkTarget" class="btn btn--outline btn--md mt-2 h-11 w-full rounded-lg no-underline">{{ $t('grantClaim.backHome') }}</NuxtLink>
        </div>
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
          <button type="button" class="btn btn--outline btn--md h-11 flex-1 rounded-lg" @click="confirmOpen = false">{{ $t('common.cancel') }}</button>
          <button type="button" class="btn btn--filled btn--md h-11 flex-1 rounded-lg" :disabled="claiming" @click="confirmOption">{{ $t('activity.confirmBtn') }}</button>
        </div>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import type { ActivityPageVM } from '~/composables/useActivityPage'
import { formatMoney } from '~/utils/money'
import { useMarketAccent } from '../useMarketAccent'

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
// activity 布局不经过 default 布局，主题色要自己注入
useMarketAccent()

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
/* 盲盒入口：浅底细描边，悬停描边转主色 */
.activity-box-btn {
  background: var(--color-n2);
  box-shadow: inset 0 0 0 1px var(--mk-line);
  transition: box-shadow 150ms ease;
}
@media (hover: hover) and (pointer: fine) {
  .activity-box-btn:hover:not(:disabled) { box-shadow: inset 0 0 0 1px var(--color-accent-56); }
}

/* 自选礼包选项：白底细描边，悬停描边转主色 */
.activity-option {
  box-shadow: inset 0 0 0 1px var(--color-n16);
  transition: box-shadow 150ms ease, transform 160ms var(--mk-ease-out);
}
@media (hover: hover) and (pointer: fine) {
  .activity-option:hover:not(:disabled) { box-shadow: inset 0 0 0 1px var(--color-accent-56); }
}
.activity-option:active:not(:disabled) { transform: scale(0.98); }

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
  .activity-option:active:not(:disabled) { transform: none; }
}
</style>
