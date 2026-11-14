<template>
  <div class="flex justify-center py-2 tab:py-8">
    <div class="w-full max-w-[480px]">
      <div v-if="state === 'loading'" class="ac-panel p-6 tab:p-8">
        <div class="mx-auto h-14 w-14 animate-pulse rounded-full bg-[#efe8f3]" />
        <div class="mx-auto mt-4 h-6 w-40 animate-pulse rounded-md bg-[#efe8f3]" />
        <div class="mt-6 h-24 animate-pulse rounded-lg bg-[#efe8f3]" />
        <div class="mt-6 h-11 animate-pulse rounded-full bg-[#efe8f3]" />
      </div>

      <div v-else-if="state === 'unavailable'" role="status" class="ac-panel flex flex-col items-center px-6 py-12 text-center">
        <span class="ac-status h-14 w-14" style="background: #f3eef6; color: #6f5b7b"><UIcon name="i-lucide-circle-pause" style="width: 28px; height: 28px" /></span>
        <h1 class="mt-4 text-xl font-bold leading-7">{{ $t('apiErrors.ACTIVITY_UNAVAILABLE') }}</h1>
        <div class="mt-6 flex w-full flex-col gap-2.5">
          <button type="button" class="ac-btn ac-btn--primary w-full" @click="load">{{ $t('common.retry') }}</button>
          <NuxtLink :to="storeContext.path('/')" class="ac-btn ac-btn--line w-full no-underline">{{ $t('grantClaim.backHome') }}</NuxtLink>
        </div>
      </div>

      <div v-else-if="state === 'invalid' || state === 'error'" class="ac-panel flex flex-col items-center px-6 py-12 text-center">
        <span class="ac-status ac-status--error h-14 w-14"><UIcon name="i-lucide-link-2-off" style="width: 26px; height: 26px" /></span>
        <h1 class="mt-4 text-xl font-bold leading-7">
          {{ state === 'invalid' ? $t('grantClaim.invalidTitle') : $t('grantClaim.loadFailedTitle') }}
        </h1>
        <p class="ac-muted mt-2 text-sm leading-[22px]">{{ state === 'invalid' ? $t('grantClaim.invalidDesc') : loadErrorMessage }}</p>
        <button v-if="state === 'error'" type="button" class="ac-btn ac-btn--primary mt-6 w-full" @click="load">{{ $t('common.retry') }}</button>
        <NuxtLink v-else :to="storeContext.path('/')" class="ac-btn ac-btn--line mt-6 w-full no-underline">{{ $t('grantClaim.backHome') }}</NuxtLink>
      </div>

      <div v-else class="ac-panel overflow-hidden">
        <!-- 发放企业：紫色头图 -->
        <div class="flex flex-col items-center px-6 pb-6 pt-8 text-center text-white" style="background: linear-gradient(160deg, #7559ff 0%, #6242fc 55%, #4f30e6 100%)">
          <span class="flex h-14 w-14 items-center justify-center rounded-full bg-white text-xl font-bold" style="color: var(--color-accent)">{{ enterpriseInitial }}</span>
          <div class="mt-3 text-sm text-white/80">{{ $t('grantClaim.from', { name: enterpriseName }) }}</div>
          <h1 class="mt-1 text-xl font-bold leading-7 tab:text-2xl tab:leading-8">{{ $t('grantClaim.title') }}</h1>
        </div>

        <div class="p-6 pt-5 tab:px-8 tab:pb-8">
          <!-- 福利内容 -->
          <div v-if="hasContent" class="rounded-xl p-4 text-center" style="background: var(--ac-sku-top); box-shadow: inset 0 0 0 1px var(--ac-step-line)">
            <template v-if="isBalance">
              <div class="ac-muted text-[13px]">{{ $t('grantClaim.balanceLabel') }}</div>
              <div class="mt-1 text-[32px] font-bold leading-10 tabular-nums" style="color: var(--ac-price)">{{ amountText }}</div>
            </template>
            <template v-else>
              <div class="ac-muted text-[13px]">{{ $t('grantClaim.productLabel') }}</div>
              <div class="mt-1 text-lg font-bold">
                {{ mine?.productName || $t('grantClaim.unknownProduct') }}
                <span v-if="(mine?.qty || 0) > 1" class="ac-muted font-medium">× {{ mine?.qty }}</span>
              </div>
              <div v-if="productValueText" class="ac-muted mt-1 text-[13px]">
                {{ $t('grantClaim.productValue', { value: productValueText }) }}
              </div>
              <div v-if="isH5Delivery || claimValidityDays > 0" class="mt-2 flex flex-wrap items-center justify-center gap-1.5 text-xs" style="color: var(--color-accent)">
                <span v-if="isH5Delivery" class="rounded-full bg-[#ede8ff] px-2 py-0.5 text-[11px] font-bold">{{ $t('grantClaim.h5DeliveryTag') }}</span>
                <span v-if="claimValidityDays > 0">{{ $t('grantClaim.claimValidityTip', { days: claimValidityDays }) }}</span>
              </div>
            </template>
          </div>

          <!-- 祝福语（UGC 原样展示，保留换行） -->
          <p v-if="view?.blessing" class="mt-4 whitespace-pre-line break-words text-center text-sm leading-[22px]" style="color: #4a3556">
            “{{ view.blessing }}”
          </p>

          <div v-if="expiresText" class="ac-muted mt-3 flex items-center justify-center gap-1.5 text-xs">
            <UIcon name="i-lucide-clock" style="width: 14px; height: 14px" />
            {{ $t('grantClaim.validUntil', { time: expiresText }) }}
          </div>

          <!-- 状态提示 -->
          <div v-if="noticeText" class="ac-alert mt-5" :class="noticeTone === 'success' ? 'ac-alert--ok' : 'ac-alert--warn'">
            <UIcon :name="noticeTone === 'success' ? 'i-lucide-circle-check' : 'i-lucide-info'" />
            <span>{{ noticeText }}</span>
          </div>

          <div class="mt-6 flex flex-col gap-2.5">
            <button v-if="state === 'claimable'" type="button" class="ac-btn ac-btn--primary w-full" :disabled="claiming" @click="claim">
              <UIcon v-if="claiming" name="i-lucide-loader-circle" class="animate-spin" style="width: 16px; height: 16px" />
              {{ claiming ? $t('common.submitting') : $t('grantClaim.claimBtn') }}
            </button>
            <template v-else-if="state === 'guest'">
              <button type="button" class="ac-btn ac-btn--primary w-full" @click="login">{{ $t('grantClaim.loginToClaim') }}</button>
              <button type="button" class="ac-btn ac-btn--line w-full" @click="register">{{ $t('grantClaim.registerToClaim') }}</button>
            </template>
            <NuxtLink v-else-if="state === 'claimed'" :to="claimedTarget" class="ac-btn ac-btn--primary w-full no-underline">
              {{ isBalance ? $t('grantClaim.viewBalance') : claimedEntitlementIds.length === 1 ? $t('activity.viewEntitlement') : $t('grantClaim.viewEntitlements') }}
            </NuxtLink>
            <button
              v-else-if="state === 'accountIneligible' || state === 'emailMismatch'"
              type="button"
              class="ac-btn ac-btn--primary w-full"
              @click="switchAccount"
            >
              {{ $t('grantClaim.switchAccount') }}
            </button>
            <NuxtLink :to="storeContext.path('/')" class="ac-btn ac-btn--line w-full no-underline">{{ $t('grantClaim.backHome') }}</NuxtLink>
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
