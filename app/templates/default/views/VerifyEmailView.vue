<template>
  <div class="mk-page flex min-h-dvh flex-col">
    <MarketBrandBar :name="storeName" :logo="storeLogo" />

    <main class="mk-container flex flex-1 flex-col items-center py-8 desk:py-12">
      <div class="card mk-rise w-full max-w-[480px] p-6 desk:p-8">
        <div class="flex flex-col items-center text-center">
          <!-- 状态图标：验证中转圈，其余按结果着色 -->
          <span
            class="mk-status h-14 w-14"
            :class="{
              'mk-status--muted': state === 'verifying',
              'mk-status--ok': state === 'success',
              'mk-status--error': state === 'failed',
              'mk-status--warn': state === 'expired',
            }"
          >
            <UIcon :name="iconName" :class="state === 'verifying' && 'animate-spin'" style="width: 28px; height: 28px" />
          </span>

          <h1 class="mt-4 text-xl font-semibold leading-7 text-fg desk:text-2xl desk:leading-8">
            <template v-if="state === 'verifying'">{{ $t('verifyEmail.verifyingTitle') }}</template>
            <template v-else-if="state === 'success'">{{ $t('verifyEmail.successTitle') }}</template>
            <template v-else-if="state === 'expired'">{{ $t('verifyEmail.expiredTitle') }}</template>
            <template v-else>{{ $t('verifyEmail.failedTitle') }}</template>
          </h1>
          <p class="mt-2 text-sm leading-[22px] text-n56">
            <template v-if="state === 'verifying'">{{ $t('verifyEmail.verifyingDesc') }}</template>
            <template v-else-if="state === 'success'">{{ $t('verifyEmail.successDesc') }}<template v-if="!returnTo"> {{ $t('verifyEmail.returnHint') }}</template></template>
            <template v-else-if="state === 'expired'">{{ $t('verifyEmail.expiredDesc') }}</template>
            <template v-else>{{ $t('verifyEmail.failedDesc') }}</template>
          </p>
        </div>

        <!-- 失败/过期时把后端给的 reason 原样带出来，便于自查与反馈客服 -->
        <div v-if="(state === 'failed' || state === 'expired') && errorReason" class="mk-alert mk-alert--info mt-5">
          <UIcon name="i-lucide-info" />
          <span class="break-all">{{ errorReason }}</span>
        </div>

        <!-- 重发激活邮件：过期是最常见的可自助场景 -->
        <div v-if="state === 'expired' || state === 'failed'" class="mt-5">
          <label class="label" for="verify-resend-email">{{ $t('verifyEmail.resendLabel') }}</label>
          <input
            id="verify-resend-email"
            v-model="resendEmail"
            type="email"
            :placeholder="$t('verifyEmail.resendPlaceholder')"
            class="field h-11 rounded-lg"
            autocomplete="email"
          />
        </div>

        <div class="mt-6 flex flex-col gap-2">
          <template v-if="state === 'success'">
            <NuxtLink v-if="returnTo" :to="returnTo" class="btn btn--filled btn--md h-11 w-full rounded-lg no-underline">
              {{ $t('verifyEmail.continueClaim') }}
            </NuxtLink>
            <NuxtLink :to="storeContext.path('/?auth=login')" class="btn btn--md h-11 w-full rounded-lg no-underline" :class="returnTo ? 'btn--outline' : 'btn--filled'">
              {{ $t('verifyEmail.gotoLogin') }}
            </NuxtLink>
            <NuxtLink :to="storeContext.path('/')" class="btn btn--outline btn--md h-11 w-full rounded-lg no-underline">
              {{ $t('verifyEmail.backHome') }}
            </NuxtLink>
          </template>
          <template v-else-if="state === 'expired' || state === 'failed'">
            <button
              type="button"
              class="btn btn--filled btn--md h-11 w-full rounded-lg"
              :disabled="resending || !resendEmail"
              @click="handleResend"
            >
              <UIcon v-if="resending" name="i-lucide-loader-circle" class="size-4 animate-spin" />
              {{ resending ? $t('common.submitting') : $t('verifyEmail.resend') }}
            </button>
            <NuxtLink :to="storeContext.path('/')" class="btn btn--outline btn--md h-11 w-full rounded-lg no-underline">
              {{ $t('verifyEmail.backHome') }}
            </NuxtLink>
          </template>
        </div>
      </div>

      <p class="mt-5 flex items-center gap-1.5 text-xs text-n56">
        <UIcon name="i-lucide-shield-check" style="width: 14px; height: 14px" />
        {{ $t('verifyEmail.securityNote') }}
      </p>
    </main>
  </div>
</template>

<script setup lang="ts">
import type { VerifyEmailPageVM } from '~/composables/useVerifyEmailPage'
import MarketBrandBar from '../components/MarketBrandBar.vue'
import { useMarketAccent } from '../useMarketAccent'

const props = defineProps<{ vm: VerifyEmailPageVM }>()
const { storeName, storeLogo, state, errorReason, resendEmail, resending, returnTo, handleResend } = toRefs(props.vm)

const storeContext = useStoreContext()
useMarketAccent()

const iconName = computed(() => {
  switch (state.value) {
    case 'verifying': return 'i-lucide-loader-circle'
    case 'success': return 'i-lucide-check'
    case 'expired': return 'i-lucide-clock'
    default: return 'i-lucide-x'
  }
})
</script>
