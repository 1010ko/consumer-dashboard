<template>
  <div class="flex justify-center py-2 desk:py-8">
    <div class="w-full max-w-[480px]">
      <div v-if="state === 'loading'" class="card p-6 desk:p-8">
        <div class="skeleton mx-auto h-14 w-14 rounded-full" />
        <div class="skeleton mx-auto mt-4 h-6 w-40 rounded-md" />
        <div class="skeleton mt-6 h-24 rounded-lg" />
        <div class="skeleton mt-6 h-11 rounded-lg" />
      </div>

      <div v-else-if="state === 'unavailable'" role="status" class="card flex flex-col items-center px-6 py-12 text-center">
        <span class="mk-status mk-status--muted h-14 w-14"><UIcon name="i-lucide-circle-pause" style="width: 28px; height: 28px" /></span>
        <h1 class="mt-4 text-xl font-semibold leading-7 text-fg">{{ $t('apiErrors.ACTIVITY_UNAVAILABLE') }}</h1>
        <div class="mt-6 flex w-full flex-col gap-2">
          <button type="button" class="btn btn--filled btn--md h-11 w-full rounded-lg" @click="load">{{ $t('common.retry') }}</button>
          <NuxtLink :to="storeContext.path('/')" class="btn btn--outline btn--md h-11 w-full rounded-lg no-underline">{{ $t('grantClaim.backHome') }}</NuxtLink>
        </div>
      </div>

      <div v-else-if="state === 'invalid' || state === 'error'" class="card flex flex-col items-center px-6 py-12 text-center">
        <span class="mk-status mk-status--error h-14 w-14"><UIcon name="i-lucide-link-2-off" style="width: 26px; height: 26px" /></span>
        <h1 class="mt-4 text-xl font-semibold leading-7 text-fg">
          {{ state === 'invalid' ? $t('grantClaim.invalidTitle') : $t('grantClaim.loadFailedTitle') }}
        </h1>
        <p class="mt-2 text-sm leading-[22px] text-n56">{{ state === 'invalid' ? $t('grantClaim.invalidDesc') : loadErrorMessage }}</p>
        <button v-if="state === 'error'" type="button" class="btn btn--filled btn--md mt-6 h-11 w-full rounded-lg" @click="load">{{ $t('common.retry') }}</button>
        <NuxtLink v-else :to="storeContext.path('/')" class="btn btn--outline btn--md mt-6 h-11 w-full rounded-lg no-underline">{{ $t('grantClaim.backHome') }}</NuxtLink>
      </div>

      <div v-else class="card mk-rise overflow-hidden">
        <!-- 发放企业：渐变柔光头图 -->
        <div class="flex flex-col items-center px-6 pb-6 pt-8 text-center" style="background: var(--mk-grad-soft)">
          <span class="mk-grad-badge h-14 w-14 text-xl font-bold">{{ enterpriseInitial }}</span>
          <div class="mt-3 text-sm text-n72">{{ $t('grantClaim.from', { name: enterpriseName }) }}</div>
          <h1 class="mt-1 text-xl font-semibold leading-7 text-fg desk:text-2xl desk:leading-8">{{ $t('grantClaim.title') }}</h1>
        </div>

        <div class="p-6 pt-5 desk:px-8 desk:pb-8">
          <!-- 福利内容 -->
          <div v-if="hasContent" class="rounded-lg bg-n2 p-4 text-center ring-1 ring-inset ring-n8">
            <template v-if="isBalance">
              <div class="text-[13px] text-n56">{{ $t('grantClaim.balanceLabel') }}</div>
              <div class="mk-price mk-grad-text mt-1 text-[32px] leading-10">{{ amountText }}</div>
            </template>
            <template v-else>
              <div class="text-[13px] text-n56">{{ $t('grantClaim.productLabel') }}</div>
              <div class="mt-1 text-lg font-semibold text-fg">
                {{ mine?.productName || $t('grantClaim.unknownProduct') }}
                <span v-if="(mine?.qty || 0) > 1" class="font-normal text-n56">× {{ mine?.qty }}</span>
              </div>
              <div v-if="productValueText" class="mt-1 text-[13px] text-n56">
                {{ $t('grantClaim.productValue', { value: productValueText }) }}
              </div>
              <div v-if="isH5Delivery || claimValidityDays > 0" class="mt-2 flex flex-wrap items-center justify-center gap-1.5 text-xs text-accent-pressed">
                <span v-if="isH5Delivery" class="badge badge--accent">{{ $t('grantClaim.h5DeliveryTag') }}</span>
                <span v-if="claimValidityDays > 0">{{ $t('grantClaim.claimValidityTip', { days: claimValidityDays }) }}</span>
              </div>
            </template>
          </div>

          <!-- 祝福语（UGC 原样展示，保留换行） -->
          <p v-if="view?.blessing" class="mt-4 whitespace-pre-line break-words text-center text-sm leading-[22px] text-n72">
            “{{ view.blessing }}”
          </p>

          <div v-if="expiresText" class="mt-3 flex items-center justify-center gap-1.5 text-xs text-n56">
            <UIcon name="i-lucide-clock" style="width: 14px; height: 14px" />
            {{ $t('grantClaim.validUntil', { time: expiresText }) }}
          </div>

          <!-- 状态提示 -->
          <div v-if="noticeText" class="mk-alert mt-5" :class="noticeTone === 'success' ? 'mk-alert--ok' : 'mk-alert--warn'">
            <UIcon :name="noticeTone === 'success' ? 'i-lucide-circle-check' : 'i-lucide-info'" />
            <span>{{ noticeText }}</span>
          </div>

          <div class="mt-6 flex flex-col gap-2">
            <button v-if="state === 'claimable'" type="button" class="btn btn--filled btn--md h-11 w-full rounded-lg" :disabled="claiming" @click="claim">
              <UIcon v-if="claiming" name="i-lucide-loader-circle" class="size-4 animate-spin" />
              {{ claiming ? $t('common.submitting') : $t('grantClaim.claimBtn') }}
            </button>
            <template v-else-if="state === 'guest'">
              <button type="button" class="btn btn--filled btn--md h-11 w-full rounded-lg" @click="login">{{ $t('grantClaim.loginToClaim') }}</button>
              <button type="button" class="btn btn--outline btn--md h-11 w-full rounded-lg" @click="register">{{ $t('grantClaim.registerToClaim') }}</button>
            </template>
            <NuxtLink v-else-if="state === 'claimed'" :to="claimedTarget" class="btn btn--filled btn--md h-11 w-full rounded-lg no-underline">
              {{ isBalance ? $t('grantClaim.viewBalance') : claimedEntitlementIds.length === 1 ? $t('activity.viewEntitlement') : $t('grantClaim.viewEntitlements') }}
            </NuxtLink>
            <button
              v-else-if="state === 'accountIneligible' || state === 'emailMismatch'"
              type="button"
              class="btn btn--filled btn--md h-11 w-full rounded-lg"
              @click="switchAccount"
            >
              {{ $t('grantClaim.switchAccount') }}
            </button>
            <NuxtLink :to="storeContext.path('/')" class="btn btn--outline btn--md h-11 w-full rounded-lg no-underline">{{ $t('grantClaim.backHome') }}</NuxtLink>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { GrantClaimPageVM } from '~/composables/useGrantClaimPage'

const props = defineProps<{ vm: GrantClaimPageVM }>()
const {
  state, view, mine, enterpriseName, enterpriseInitial, isBalance, hasContent, amountText, productValueText,
  expiresText, isH5Delivery, claimValidityDays, loadErrorMessage, claiming, claimedTarget, claimedEntitlementIds, load, login, register, switchAccount, claim,
} = toRefs(props.vm)

const { t } = useI18n()
const storeContext = useStoreContext()

const noticeTone = computed(() => state.value === 'claimed' ? 'success' : 'warning')
const noticeText = computed(() => {
  switch (state.value) {
    case 'guest': return t('grantClaim.guestNotice')
    case 'claimed': return t('grantClaim.claimedNotice')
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
