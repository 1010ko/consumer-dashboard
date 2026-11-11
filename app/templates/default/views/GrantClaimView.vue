<template>
  <div class="mx-auto w-full max-w-md py-4 tab:py-8">
    <div v-if="state === 'loading'" class="card p-6">
      <div class="skeleton mx-auto h-14 w-14 rounded-full" />
      <div class="skeleton mx-auto mt-4 h-5 w-40" />
      <div class="skeleton mt-6 h-24 rounded-xl" />
      <div class="skeleton mt-6 h-11 rounded-xl" />
    </div>

    <div v-else-if="state === 'unavailable'" role="status" class="card flex flex-col items-center px-6 py-12 text-center">
      <UIcon name="i-lucide-circle-pause" class="size-10 text-n56" />
      <h1 class="h-section mt-4 text-fg">{{ $t('apiErrors.ACTIVITY_UNAVAILABLE') }}</h1>
      <button class="btn btn--tonal btn--md mt-6" @click="load">{{ $t('common.retry') }}</button>
      <NuxtLink :to="storeContext.path('/')" class="btn btn--tonal btn--md mt-3 no-underline">{{ $t('grantClaim.backHome') }}</NuxtLink>
    </div>

    <div v-else-if="state === 'invalid' || state === 'error'" class="card flex flex-col items-center px-6 py-12 text-center">
      <span class="flex h-14 w-14 items-center justify-center rounded-full bg-red-16 text-red-hover">
        <UIcon name="i-lucide-link-2-off" class="size-7" />
      </span>
      <h1 class="h-section mt-4 text-fg">
        {{ state === 'invalid' ? $t('grantClaim.invalidTitle') : $t('grantClaim.loadFailedTitle') }}
      </h1>
      <p class="sub mt-2">{{ state === 'invalid' ? $t('grantClaim.invalidDesc') : loadErrorMessage }}</p>
      <button v-if="state === 'error'" class="btn btn--tonal btn--md mt-6" @click="load">{{ $t('common.retry') }}</button>
      <NuxtLink v-else :to="storeContext.path('/')" class="btn btn--tonal btn--md mt-6 no-underline">{{ $t('grantClaim.backHome') }}</NuxtLink>
    </div>

    <div v-else class="card p-6">
      <!-- 发放企业 -->
      <div class="flex flex-col items-center text-center">
        <span class="flex h-14 w-14 items-center justify-center rounded-full bg-accent-16 text-xl font-extrabold text-accent">
          {{ enterpriseInitial }}
        </span>
        <div class="mt-3 text-sm font-bold text-n72">{{ $t('grantClaim.from', { name: enterpriseName }) }}</div>
        <h1 class="h-section mt-1 text-fg">{{ $t('grantClaim.title') }}</h1>
      </div>

      <!-- 福利内容 -->
      <div v-if="hasContent" class="surface mt-6 p-4 text-center">
        <template v-if="isBalance">
          <div class="text-xs font-bold text-n56">{{ $t('grantClaim.balanceLabel') }}</div>
          <div class="mt-1 text-3xl font-extrabold tabular-nums tracking-tighter text-fg">{{ amountText }}</div>
        </template>
        <template v-else>
          <div class="text-xs font-bold text-n56">{{ $t('grantClaim.productLabel') }}</div>
          <div class="mt-1 text-lg font-extrabold text-fg">
            {{ mine?.productName || $t('grantClaim.unknownProduct') }}
            <span v-if="(mine?.qty || 0) > 1" class="text-n56">× {{ mine?.qty }}</span>
          </div>
          <div v-if="productValueText" class="mt-1 text-xs font-semibold text-n56">
            {{ $t('grantClaim.productValue', { value: productValueText }) }}
          </div>
          <div v-if="isH5Delivery || claimValidityDays > 0" class="mt-2 flex items-center justify-center gap-1.5 text-xs font-semibold text-accent">
            <span v-if="isH5Delivery" class="rounded bg-accent-16 px-1.5 py-0.5 text-[10px] font-bold">{{ $t('grantClaim.h5DeliveryTag') }}</span>
            <span v-if="claimValidityDays > 0">{{ $t('grantClaim.claimValidityTip', { days: claimValidityDays }) }}</span>
          </div>
        </template>
      </div>

      <!-- 祝福语（UGC 原样展示，保留换行） -->
      <p v-if="view?.blessing" class="mt-4 whitespace-pre-line break-words text-center text-sm font-semibold leading-5 text-n72">
        “{{ view.blessing }}”
      </p>

      <div v-if="expiresText" class="mt-4 flex items-center justify-center gap-1.5 text-xs font-semibold text-n56">
        <UIcon name="i-lucide-clock" class="size-3.5" />
        {{ $t('grantClaim.validUntil', { time: expiresText }) }}
      </div>

      <!-- 状态提示 -->
      <div
        v-if="noticeText"
        class="mt-6 flex items-start gap-2 rounded-xl p-3 text-xs font-semibold leading-4"
        :class="noticeTone === 'success' ? 'bg-green-16 text-green' : 'bg-yellow-16 text-yellow'"
      >
        <UIcon :name="noticeTone === 'success' ? 'i-lucide-circle-check' : 'i-lucide-info'" class="mt-0.5 size-4 shrink-0" />
        <span>{{ noticeText }}</span>
      </div>

      <!-- 操作 -->
      <div class="mt-6 flex flex-col gap-2">
        <button v-if="state === 'claimable'" class="btn btn--filled btn--lg w-full" :disabled="claiming" @click="claim">
          <UIcon v-if="claiming" name="i-lucide-loader-circle" class="size-4 animate-spin" />
          {{ claiming ? $t('common.submitting') : $t('grantClaim.claimBtn') }}
        </button>
        <template v-else-if="state === 'guest'">
          <button class="btn btn--filled btn--lg w-full" @click="login">{{ $t('grantClaim.loginToClaim') }}</button>
          <button class="btn btn--tonal btn--lg w-full" @click="register">{{ $t('grantClaim.registerToClaim') }}</button>
        </template>
        <NuxtLink v-else-if="state === 'claimed'" :to="claimedTarget" class="btn btn--filled btn--lg w-full no-underline">
          {{ isBalance ? $t('grantClaim.viewBalance') : claimedEntitlementIds.length === 1 ? $t('activity.viewEntitlement') : $t('grantClaim.viewEntitlements') }}
        </NuxtLink>
        <button
          v-else-if="state === 'accountIneligible' || state === 'emailMismatch'"
          class="btn btn--filled btn--lg w-full"
          @click="switchAccount"
        >
          {{ $t('grantClaim.switchAccount') }}
        </button>
        <NuxtLink :to="storeContext.path('/')" class="btn btn--tonal btn--lg w-full no-underline">{{ $t('grantClaim.backHome') }}</NuxtLink>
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
